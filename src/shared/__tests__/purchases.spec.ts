import { describe, it, expect } from 'vitest'

import type { Movement, MovementDeposit, MovementPurchase } from '@/shared/movements'
import { isBetweenOwnAccounts, isDoubtfulOwnership, ownershipLine } from '@/shared/ownership'
import { isInvestmentPurchase, withKnownPurchase } from '@/shared/purchases'

// Invented, shaped like the contract (`GET /api/movements`, `investmentPurchase`).
const movement = (fields: Partial<Movement> = {}): Movement => ({
  id: 80,
  type: 'expense',
  bookingDate: '2026-11-20',
  valueDate: '2026-11-20',
  amount: '118.65',
  description: 'ETC INVENTADO METAL @ 3',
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
  createdAt: '2026-11-21T08:00:00.000Z',
  updatedAt: '2026-11-21T08:00:00.000Z',
  ...fields,
})

const CERTAIN: MovementPurchase = { certain: true }
const OPENING: MovementDeposit = {
  kind: 'opening',
  principal: '118.65',
  countedAmount: '0.00',
  ambiguous: false,
  reason: null,
  candidateMovementIds: [],
}
const owned = (status: 'own' | 'doubtful', matchedText: string | null = 'Banco Ficticio') => ({
  status,
  ownAccountId: null,
  ownAccountName: null,
  matchedText,
})

describe('purchases: the investment purchases of MyInvestor (cabo 55)', () => {
  it('is a purchase, certain or not, unless the deposit rule goes first', () => {
    expect(isInvestmentPurchase(movement({ investmentPurchase: CERTAIN }))).toBe(true)
    expect(isInvestmentPurchase(movement({ investmentPurchase: { certain: false } }))).toBe(true)
    expect(isInvestmentPurchase(movement({ investmentPurchase: null }))).toBe(false)
    expect(isInvestmentPurchase(movement())).toBe(false)
    expect(isInvestmentPurchase(movement({ investmentPurchase: CERTAIN, deposit: OPENING }))).toBe(
      false,
    )
  })

  it('goes before the ownership: whatever the answer, it does not count', () => {
    const own = movement({ investmentPurchase: CERTAIN, ownership: owned('own') })
    const doubtful = movement({ investmentPurchase: CERTAIN, ownership: owned('doubtful') })

    expect(isBetweenOwnAccounts(own)).toBe(false)
    expect(ownershipLine(own)).toBeNull()
    expect(isDoubtfulOwnership(doubtful)).toBe(false)
    expect(ownershipLine(doubtful)).toBe(
      'Doubtful · names Banco Ficticio · not counted: MyInvestor purchase',
    )
    expect(ownershipLine({ ...doubtful, ownership: owned('doubtful', null) })).toBe(
      'Doubtful · not counted: MyInvestor purchase',
    )
    // The deposit rule goes before both.
    expect(ownershipLine({ ...doubtful, deposit: OPENING })).toBeNull()
  })

  it('keeps what a PATCH answer does not carry', () => {
    expect(withKnownPurchase(movement(), CERTAIN).investmentPurchase).toEqual(CERTAIN)
    expect('investmentPurchase' in withKnownPurchase(movement(), undefined)).toBe(false)
    // An answer that does carry it wins.
    const said = movement({ investmentPurchase: null })
    expect(withKnownPurchase(said, CERTAIN).investmentPurchase).toBeNull()
  })
})
