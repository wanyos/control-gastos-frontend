// Reading the movements list, shared by every feature that needs it (feature 18).
// It started in `features/review` (feature 15) and moved here untouched when a
// second feature — the rule match preview — needed the same call: architecture.md
// says a piece two features need lives in `shared/`, and `category-rules` may not
// import from `review` (that dependency only goes one way). `review/types.ts`,
// `review/service.ts` and `review/filters.ts` re-export it, so nothing that was
// already importing it had to change.
//
// The READ half came first (feature 18); since feature 21 the single-movement PATCH
// lives here too (see the write half at the bottom), and since feature 22 the BULK
// PATCH as well: the statement marks a whole selection as not counted, and
// `features/statement` may not import from `features/review`.
// Per ADR-002 the raw response is mapped to the frontend types with the shared
// boundary checks, so a contract drift surfaces as a ValidationError naming the
// failing field. Closed enumerations of the contract (`type`, `status`, `kind`) are
// strict; open text (`origin`, `paymentMethod`, `account.type`, `currency`) is
// accepted as it comes: a new backend value must not blank the list.

import { http } from '@/services/http'
import type { HttpClient } from '@/services/http'
import { CATEGORY_KINDS } from '@/shared/categories'
import { ApiError } from '@/shared/errors'
import type { AppError } from '@/shared/errors'
import type { CategoryKind } from '@/shared/categories'
import { createValidators } from '@/shared/validation'
import type { Validators } from '@/shared/validation'

export type DecimalString = string
export type DateOnly = string

export type MovementType = 'expense' | 'income' | 'neutral'
export type MovementStatus = 'confirmed' | 'pending_review'
/** Who set the category the movement has now (contract, backend feature 60). */
export type CategorySource = 'manual' | 'rule' | 'closing'

/** The three kinds of deposit movement the backend recognises (its feature 57). */
export type DepositKind = 'opening' | 'cancellation' | 'maturity'
/** Why a deposit movement is doubtful; null when it is not. */
export type DepositReason = 'principal_not_found' | 'several_principals' | 'opening_not_found'

/**
 * What a deposit movement counts in the figures (contract, `movements[].deposit`). The
 * backend decides it; the frontend only paints it (feature 31).
 */
export interface MovementDeposit {
  kind: DepositKind
  /** The deposit amount; null when it is not known for sure (a doubtful one). */
  principal: DecimalString | null
  /** What this movement adds to the figures: `0.00`, or the interest of a maturity. */
  countedAmount: DecimalString
  ambiguous: boolean
  reason: DepositReason | null
  candidateMovementIds: number[]
}

/**
 * Whether a movement is money between your own accounts (contract, backend feature 62):
 * `own` = yours by the table, `doubtful` = only names the bank of one of your accounts,
 * `mine` / `not_mine` = what you answered. The backend decides it (feature 35).
 */
export type OwnershipStatus = 'own' | 'doubtful' | 'mine' | 'not_mine'

/** Contract, `movements[].ownership`: the status and what matched to give it. */
export interface MovementOwnership {
  status: OwnershipStatus
  ownAccountId: number | null
  ownAccountName: string | null
  matchedText: string | null
}

/**
 * An investment purchase of MyInvestor (contract, backend feature 71): it never counts.
 * `certain` is false when it was recognised only by ruling out the bank's fixed concepts.
 */
export interface MovementPurchase {
  certain: boolean
}

/** The account as it travels embedded in a movement (no `balance`). */
export interface MovementAccount {
  id: number
  iban: string
  bank: string
  alias: string
  /** Open text: a new account type must not break the list. */
  type: string
}

export interface MovementCategory {
  id: number
  name: string
  kind: CategoryKind
  parentId: number | null
}

export interface Movement {
  id: number
  type: MovementType
  bookingDate: DateOnly
  valueDate: DateOnly
  /** Always positive; the sign comes from `type`. */
  amount: DecimalString
  description: string
  balanceAfter: DecimalString | null
  currency: string
  note: string | null
  accountId: number
  account: MovementAccount
  categoryId: number | null
  category: MovementCategory | null
  /**
   * Who set the category: by hand, a rule, or the closing of the import. Null when
   * there is no category, and when the answer does not carry it (feature 34).
   */
  categorySource?: CategorySource | null
  /** Open text, always null today. */
  paymentMethod: string | null
  /** Open text. */
  origin: string
  status: MovementStatus
  /**
   * `true` = the movement does NOT count in `income` / `expense` (contract, backend
   * feature 49). It changes no amount and no balance: only the figures. Every
   * movement is born `false`, and only the human writes it (feature 22).
   */
  excludedFromTotals: boolean
  transferId: string | null
  daySequence: number | null
  createdAt: string
  updatedAt: string
  /**
   * Null = not a deposit movement. Absent = the answer does not carry it: only
   * `GET /api/movements` does, never the PATCHes nor `/api/transfers` (feature 31).
   */
  deposit?: MovementDeposit | null
  /**
   * Null = not money between your accounts. Absent = the answer does not carry it: only
   * `GET /api/movements` does, never the PATCHes nor `/api/transfers` (feature 35).
   */
  ownership?: MovementOwnership | null
  /**
   * Null = not an investment purchase. Absent = the answer does not carry it: only
   * `GET /api/movements` and the lists of needs attention do, like the two above.
   */
  investmentPurchase?: MovementPurchase | null
}

export interface Pagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface Totals {
  income: DecimalString
  expense: DecimalString
  net: DecimalString
}

export interface MovementPage {
  movements: Movement[]
  pagination: Pagination
  totals: Totals
}

/**
 * Which half of a two-valued field a request keeps (contract, backend feature 49):
 * `only` leaves just the ones that have it, `none` just the ones that do not. There is
 * no third value — anything else is a 400 `VALIDATION_ERROR` — so the type itself is
 * the last barrier before the request (feature 23).
 */
export type MovementScope = 'only' | 'none'

/**
 * What a request to `GET /api/movements` asks for. `categoryId` and
 * `uncategorized` are mutually exclusive (the backend answers 400 to both).
 */
export interface MovementQuery {
  status?: MovementStatus
  accountId?: number
  from?: string
  to?: string
  type?: MovementType
  categoryId?: number
  uncategorized?: true
  q?: string
  /** Paired transfer legs (`transferId` not null): keep only them, or none of them. */
  transfer?: MovementScope
  /** Movements marked as not counted: keep only them, or none of them. */
  excluded?: MovementScope
  /** Only the doubtful movements of own money (backend feature 62); absent filters nothing. */
  ownership?: 'doubtful'
  /**
   * Leaves out the marked and the paired movements, except the deposit movements that
   * add something (backend feature 68). `totals` are the same as without it. Absent
   * filters nothing.
   */
  hideNotCounted?: true
  page?: number
  pageSize?: number
}

/** Paths are absolute so they resolve against the API origin (see docs/stack.md). */
export const MOVEMENTS_PATH = '/api/movements'

/**
 * Long enough to swallow a burst of keystrokes, short enough to feel live. Shared
 * by the search box of the queue (feature 15) and by the rule preview (feature 18):
 * two different waits in the same app would be noise.
 */
export const SEARCH_DEBOUNCE_MS = 350

const MOVEMENT_TYPES: readonly MovementType[] = ['expense', 'income', 'neutral']
const MOVEMENT_STATUSES: readonly MovementStatus[] = ['confirmed', 'pending_review']
const CATEGORY_SOURCES: readonly CategorySource[] = ['manual', 'rule', 'closing']
const DEPOSIT_KINDS: readonly DepositKind[] = ['opening', 'cancellation', 'maturity']
const DEPOSIT_REASONS: readonly DepositReason[] = [
  'principal_not_found',
  'several_principals',
  'opening_not_found',
]
const OWNERSHIP_STATUSES: readonly OwnershipStatus[] = ['own', 'doubtful', 'mine', 'not_mine']

const movementChecks = createValidators(`GET ${MOVEMENTS_PATH}`)

/**
 * Querystring of `GET /api/movements`: empty values are omitted, so a cleared
 * filter never travels. `uncategorized` is only added when true (the contract says
 * `uncategorized=false` filters nothing) and it wins over `categoryId`: sending both
 * is a 400, and this is the last barrier before it (filters.ts already resolves it).
 */
export function buildMovementsQuery(query: MovementQuery): string {
  const params = new URLSearchParams()
  const add = (key: string, value: string | number | undefined): void => {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }

  add('status', query.status)
  add('accountId', query.accountId)
  add('from', query.from)
  add('to', query.to)
  add('type', query.type)
  if (query.uncategorized === true) {
    params.set('uncategorized', 'true')
  } else {
    add('categoryId', query.categoryId)
  }
  add('q', query.q?.trim())
  // Absent unless asked for: without them the backend filters neither (feature 23).
  add('excluded', query.excluded)
  add('transfer', query.transfer)
  add('ownership', query.ownership)
  if (query.hideNotCounted === true) params.set('hideNotCounted', 'true')
  add('page', query.page)
  add('pageSize', query.pageSize)

  return params.toString()
}

function parseAccount(v: Validators, raw: unknown, path: string): MovementAccount {
  const account = v.asObject(raw, path)
  return {
    id: v.asInteger(account.id, `${path}.id`),
    iban: v.asText(account.iban, `${path}.iban`),
    bank: v.asText(account.bank, `${path}.bank`),
    alias: v.asString(account.alias, `${path}.alias`),
    type: v.asText(account.type, `${path}.type`),
  }
}

function parseCategory(v: Validators, raw: unknown, path: string): MovementCategory | null {
  if (raw === null) {
    return null
  }
  const category = v.asObject(raw, path)
  return {
    id: v.asInteger(category.id, `${path}.id`),
    name: v.asString(category.name, `${path}.name`),
    kind: v.asMember(category.kind, CATEGORY_KINDS, `${path}.kind`),
    parentId:
      category.parentId === null ? null : v.asInteger(category.parentId, `${path}.parentId`),
  }
}

function parseDeposit(v: Validators, raw: unknown, path: string): MovementDeposit | null {
  if (raw === null) {
    return null
  }
  const deposit = v.asObject(raw, path)
  return {
    kind: v.asMember(deposit.kind, DEPOSIT_KINDS, `${path}.kind`),
    principal: v.asNullableDecimal(deposit.principal, `${path}.principal`),
    countedAmount: v.asDecimal(deposit.countedAmount, `${path}.countedAmount`),
    ambiguous: v.asFlag(deposit.ambiguous, `${path}.ambiguous`),
    reason:
      deposit.reason === null
        ? null
        : v.asMember(deposit.reason, DEPOSIT_REASONS, `${path}.reason`),
    candidateMovementIds: v
      .asArray(deposit.candidateMovementIds, `${path}.candidateMovementIds`)
      .map((id, i) => v.asInteger(id, `${path}.candidateMovementIds[${i}]`)),
  }
}

function parseOwnership(v: Validators, raw: unknown, path: string): MovementOwnership | null {
  if (raw === null) {
    return null
  }
  const ownership = v.asObject(raw, path)
  return {
    status: v.asMember(ownership.status, OWNERSHIP_STATUSES, `${path}.status`),
    ownAccountId:
      ownership.ownAccountId === null
        ? null
        : v.asInteger(ownership.ownAccountId, `${path}.ownAccountId`),
    ownAccountName:
      ownership.ownAccountName === null
        ? null
        : v.asString(ownership.ownAccountName, `${path}.ownAccountName`),
    matchedText:
      ownership.matchedText === null
        ? null
        : v.asString(ownership.matchedText, `${path}.matchedText`),
  }
}

function parsePurchase(v: Validators, raw: unknown, path: string): MovementPurchase | null {
  if (raw === null) {
    return null
  }
  return { certain: v.asFlag(v.asObject(raw, path).certain, `${path}.certain`) }
}

/**
 * The whole movement is parsed, not only the five painted fields: the F16 needs the rest.
 * `depositField` is about the three fields only `GET /api/movements` (and the lists of
 * needs attention) carry, `deposit`, `ownership` and `investmentPurchase`: `required`
 * there; everywhere else the three are left absent (feature 31, design §2; feature 35,
 * design §2).
 */
export function parseMovement(
  v: Validators,
  raw: unknown,
  path: string,
  depositField: 'required' | 'absent' = 'absent',
): Movement {
  const movement = v.asObject(raw, path)
  const parsed: Movement = {
    id: v.asInteger(movement.id, `${path}.id`),
    type: v.asMember(movement.type, MOVEMENT_TYPES, `${path}.type`),
    bookingDate: v.asDateOnly(movement.bookingDate, `${path}.bookingDate`),
    valueDate: v.asDateOnly(movement.valueDate, `${path}.valueDate`),
    amount: v.asDecimal(movement.amount, `${path}.amount`),
    description: v.asString(movement.description, `${path}.description`),
    balanceAfter: v.asNullableDecimal(movement.balanceAfter, `${path}.balanceAfter`),
    currency: v.asString(movement.currency, `${path}.currency`),
    note: movement.note === null ? null : v.asString(movement.note, `${path}.note`),
    accountId: v.asInteger(movement.accountId, `${path}.accountId`),
    account: parseAccount(v, movement.account, `${path}.account`),
    categoryId:
      movement.categoryId === null ? null : v.asInteger(movement.categoryId, `${path}.categoryId`),
    category: parseCategory(v, movement.category, `${path}.category`),
    // Optional on purpose: it only paints a small line, so an answer without it reads
    // as «not said» instead of failing (feature 34, design §8). A value outside the
    // three of the contract is a drift, as in the other closed enumerations.
    categorySource:
      movement.categorySource === undefined || movement.categorySource === null
        ? null
        : v.asMember(movement.categorySource, CATEGORY_SOURCES, `${path}.categorySource`),
    paymentMethod:
      movement.paymentMethod === null
        ? null
        : v.asString(movement.paymentMethod, `${path}.paymentMethod`),
    origin: v.asText(movement.origin, `${path}.origin`),
    status: v.asMember(movement.status, MOVEMENT_STATUSES, `${path}.status`),
    // Mandatory on purpose: the backend sends it since its feature 49, and a missing
    // field must surface as a ValidationError naming it, not as a whole month
    // silently read as «not marked» (design §5).
    excludedFromTotals: v.asFlag(movement.excludedFromTotals, `${path}.excludedFromTotals`),
    transferId:
      movement.transferId === null ? null : v.asText(movement.transferId, `${path}.transferId`),
    daySequence:
      movement.daySequence === null
        ? null
        : v.asInteger(movement.daySequence, `${path}.daySequence`),
    createdAt: v.asText(movement.createdAt, `${path}.createdAt`),
    updatedAt: v.asText(movement.updatedAt, `${path}.updatedAt`),
  }
  if (depositField === 'required') {
    // Mandatory like `excludedFromTotals`: a missing key read as «not a deposit» would
    // paint a maturity as a whole income again without a word (feature 31, R1).
    if (!('deposit' in movement)) v.reject(`${path}.deposit`, 'null or a deposit object')
    parsed.deposit = parseDeposit(v, movement.deposit, `${path}.deposit`)
    // Mandatory too: a missing key read as «not own money» would count a movement
    // between your accounts without a word (feature 35, R1).
    if (!('ownership' in movement)) v.reject(`${path}.ownership`, 'null or an ownership object')
    parsed.ownership = parseOwnership(v, movement.ownership, `${path}.ownership`)
    // And this one: a missing key would paint a purchase as spending that counts.
    if (!('investmentPurchase' in movement)) {
      v.reject(`${path}.investmentPurchase`, 'null or a purchase object')
    }
    parsed.investmentPurchase = parsePurchase(
      v,
      movement.investmentPurchase,
      `${path}.investmentPurchase`,
    )
  }
  return parsed
}

/** What the small grey line under the description says when the import closing set it. */
export const CLOSING_SOURCE_LABEL = 'Set when the import was closed'

/**
 * The line about where the category came from: only when the closing of the import set
 * it. By hand, a rule, none or unknown say nothing (feature 34, R15).
 */
export function closingSourceLine(movement: Movement): string | null {
  return movement.categorySource === 'closing' ? CLOSING_SOURCE_LABEL : null
}

function parsePagination(v: Validators, raw: unknown, path: string): Pagination {
  const pagination = v.asObject(raw, path)
  return {
    page: v.asInteger(pagination.page, `${path}.page`),
    pageSize: v.asInteger(pagination.pageSize, `${path}.pageSize`),
    total: v.asInteger(pagination.total, `${path}.total`),
    totalPages: v.asInteger(pagination.totalPages, `${path}.totalPages`),
  }
}

function parseTotals(v: Validators, raw: unknown, path: string): Totals {
  const totals = v.asObject(raw, path)
  return {
    income: v.asDecimal(totals.income, `${path}.income`),
    expense: v.asDecimal(totals.expense, `${path}.expense`),
    net: v.asDecimal(totals.net, `${path}.net`),
  }
}

/** Maps `GET /api/movements`, or throws ValidationError. */
export function parseMovementPage(raw: unknown): MovementPage {
  const v = movementChecks
  const body = v.asObject(raw, 'response')
  return {
    movements: v
      .asArray(body.movements, 'movements')
      .map((item, i) => parseMovement(v, item, `movements[${i}]`, 'required')),
    pagination: parsePagination(v, body.pagination, 'pagination'),
    totals: parseTotals(v, body.totals, 'totals'),
  }
}

/** Lists movements. Read only: no side effects on the backend. */
export async function getMovements(
  query: MovementQuery,
  client: HttpClient = http,
): Promise<MovementPage> {
  const search = buildMovementsQuery(query)
  const path = search === '' ? MOVEMENTS_PATH : `${MOVEMENTS_PATH}?${search}`
  return parseMovementPage(await client<unknown>(path))
}

// ─── The write half, shared since feature 21 ──────────────────────────────
// `PATCH /api/movements/:id` started in `features/review` (feature 16) and moved here
// untouched when a second screen — the statement — needed the same call (feature 21).
// The bulk PATCH followed it in feature 22, also untouched, when the statement started
// writing `excludedFromTotals` over a whole selection. `features/review` re-exports
// both, so every caller written for features 15 and 16 keeps importing them from there.

/** The only three fields a movement accepts (contract: PATCH /api/movements[/:id]). */
export interface MovementChanges {
  categoryId?: number | null
  status?: MovementStatus
  /** Since the backend's feature 49; written by the statement (feature 22). */
  excludedFromTotals?: boolean
}

const updateChecks = createValidators(`PATCH ${MOVEMENTS_PATH}/:id`)

/** Maps the movement `PATCH /api/movements/:id` answers with, or throws ValidationError. */
export function parseUpdatedMovement(raw: unknown): Movement {
  return parseMovement(updateChecks, raw, 'response')
}

/**
 * The body of both PATCHes, built field by field: a spread of an object coming from
 * the view could carry a property the contract answers 400 to (R9). `categoryId`
 * travels when the key is present, so `null` — remove the category — does travel.
 */
export function changesBody(changes: MovementChanges): MovementChanges {
  const body: MovementChanges = {}
  if ('categoryId' in changes) body.categoryId = changes.categoryId ?? null
  if (changes.status !== undefined) body.status = changes.status
  // `typeof === 'boolean'` on purpose: the contract answers 400 to `null`, `"true"`,
  // `0` and `1`, and never converts them. A value that is not a literal boolean does
  // not leave the frontend (design §3, feature 22).
  if (typeof changes.excludedFromTotals === 'boolean') {
    body.excludedFromTotals = changes.excludedFromTotals
  }
  return body
}

/** The PATCH wire format: JSON in, JSON out. */
export const patch = (body: unknown): RequestInit => ({
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

/** Writes the two editable fields of one movement. */
export async function updateMovement(
  id: number,
  changes: MovementChanges,
  client: HttpClient = http,
): Promise<Movement> {
  const body = changesBody(changes)
  if (Object.keys(body).length === 0) {
    updateChecks.reject('body', 'a change of categoryId, status or excludedFromTotals')
  }
  return parseUpdatedMovement(await client<unknown>(`${MOVEMENTS_PATH}/${id}`, patch(body)))
}

/**
 * True when the failure leaves the screen possibly lying: the list must be reloaded.
 * It describes the contract of the PATCH — all or nothing, and only a 400 proves
 * nothing was written — not any one screen (feature 21).
 *
 * A network failure does NOT prove it (2026-10-16, the roadmap's loose end 9): the
 * request may have reached the backend and been written, with only the answer lost
 * (a restart, a dropped connection, the timeout of `services/http`). Reloading is
 * the only way to know, so it reloads too.
 */
export function needsReload(error: AppError): boolean {
  if (error instanceof ApiError && error.status === 400) {
    return false
  }
  return true
}

// ─── Closing everything still open (2026-10-16) ───────────────────────────

/** Body of `POST /api/movements/confirm-all`: one category per kind, both required. */
export interface ConfirmAllInput {
  expenseCategoryId: number
  incomeCategoryId: number
}

/** What `POST /api/movements/confirm-all` answers: how many rows each step changed. */
export interface ConfirmAllResult {
  categorized: { expense: number; income: number }
  confirmed: number
}

export const CONFIRM_ALL_PATH = `${MOVEMENTS_PATH}/confirm-all`

const confirmAllChecks = createValidators(`POST ${CONFIRM_ALL_PATH}`)

/** Maps `POST /api/movements/confirm-all`, or throws ValidationError. */
export function parseConfirmAllResult(raw: unknown): ConfirmAllResult {
  const v = confirmAllChecks
  const body = v.asObject(raw, 'response')
  const categorized = v.asObject(body.categorized, 'categorized')
  return {
    categorized: {
      expense: v.asInteger(categorized.expense, 'categorized.expense'),
      income: v.asInteger(categorized.income, 'categorized.income'),
    },
    confirmed: v.asInteger(body.confirmed, 'confirmed'),
  }
}

/**
 * Gives a category to every movement that has none (by its type) and confirms every
 * pending one, in one request. The backend validates the two categories and writes
 * all or nothing; there is no undo for this one.
 */
export async function confirmAllMovements(
  input: ConfirmAllInput,
  client: HttpClient = http,
): Promise<ConfirmAllResult> {
  const body: ConfirmAllInput = {
    expenseCategoryId: input.expenseCategoryId,
    incomeCategoryId: input.incomeCategoryId,
  }
  return parseConfirmAllResult(
    await client<unknown>(CONFIRM_ALL_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

// ─── The bulk PATCH, shared since feature 22 ──────────────────────────────

/** The contract's cap for `PATCH /api/movements`: ids from 1 to 200, no repeats. */
export const MAX_IDS = 200

/** Body of PATCH /api/movements: ids plus at least one of the three fields. */
export interface BulkUpdate extends MovementChanges {
  ids: number[]
}

export interface BulkResult {
  updated: number
  movements: Movement[]
}

const bulkChecks = createValidators(`PATCH ${MOVEMENTS_PATH}`)

/** Maps `PATCH /api/movements`, or throws ValidationError. */
export function parseBulkResult(raw: unknown): BulkResult {
  const v = bulkChecks
  const body = v.asObject(raw, 'response')
  return {
    updated: v.asInteger(body.updated, 'updated'),
    movements: v
      .asArray(body.movements, 'movements')
      .map((item, i) => parseMovement(v, item, `movements[${i}]`)),
  }
}

/**
 * Writes the same change on many movements in one request. The ids are deduplicated
 * and the contract's limits are checked here, before the network: the backend answers
 * 400 to an empty `ids`, to repeated ids and to more than MAX_IDS.
 */
export async function updateMovements(
  update: BulkUpdate,
  client: HttpClient = http,
): Promise<BulkResult> {
  const ids = [...new Set(update.ids)]
  if (ids.length === 0 || ids.length > MAX_IDS) {
    bulkChecks.reject('ids', `between 1 and ${MAX_IDS} movements`)
  }
  const changes = changesBody(update)
  if (Object.keys(changes).length === 0) {
    bulkChecks.reject('body', 'a change of categoryId, status or excludedFromTotals')
  }
  return parseBulkResult(await client<unknown>(MOVEMENTS_PATH, patch({ ids, ...changes })))
}
