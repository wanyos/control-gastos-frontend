import { describe, it, expect, afterEach, vi } from 'vitest'

import { ValidationError } from '@/shared/errors'

import {
  NEEDS_ATTENTION_PATH,
  getNeedsAttention,
  markMismatchReviewed,
  markUnreadLineReviewed,
  parseNeedsAttention,
} from '../service'
import {
  CONTRACT_EXAMPLE,
  GAP,
  MISMATCH_ROUTE,
  READ_ROUTE,
  UNREAD_LINE_ROUTE,
  json,
  mockNeedsAttention,
  needsAttention,
  rawNeedsAttention,
  reviewedMismatch,
  reviewedUnreadLine,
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
    // Not read: being in this list already says what matters.
    expect(lists.uncertainPurchases[0]).not.toHaveProperty('investmentPurchase')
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
})
