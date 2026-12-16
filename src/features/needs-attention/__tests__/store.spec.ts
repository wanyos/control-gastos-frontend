import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useNeedsAttentionStore } from '../store'
import type { PendingLookable } from '../types'
import {
  GAP,
  GAP_LOOKED_AT,
  MARK_ROUTE,
  MISMATCH_ROUTE,
  PURCHASE_LOOKED_AT,
  READ_ROUTE,
  REMOVE_MARK_ROUTE,
  SERVER_ERROR_BODY,
  UNCERTAIN_PURCHASE,
  UNREAD_LINE_ROUTE,
  conflictBody,
  emptyNeedsAttention,
  held,
  json,
  lookedAt,
  mockNeedsAttention,
  needsAttention,
  networkDown,
  noContent,
  notFoundBody,
  rawNeedsAttention,
  reviewedMismatch,
  reviewedUnreadLine,
  savedMark,
} from './fixtures'

// The HTTP boundary is simulated: anything not routed is rejected, so nothing leaves.

describe('useNeedsAttentionStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('asks needs attention again each time the screen opens', async () => {
    const api = mockNeedsAttention({
      [READ_ROUTE]: [json(needsAttention()), json(emptyNeedsAttention())],
    })
    const store = useNeedsAttentionStore()

    await store.load()
    expect(store.data?.total).toBe(9)

    // Resolved in between: the second opening reads it again and shows the truth.
    await store.load()
    expect(store.data?.total).toBe(0)
    expect(api.reads()).toHaveLength(2)
    expect(api.writes()).toEqual([])
  })

  it('shows it is loading until the answer arrives', async () => {
    const slow = held(needsAttention())
    mockNeedsAttention({ [READ_ROUTE]: [slow.reply] })
    const store = useNeedsAttentionStore()

    const loading = store.load()
    expect(store.isLoading).toBe(true)
    expect(store.data).toBeNull()

    slow.release()
    await loading
    expect(store.isLoading).toBe(false)
    expect(store.data?.total).toBe(9)
  })

  it('keeps only the answer of the latest read', async () => {
    const slow = held(needsAttention())
    mockNeedsAttention({ [READ_ROUTE]: [slow.reply, json(emptyNeedsAttention())] })
    const store = useNeedsAttentionStore()

    const first = store.load()
    await store.load()
    slow.release()
    await first

    expect(store.data?.total).toBe(0)
    expect(store.isLoading).toBe(false)
  })

  it('asks again after an import only when it was already read', async () => {
    const api = mockNeedsAttention({ [READ_ROUTE]: [json(needsAttention())] })
    const store = useNeedsAttentionStore()

    await store.refreshIfLoaded()
    expect(api.reads()).toHaveLength(0)

    await store.load()
    await store.refreshIfLoaded()
    expect(api.reads()).toHaveLength(2)
  })

  it('Try again asks needs attention again', async () => {
    const api = mockNeedsAttention({ [READ_ROUTE]: [networkDown, json(needsAttention())] })
    const store = useNeedsAttentionStore()

    await store.load()
    expect(store.error).not.toBeNull()
    expect(store.data).toBeNull()

    await store.load()
    expect(store.error).toBeNull()
    expect(store.data?.total).toBe(9)
    expect(api.reads()).toHaveLength(2)
  })

  it('reads an answer that does not match the contract as a failure', async () => {
    mockNeedsAttention({ [READ_ROUTE]: [json({ ...needsAttention(), total: 3 })] })
    const store = useNeedsAttentionStore()

    await store.load()

    expect(store.error?.code).toBe('VALIDATION')
    expect(store.data).toBeNull()
  })

  it('marking a balance mismatch as reviewed sends reviewed and takes it off the list', async () => {
    const api = mockNeedsAttention({
      [READ_ROUTE]: [json(needsAttention())],
      [MISMATCH_ROUTE]: [json(reviewedMismatch(7))],
    })
    const store = useNeedsAttentionStore()
    await store.load()

    await store.markReviewed('balanceMismatches', 7)

    expect(api.writes()).toEqual([
      {
        method: 'PATCH',
        path: '/api/import/warnings/balance-mismatches/7',
        body: { status: 'reviewed' },
        contentType: 'application/json',
      },
    ])
    expect(store.data?.lists.balanceMismatches.map((one) => one.id)).toEqual([5])
    expect(store.data?.total).toBe(8)
    // Taken off without asking the whole list again.
    expect(api.reads()).toHaveLength(1)
    expect(store.marking.size).toBe(0)
    expect(store.markErrors.size).toBe(0)
  })

  it('marking an unread line as reviewed sends reviewed and takes it off the list', async () => {
    const api = mockNeedsAttention({
      [READ_ROUTE]: [json(needsAttention())],
      [UNREAD_LINE_ROUTE]: [json(reviewedUnreadLine(2))],
    })
    const store = useNeedsAttentionStore()
    await store.load()

    await store.markReviewed('unparsedRows', 2)

    expect(api.writes()).toEqual([
      {
        method: 'PATCH',
        path: '/api/import/warnings/unparsed-rows/2',
        body: { status: 'reviewed' },
        contentType: 'application/json',
      },
    ])
    expect(store.data?.lists.unparsedRows.map((one) => one.id)).toEqual([3])
    expect(store.data?.lists.balanceMismatches).toHaveLength(2)
    expect(store.data?.total).toBe(8)
    expect(api.reads()).toHaveLength(1)
  })

  it('a failed mark keeps the item and says so', async () => {
    mockNeedsAttention({
      [READ_ROUTE]: [json(needsAttention())],
      [MISMATCH_ROUTE]: [json(SERVER_ERROR_BODY, 500), json(reviewedMismatch(7))],
      [UNREAD_LINE_ROUTE]: [networkDown],
    })
    const store = useNeedsAttentionStore()
    await store.load()

    await store.markReviewed('balanceMismatches', 7)
    await store.markReviewed('unparsedRows', 3)

    expect(store.data?.lists.balanceMismatches.map((one) => one.id)).toEqual([7, 5])
    expect(store.data?.lists.unparsedRows.map((one) => one.id)).toEqual([3, 2])
    expect(store.data?.total).toBe(9)
    expect([...store.markErrors]).toEqual(['balanceMismatches:7', 'unparsedRows:3'])
    expect(store.marking.size).toBe(0)

    // Pressed again, it works: the failure is forgotten and the element goes.
    await store.markReviewed('balanceMismatches', 7)
    expect([...store.markErrors]).toEqual(['unparsedRows:3'])
    expect(store.data?.lists.balanceMismatches.map((one) => one.id)).toEqual([5])
  })

  it('sends one PATCH per element while it is in flight', async () => {
    const slow = held(reviewedMismatch(7))
    const api = mockNeedsAttention({
      [READ_ROUTE]: [json(needsAttention())],
      [MISMATCH_ROUTE]: [slow.reply],
    })
    const store = useNeedsAttentionStore()
    await store.load()

    const first = store.markReviewed('balanceMismatches', 7)
    expect([...store.marking]).toEqual(['balanceMismatches:7'])
    await store.markReviewed('balanceMismatches', 7)
    slow.release()
    await first

    expect(api.writes()).toHaveLength(1)
    expect(store.marking.size).toBe(0)
  })

  // ─── Feature 44: marking as looked at and removing the mark ───────────────

  /** The pending purchase and stretch, nothing looked at. */
  const before = () => rawNeedsAttention({ uncertainPurchases: [UNCERTAIN_PURCHASE], gaps: [GAP] })
  /** The purchase now looked at: out of pending and of `total`, into `checked`. */
  const after = () =>
    rawNeedsAttention(
      { gaps: [GAP] },
      { uncertainPurchases: [lookedAt(UNCERTAIN_PURCHASE, 21, 'aportación, inventado')] },
    )

  async function loaded(routes: Parameters<typeof mockNeedsAttention>[0]) {
    const api = mockNeedsAttention(routes)
    const store = useNeedsAttentionStore()
    await store.load()
    const purchase = store.data!.lists.uncertainPurchases[0]!
    const entry: PendingLookable = { kind: 'uncertainPurchases', item: purchase }
    return { api, store, entry }
  }

  it('marking as looked at reads the list again and paints what it says', async () => {
    const reread = held(after())
    const { api, store, entry } = await loaded({
      [READ_ROUTE]: [json(before()), reread.reply],
      [MARK_ROUTE]: [json(savedMark(21, { list: 'uncertainPurchases', movementId: 5207 }), 201)],
    })
    expect(store.data?.total).toBe(2)

    const marking = store.markLookedAt(entry, ' aportación, inventado ')
    await vi.waitFor(() => expect(api.reads()).toHaveLength(2))
    // While it reads again, the screen keeps what it had: no `Loading…`, nothing emptied.
    expect(store.isLoading).toBe(false)
    expect(store.data?.total).toBe(2)
    expect(store.data?.lists.uncertainPurchases).toHaveLength(1)
    expect([...store.looking]).toEqual(['uncertainPurchases:5207'])

    reread.release()
    await marking

    expect(api.writes()).toEqual([
      {
        method: 'POST',
        path: '/api/needs-attention/checks',
        body: { list: 'uncertainPurchases', movementId: 5207, note: 'aportación, inventado' },
        contentType: 'application/json',
      },
    ])
    expect(store.data?.total).toBe(1)
    expect(store.data?.lists.uncertainPurchases).toEqual([])
    expect(store.data?.lookedAt.total).toBe(1)
    expect(store.data?.lookedAt.lists.uncertainPurchases[0]?.mark).toMatchObject({
      id: 21,
      note: 'aportación, inventado',
    })
    expect(store.looking.size).toBe(0)
    expect(store.lookErrors.size).toBe(0)
    expect(store.listChanged).toBe(false)
  })

  it('removing a mark reads the list again', async () => {
    const api = mockNeedsAttention({
      [READ_ROUTE]: [json(after()), json(before())],
      [REMOVE_MARK_ROUTE]: [noContent],
    })
    const store = useNeedsAttentionStore()
    await store.load()
    expect(store.data?.lookedAt.total).toBe(1)

    await store.removeMark(21)

    expect(api.writes()).toEqual([
      {
        method: 'DELETE',
        path: '/api/needs-attention/checks/21',
        body: undefined,
        contentType: undefined,
      },
    ])
    expect(api.reads()).toHaveLength(2)
    expect(store.data?.total).toBe(2)
    expect(store.data?.lists.uncertainPurchases.map((one) => one.id)).toEqual([5207])
    expect(store.data?.lookedAt.total).toBe(0)
    expect(store.removing.size).toBe(0)
    expect(store.removeErrors.size).toBe(0)
  })

  it('a failed mark or removal keeps the item where it was and says so', async () => {
    const pendingAndLooked = rawNeedsAttention(
      { uncertainPurchases: [UNCERTAIN_PURCHASE] },
      { gaps: [GAP_LOOKED_AT] },
    )
    const { api, store, entry } = await loaded({
      [READ_ROUTE]: [json(pendingAndLooked)],
      [MARK_ROUTE]: [json(SERVER_ERROR_BODY, 500), networkDown],
      [REMOVE_MARK_ROUTE]: [json(SERVER_ERROR_BODY, 500)],
    })

    await store.markLookedAt(entry, '')
    await store.removeMark(13)

    // Nothing read again, nothing moved: each one says it failed.
    expect(api.reads()).toHaveLength(1)
    expect(store.data?.lists.uncertainPurchases.map((one) => one.id)).toEqual([5207])
    expect(store.data?.lookedAt.lists.gaps.map((one) => one.mark.id)).toEqual([13])
    expect([...store.lookErrors]).toEqual(['uncertainPurchases:5207'])
    expect([...store.removeErrors]).toEqual(['lookedAt:13'])
    expect(store.listChanged).toBe(false)
    expect(store.error).toBeNull()

    // A network failure says the same.
    await store.markLookedAt(entry, 'otra vez, inventado')
    expect([...store.lookErrors]).toEqual(['uncertainPurchases:5207'])
    expect(store.looking.size).toBe(0)
    expect(store.removing.size).toBe(0)
  })

  it('when the list had changed it says so and reads it again', async () => {
    const api = mockNeedsAttention({
      [READ_ROUTE]: [json(before()), json(after())],
      [MARK_ROUTE]: [json(conflictBody, 409), json(notFoundBody, 404)],
      [REMOVE_MARK_ROUTE]: [json(notFoundBody, 404)],
    })
    const store = useNeedsAttentionStore()
    await store.load()
    const entry: PendingLookable = {
      kind: 'uncertainPurchases',
      item: store.data!.lists.uncertainPurchases[0]!,
    }

    // 409: it was already marked.
    await store.markLookedAt(entry, '')
    expect(store.listChanged).toBe(true)
    expect(api.reads()).toHaveLength(2)
    expect(store.data?.lookedAt.total).toBe(1)
    expect(store.lookErrors.size).toBe(0)

    // 404 of the POST: it is no longer there.
    await store.markLookedAt(entry, '')
    expect(store.listChanged).toBe(true)
    expect(api.reads()).toHaveLength(3)

    // 404 of the DELETE: the mark is gone.
    await store.removeMark(21)
    expect(store.listChanged).toBe(true)
    expect(api.reads()).toHaveLength(4)
    expect(store.removeErrors.size).toBe(0)

    // Opening the screen again forgets it.
    await store.load()
    expect(store.listChanged).toBe(false)
  })

  it('reading again after an import marks nothing', async () => {
    const api = mockNeedsAttention({
      [READ_ROUTE]: [
        json(rawNeedsAttention({ gaps: [GAP] }, { uncertainPurchases: [PURCHASE_LOOKED_AT] })),
      ],
    })
    const store = useNeedsAttentionStore()

    await store.load()
    await store.refreshIfLoaded()
    await store.load()

    expect(api.reads()).toHaveLength(3)
    expect(api.writes()).toEqual([])
    expect(api.calls.every((call) => call.method === 'GET')).toBe(true)
  })

  it('pressing Save twice in a row sends one POST', async () => {
    const slow = held(savedMark(21, { list: 'uncertainPurchases', movementId: 5207 }))
    const { api, store, entry } = await loaded({
      [READ_ROUTE]: [json(before()), json(after())],
      [MARK_ROUTE]: [slow.reply],
    })

    const first = store.markLookedAt(entry, '')
    await store.markLookedAt(entry, '')
    slow.release()
    await first

    expect(api.writes()).toHaveLength(1)
    expect(store.looking.size).toBe(0)
  })

  it('a failed read after a mark shows the load failure', async () => {
    const { store, entry } = await loaded({
      [READ_ROUTE]: [json(before()), json(SERVER_ERROR_BODY, 500)],
      [MARK_ROUTE]: [json(savedMark(21, { list: 'uncertainPurchases', movementId: 5207 }), 201)],
    })

    await store.markLookedAt(entry, '')

    expect(store.data).toBeNull()
    expect(store.error).not.toBeNull()
    expect(store.isLoading).toBe(false)
  })
})
