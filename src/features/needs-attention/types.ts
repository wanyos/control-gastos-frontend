// What needs your attention (feature 43), as the frontend reads it from
// `GET /api/needs-attention` (contract, backend feature 72). Own types: nothing is
// imported from `import` or `transfers` (architecture.md, one-way dependencies).

import type { DateOnly, DecimalString, Movement } from '@/shared/movements'

/** The file a stored warning came from, as the contract names it. */
export interface ReviewableFile {
  bank: string
  year: string
  name: string
}

/** One pending balance mismatch (`balanceMismatches[]` of the contract). */
export interface PendingMismatch {
  id: number
  file: ReviewableFile
  accountId: number
  accountAlias: string
  accountBank: string
  accountIban: string
  date: DateOnly
  computed: DecimalString
  fromFile: DecimalString
  difference: DecimalString
  /** Open text, as in the import report. */
  check: string
}

/** One pending line the parser could not read (`unparsedRows[]` of the contract). */
export interface PendingUnreadLine {
  id: number
  file: ReviewableFile
  row: number
  /** In Spanish, as the backend writes it. */
  reason: string
}

/** One movement of a group of transfers to match (the shape of `GET /api/transfers/ambiguous`). */
export interface AmbiguousGroupMovement {
  id: number
  accountId: number
  accountAlias: string
  accountBank: string
  accountIban: string
  /** Open text, as in the import report. */
  type: string
  bookingDate: DateOnly
  description: string
}

export interface AmbiguousGroup {
  amount: DecimalString
  movements: AmbiguousGroupMovement[]
}

/** A stretch of days with no data of an account or a product (`gaps[]`). */
export interface MissingDataPeriod {
  /** Exactly one of the two ids is null. */
  accountId: number | null
  productId: number | null
  bank: string
  name: string
  from: DateOnly
  to: DateOnly
}

/** The seven lists, as the screen and the import report both read them. */
export interface NeedsAttentionLists {
  ownershipDoubtful: Movement[]
  uncertainPurchases: Movement[]
  doubtfulDeposits: Movement[]
  balanceMismatches: PendingMismatch[]
  unparsedRows: PendingUnreadLine[]
  ambiguousTransfers: AmbiguousGroup[]
  gaps: MissingDataPeriod[]
}

/** The three kinds that can be marked as looked at (feature 44). */
export type LookedAtKind = 'uncertainPurchases' | 'doubtfulDeposits' | 'gaps'

/** The mark of an element looked at (`check` of the contract). */
export interface LookedAtMark {
  /** The id `DELETE` takes to remove the mark. */
  id: number
  note: string | null
  /** `checkedAt`, ISO as it comes. */
  at: string
}

/** What is detected and marked as looked at, apart from what is pending (`checked`). */
export interface LookedAtLists {
  uncertainPurchases: { item: Movement; mark: LookedAtMark }[]
  doubtfulDeposits: { item: Movement; mark: LookedAtMark }[]
  gaps: { item: MissingDataPeriod; mark: LookedAtMark }[]
}

export interface NeedsAttention {
  lists: NeedsAttentionLists
  /** The sum of the lengths of the seven lists (checked when read). */
  total: number
  /** The `checked` block: what was looked at, which `total` does not count. */
  lookedAt: { lists: LookedAtLists; total: number }
}

export type NeedsAttentionKind = keyof NeedsAttentionLists

/** The two kinds that can be marked as reviewed from the screen (R11). */
export type ReviewableKind = 'balanceMismatches' | 'unparsedRows'

/** One element of one list, with the list it belongs to. */
export type NeedsAttentionEntry = {
  [K in NeedsAttentionKind]: { kind: K; item: NeedsAttentionLists[K][number] }
}[NeedsAttentionKind]

/** One pending element of the three kinds that can be marked as looked at. */
export type PendingLookable = Extract<NeedsAttentionEntry, { kind: LookedAtKind }>

/** One element of what was looked at, with its list. */
export type LookedAtEntry = {
  [K in LookedAtKind]: { kind: K; item: LookedAtLists[K][number]['item']; mark: LookedAtMark }
}[LookedAtKind]
