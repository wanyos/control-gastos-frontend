// How money between your own accounts is painted in `Movements` (feature 35). It lives
// in `shared/` next to `deposits.ts`, which it follows: pure functions over the backend's
// `ownership` field (contract, `GET /api/movements`); nothing is computed here. A deposit
// movement paints nothing of it: it counts what its own rule says (contract). Nor does an
// investment purchase count, whatever its `ownership`.

import type { Movement, MovementOwnership } from '@/shared/movements'
import { PURCHASE_LABEL, isInvestmentPurchase } from '@/shared/purchases'

export const BETWEEN_OWN_ACCOUNTS_LABEL = 'Between your accounts'
/** `figures` names the ones on screen: `this month's figures`, or `these figures`. */
export const ownMoneyHint = (figures: string): string =>
  `Money between your accounts: not counted in ${figures}`
const DOUBTFUL_TAIL = 'counts until you answer in Transfers'
const PURCHASE_TAIL = `not counted: ${PURCHASE_LABEL}`

/** A rule that goes before this one decides what the movement counts (contract). */
const hasOwnRule = (m: Movement): boolean => m.deposit != null || isInvestmentPurchase(m)

/** `own` or `mine`, with no rule of its own: it does not count, and the checkbox hides it. */
export function isBetweenOwnAccounts(m: Movement): boolean {
  const status = m.ownership?.status
  return !hasOwnRule(m) && (status === 'own' || status === 'mine')
}

/** `doubtful`, with no rule of its own: it still counts until the human answers. */
export function isDoubtfulOwnership(m: Movement): boolean {
  return !hasOwnRule(m) && m.ownership?.status === 'doubtful'
}

/** The text next to the account, or null when there is nothing to say. */
export function ownershipLine(m: Movement): string | null {
  if (isBetweenOwnAccounts(m)) return BETWEEN_OWN_ACCOUNTS_LABEL
  const isDoubtfulPurchase = isInvestmentPurchase(m) && m.ownership?.status === 'doubtful'
  if (!isDoubtfulOwnership(m) && !isDoubtfulPurchase) return null
  const tail = isDoubtfulPurchase ? PURCHASE_TAIL : DOUBTFUL_TAIL
  const matched = m.ownership?.matchedText ?? null
  return matched === null ? `Doubtful · ${tail}` : `Doubtful · names ${matched} · ${tail}`
}

/**
 * The movement a PATCH answered with, carrying the `ownership` of the last read: the
 * PATCH answers never bring it. An answer that does bring it wins.
 */
export function withKnownOwnership(
  updated: Movement,
  known: MovementOwnership | null | undefined,
): Movement {
  if (updated.ownership !== undefined || known === undefined) return updated
  return { ...updated, ownership: known }
}
