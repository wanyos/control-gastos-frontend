// Data access of what needs your attention (feature 43): the read of
// `GET /api/needs-attention` and the two PATCHes that mark a stored warning as reviewed.
// The raw answers are mapped with the shared boundary checks, so a contract drift
// surfaces as a ValidationError naming the failing field. The lists parser is exported
// on its own: the import report reads the same seven lists inside its `needsAttention`.

import { http } from '@/services/http'
import type { HttpClient } from '@/services/http'
import { parseMovement, patch } from '@/shared/movements'
import { createValidators } from '@/shared/validation'
import type { RawObject, Validators } from '@/shared/validation'

import type {
  AmbiguousGroup,
  MissingDataPeriod,
  NeedsAttention,
  NeedsAttentionKind,
  NeedsAttentionLists,
  PendingMismatch,
  PendingUnreadLine,
  ReviewableFile,
} from './types'

export const NEEDS_ATTENTION_PATH = '/api/needs-attention'
export const MISMATCH_REVIEW_PATH = '/api/import/warnings/balance-mismatches'
export const UNREAD_LINE_REVIEW_PATH = '/api/import/warnings/unparsed-rows'

const readChecks = createValidators(`GET ${NEEDS_ATTENTION_PATH}`)
const mismatchChecks = createValidators(`PATCH ${MISMATCH_REVIEW_PATH}/:id`)
const unreadLineChecks = createValidators(`PATCH ${UNREAD_LINE_REVIEW_PATH}/:id`)

/** The seven keys of the contract, all required. */
export const LIST_KEYS: readonly NeedsAttentionKind[] = [
  'ownershipDoubtful',
  'uncertainPurchases',
  'doubtfulDeposits',
  'balanceMismatches',
  'unparsedRows',
  'ambiguousTransfers',
  'gaps',
]

const join = (path: string, key: string): string => (path === '' ? key : `${path}.${key}`)

function parseFile(v: Validators, raw: unknown, path: string): ReviewableFile {
  const file = v.asObject(raw, path)
  return {
    bank: v.asText(file.bank, `${path}.bank`),
    year: v.asText(file.year, `${path}.year`),
    name: v.asString(file.name, `${path}.name`),
  }
}

// `status`, `note`, `detectedAt` and `lastSeenAt` are not read: only pending ones come.
function parseMismatch(v: Validators, raw: unknown, path: string): PendingMismatch {
  const mismatch = v.asObject(raw, path)
  return {
    id: v.asInteger(mismatch.id, `${path}.id`),
    file: parseFile(v, mismatch.file, `${path}.file`),
    accountId: v.asInteger(mismatch.accountId, `${path}.accountId`),
    accountAlias: v.asString(mismatch.accountAlias, `${path}.accountAlias`),
    accountBank: v.asText(mismatch.accountBank, `${path}.accountBank`),
    accountIban: v.asText(mismatch.accountIban, `${path}.accountIban`),
    date: v.asDateOnly(mismatch.date, `${path}.date`),
    computed: v.asDecimal(mismatch.computed, `${path}.computed`),
    fromFile: v.asDecimal(mismatch.fromFile, `${path}.fromFile`),
    difference: v.asDecimal(mismatch.difference, `${path}.difference`),
    check: v.asText(mismatch.check, `${path}.check`),
  }
}

// `status`, `note`, `reviewedAt` and `detectedAt` are not read either.
function parseUnreadLine(v: Validators, raw: unknown, path: string): PendingUnreadLine {
  const line = v.asObject(raw, path)
  return {
    id: v.asInteger(line.id, `${path}.id`),
    file: parseFile(v, line.file, `${path}.file`),
    row: v.asInteger(line.row, `${path}.row`),
    reason: v.asString(line.reason, `${path}.reason`),
  }
}

function parseAmbiguousGroup(v: Validators, raw: unknown, path: string): AmbiguousGroup {
  const group = v.asObject(raw, path)
  return {
    amount: v.asDecimal(group.amount, `${path}.amount`),
    movements: v.asArray(group.movements, `${path}.movements`).map((item, i) => {
      const mPath = `${path}.movements[${i}]`
      const movement = v.asObject(item, mPath)
      return {
        id: v.asInteger(movement.id, `${mPath}.id`),
        accountId: v.asInteger(movement.accountId, `${mPath}.accountId`),
        accountAlias: v.asString(movement.accountAlias, `${mPath}.accountAlias`),
        accountBank: v.asText(movement.accountBank, `${mPath}.accountBank`),
        accountIban: v.asText(movement.accountIban, `${mPath}.accountIban`),
        type: v.asText(movement.type, `${mPath}.type`),
        bookingDate: v.asDateOnly(movement.bookingDate, `${mPath}.bookingDate`),
        description: v.asString(movement.description, `${mPath}.description`),
      }
    }),
  }
}

const nullableId = (v: Validators, value: unknown, path: string): number | null =>
  value === null ? null : v.asInteger(value, path)

function parseGap(v: Validators, raw: unknown, path: string): MissingDataPeriod {
  const gap = v.asObject(raw, path)
  const accountId = nullableId(v, gap.accountId, `${path}.accountId`)
  const productId = nullableId(v, gap.productId, `${path}.productId`)
  // The contract promises exactly one of the two: both or neither is a drift.
  if ((accountId === null) === (productId === null)) {
    v.reject(`${path}.accountId`, 'set when productId is null, and only then')
  }
  return {
    accountId,
    productId,
    bank: v.asText(gap.bank, `${path}.bank`),
    name: v.asString(gap.name, `${path}.name`),
    from: v.asDateOnly(gap.from, `${path}.from`),
    to: v.asDateOnly(gap.to, `${path}.to`),
  }
}

/**
 * The seven lists of `body`, all required. Movements are read whole, with `deposit` and
 * `ownership` required (`investmentPurchase` is not read: being in `uncertainPurchases`
 * already says what matters). `path` prefixes every failing field ('' for none).
 */
export function parseNeedsAttentionLists(
  v: Validators,
  body: RawObject,
  path: string,
): NeedsAttentionLists {
  const list = <T>(key: NeedsAttentionKind, read: (raw: unknown, at: string) => T): T[] => {
    const at = join(path, key)
    return v.asArray(body[key], at).map((item, i) => read(item, `${at}[${i}]`))
  }
  const movement = (raw: unknown, at: string) => parseMovement(v, raw, at, 'required')
  return {
    ownershipDoubtful: list('ownershipDoubtful', movement),
    uncertainPurchases: list('uncertainPurchases', movement),
    doubtfulDeposits: list('doubtfulDeposits', movement),
    balanceMismatches: list('balanceMismatches', (raw, at) => parseMismatch(v, raw, at)),
    unparsedRows: list('unparsedRows', (raw, at) => parseUnreadLine(v, raw, at)),
    ambiguousTransfers: list('ambiguousTransfers', (raw, at) => parseAmbiguousGroup(v, raw, at)),
    gaps: list('gaps', (raw, at) => parseGap(v, raw, at)),
  }
}

/** How many elements the seven lists hold: a group and a stretch count 1 each. */
export function countOf(lists: NeedsAttentionLists): number {
  return LIST_KEYS.reduce((sum, key) => sum + lists[key].length, 0)
}

/** Maps `GET /api/needs-attention`, or throws ValidationError (also when `total` does not add up). */
export function parseNeedsAttention(raw: unknown): NeedsAttention {
  const v = readChecks
  const body = v.asObject(raw, 'response')
  const lists = parseNeedsAttentionLists(v, body, '')
  const total = v.asInteger(body.total, 'total')
  const sum = countOf(lists)
  if (total !== sum) {
    v.reject('total', `the sum of the seven lists (${sum})`)
  }
  return { lists, total }
}

/** Reads what needs your attention. Read only: no side effects on the backend. */
export async function getNeedsAttention(client: HttpClient = http): Promise<NeedsAttention> {
  return parseNeedsAttention(await client<unknown>(NEEDS_ATTENTION_PATH))
}

/** The answer must be the warning that was marked: an object with that same id. */
function checkMarked(v: Validators, raw: unknown, id: number): void {
  const body = v.asObject(raw, 'response')
  if (v.asInteger(body.id, 'id') !== id) {
    v.reject('id', `${id}`)
  }
}

// Only `status` travels: the contract answers 400 to any other field (R11).
const REVIEWED = { status: 'reviewed' } as const

/** Marks one balance mismatch as reviewed. */
export async function markMismatchReviewed(id: number, client: HttpClient = http): Promise<void> {
  checkMarked(
    mismatchChecks,
    await client<unknown>(`${MISMATCH_REVIEW_PATH}/${id}`, patch(REVIEWED)),
    id,
  )
}

/** Marks one line the parser could not read as reviewed. */
export async function markUnreadLineReviewed(id: number, client: HttpClient = http): Promise<void> {
  checkMarked(
    unreadLineChecks,
    await client<unknown>(`${UNREAD_LINE_REVIEW_PATH}/${id}`, patch(REVIEWED)),
    id,
  )
}
