// Test data of what needs your attention (feature 43). Every value is made up, with the
// shape of the contract's example (`GET /api/needs-attention`): account numbers are all
// zeros but the last four digits, descriptions and names say «inventado». The banks are
// real names: the screen shows banks.

import { vi } from 'vitest'

type Raw = Record<string, unknown>

const STAMP = '2026-11-20T08:12:00.000Z'

const account = (id: number, bank: string, tail: string): Raw => ({
  id,
  iban: `ES00000000000000000${tail}`,
  bank,
  alias: `${bank} ···${tail}`,
  type: 'checking',
})

export const BANKINTER = account(1, 'bankinter', '00236')
export const MYINVESTOR = account(2, 'myinvestor', '04417')
export const OPENBANK = account(3, 'openbank', '01893')

interface MovementSeed {
  id: number
  type: 'expense' | 'income'
  bookingDate: string
  amount: string
  description: string
  account: Raw
  deposit?: Raw | null
  ownership?: Raw | null
  investmentPurchase?: Raw | null
}

/** A movement exactly as `GET /api/movements` sends it, with the three extra fields. */
export const rawMovement = (seed: MovementSeed): Raw => ({
  id: seed.id,
  type: seed.type,
  bookingDate: seed.bookingDate,
  valueDate: seed.bookingDate,
  amount: seed.amount,
  description: seed.description,
  balanceAfter: '3187.55',
  currency: 'EUR',
  note: null,
  accountId: seed.account.id,
  account: seed.account,
  categoryId: 9,
  categorySource: 'closing',
  category: { id: 9, name: 'Otros gastos', kind: 'expense', parentId: null },
  paymentMethod: null,
  origin: 'imported',
  status: 'confirmed',
  transferId: null,
  excludedFromTotals: false,
  ownershipDecision: null,
  daySequence: 1,
  createdAt: STAMP,
  updatedAt: STAMP,
  deposit: seed.deposit ?? null,
  ownership: seed.ownership ?? null,
  investmentPurchase: seed.investmentPurchase ?? null,
})

export const DOUBTFUL_OWN = rawMovement({
  id: 5214,
  type: 'expense',
  bookingDate: '2026-11-18',
  amount: '263.40',
  description: 'TRANSF A CARTERA INVENTADA',
  account: BANKINTER,
  ownership: {
    status: 'doubtful',
    ownAccountId: 4,
    ownAccountName: 'Cartera indexada inventada',
    matchedText: 'Trade Republic',
  },
})

export const UNCERTAIN_PURCHASE = rawMovement({
  id: 5207,
  type: 'expense',
  bookingDate: '2026-11-12',
  amount: '118.65',
  description: 'FONDO INVENTADO GLOBAL INDX',
  account: MYINVESTOR,
  investmentPurchase: { certain: false },
})

export const DOUBTFUL_DEPOSIT = rawMovement({
  id: 5093,
  type: 'income',
  bookingDate: '2026-10-03',
  amount: '3012.47',
  description: 'VENCIMIENTO DEPOSITO INVENTADO',
  account: MYINVESTOR,
  deposit: {
    kind: 'maturity',
    principal: null,
    countedAmount: '0.00',
    ambiguous: true,
    reason: 'principal_not_found',
    candidateMovementIds: [],
  },
})

const mismatch = (id: number, date: string, difference: string, check: string): Raw => ({
  id,
  file: { bank: 'bankinter', year: '2026', name: 'movs-inventado.xlsx' },
  accountId: 1,
  accountAlias: 'bankinter ···0236',
  accountBank: 'bankinter',
  accountIban: 'ES0000000000000000000236',
  date,
  computed: '-37.20',
  fromFile: '-24.85',
  difference,
  check,
  status: 'pending',
  note: null,
  detectedAt: STAMP,
  lastSeenAt: STAMP,
})

export const MISMATCHES = [
  mismatch(7, '2026-11-04', '-12.35', 'per-line'),
  mismatch(5, '2026-10-21', '8.10', 'statement-balance'),
]

const unreadLine = (id: number, row: number, reason: string): Raw => ({
  id,
  file: { bank: 'openbank', year: '2026', name: 'extracto-inventado.xls' },
  row,
  reason,
  status: 'pending',
  note: null,
  reviewedAt: null,
  detectedAt: STAMP,
})

export const UNREAD_LINES = [
  unreadLine(3, 42, 'importe no interpretable'),
  unreadLine(2, 17, 'fecha no interpretable'),
]

export const AMBIGUOUS_GROUP: Raw = {
  amount: '487.30',
  movements: [
    {
      id: 4812,
      accountId: 1,
      accountAlias: 'bankinter ···0236',
      accountBank: 'bankinter',
      accountIban: 'ES0000000000000000000236',
      type: 'expense',
      bookingDate: '2026-09-02',
      description: 'TRANSFERENCIA INVENTADA',
    },
    {
      id: 4907,
      accountId: 3,
      accountAlias: 'openbank ···1893',
      accountBank: 'openbank',
      accountIban: 'ES0000000000000000001893',
      type: 'income',
      bookingDate: '2026-09-03',
      description: 'TRANSFERENCIA RECIBIDA INVENTADA',
    },
  ],
}

export const GAP: Raw = {
  accountId: null,
  productId: 7,
  bank: 'myinvestor',
  name: 'Fondo inventado',
  from: '2026-02-01',
  to: '2026-03-31',
}

export type RawLists = Record<string, Raw[]>

const totalOf = (lists: RawLists): number =>
  Object.values(lists).reduce((sum, list) => sum + list.length, 0)

// ─── What was looked at (feature 44) ────────────────────────────────────────

/** An element as `checked` sends it: the same shape as pending, plus its `check`. */
export const lookedAt = (
  raw: Raw,
  id: number,
  note: string | null,
  checkedAt = '2026-11-21T19:04:12.000Z',
): Raw => ({ ...raw, check: { id, note, checkedAt } })

export const PURCHASE_LOOKED_AT = lookedAt(
  rawMovement({
    id: 5168,
    type: 'expense',
    bookingDate: '2026-10-28',
    amount: '96.30',
    description: 'FONDO INVENTADO EMERGENTES',
    account: MYINVESTOR,
    investmentPurchase: { certain: false },
  }),
  11,
  'aportación de cada mes, inventado',
  '2026-11-21T19:06:40.000Z',
)

export const DEPOSIT_LOOKED_AT = lookedAt(
  rawMovement({
    id: 4986,
    type: 'expense',
    bookingDate: '2026-09-15',
    amount: '2500.00',
    description: 'APERTURA DEPOSITO INVENTADO',
    account: MYINVESTOR,
    deposit: {
      kind: 'opening',
      principal: null,
      countedAmount: '0.00',
      ambiguous: true,
      reason: 'opening_not_found',
      candidateMovementIds: [],
    },
  }),
  12,
  null,
  '2026-11-24T07:41:09.000Z',
)

export const GAP_LOOKED_AT = lookedAt(
  {
    accountId: 3,
    productId: null,
    bank: 'openbank',
    name: 'openbank ···1893',
    from: '2026-05-02',
    to: '2026-06-14',
  },
  13,
  'ese mes no usé la cuenta, inventado',
  '2026-12-01T16:22:51.000Z',
)

/** The three lists of `checked`, all empty, with whatever `checked` overrides; `total` adds them up. */
export function rawLookedAt(checked: RawLists = {}): Raw {
  const all: RawLists = { uncertainPurchases: [], doubtfulDeposits: [], gaps: [], ...checked }
  return { ...all, total: totalOf(all) }
}

/**
 * The seven lists, all empty, with whatever `lists` overrides; `total` adds them up. The
 * `checked` block comes always, empty unless `checked` fills it.
 */
export function rawNeedsAttention(lists: RawLists = {}, checked: RawLists = {}): Raw {
  const all: RawLists = {
    ownershipDoubtful: [],
    uncertainPurchases: [],
    doubtfulDeposits: [],
    balanceMismatches: [],
    unparsedRows: [],
    ambiguousTransfers: [],
    gaps: [],
    ...lists,
  }
  return { ...all, total: totalOf(all), checked: rawLookedAt(checked) }
}

/** Something of every type: one of each, two mismatches and two unread lines (total 9). */
export const needsAttention = (): Raw =>
  rawNeedsAttention({
    ownershipDoubtful: [DOUBTFUL_OWN],
    uncertainPurchases: [UNCERTAIN_PURCHASE],
    doubtfulDeposits: [DOUBTFUL_DEPOSIT],
    balanceMismatches: [...MISMATCHES],
    unparsedRows: [...UNREAD_LINES],
    ambiguousTransfers: [AMBIGUOUS_GROUP],
    gaps: [GAP],
  })

export const emptyNeedsAttention = (): Raw => rawNeedsAttention()

/**
 * The contract's own example (invented by the backend): four lists with one element, and
 * one stretch looked at in `checked`.
 */
export const CONTRACT_EXAMPLE: Raw = {
  ownershipDoubtful: [
    {
      id: 214,
      type: 'expense',
      bookingDate: '2026-11-18',
      valueDate: '2026-11-18',
      amount: '263.40',
      description: 'TRANSF A TRADE REPUBLIC INVENTADA',
      balanceAfter: '3187.55',
      currency: 'EUR',
      note: null,
      accountId: 1,
      account: {
        id: 1,
        iban: 'ES0000000000000000000236',
        bank: 'bankinter',
        alias: 'bankinter ···0236',
        type: 'checking',
      },
      categoryId: 9,
      categorySource: 'closing',
      category: { id: 9, name: 'Otros gastos', kind: 'expense', parentId: null },
      paymentMethod: null,
      origin: 'imported',
      status: 'confirmed',
      transferId: null,
      excludedFromTotals: false,
      ownershipDecision: null,
      daySequence: 1,
      createdAt: '2026-11-20T08:12:00.000Z',
      updatedAt: '2026-11-20T08:12:00.000Z',
      deposit: null,
      ownership: {
        status: 'doubtful',
        ownAccountId: 4,
        ownAccountName: 'Cartera indexada inventada',
        matchedText: 'Trade Republic',
      },
      investmentPurchase: null,
    },
  ],
  uncertainPurchases: [
    {
      id: 207,
      type: 'expense',
      bookingDate: '2026-11-12',
      valueDate: '2026-11-13',
      amount: '118.65',
      description: 'FONDO INVENTADO GLOBAL INDX',
      balanceAfter: '1452.09',
      currency: 'EUR',
      note: null,
      accountId: 2,
      account: {
        id: 2,
        iban: 'ES0000000000000000004417',
        bank: 'myinvestor',
        alias: 'myinvestor ···4417',
        type: 'checking',
      },
      categoryId: 9,
      categorySource: 'closing',
      category: { id: 9, name: 'Otros gastos', kind: 'expense', parentId: null },
      paymentMethod: null,
      origin: 'imported',
      status: 'confirmed',
      transferId: null,
      excludedFromTotals: false,
      ownershipDecision: null,
      daySequence: 1,
      createdAt: '2026-11-20T08:12:03.000Z',
      updatedAt: '2026-11-20T08:12:03.000Z',
      deposit: null,
      ownership: null,
      investmentPurchase: { certain: false },
    },
  ],
  doubtfulDeposits: [],
  balanceMismatches: [
    {
      id: 7,
      file: { bank: 'bankinter', year: '2026', name: 'movs.xlsx' },
      accountId: 1,
      accountAlias: 'bankinter ···0236',
      accountBank: 'bankinter',
      accountIban: 'ES0000000000000000000236',
      date: '2026-11-04',
      computed: '-37.20',
      fromFile: '-27.20',
      difference: '-10.00',
      check: 'per-line',
      status: 'pending',
      note: null,
      detectedAt: '2026-11-20T08:12:00.000Z',
      lastSeenAt: '2026-11-20T08:12:00.000Z',
    },
  ],
  unparsedRows: [],
  ambiguousTransfers: [],
  gaps: [
    {
      accountId: null,
      productId: 7,
      bank: 'myinvestor',
      name: 'Fondo X',
      from: '2026-09-01',
      to: '2026-09-30',
    },
  ],
  total: 4,
  checked: {
    uncertainPurchases: [],
    doubtfulDeposits: [],
    gaps: [
      {
        accountId: null,
        productId: 7,
        bank: 'myinvestor',
        name: 'Fondo X',
        from: '2026-06-01',
        to: '2026-07-31',
        check: {
          id: 3,
          note: 'ese verano no descargué la foto, inventado',
          checkedAt: '2026-11-21T19:04:12.000Z',
        },
      },
    ],
    total: 1,
  },
}

/** What the two PATCHes answer: the warning, now reviewed. */
export const reviewedMismatch = (id: number): Raw => ({
  ...(MISMATCHES.find((one) => one.id === id) ?? mismatch(id, '2026-11-04', '-12.35', 'per-line')),
  status: 'reviewed',
})
export const reviewedUnreadLine = (id: number): Raw => ({
  ...(UNREAD_LINES.find((one) => one.id === id) ?? unreadLine(id, 42, 'importe no interpretable')),
  status: 'reviewed',
  reviewedAt: '2026-12-04T10:21:07.000Z',
})

// ─── The HTTP boundary ──────────────────────────────────────────────────────

export interface Call {
  path: string
  method: string
  body?: unknown
  contentType?: string
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export type Reply = () => Promise<Response>

export const json =
  (body: unknown, status = 200): Reply =>
  () =>
    Promise.resolve(jsonResponse(body, status))

export const networkDown: Reply = () => Promise.reject(new TypeError('Failed to fetch'))

export const SERVER_ERROR_BODY = {
  statusCode: 500,
  code: 'INTERNAL_SERVER_ERROR',
  message: 'Error interno del servidor',
}

/** A reply that waits until the test lets it go: to see the screen while it loads. */
export function held(body: unknown): { reply: Reply; release: () => void } {
  let release: () => void = () => undefined
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  return { reply: () => gate.then(() => jsonResponse(body)), release }
}

export const READ_ROUTE = 'GET /api/needs-attention'
export const MISMATCH_ROUTE = 'PATCH /api/import/warnings/balance-mismatches/:id'
export const UNREAD_LINE_ROUTE = 'PATCH /api/import/warnings/unparsed-rows/:id'
export const MARK_ROUTE = 'POST /api/needs-attention/checks'
export const REMOVE_MARK_ROUTE = 'DELETE /api/needs-attention/checks/:id'

const routeOf = (method: string, path: string): string => {
  if (/^\/api\/import\/warnings\/balance-mismatches\/\d+$/.test(path)) return MISMATCH_ROUTE
  if (/^\/api\/import\/warnings\/unparsed-rows\/\d+$/.test(path)) return UNREAD_LINE_ROUTE
  if (method === 'DELETE' && /^\/api\/needs-attention\/checks\/\d+$/.test(path)) {
    return REMOVE_MARK_ROUTE
  }
  return `${method} ${path}`
}

/** What the `POST` of a mark answers (201): the mark saved, for that list and body. */
export const savedMark = (id: number, body: Raw): Raw => ({
  id,
  list: body.list,
  movementId: body.movementId ?? null,
  accountId: body.accountId ?? null,
  productId: body.productId ?? null,
  from: body.from ?? null,
  to: body.to ?? null,
  note: body.note ?? null,
  checkedAt: '2026-12-08T10:15:32.000Z',
})

/** An empty answer with a status: the 204 of the `DELETE`. */
export const noContent: Reply = () => Promise.resolve(new Response(null, { status: 204 }))

export const notFoundBody = { statusCode: 404, code: 'NOT_FOUND', message: 'No encontrado' }
export const conflictBody = { statusCode: 409, code: 'CONFLICT', message: 'Ya existe' }

/**
 * Mocks `fetch` and records every call. Routes are `METHOD /path`; the two PATCHes and the
 * `DELETE` of a mark match any id. Each route holds its replies in order (the last one
 * repeats). Anything not routed is rejected, so a request that should never be made shows
 * up as a failure.
 */
export function mockNeedsAttention(routes: Record<string, Reply[]>) {
  const calls: Call[] = []
  const used = new Map<string, number>()
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = new URL(String(input))
    const call: Call = {
      path: url.pathname,
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
      contentType: new Headers(init?.headers).get('Content-Type') ?? undefined,
    }
    calls.push(call)
    const route = routeOf(call.method, call.path)
    const replies = routes[route]
    if (!replies || replies.length === 0) {
      return Promise.reject(new TypeError(`unexpected ${call.method} ${call.path}`))
    }
    const index = used.get(route) ?? 0
    used.set(route, index + 1)
    const reply = replies[Math.min(index, replies.length - 1)]
    return reply ? reply() : Promise.reject(new TypeError('no reply prepared'))
  })
  return {
    calls,
    reads: () =>
      calls.filter((call) => call.method === 'GET' && call.path === '/api/needs-attention'),
    writes: () => calls.filter((call) => call.method !== 'GET'),
  }
}
