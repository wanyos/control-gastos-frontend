// Everything pure about narrowing a month (feature 20): the four filters, what they
// turn into for the API, what they turn into in the URL, how they are read back from
// a hand-written URL, and the sentences that name them. No state and no HTTP.
//
// The month lives here too, because the query of this screen is «this month AND these
// filters» in one request: `monthQuery` moved from `months.ts`, which knows nothing
// about filters. The guards of `q` and the readers of the querystring come from
// `@/shared/movement-filters`, shared with the review queue letter by letter (C3).

import type { LocationQuery, LocationQueryRaw } from 'vue-router'

import {
  SEARCH_MAX,
  firstQueryValue,
  positiveIntegerQuery,
  searchTerm,
} from '@/shared/movement-filters'

import { STATEMENT_PAGE_SIZE, formatMonthLabel, monthFromRouteQuery, monthRange } from './months'
import type { MonthKey } from './months'
import type { MovementQuery } from './types'

/**
 * The noise switch (feature 23): marked movements and paired transfer legs off the
 * list. It is NOT one of the four filters of the bar — `Clear filters` does not touch
 * it and `hasActiveFilters` does not look at it (C5) — so it travels apart, like the
 * month does.
 */
export type HideNoise = boolean

/**
 * The controls of the bar, and nothing else: no type (the sign of the amount already
 * says it), no status (the statement shows pending and confirmed alike) and no date range
 * (the month rules) — decisions.md 🔴 1. Since feature 47, `allMonths` is the checkbox
 * next to the search: it only means something with a `q` that travels, so everyone reads
 * it through `searchesAllMonths`.
 */
export interface StatementFilters {
  accountId: number | null
  categoryId: number | null
  uncategorized: boolean
  q: string
  allMonths: boolean
}

/** Entering the statement shows the whole month: `uncategorized` starts off (🔴 5). */
export const EMPTY_FILTERS: StatementFilters = {
  accountId: null,
  categoryId: null,
  uncategorized: false,
  q: '',
  allMonths: false,
}

/**
 * True when the search looks at every month (feature 47). Never without a valid text: the
 * whole history is not a list this screen shows.
 */
export function searchesAllMonths(filters: StatementFilters): boolean {
  return filters.allMonths && searchTerm(filters.q).value !== undefined
}

/** True when something narrows the month. A `q` too short to travel does not count. */
export function hasActiveFilters(filters: StatementFilters): boolean {
  return (
    filters.accountId !== null ||
    filters.categoryId !== null ||
    filters.uncategorized ||
    searchTerm(filters.q).value !== undefined
  )
}

/**
 * The exact query this screen asks for: the whole month AND the active filters, in one
 * request, so `totals` and `pagination.total` come back computed over what is on
 * screen (R1, R4). No `status`, so pending and confirmed both come back.
 * `uncategorized` wins over `categoryId`: sending both is a 400 (R9). Searching in all
 * months, the same query without `from` nor `to` (feature 47).
 */
export function monthQuery(
  month: MonthKey,
  filters: StatementFilters = EMPTY_FILTERS,
  page = 1,
  hideNoise: HideNoise = false,
): MovementQuery {
  const range = searchesAllMonths(filters) ? {} : monthRange(month)
  const query: MovementQuery = { ...range, page, pageSize: STATEMENT_PAGE_SIZE }

  // One switch, one parameter, in the same request as the filters. Until 2026-11-06 it
  // sent `excluded=none&transfer=none`, which also hid a marked or paired deposit
  // maturity that still adds its interest; `hideNotCounted=true` (backend feature 68)
  // keeps it in the list and in `totals`.
  if (hideNoise) query.hideNotCounted = true

  if (filters.accountId !== null) query.accountId = filters.accountId
  if (filters.uncategorized) {
    query.uncategorized = true
  } else if (filters.categoryId !== null) {
    query.categoryId = filters.categoryId
  }
  // Sent as typed: the backend already compares without case and without accents.
  const { value } = searchTerm(filters.q)
  if (value !== undefined) query.q = value

  return query
}

/**
 * The same month and the same filters WITHOUT hiding anything, asking for a single
 * row: only `pagination.total` is read from the answer, and the difference with the
 * one on screen is how many movements the switch is holding back (R7, design §4).
 */
export function hiddenCountQuery(month: MonthKey, filters: StatementFilters): MovementQuery {
  return { ...monthQuery(month, filters, 1, false), pageSize: 1 }
}

/**
 * What travels to the URL: the month of the F19 untouched, plus the same keys the
 * review queue already uses, so two URLs of the same app read alike (R8). No page
 * key: the statement does not paginate, it has `Load more`. The switch writes
 * `hide=true` with the shape `uncategorized=true` already has, and nothing when it is
 * off: an URL with no `hide` shows the whole month (R1, R4). `all=true` has that same
 * shape, and the month stays next to it: it is the one to go back to (feature 47).
 */
export function toRouteQuery(
  month: MonthKey,
  filters: StatementFilters,
  hideNoise: HideNoise = false,
): LocationQueryRaw {
  const query: LocationQueryRaw = { month }

  if (hideNoise) query.hide = 'true'

  if (filters.accountId !== null) query.account = String(filters.accountId)
  if (filters.uncategorized) {
    query.uncategorized = 'true'
  } else if (filters.categoryId !== null) {
    query.category = String(filters.categoryId)
  }
  if (filters.q.trim() !== '') query.q = filters.q.trim()
  if (searchesAllMonths(filters)) query.all = 'true'

  return query
}

/**
 * Reads back what `toRouteQuery` wrote. Tolerant on purpose, and it is the barrier
 * that keeps the forbidden combination from ever being requested: with
 * `uncategorized=true` in the URL the category is dropped, whichever came first in
 * the text, so the 400 of the contract is never seen (R10).
 */
export function fromRouteQuery(
  query: LocationQuery,
  now?: Date,
): { month: MonthKey; filters: StatementFilters; hideNoise: HideNoise } {
  const uncategorized = firstQueryValue(query.uncategorized) === 'true'
  const category = positiveIntegerQuery(query.category)
  const raw = firstQueryValue(query.q) ?? ''
  const q = raw.length > SEARCH_MAX ? '' : raw

  return {
    month: monthFromRouteQuery(query, now),
    // Only the literal `true` switches it on: `hide=1` and `hide=yes` show the whole
    // month, like any other rubbish in the address (R5).
    hideNoise: firstQueryValue(query.hide) === 'true',
    filters: {
      accountId: positiveIntegerQuery(query.account) ?? null,
      categoryId: uncategorized ? null : (category ?? null),
      uncategorized,
      q,
      // Like `hide`, only the literal `true`; and ignored with no text to search.
      allMonths: firstQueryValue(query.all) === 'true' && searchTerm(q).value !== undefined,
    },
  }
}

/** Where the sentences below look: a month, or null when the search looks at all of them. */
export type ShownMonth = MonthKey | null

const placeName = (month: ShownMonth): string =>
  month === null ? 'all months' : formatMonthLabel(month)

/** The API's own count of the filtered month, in singular or plural. */
const countLine = (total: number): string =>
  total === 1 ? '1 movement matches these filters' : `${total} movements match these filters`

/**
 * The line under the figures that says what was filtered and how many matched (R5).
 * It does NOT compare against the unfiltered month: that would cost one request per
 * keystroke (decisions.md 🔴 2). The names come from the view, which has the lists;
 * an id with no name left (a deleted account) is shown as the id.
 */
export function filterScopeLine(
  filters: StatementFilters,
  total: number,
  month: ShownMonth,
  names: { account?: string; category?: string } = {},
): string {
  const parts = [`${countLine(total)} in ${placeName(month)}`]

  if (filters.uncategorized) {
    parts.push('Uncategorized')
  } else if (filters.categoryId !== null) {
    parts.push(`Category ${names.category ?? `#${filters.categoryId}`}`)
  }
  if (filters.accountId !== null) {
    parts.push(`Account ${names.account ?? `#${filters.accountId}`}`)
  }
  const { value } = searchTerm(filters.q)
  if (value !== undefined) parts.push(`"${value}"`)

  return parts.join(' · ')
}

/** Nothing matched, which is not the same as an empty month (R13). */
export function noMatchesLine(month: ShownMonth): string {
  return `No movements match these filters in ${placeName(month)}.`
}

/**
 * How many movements the switch is holding back, in singular or plural (R7). It is a
 * count and never an amount: with `excluded=only` or `transfer=only` the backend
 * answers `"0.00"` on the three figures by construction, so the «how much» does not
 * exist in any response — and adding it up here is the invented arithmetic this screen
 * has spent five features avoiding (R8, C3).
 */
export function hiddenCountLine(hidden: number): string {
  return hidden === 1 ? 'Hiding 1 movement' : `Hiding ${hidden} movements`
}

/**
 * The month is not empty and the filters did match something: what is left is nothing
 * because the switch took it away. The sentence names BOTH possible causes, because
 * either one alone would point at the wrong gesture (R12).
 */
export function nothingLeftLine(month: ShownMonth, hasFilters: boolean): string {
  const label = placeName(month)
  return hasFilters
    ? `Nothing left to show in ${label}: what these filters match is hidden.`
    : `Nothing left to show in ${label}: everything in this month is hidden.`
}

/** Nothing on screen with the checkbox on, and no way yet to know why (feature 29, R14). */
export function nothingShownLine(month: ShownMonth): string {
  return `Nothing to show in ${placeName(month)} while "Hide what does not count" is ticked.`
}
