import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useNeedsAttentionStore } from '../store'
import {
  MISMATCH_ROUTE,
  READ_ROUTE,
  SERVER_ERROR_BODY,
  UNREAD_LINE_ROUTE,
  emptyNeedsAttention,
  held,
  json,
  mockNeedsAttention,
  needsAttention,
  networkDown,
  reviewedMismatch,
  reviewedUnreadLine,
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
})
