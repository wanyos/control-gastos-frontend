// What the screen of what needs your attention says (feature 43, design §4), and what
// the import report says about it: pure functions and constants, so the components only
// paint. Nothing here comes from `import` or `transfers`: a sentence two features need is
// written again rather than imported against the direction of the dependency.

import { accountLabel } from '@/shared/accounts'
import { bankLabel } from '@/shared/banks'
import { checkLabel } from '@/shared/balance-checks'
import { depositLine } from '@/shared/deposits'
import { formatDate, formatMoney } from '@/shared/money'
import type { Movement } from '@/shared/movements'
import { ownershipLine } from '@/shared/ownership'

import type {
  AmbiguousGroupMovement,
  LookedAtEntry,
  LookedAtKind,
  LookedAtLists,
  LookedAtMark,
  MissingDataPeriod,
  NeedsAttentionEntry,
  NeedsAttentionKind,
  NeedsAttentionLists,
  PendingMismatch,
  ReviewableFile,
} from './types'

// ─── §4.1 Sentences ─────────────────────────────────────────────────────────

export const TITLE = 'Needs attention'
export const LOADING = 'Loading…'
export const LOAD_FAILED = "Couldn't load what needs your attention."
export const TRY_AGAIN = 'Try again'
export const NOTHING_PENDING = 'Nothing needs your attention.'

export const NOTHING_TO_LOOK_AT = 'Nothing to look at.'
export const NOT_CHECKED = "Couldn't check what needs your attention."
export const SEE_EVERYTHING = 'See everything that needs attention'

const things = (count: number): string => (count === 1 ? 'thing' : 'things')

/** The screen: `14 things to look at`, `1 thing to look at`. */
export function totalLine(total: number): string {
  return `${total} ${things(total)} to look at`
}

/** The import report: what came new and what is pending in total (R1). */
export function reportCountLine(newCount: number, pendingTotal: number): string {
  if (newCount > 0) {
    return `${newCount} new ${things(newCount)} to look at · ${pendingTotal} pending in total`
  }
  if (pendingTotal > 0) {
    return `Nothing new to look at · ${pendingTotal} still pending from before`
  }
  return NOTHING_TO_LOOK_AT
}

/** `and 1 more`, `and 12 more`; null when nothing is hidden. */
export function moreLine(hidden: number): string | null {
  return hidden > 0 ? `and ${hidden} more` : null
}

// ─── §4.2 Groups ────────────────────────────────────────────────────────────

/** Those that can be resolved first, then those that cannot. */
export const GROUP_ORDER: readonly { kind: NeedsAttentionKind; title: string }[] = [
  { kind: 'ownershipDoubtful', title: 'Doubtful: between your accounts?' },
  { kind: 'ambiguousTransfers', title: 'Transfers to match' },
  { kind: 'balanceMismatches', title: 'Balance mismatches' },
  { kind: 'unparsedRows', title: 'Unread lines' },
  { kind: 'doubtfulDeposits', title: 'Doubtful deposit movements' },
  { kind: 'uncertainPurchases', title: 'Uncertain MyInvestor purchases' },
  { kind: 'gaps', title: 'Missing data' },
]

export interface NeedsAttentionGroup {
  kind: NeedsAttentionKind
  title: string
  /** The whole list, also when only part of it is shown. */
  count: number
  entries: NeedsAttentionEntry[]
  more: string | null
}

function entriesOf(lists: NeedsAttentionLists, kind: NeedsAttentionKind): NeedsAttentionEntry[] {
  switch (kind) {
    case 'ownershipDoubtful':
      return lists.ownershipDoubtful.map((item) => ({ kind, item }))
    case 'uncertainPurchases':
      return lists.uncertainPurchases.map((item) => ({ kind, item }))
    case 'doubtfulDeposits':
      return lists.doubtfulDeposits.map((item) => ({ kind, item }))
    case 'balanceMismatches':
      return lists.balanceMismatches.map((item) => ({ kind, item }))
    case 'unparsedRows':
      return lists.unparsedRows.map((item) => ({ kind, item }))
    case 'ambiguousTransfers':
      return lists.ambiguousTransfers.map((item) => ({ kind, item }))
    case 'gaps':
      return lists.gaps.map((item) => ({ kind, item }))
  }
}

/** One group per type with something, in `GROUP_ORDER`; at most `limit` entries each. */
export function groupsOf(
  lists: NeedsAttentionLists,
  limit: number | null = null,
): NeedsAttentionGroup[] {
  return GROUP_ORDER.flatMap(({ kind, title }) => {
    const all = entriesOf(lists, kind)
    if (all.length === 0) return []
    const entries = limit === null ? all : all.slice(0, limit)
    return [
      { kind, title, count: all.length, entries, more: moreLine(all.length - entries.length) },
    ]
  })
}

/** Stable key of an entry: `kind:id` when it has an id, its contents otherwise. */
export function entryKey(entry: NeedsAttentionEntry): string {
  switch (entry.kind) {
    case 'ambiguousTransfers':
      return `${entry.kind}:${entry.item.movements.map((movement) => movement.id).join('-')}`
    case 'gaps': {
      const owner =
        entry.item.accountId !== null ? `a${entry.item.accountId}` : `p${entry.item.productId}`
      return `${entry.kind}:${owner}:${entry.item.from}`
    }
    default:
      return markKey(entry.kind, entry.item.id)
  }
}

/** The key the store keeps for a mark in flight or a failed one. */
export function markKey(kind: NeedsAttentionKind, id: number): string {
  return `${kind}:${id}`
}

// ─── §4.3 What each entry says ──────────────────────────────────────────────

export const CANNOT_RESOLVE = "Can't be resolved from the app yet."
export const OPEN_TRANSFERS = 'Open Transfers'
export const SEE_IN_MOVEMENTS = 'See it in Movements'
export const MARK_REVIEWED = 'Mark as reviewed'
export const MARK_FAILED = "Couldn't mark it as reviewed."

/** The kinds that cannot be resolved from the app today (R13). */
export const UNRESOLVABLE: ReadonlySet<NeedsAttentionKind> = new Set<NeedsAttentionKind>([
  'uncertainPurchases',
  'doubtfulDeposits',
  'gaps',
])

/** `18 Nov 2026 · Bankinter ···0236` */
export function movementWhere(movement: Movement): string {
  return `${formatDate(movement.bookingDate)} · ${accountLabel(movement.account)}`
}

/** The API always sends a positive amount; the sign comes from `type`. */
export function signedAmount(movement: Movement): string {
  return formatMoney(movement.type === 'expense' ? `-${movement.amount}` : movement.amount)
}

/** The extra line of a movement: why it is doubtful, for the two kinds that say it. */
export function movementNote(kind: NeedsAttentionKind, movement: Movement): string | null {
  if (kind === 'ownershipDoubtful') return ownershipLine(movement)
  if (kind === 'doubtfulDeposits') return depositLine(movement)
  return null
}

/** `expense` → Out, `income` → In; any other type is shown as it comes. */
export function directionLabel(type: string): string {
  if (type === 'expense') return 'Out'
  if (type === 'income') return 'In'
  return type
}

/** One movement of a group of transfers to match, in one line. */
export function ambiguousLine(movement: AmbiguousGroupMovement): string {
  return [
    formatDate(movement.bookingDate),
    accountLabel({ bank: movement.accountBank, iban: movement.accountIban }),
    directionLabel(movement.type),
    movement.description,
  ].join(' · ')
}

/** `Bankinter ···0236 · 4 Nov 2026` */
export function mismatchWhere(mismatch: PendingMismatch): string {
  const where = accountLabel({ bank: mismatch.accountBank, iban: mismatch.accountIban })
  return `${where} · ${formatDate(mismatch.date)}`
}

export function mismatchCheck(mismatch: PendingMismatch): string {
  return checkLabel(mismatch.check).name
}

export function differenceLine(mismatch: PendingMismatch): string {
  return `Difference ${formatMoney(mismatch.difference)}`
}

/** `Bankinter · 2026 · movs.xlsx` */
export function fileLine(file: ReviewableFile): string {
  return `${bankLabel(file.bank)} · ${file.year} · ${file.name}`
}

export function lineNumber(row: number): string {
  return `Line ${row}`
}

/** `MyInvestor · Fondo X` */
export function gapName(gap: MissingDataPeriod): string {
  return `${bankLabel(gap.bank)} · ${gap.name}`
}

/** `Missing 1 Feb 2026 – 31 Mar 2026` */
export function gapRange(gap: MissingDataPeriod): string {
  return `Missing ${formatDate(gap.from)} – ${formatDate(gap.to)}`
}

/** The month `Movements` opens on for a doubtful deposit movement (R14). */
export function movementsMonth(movement: Movement): string {
  return movement.bookingDate.slice(0, 7)
}

/** Where `See it in Movements` goes: the statement, in the month of the movement. */
export function movementsLink(movement: Movement): {
  name: 'movements'
  query: { month: string }
} {
  return { name: 'movements', query: { month: movementsMonth(movement) } }
}

export const TRANSFERS_LINK = { name: 'transfers' } as const

// ─── What was looked at (feature 44, design §4.1) ───────────────────────────

export const MARK_LOOKED_AT = 'Mark as looked at'
export const NOTE_LABEL = 'Note (optional)'
/** The backend's cap for a note: more would be a 400. */
export const NOTE_MAX = 500
export const SAVE = 'Save'
export const CANCEL = 'Cancel'
export const LOOKED_AT_TITLE = 'Already looked at'
export const REMOVE_MARK = 'Remove mark'
export const LOOK_FAILED = "Couldn't save it as looked at."
export const REMOVE_FAILED = "Couldn't remove the mark."
export const LIST_CHANGED = 'The list had changed, so it has been read again.'

/**
 * The kinds that can be marked as looked at. Today the same three as `UNRESOLVABLE`, but
 * it says something else: what the backend lets you mark.
 */
export const LOOKABLE: ReadonlySet<NeedsAttentionKind> = new Set<NeedsAttentionKind>([
  'uncertainPurchases',
  'doubtfulDeposits',
  'gaps',
])

const pad = (value: number): string => String(value).padStart(2, '0')

/** `Looked at on 21 Nov 2026`: the day of the mark in the calendar of the browser. */
export function lookedAtDay(at: string): string {
  const when = new Date(at)
  const day = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`
  return `Looked at on ${formatDate(day)}`
}

export interface LookedAtGroup {
  kind: LookedAtKind
  title: string
  entries: LookedAtEntry[]
}

function lookedAtEntriesOf(lists: LookedAtLists, kind: LookedAtKind): LookedAtEntry[] {
  switch (kind) {
    case 'uncertainPurchases':
      return lists.uncertainPurchases.map(({ item, mark }) => ({ kind, item, mark }))
    case 'doubtfulDeposits':
      return lists.doubtfulDeposits.map(({ item, mark }) => ({ kind, item, mark }))
    case 'gaps':
      return lists.gaps.map(({ item, mark }) => ({ kind, item, mark }))
  }
}

const isLookable = (kind: NeedsAttentionKind): kind is LookedAtKind => LOOKABLE.has(kind)

/** The groups of what was looked at: the order and titles of `GROUP_ORDER`, none empty. */
export function lookedAtGroupsOf(lists: LookedAtLists): LookedAtGroup[] {
  return GROUP_ORDER.flatMap(({ kind, title }) => {
    if (!isLookable(kind)) return []
    const entries = lookedAtEntriesOf(lists, kind)
    return entries.length === 0 ? [] : [{ kind, title, entries }]
  })
}

/** The key the store keeps for a removal in flight or a failed one. */
export function lookedAtKey(mark: Pick<LookedAtMark, 'id'>): string {
  return `lookedAt:${mark.id}`
}
