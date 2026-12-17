// The investment purchases of MyInvestor, next to `deposits.ts` and `ownership.ts`, which
// it follows: pure functions over the backend's `investmentPurchase` field (contract,
// `GET /api/movements`); nothing is computed here. The order of the rules is the
// contract's: a deposit movement goes by its own, then this one, then `ownership`.

import type { Movement, MovementPurchase } from '@/shared/movements'

export const PURCHASE_LABEL = 'MyInvestor purchase'
/** `figures` names the ones on screen: `this month's figures`, or `these figures`. */
export const purchaseHint = (figures: string): string =>
  `MyInvestor purchase: not counted in ${figures}`

/** A purchase, certain or not: it never counts, and the checkbox hides it. */
export function isInvestmentPurchase(m: Movement): boolean {
  return m.deposit == null && m.investmentPurchase != null
}

/**
 * The movement a PATCH answered with, carrying the `investmentPurchase` of the last read:
 * the PATCH answers never bring it. An answer that does bring it wins.
 */
export function withKnownPurchase(
  updated: Movement,
  known: MovementPurchase | null | undefined,
): Movement {
  if (updated.investmentPurchase !== undefined || known === undefined) return updated
  return { ...updated, investmentPurchase: known }
}
