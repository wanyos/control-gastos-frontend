import { describe, it, expect } from 'vitest'

import { ValidationError } from '@/shared/errors'
import {
  CLOSING_SOURCE_LABEL,
  buildMovementsQuery,
  closingSourceLine,
  parseBulkResult,
  parseMovementPage,
  parseUpdatedMovement,
} from '@/shared/movements'
import type { MovementQuery } from '@/shared/movements'

// The parameter the statement's switch sends since 2026-11-06 (backend feature 68),
// and the two scopes of the backend's feature 49 that it sent before and that the
// overview still sends. Everything else about `buildMovementsQuery` is covered where it
// was born, in `features/review/__tests__/service.spec.ts` (which re-exports it letter
// by letter).
describe('buildMovementsQuery: the parameter of the noise switch (R1, R2)', () => {
  it('carries no hiding key when the switch is off: without them the backend filters nothing', () => {
    const query = buildMovementsQuery({ from: '2026-07-01', to: '2026-07-31', page: 1 })

    expect(query).toBe('from=2026-07-01&to=2026-07-31&page=1')
    expect(query).not.toContain('hideNotCounted')
    expect(query).not.toContain('excluded')
    expect(query).not.toContain('transfer')
  })

  it('carries hideNotCounted=true when it is on, and neither of the two scopes', () => {
    const query = buildMovementsQuery({
      from: '2026-07-01',
      to: '2026-07-31',
      hideNotCounted: true,
      page: 1,
      pageSize: 200,
    })

    expect(query).toBe('from=2026-07-01&to=2026-07-31&hideNotCounted=true&page=1&pageSize=200')
    expect(query).not.toContain('excluded')
    expect(query).not.toContain('transfer')
  })

  it('keeps it next to every other filter, not instead of them (R10)', () => {
    const query = buildMovementsQuery({
      accountId: 3,
      from: '2026-07-01',
      to: '2026-07-31',
      uncategorized: true,
      q: 'luz',
      hideNotCounted: true,
      page: 1,
      pageSize: 200,
    })

    expect(query).toBe(
      'accountId=3&from=2026-07-01&to=2026-07-31&uncategorized=true&q=luz&hideNotCounted=true&page=1&pageSize=200',
    )
  })

  it('has no `false` to send: absent is what filters nothing', () => {
    // @ts-expect-error `hideNotCounted=false` is the same as not sending it, so it cannot be written
    const rejected: MovementQuery = { hideNotCounted: false }

    expect(buildMovementsQuery(rejected)).toBe('')
  })

  it('still carries excluded=none AND transfer=none together when asked (the overview does)', () => {
    const query = buildMovementsQuery({
      from: '2026-07-01',
      to: '2026-07-31',
      excluded: 'none',
      transfer: 'none',
      page: 1,
      pageSize: 200,
    })

    expect(query).toBe(
      'from=2026-07-01&to=2026-07-31&excluded=none&transfer=none&page=1&pageSize=200',
    )
  })

  it('sends only the one it was given', () => {
    expect(buildMovementsQuery({ excluded: 'only' })).toBe('excluded=only')
    expect(buildMovementsQuery({ transfer: 'only' })).toBe('transfer=only')
  })

  it('has no third value to send: only `only` and `none` type-check', () => {
    // @ts-expect-error the contract answers 400 to anything else, so it cannot be written
    const rejected: MovementQuery = { excluded: 'all' }

    expect(buildMovementsQuery(rejected)).toBe('excluded=all')
  })
})

// Feature 31: `deposit` travels only in `GET /api/movements`, and there it is mandatory.
// Invented figures; the four objects are the four shapes of the contract's example.
// Feature 35: `ownership` travels with it, only in the GET: a raw movement given a
// `deposit` is a GET one and carries `ownership: null`; without it, a PATCH one.
const rawMovement = (id: number, deposit?: unknown): Record<string, unknown> => {
  const raw: Record<string, unknown> = {
    id,
    type: 'income',
    bookingDate: '2026-10-07',
    valueDate: '2026-10-07',
    amount: '6014.80',
    description: 'INTERESES DEP. 000004',
    balanceAfter: null,
    currency: 'EUR',
    note: null,
    accountId: 2,
    account: {
      id: 2,
      iban: 'ES0000000000000000000002',
      bank: 'myinvestor',
      alias: 'myinvestor',
      type: 'checking',
    },
    categoryId: null,
    category: null,
    paymentMethod: null,
    origin: 'imported',
    status: 'confirmed',
    excludedFromTotals: false,
    transferId: null,
    daySequence: 1,
    createdAt: '2026-10-08T09:00:00.000Z',
    updatedAt: '2026-10-08T09:00:00.000Z',
  }
  if (deposit !== undefined) {
    raw.deposit = deposit
    raw.ownership = null
    raw.investmentPurchase = null
  }
  return raw
}

const pageOf = (...movements: unknown[]): Record<string, unknown> => ({
  movements,
  pagination: { page: 1, pageSize: 200, total: movements.length, totalPages: 1 },
  totals: { income: '14.80', expense: '0.00', net: '14.80' },
})

const OPENING = {
  kind: 'opening',
  principal: '6000.00',
  countedAmount: '0.00',
  ambiguous: false,
  reason: null,
  candidateMovementIds: [],
}
const CANCELLATION = { ...OPENING, kind: 'cancellation', principal: '2500.00' }
const MATURITY = { ...OPENING, kind: 'maturity', countedAmount: '14.80' }
const DOUBTFUL = {
  kind: 'maturity',
  principal: null,
  countedAmount: '0.00',
  ambiguous: true,
  reason: 'several_principals',
  candidateMovementIds: [301, 318],
}

describe('parseMovementPage: the deposit of every movement (feature 31, R1)', () => {
  it('reads the deposit of every movement and rejects a missing one', () => {
    const page = parseMovementPage(
      pageOf(
        rawMovement(1, OPENING),
        rawMovement(2, CANCELLATION),
        rawMovement(3, MATURITY),
        rawMovement(4, DOUBTFUL),
        rawMovement(5, null),
      ),
    )
    expect(page.movements.map((movement) => movement.deposit)).toEqual([
      OPENING,
      CANCELLATION,
      MATURITY,
      DOUBTFUL,
      null,
    ])

    // A missing key is not «not a deposit»: it is the contract drifting.
    expect(() => parseMovementPage(pageOf(rawMovement(1)))).toThrow(ValidationError)
    expect(() => parseMovementPage(pageOf(rawMovement(1)))).toThrow(
      'GET /api/movements: movements[0].deposit',
    )
    expect(() =>
      parseMovementPage(pageOf(rawMovement(1, { ...OPENING, kind: 'renewal' }))),
    ).toThrow('movements[0].deposit.kind')
    expect(() =>
      parseMovementPage(pageOf(rawMovement(1, { ...DOUBTFUL, reason: 'unknown_reason' }))),
    ).toThrow('movements[0].deposit.reason')
    expect(() =>
      parseMovementPage(pageOf(rawMovement(1, { ...MATURITY, countedAmount: 14.8 }))),
    ).toThrow(ValidationError)

    // A PATCH answer never carries it, and is read without error and without the key.
    const updated = parseUpdatedMovement(rawMovement(7))
    expect(updated.id).toBe(7)
    expect('deposit' in updated).toBe(false)
  })
})

// Feature 34: who set the category (contract, backend feature 60). Optional: an answer
// without it reads as null, so it only paints a line, never blanks the list.
describe('categorySource: who set the category (feature 34, R15)', () => {
  const withSource = (id: number, source?: unknown): Record<string, unknown> => {
    const raw = rawMovement(id, null)
    if (source !== undefined) raw.categorySource = source
    return raw
  }

  it('reads categorySource and takes an absent one as null', () => {
    const page = parseMovementPage(
      pageOf(
        withSource(1, 'manual'),
        withSource(2, 'rule'),
        withSource(3, 'closing'),
        withSource(4, null),
        withSource(5),
      ),
    )
    expect(page.movements.map((movement) => movement.categorySource)).toEqual([
      'manual',
      'rule',
      'closing',
      null,
      null,
    ])

    // The PATCH answers carry it too, the single and the bulk one.
    const updated = parseUpdatedMovement({ ...rawMovement(7), categorySource: 'manual' })
    expect(updated.categorySource).toBe('manual')
    const bulk = parseBulkResult({
      updated: 1,
      movements: [{ ...rawMovement(8), categorySource: 'manual' }],
    })
    expect(bulk.movements[0]?.categorySource).toBe('manual')
    expect(parseUpdatedMovement(rawMovement(9)).categorySource).toBeNull()

    // Only the closing of the import says anything on the row.
    expect(page.movements.map((movement) => closingSourceLine(movement))).toEqual([
      null,
      null,
      CLOSING_SOURCE_LABEL,
      null,
      null,
    ])
    expect(CLOSING_SOURCE_LABEL).toBe('Set when the import was closed')
  })

  it('rejects a categorySource outside the three of the contract', () => {
    expect(() => parseMovementPage(pageOf(withSource(1, 'import')))).toThrow(ValidationError)
    expect(() => parseMovementPage(pageOf(withSource(1, 'import')))).toThrow(
      'GET /api/movements: movements[0].categorySource',
    )
    expect(() => parseMovementPage(pageOf(withSource(1, 'Closing')))).toThrow(ValidationError)
    expect(() => parseUpdatedMovement({ ...rawMovement(2), categorySource: 3 })).toThrow(
      'response.categorySource',
    )
  })
})

// Feature 35: whether a movement is money between your accounts (contract, backend
// feature 62). Mandatory in `GET /api/movements`, like `deposit`. Invented names.
describe('ownership: money between your accounts (feature 35, R1)', () => {
  const withOwnership = (id: number, ownership?: unknown): Record<string, unknown> => {
    const raw = rawMovement(id, null)
    if (ownership === undefined) delete raw.ownership
    else raw.ownership = ownership
    return raw
  }
  // The two examples of the contract, with invented names.
  const BY_NAME = {
    status: 'own',
    ownAccountId: null,
    ownAccountName: null,
    matchedText: 'Titular Inventado',
  }
  const DOUBTFUL_OWN = {
    status: 'doubtful',
    ownAccountId: 4,
    ownAccountName: 'Cartera inventada',
    matchedText: 'Banco Ficticio Norte',
  }

  it('reads the ownership of every movement and rejects a missing one', () => {
    const page = parseMovementPage(
      pageOf(withOwnership(1, null), withOwnership(2, BY_NAME), withOwnership(3, DOUBTFUL_OWN)),
    )
    expect(page.movements.map((movement) => movement.ownership)).toEqual([
      null,
      BY_NAME,
      DOUBTFUL_OWN,
    ])

    // A missing key is not «not own money»: it is the contract drifting.
    expect(() => parseMovementPage(pageOf(withOwnership(1)))).toThrow(ValidationError)
    expect(() => parseMovementPage(pageOf(withOwnership(1)))).toThrow(
      'GET /api/movements: movements[0].ownership',
    )
    expect(() =>
      parseMovementPage(pageOf(withOwnership(1, { ...DOUBTFUL_OWN, status: 'maybe' }))),
    ).toThrow('movements[0].ownership.status')
    expect(() =>
      parseMovementPage(pageOf(withOwnership(1, { ...DOUBTFUL_OWN, ownAccountId: '4' }))),
    ).toThrow('movements[0].ownership.ownAccountId')
    expect(() => parseMovementPage(pageOf(withOwnership(1, 'own')))).toThrow(ValidationError)

    // A PATCH answer never carries it, and is read without error and without the key.
    const updated = parseUpdatedMovement(rawMovement(7))
    expect(updated.id).toBe(7)
    expect('ownership' in updated).toBe(false)
    const bulk = parseBulkResult({ updated: 1, movements: [rawMovement(8)] })
    expect('ownership' in (bulk.movements[0] ?? {})).toBe(false)
  })

  it('asks only the doubtful movements when the ownership filter is set', () => {
    expect(buildMovementsQuery({ ownership: 'doubtful', page: 1, pageSize: 200 })).toBe(
      'ownership=doubtful&page=1&pageSize=200',
    )
    const plain = buildMovementsQuery({ from: '2026-07-01', to: '2026-07-31', page: 1 })
    expect(plain).not.toContain('ownership')
  })
})

// Roadmap, loose end 55: the contract's `investmentPurchase` (backend feature 71).
describe('investmentPurchase: the purchases of MyInvestor (cabo 55)', () => {
  const withPurchase = (purchase?: unknown): Record<string, unknown> => {
    const raw = rawMovement(1, null)
    if (purchase === undefined) delete raw.investmentPurchase
    else raw.investmentPurchase = purchase
    return raw
  }

  it('reads it in every movement of the list and rejects a missing or broken one', () => {
    const page = parseMovementPage(
      pageOf(withPurchase(null), withPurchase({ certain: true }), withPurchase({ certain: false })),
    )
    expect(page.movements.map((movement) => movement.investmentPurchase)).toEqual([
      null,
      { certain: true },
      { certain: false },
    ])

    expect(() => parseMovementPage(pageOf(withPurchase()))).toThrow(
      'GET /api/movements: movements[0].investmentPurchase',
    )
    expect(() => parseMovementPage(pageOf(withPurchase({ certain: 'yes' })))).toThrow(
      'movements[0].investmentPurchase.certain',
    )
  })

  it('is not asked of the answers that do not carry it', () => {
    expect('investmentPurchase' in parseUpdatedMovement(rawMovement(7))).toBe(false)
    const bulk = parseBulkResult({ updated: 1, movements: [rawMovement(8)] })
    expect('investmentPurchase' in (bulk.movements[0] ?? {})).toBe(false)
  })
})
