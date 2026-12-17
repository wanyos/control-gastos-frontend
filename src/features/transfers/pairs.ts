// Everything pure of the transfers screen (feature 24): the one signal, the check
// before linking, and every sentence the screen says. The sentences are written here,
// in English, and the backend's own `message` never reaches any of them.

import { API_NETWORK, ApiError } from '@/shared/errors'
import type { AppError } from '@/shared/errors'

import type { Movement } from '@/shared/movements'
import { PURCHASE_LABEL, isInvestmentPurchase } from '@/shared/purchases'

import type { AmbiguousGroup, Gesture, LinkChoice, TransferPair } from './types'

export const BIZUM_LABEL = 'Bizum'
export const BIZUM_SENTENCE =
  'A Bizum usually comes from another person, not from one of your accounts.'

export const UNLINK_TITLE = 'Unlink this pair?'
export const UNLINK_MEMORY = "The next import won't pair these two again."

export const RELINKED_NOTICE = 'Pair linked again.'
export const LINKED_NOTICE =
  'Linked as a transfer. These two movements no longer count in your totals.'
export const LINK_UNDONE_NOTICE = 'Link undone.'

export const SAME_ACCOUNT_SENTENCE =
  'Both movements are in the same account. Pick one from another account.'

export const NO_DOUBTFUL_SENTENCE =
  "No doubtful transfers. When an import finds money that looks like a transfer between your accounts but can't tell which movements go together, the group shows up here."
export const NO_PAIRS_SENTENCE = 'No linked transfers yet.'

export const PAIRS_LOAD_ERROR = "Couldn't load the linked pairs."
export const DOUBTFUL_LOAD_ERROR = "Couldn't load the doubtful transfers."

// ─── Doubtful movements of own money (feature 35) ─────────────────────────

export const OWNERSHIP_HEADING = 'Doubtful: between your accounts?'
export const OWNERSHIP_INTRO =
  'Each one only names the bank of one of your accounts. It counts in your totals until you answer, unless it is a deposit movement or a MyInvestor purchase.'
export const NO_DOUBTFUL_OWNERSHIP_SENTENCE =
  'No doubtful movements. When a movement only names the bank of one of your accounts, it shows up here so you can say whether it is yours.'
export const OWNERSHIP_LOADING = 'Loading the doubtful movements…'
export const OWNERSHIP_LOAD_ERROR = "Couldn't load the doubtful movements."
export const ANSWER_UNDONE_NOTICE = 'Answer undone.'

/**
 * What the notice says after an answer. Only a movement that counted until now is said to
 * stop counting, or to count: a purchase never does, and a deposit movement goes by its
 * own rule, whatever the answer (contract; roadmap, loose end 55).
 */
export function answeredNotice(
  movement: Movement | undefined,
  decision: 'mine' | 'not_mine',
): string {
  const marked = decision === 'mine' ? 'Marked as yours.' : 'Marked as not yours.'
  if (!movement || movement.deposit != null || movement.type === 'neutral') return marked
  if (isInvestmentPurchase(movement)) {
    return decision === 'mine'
      ? `${marked} It does not count in your totals.`
      : `${marked} It does not count in your totals: it is a ${PURCHASE_LABEL}.`
  }
  return decision === 'mine'
    ? `${marked} It no longer counts in your totals.`
    : `${marked} It counts in your totals.`
}

/**
 * Why a movement is doubtful: which text matched, and of which of your accounts. A
 * purchase says it is one, because then it does not count while it waits.
 */
export function ownershipReason(movement: Movement): string {
  const reason = matchedReason(movement)
  return isInvestmentPurchase(movement) ? `${reason} · ${PURCHASE_LABEL}` : reason
}

function matchedReason(movement: Movement): string {
  const matched = movement.ownership?.matchedText ?? null
  const account = movement.ownership?.ownAccountName ?? null
  if (matched === null) return 'Names the bank of one of your accounts'
  if (account === null) return `Names "${matched}", the bank of one of your accounts`
  return `Names "${matched}", the bank of your account "${account}"`
}

/** The English sentence of a failed answer or of its Undo (design §5). */
export function ownershipWriteError(error: AppError): string {
  if (error instanceof ApiError) {
    if (error.code === API_NETWORK)
      return "Couldn't reach the server. Reloading, to be sure of what was written."
    if (error.status === 400) return 'Nothing changed. The server rejected that answer.'
    if (error.status === 404) return 'That movement no longer exists. Nothing changed. Reloading.'
  }
  return 'Something went wrong. Reloading to show what really happened.'
}

const BIZUM = /bizum/i

/**
 * States a fact, not a verdict: one of the two legs is a Bizum. Nothing else is
 * looked at — no route, no dates, no amount, no list of names (design §6).
 */
export function mentionsBizum(pair: TransferPair): boolean {
  return BIZUM.test(pair.expense.description) || BIZUM.test(pair.income.description)
}

/** The key of a group that has no id of its own: its movement ids, sorted. */
export function groupKey(ids: readonly number[]): string {
  return [...ids].sort((a, b) => a - b).join('-')
}

export type LinkProblem = 'incomplete' | 'same-account'

/**
 * Why this choice cannot be linked, or null when it can. Type and amount are not
 * checked: one column per type and one amount per group already guarantee them.
 */
export function linkProblem(
  group: AmbiguousGroup,
  choice: LinkChoice | undefined,
): LinkProblem | null {
  const out = group.out.find((one) => one.id === choice?.outId)
  const into = group.in.find((one) => one.id === choice?.inId)
  if (!out || !into) return 'incomplete'
  if (out.accountId === into.accountId) return 'same-account'
  return null
}

/**
 * What the notice says once a pair is unlinked. It reads the same marks as the dialog
 * (`unlinkConsequence`), so the two can never contradict each other (R6). `may`, because
 * `GET /api/transfers` does not say whether a leg is money of yours, a purchase or a
 * deposit movement, which do not count without the pair either (roadmap, loose end 59).
 */
export function unlinkedNotice(pair: TransferPair): string {
  const marked = [pair.expense, pair.income].filter((leg) => leg.excludedFromTotals).length
  if (marked === 2) {
    return 'Pair unlinked. Neither counts in your totals: you marked both as not counted.'
  }
  if (marked === 1) {
    return 'Pair unlinked. One movement may count in your totals again; the other stays out because you marked it as not counted.'
  }
  return 'Pair unlinked. Its two movements may count in your totals again.'
}

/**
 * What unlinking does to the totals: a leg marked as not counted stays out (contract);
 * about the other one nothing is promised, as in `unlinkedNotice`.
 */
export function unlinkConsequence(pair: TransferPair): string {
  const outMarked = pair.expense.excludedFromTotals
  const inMarked = pair.income.excludedFromTotals
  if (outMarked && inMarked) {
    return 'Neither will count in your totals: you marked both as not counted.'
  }
  if (outMarked) {
    return 'The money in leg may count in your totals again. The money out leg stays out because you marked it as not counted.'
  }
  if (inMarked) {
    return 'The money out leg may count in your totals again. The money in leg stays out because you marked it as not counted.'
  }
  return 'Both movements may count in your totals again.'
}

/** The English sentence of a failed write; `gesture` only tells a DELETE from a POST. */
export function transferWriteError(error: AppError, gesture: Gesture): string {
  if (gesture === 'ownership' || gesture === 'undo-ownership') return ownershipWriteError(error)
  if (error instanceof ApiError) {
    if (error.code === API_NETWORK)
      return "Couldn't reach the server. Reloading, to be sure of what was written."
    const deleting = gesture === 'unlink' || gesture === 'undo-link'
    if (error.status === 400) return 'Nothing changed. The server rejected that pair.'
    if (error.status === 404) {
      return deleting
        ? 'That pair was already unlinked. Reloading.'
        : 'One of those movements no longer exists. Nothing changed. Reloading.'
    }
    if (error.status === 409 && !deleting) {
      return 'One of those movements is already in a pair. Nothing changed. Reloading.'
    }
  }
  return 'Something went wrong. Reloading to show what really happened.'
}
