import { describe, it, expect, afterEach, vi } from 'vitest'

import { ValidationError } from '@/shared/errors'

import {
  LOOKED_AT_PATH,
  NEEDS_ATTENTION_PATH,
  getNeedsAttention,
  lookedAtBody,
  markLookedAt,
  markMismatchReviewed,
  markUnreadLineReviewed,
  parseNeedsAttention,
  removeLookedAt,
} from '../service'
import type { PendingLookable } from '../types'
import {
  CONTRACT_EXAMPLE,
  DEPOSIT_LOOKED_AT,
  DOUBTFUL_DEPOSIT,
  GAP,
  GAP_LOOKED_AT,
  MARK_ROUTE,
  MISMATCH_ROUTE,
  PURCHASE_LOOKED_AT,
  READ_ROUTE,
  REMOVE_MARK_ROUTE,
  UNCERTAIN_PURCHASE,
  UNREAD_LINE_ROUTE,
  json,
  mockNeedsAttention,
  needsAttention,
  noContent,
  rawNeedsAttention,
  reviewedMismatch,
  reviewedUnreadLine,
  savedMark,
} from './fixtures'

// The HTTP boundary is simulated: anything not routed is rejected, so nothing leaves.

describe('needs attention service', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('maps every list of the needs attention contract example', async () => {
    const api = mockNeedsAttention({ [READ_ROUTE]: [json(CONTRACT_EXAMPLE)] })

    const read = await getNeedsAttention()

    expect(api.calls).toEqual([
      expect.objectContaining({ method: 'GET', path: NEEDS_ATTENTION_PATH }),
    ])
    expect(read.total).toBe(4)
    const { lists } = read

    expect(lists.ownershipDoubtful).toHaveLength(1)
    expect(lists.ownershipDoubtful[0]).toMatchObject({
      id: 214,
      type: 'expense',
      bookingDate: '2026-11-18',
      amount: '263.40',
      description: 'TRANSF A TRADE REPUBLIC INVENTADA',
      account: { bank: 'bankinter', iban: 'ES0000000000000000000236' },
      deposit: null,
      ownership: { status: 'doubtful', matchedText: 'Trade Republic' },
    })
    // Read since the loose end 55: a doubtful purchase of own money does not count.
    expect(lists.uncertainPurchases[0]).toHaveProperty('investmentPurchase', { certain: false })
    expect(lists.uncertainPurchases[0]).toMatchObject({ id: 207, ownership: null, deposit: null })
    expect(lists.doubtfulDeposits).toEqual([])

    expect(lists.balanceMismatches).toEqual([
      {
        id: 7,
        file: { bank: 'bankinter', year: '2026', name: 'movs.xlsx' },
        accountId: 1,
        accountAlias: 'bankinter ···0236',
        accountBank: 'bankinter',
        accountIban: 'ES0000000000000000000236',
        date: '2026-11-04',
        computed: '-37.20',
        fromFile: '-27.20',
        difference: '-10.00',
        check: 'per-line',
      },
    ])
    expect(lists.unparsedRows).toEqual([])
    expect(lists.ambiguousTransfers).toEqual([])
    expect(lists.gaps).toEqual([
      {
        accountId: null,
        productId: 7,
        bank: 'myinvestor',
        name: 'Fondo X',
        from: '2026-09-01',
        to: '2026-09-30',
      },
    ])
  })

  it('maps an unread line and a group of transfers to match', () => {
    const { lists, total } = parseNeedsAttention(needsAttention())

    expect(total).toBe(9)
    expect(lists.unparsedRows[0]).toEqual({
      id: 3,
      file: { bank: 'openbank', year: '2026', name: 'extracto-inventado.xls' },
      row: 42,
      reason: 'importe no interpretable',
    })
    expect(lists.ambiguousTransfers[0]?.amount).toBe('487.30')
    expect(lists.ambiguousTransfers[0]?.movements.map((one) => one.id)).toEqual([4812, 4907])
    expect(lists.doubtfulDeposits[0]?.deposit).toMatchObject({ kind: 'maturity', ambiguous: true })
  })

  it('reads an empty answer as nothing pending, not as an error', () => {
    expect(parseNeedsAttention(rawNeedsAttention())).toEqual({
      lists: {
        ownershipDoubtful: [],
        uncertainPurchases: [],
        doubtfulDeposits: [],
        balanceMismatches: [],
        unparsedRows: [],
        ambiguousTransfers: [],
        gaps: [],
      },
      total: 0,
      lookedAt: { lists: { uncertainPurchases: [], doubtfulDeposits: [], gaps: [] }, total: 0 },
    })
  })

  it('rejects a needs attention response that does not match the contract', () => {
    // Without one of the seven lists.
    const missing: Record<string, unknown> = { ...CONTRACT_EXAMPLE }
    delete missing.unparsedRows
    expect(() => parseNeedsAttention(missing)).toThrow(ValidationError)
    expect(() => parseNeedsAttention(missing)).toThrow(/unparsedRows is not an array/)

    // A stretch with both ids, and one with neither.
    for (const ids of [
      { accountId: 3, productId: 7 },
      { accountId: null, productId: null },
    ]) {
      const broken = rawNeedsAttention({ gaps: [{ ...GAP, ...ids }] })
      expect(() => parseNeedsAttention(broken)).toThrow(/gaps\[0\]\.accountId/)
    }

    // A total that is not the sum of the seven lists.
    expect(() => parseNeedsAttention({ ...CONTRACT_EXAMPLE, total: 5 })).toThrow(
      /total is not the sum of the seven lists \(4\)/,
    )

    // A movement without the `ownership` that `GET /api/movements` always carries.
    const movement = { ...(CONTRACT_EXAMPLE.ownershipDoubtful as Record<string, unknown>[])[0] }
    delete movement.ownership
    expect(() =>
      parseNeedsAttention({ ...CONTRACT_EXAMPLE, ownershipDoubtful: [movement] }),
    ).toThrow(/ownershipDoubtful\[0\]\.ownership/)

    // Not an object at all.
    expect(() => parseNeedsAttention([])).toThrow(/GET \/api\/needs-attention: response/)
  })

  it('sends only status reviewed to the balance mismatch and unread line routes', async () => {
    const api = mockNeedsAttention({
      [MISMATCH_ROUTE]: [json(reviewedMismatch(7))],
      [UNREAD_LINE_ROUTE]: [json(reviewedUnreadLine(3))],
    })

    await markMismatchReviewed(7)
    await markUnreadLineReviewed(3)

    expect(api.calls).toEqual([
      {
        method: 'PATCH',
        path: '/api/import/warnings/balance-mismatches/7',
        body: { status: 'reviewed' },
        contentType: 'application/json',
      },
      {
        method: 'PATCH',
        path: '/api/import/warnings/unparsed-rows/3',
        body: { status: 'reviewed' },
        contentType: 'application/json',
      },
    ])
  })

  it('rejects a mark whose answer is not the warning that was marked', async () => {
    mockNeedsAttention({
      [MISMATCH_ROUTE]: [json(reviewedMismatch(5))],
      [UNREAD_LINE_ROUTE]: [json({ ok: true })],
    })

    await expect(markMismatchReviewed(7)).rejects.toThrow(ValidationError)
    await expect(markUnreadLineReviewed(3)).rejects.toThrow(/id is not an integer/)
  })
  // ─── Feature 44: what was looked at ───────────────────────────────────────

  it('reads the looked at block of the contract example', () => {
    const { lists, total, lookedAt } = parseNeedsAttention(CONTRACT_EXAMPLE)

    // What is looked at is apart: not in the pending lists, not in `total`.
    expect(total).toBe(4)
    expect(lists.gaps.map((gap) => gap.from)).toEqual(['2026-09-01'])
    expect(lookedAt).toEqual({
      lists: {
        uncertainPurchases: [],
        doubtfulDeposits: [],
        gaps: [
          {
            item: {
              accountId: null,
              productId: 7,
              bank: 'myinvestor',
              name: 'Fondo X',
              from: '2026-06-01',
              to: '2026-07-31',
            },
            mark: {
              id: 3,
              note: 'ese verano no descargué la foto, inventado',
              at: '2026-11-21T19:04:12.000Z',
            },
          },
        ],
      },
      total: 1,
    })

    // Movements are read whole, as in the pending lists, and a mark may have no note.
    const read = parseNeedsAttention(
      rawNeedsAttention(
        {},
        { uncertainPurchases: [PURCHASE_LOOKED_AT], doubtfulDeposits: [DEPOSIT_LOOKED_AT] },
      ),
    ).lookedAt
    expect(read.total).toBe(2)
    expect(read.lists.uncertainPurchases[0]?.item).toMatchObject({
      id: 5168,
      description: 'FONDO INVENTADO EMERGENTES',
      ownership: null,
      investmentPurchase: { certain: false },
      deposit: null,
    })
    expect(read.lists.uncertainPurchases[0]?.item).not.toHaveProperty('check')
    expect(read.lists.uncertainPurchases[0]?.mark).toEqual({
      id: 11,
      note: 'aportación de cada mes, inventado',
      at: '2026-11-21T19:06:40.000Z',
    })
    expect(read.lists.doubtfulDeposits[0]?.item.deposit).toMatchObject({ kind: 'opening' })
    expect(read.lists.doubtfulDeposits[0]?.mark).toEqual({
      id: 12,
      note: null,
      at: '2026-11-24T07:41:09.000Z',
    })
  })

  it('rejects a needs attention response without a well formed looked at block', () => {
    const base = rawNeedsAttention({}, { gaps: [GAP_LOOKED_AT] })

    // Without `checked`.
    const without: Record<string, unknown> = { ...base }
    delete without.checked
    expect(() => parseNeedsAttention(without)).toThrow(ValidationError)
    expect(() => parseNeedsAttention(without)).toThrow(/checked is not an object/)

    // Without one of its three lists.
    for (const key of ['uncertainPurchases', 'doubtfulDeposits', 'gaps']) {
      const checked: Record<string, unknown> = { ...(base.checked as Record<string, unknown>) }
      delete checked[key]
      expect(() => parseNeedsAttention({ ...base, checked })).toThrow(
        new RegExp(`checked\\.${key} is not an array`),
      )
    }

    // An element without its `check`, or with a broken one.
    const { check: _dropped, ...bare } = GAP_LOOKED_AT
    expect(() => parseNeedsAttention(rawNeedsAttention({}, { gaps: [bare] }))).toThrow(
      /checked\.gaps\[0\]\.check is not an object/,
    )
    for (const [check, field] of [
      [{ id: '13', note: null, checkedAt: '2026-12-01T16:22:51.000Z' }, 'id'],
      [{ id: 13, note: 7, checkedAt: '2026-12-01T16:22:51.000Z' }, 'note'],
      [{ id: 13, note: null }, 'checkedAt'],
    ] as const) {
      const broken = rawNeedsAttention({}, { gaps: [{ ...GAP_LOOKED_AT, check }] })
      expect(() => parseNeedsAttention(broken)).toThrow(
        new RegExp(`checked\\.gaps\\[0\\]\\.check\\.${field}`),
      )
    }

    // A movement looked at without the `ownership` every movement of these lists carries.
    const { ownership: _gone, ...partial } = PURCHASE_LOOKED_AT
    expect(() =>
      parseNeedsAttention(rawNeedsAttention({}, { uncertainPurchases: [partial] })),
    ).toThrow(/checked\.uncertainPurchases\[0\]\.ownership/)

    // A `checked.total` that is not the sum of its three lists.
    const wrongTotal = {
      ...base,
      checked: { ...(base.checked as Record<string, unknown>), total: 0 },
    }
    expect(() => parseNeedsAttention(wrongTotal)).toThrow(
      /checked\.total is not the sum of the three lists \(1\)/,
    )
  })

  it('sends the list, what identifies the item and the note, and nothing else', async () => {
    const pending = parseNeedsAttention(
      rawNeedsAttention({
        uncertainPurchases: [UNCERTAIN_PURCHASE],
        doubtfulDeposits: [DOUBTFUL_DEPOSIT],
        gaps: [GAP],
      }),
    ).lists
    const purchase = pending.uncertainPurchases[0]!
    const deposit = pending.doubtfulDeposits[0]!
    const productGap = pending.gaps[0]!
    const accountGap = { ...productGap, accountId: 3, productId: null }

    const entries: [PendingLookable, string][] = [
      [{ kind: 'uncertainPurchases', item: purchase }, '  aportación de cada mes, inventado  '],
      [{ kind: 'gaps', item: productGap }, ''],
      [{ kind: 'gaps', item: accountGap }, ''],
      [{ kind: 'doubtfulDeposits', item: deposit }, '   '],
    ]
    const bodies = [
      { list: 'uncertainPurchases', movementId: 5207, note: 'aportación de cada mes, inventado' },
      { list: 'gaps', productId: 7, from: '2026-02-01', to: '2026-03-31' },
      { list: 'gaps', accountId: 3, from: '2026-02-01', to: '2026-03-31' },
      { list: 'doubtfulDeposits', movementId: 5093 },
    ]
    expect(entries.map(([entry, note]) => lookedAtBody(entry, note))).toEqual(bodies)

    const api = mockNeedsAttention({
      [MARK_ROUTE]: bodies.map((body, i) => json(savedMark(20 + i, body), 201)),
    })
    for (const [entry, note] of entries) {
      await markLookedAt(entry, note)
    }
    expect(api.calls).toEqual(
      bodies.map((body) => ({
        method: 'POST',
        path: LOOKED_AT_PATH,
        body,
        contentType: 'application/json',
      })),
    )

    // An answer that is not a mark of that list is a drift.
    mockNeedsAttention({ [MARK_ROUTE]: [json(savedMark(24, { list: 'gaps' }), 201)] })
    await expect(markLookedAt(entries[0]![0], '')).rejects.toThrow(
      /POST \/api\/needs-attention\/checks: list is not uncertainPurchases/,
    )
  })

  it('removes a mark with a DELETE on its id', async () => {
    const api = mockNeedsAttention({ [REMOVE_MARK_ROUTE]: [noContent] })

    await expect(removeLookedAt(13)).resolves.toBeUndefined()

    expect(api.calls).toEqual([
      {
        method: 'DELETE',
        path: '/api/needs-attention/checks/13',
        body: undefined,
        contentType: undefined,
      },
    ])
  })
})
