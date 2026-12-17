import { vi } from 'vitest'

// Raw API payloads for the statement tests (feature 19), shaped like
// gastos-backend/docs/api-contract.md → GET /api/movements. They stay raw JSON: the
// tests push them through `parseMovementPage`, which is what proves the boundary.

const BANKINTER = {
  id: 1,
  iban: 'ES9820385778983000760236',
  bank: 'bankinter',
  alias: 'bankinter ···0236',
  type: 'checking',
}

const MYINVESTOR = {
  id: 2,
  iban: 'ES6301289999990123456789',
  bank: 'myinvestor',
  alias: 'myinvestor ···6789',
  type: 'checking',
}

export const FOOD = { id: 1, name: 'Food', kind: 'expense', parentId: null }
export const SALARY = { id: 4, name: 'Salary', kind: 'income', parentId: null }

const base = {
  currency: 'EUR',
  note: null,
  paymentMethod: null,
  origin: 'imported',
  status: 'confirmed',
  // Since the backend's feature 49 every movement carries it, and it is born false
  // (feature 22).
  excludedFromTotals: false,
  transferId: null,
  balanceAfter: null,
  daySequence: 1,
  createdAt: '2026-09-12T18:30:00.000Z',
  updatedAt: '2026-09-12T18:30:00.000Z',
  // Since the backend's feature 57 `GET /api/movements` carries it; null = not a deposit.
  deposit: null,
  // Since the backend's feature 62, only in the GET too; null = not own money.
  ownership: null,
  investmentPurchase: null,
}

/** A raw movement of the month, as the API sends it. */
export const movement = (raw: Record<string, unknown>): Record<string, unknown> => ({
  ...base,
  accountId: 1,
  account: BANKINTER,
  categoryId: null,
  category: null,
  ...raw,
})

/** An expense with a category and a balance in the file (which must NOT be painted). */
export const EXPENSE = movement({
  id: 10,
  type: 'expense',
  bookingDate: '2026-09-11',
  valueDate: '2026-09-11',
  amount: '45.37',
  description: 'CAFETERÍA CENTRAL',
  balanceAfter: '9954.63',
  categoryId: 1,
  category: FOOD,
  daySequence: 2,
})

/** Same day as EXPENSE: the two share one day header. */
export const EXPENSE_SAME_DAY = movement({
  id: 11,
  type: 'expense',
  bookingDate: '2026-09-11',
  valueDate: '2026-09-11',
  amount: '12.00',
  description: 'COMPRA SUPERMERCADO',
  daySequence: 1,
})

/** An income with no category, an older day. */
export const INCOME = movement({
  id: 12,
  type: 'income',
  bookingDate: '2026-09-04',
  valueDate: '2026-09-04',
  amount: '1200.00',
  description: 'NOMINA SEPTIEMBRE',
  categoryId: 4,
  category: SALARY,
  accountId: 2,
  account: MYINVESTOR,
})

/** A paired transfer: visible in the list, out of the month's figures (R10). */
export const TRANSFER = movement({
  id: 13,
  type: 'expense',
  bookingDate: '2026-09-02',
  valueDate: '2026-09-02',
  amount: '500.00',
  description: 'TRANSFERENCIA A MYINVESTOR',
  transferId: 'tr_2026_09_02_1',
  accountId: 2,
  account: MYINVESTOR,
})

/** A neutral movement: neither income nor expense. */
export const NEUTRAL = movement({
  id: 14,
  type: 'neutral',
  bookingDate: '2026-09-02',
  valueDate: '2026-09-02',
  amount: '0.00',
  description: 'AJUSTE DE SALDO',
})

/**
 * The month's figures. They deliberately do NOT match the sum of the movements
 * below: they are the backend's, over the whole month, and the screen never
 * recomputes them (R5).
 */
export const TOTALS = { income: '57949.11', expense: '59096.42', net: '-1147.31' }
const ZERO_TOTALS = { income: '0.00', expense: '0.00', net: '0.00' }

/** September 2026 in one page: four days, in the order the API sent them. */
export const MONTH_PAGE = {
  movements: [EXPENSE, EXPENSE_SAME_DAY, INCOME, TRANSFER, NEUTRAL],
  pagination: { page: 1, pageSize: 200, total: 5, totalPages: 1 },
  totals: TOTALS,
}

/** Another month, so a test can tell one answer from the other. */
export const OTHER_MONTH_PAGE = {
  movements: [
    movement({
      id: 20,
      type: 'expense',
      bookingDate: '2026-08-14',
      valueDate: '2026-08-14',
      amount: '99.99',
      description: 'PAGO TARJETA',
    }),
  ],
  pagination: { page: 1, pageSize: 200, total: 1, totalPages: 1 },
  totals: { income: '10.00', expense: '99.99', net: '-89.99' },
}

/** A valid month with no matches: 200 with `total: 0`, not an error. */
export const EMPTY_MONTH_PAGE = {
  movements: [],
  pagination: { page: 1, pageSize: 200, total: 0, totalPages: 0 },
  totals: ZERO_TOTALS,
}

/** A month that does not fit in one page: 412 movements over two pages. */
export const BIG_MONTH_PAGE_ONE = {
  movements: [EXPENSE, INCOME],
  pagination: { page: 1, pageSize: 200, total: 412, totalPages: 2 },
  totals: TOTALS,
}

/** Page 2 of that month: the figures are the same, they belong to the month (R13). */
export const BIG_MONTH_PAGE_TWO = {
  movements: [
    movement({
      id: 30,
      type: 'expense',
      bookingDate: '2026-09-01',
      valueDate: '2026-09-01',
      amount: '7.50',
      description: 'RECIBO AGUA',
    }),
  ],
  pagination: { page: 2, pageSize: 200, total: 412, totalPages: 2 },
  totals: TOTALS,
}

/**
 * Feature 23: what the month looks like with the switch ON — the paired transfer and
 * the movement marked as not counted are simply not in the answer, because the backend
 * left them out. The figures are the SAME as the ones of the whole month, which is the
 * fact the whole feature rests on (design §1).
 */
export const HIDDEN_MONTH_PAGE = {
  movements: [EXPENSE, EXPENSE_SAME_DAY, INCOME, NEUTRAL],
  pagination: { page: 1, pageSize: 200, total: 4, totalPages: 1 },
  totals: TOTALS,
}

/** The count read of the switch: one row asked for, the whole month counted (R7). */
export const COUNT_PAGE = {
  movements: [EXPENSE],
  pagination: { page: 1, pageSize: 1, total: 5, totalPages: 5 },
  totals: TOTALS,
}

/** The backend's own error body, in Spanish as the real one. */
export const VALIDATION_ERROR_BODY = {
  statusCode: 400,
  code: 'VALIDATION_ERROR',
  message: 'El parámetro «from» no es una fecha válida',
}

/** The five accounts that fill the account select (feature 20), as the API sends them. */
export const ACCOUNTS = [
  {
    id: 1,
    iban: 'ES9820385778983000760236',
    bank: 'bankinter',
    alias: 'bankinter ···0236',
    type: 'checking',
    balance: '9954.63',
  },
  {
    id: 2,
    iban: 'ES6301289999990123456789',
    bank: 'myinvestor',
    alias: 'myinvestor ···6789',
    type: 'checking',
    balance: '2874.61',
  },
]

/** The category tree that fills the category select, one level deep. */
export const CATEGORIES = [
  {
    id: 1,
    name: 'Food',
    kind: 'expense',
    parentId: null,
    createdAt: '2026-08-06T18:30:00.000Z',
    children: [
      {
        id: 2,
        name: 'Groceries',
        kind: 'expense',
        parentId: 1,
        createdAt: '2026-08-06T18:31:00.000Z',
        children: [],
      },
    ],
  },
  {
    id: 4,
    name: 'Salary',
    kind: 'income',
    parentId: null,
    createdAt: '2026-08-06T18:32:00.000Z',
    children: [],
  },
]

export function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
}

type Answer = () => Promise<Response>

export const json =
  (body: unknown, status = 200): Answer =>
  () =>
    Promise.resolve(jsonResponse(body, { status }))

export const networkDown: Answer = () => Promise.reject(new TypeError('Failed to fetch'))

/** A response that only arrives when the test says so. */
export function deferred() {
  let resolve: (response: Response) => void = () => {}
  const promise = new Promise<Response>((r) => {
    resolve = r
  })
  return { answer: () => promise, resolve }
}

export interface ApiCall {
  method: string
  path: string
  query: URLSearchParams
  /** The body exactly as it travelled, so a test can read it letter by letter (R1). */
  rawBody?: string
  contentType?: string
}

/**
 * Mocks the HTTP boundary and records every call, so a test can assert both the
 * querystring and that no call ever uses a method other than GET (C1).
 */
export function mockApi(answers: {
  movements?: Answer | ((query: URLSearchParams) => Promise<Response>)
  /** Feature 20: the two lists that fill the filter selects. Default to the fixtures. */
  accounts?: Answer
  categories?: Answer
  /** Feature 21: `PATCH /api/movements/:id`, the write of the category editor. */
  patch?: Answer | ((id: number, body: unknown) => Promise<Response>)
  /**
   * Feature 22: `PATCH /api/movements`, the ONLY write of the exclusion gesture —
   * also when a single movement is selected (design §2).
   */
  bulkPatch?: Answer | ((body: unknown) => Promise<Response>)
  /** Feature 21: `POST /api/category-rules`, the rule born from a line (R16). */
  createRule?: Answer
  /**
   * Feature 45: `GET /api/movements/:id/similar`, asked after a change of one line. By
   * default it answers that nothing else contains its text, and no question opens.
   */
  similar?: Answer | ((id: number) => Promise<Response>)
  /**
   * Feature 23: `GET /api/transfers/ambiguous`, the only live figure of the note. It
   * defaults to «none», so a test that does not care about it neither sees the sentence
   * nor hits an unexpected call (R15).
   */
  ambiguous?: Answer
}) {
  const calls: ApiCall[] = []
  const spy = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = new URL(String(input))
    const method = init?.method ?? 'GET'
    const rawBody = typeof init?.body === 'string' ? init.body : undefined
    const headers = new Headers(init?.headers)
    calls.push({
      method,
      path: url.pathname,
      query: url.searchParams,
      rawBody,
      contentType: headers.get('Content-Type') ?? undefined,
    })
    if (method === 'PATCH' && url.pathname === '/api/movements' && answers.bulkPatch) {
      return answers.bulkPatch(rawBody === undefined ? undefined : JSON.parse(rawBody))
    }
    if (method === 'PATCH' && PATCH_ONE.test(url.pathname) && answers.patch) {
      const id = Number(url.pathname.split('/').at(-1))
      return answers.patch(id, rawBody === undefined ? undefined : JSON.parse(rawBody))
    }
    if (url.pathname === '/api/category-rules' && method === 'POST' && answers.createRule) {
      return answers.createRule()
    }
    const similarOf = SIMILAR_PATH.exec(url.pathname)
    if (similarOf && method === 'GET') {
      const id = Number(similarOf[1])
      return answers.similar ? answers.similar(id) : json(noneLike(id))()
    }
    if (url.pathname === '/api/movements' && method === 'GET' && answers.movements) {
      return answers.movements(url.searchParams)
    }
    if (url.pathname === '/api/accounts' && method === 'GET') {
      return (answers.accounts ?? json(ACCOUNTS))()
    }
    if (url.pathname === '/api/categories' && method === 'GET') {
      return (answers.categories ?? json(CATEGORIES))()
    }
    if (url.pathname === AMBIGUOUS_TRANSFERS && method === 'GET') {
      return (answers.ambiguous ?? json(noAmbiguous()))()
    }
    return Promise.reject(new TypeError(`unexpected ${method} ${url.pathname}`))
  })
  return {
    calls,
    spy,
    /** Querystrings of the movement GETs, in order (the bulk PATCH shares the path). */
    queries: () =>
      calls
        .filter((call) => call.path === MOVEMENTS && call.method === 'GET')
        .map((call) => call.query.toString()),
    methods: () => [...new Set(calls.map((call) => call.method))],
    /** The writes, in order: path and the body as it travelled (feature 21). */
    patches: () => calls.filter((call) => call.method === 'PATCH'),
  }
}

export const MOVEMENTS = '/api/movements'

export const AMBIGUOUS_TRANSFERS = '/api/transfers/ambiguous'

/** The answer of `GET /api/transfers/ambiguous`: `ambiguousCount` is always the length. */
export const ambiguousGroups = (count: number): Record<string, unknown> => ({
  ambiguousCount: count,
  ambiguous: Array.from({ length: count }, (_, i) => ({
    amount: '500.00',
    movements: [
      {
        id: 100 + i,
        accountId: 1,
        accountAlias: 'bankinter ···0236',
        type: 'expense',
        bookingDate: '2026-08-01',
        description: 'TRANSFERENCIA',
      },
    ],
  })),
})

/** Nothing doubtful: a plain 200, not an error (contract). */
const noAmbiguous = (): Record<string, unknown> => ambiguousGroups(0)

const PATCH_ONE = /^\/api\/movements\/\d+$/

/** The same movement with some fields changed, as the PATCH answers it (feature 21). */
export const changed = (
  raw: Record<string, unknown>,
  patch: Record<string, unknown>,
): Record<string, unknown> => ({ ...raw, ...patch, updatedAt: '2026-09-27T10:00:00.000Z' })

/** A pending movement, so a test can tell it from the confirmed ones of the month. */
export const PENDING_EXPENSE = movement({
  id: 15,
  type: 'expense',
  bookingDate: '2026-09-11',
  valueDate: '2026-09-11',
  amount: '20.00',
  description: 'PAGO PENDIENTE',
  status: 'pending_review',
  daySequence: 3,
})

export const GROCERIES = { id: 2, name: 'Groceries', kind: 'expense', parentId: 1 }

/** The rule `POST /api/category-rules` answers with (feature 21, R16). */
export const CREATED_RULE = {
  id: 71,
  matchText: 'cafeteria central',
  categoryId: 2,
  category: GROCERIES,
  createdAt: '2026-09-27T10:00:00.000Z',
  updatedAt: '2026-09-27T10:00:00.000Z',
  // Since feature 33 the POST runs the pass and says what it moved: here, nothing.
  categorization: {
    categorized: 0,
    categorizedMovements: [],
    conflictCount: 0,
    conflicts: [],
    unmatched: 0,
  },
}

/** The backend's own 404 body, in Spanish as the real one. */
export const NOT_FOUND_BODY = {
  statusCode: 404,
  code: 'NOT_FOUND',
  message: 'No existe el movimiento 10',
}

/** The shape of `PATCH /api/movements` (feature 22): what changed, already changed. */
export const bulkResult = (movements: Record<string, unknown>[]): Record<string, unknown> => ({
  updated: movements.length,
  movements,
})

/** The same movement marked (or unmarked) as not counted, as the bulk PATCH gives it back. */
export const excluded = (raw: Record<string, unknown>, value = true): Record<string, unknown> =>
  changed(raw, { excludedFromTotals: value })

/**
 * A month whose figures move when movements are marked: the fake subtracts the marked
 * amounts in the ANSWER, never in the client, so a test can tell a refreshed figure
 * from a computed one (C3). It answers both the GET of the month and the bulk PATCH.
 */
export function fakeMonth(seed: readonly Record<string, unknown>[] = MONTH_PAGE.movements) {
  const rows = new Map<number, Record<string, unknown>>(
    seed.map((row) => [row.id as number, { ...row }]),
  )

  const figures = () => {
    let income = 0
    let expense = 0
    for (const row of rows.values()) {
      if (row.excludedFromTotals === true || row.transferId !== null) continue
      if (row.type === 'income') income += Number(row.amount)
      if (row.type === 'expense') expense += Number(row.amount)
    }
    return {
      income: income.toFixed(2),
      expense: expense.toFixed(2),
      net: (income - expense).toFixed(2),
    }
  }

  return {
    rows,
    // Feature 23: it also honours the parameter of the switch, so a test can watch a
    // row leave the month the way the backend would take it out — and the count read
    // (`pageSize=1`, no parameter) gets the total of the WHOLE month, as the contract
    // says. Since 2026-11-06 that parameter is `hideNotCounted=true` (backend feature
    // 68): marked or paired rows go, except a deposit movement that adds something.
    // `excluded=none&transfer=none` hides nothing here on purpose: a switch that went
    // back to them would leave every row on screen and its test would see it.
    movements: (query?: URLSearchParams): Promise<Response> => {
      const hidden = query?.get('hideNotCounted') === 'true'
      const counts = (row: Record<string, unknown>): boolean => {
        const deposit = row.deposit as { countedAmount?: unknown } | null | undefined
        return deposit != null && deposit.countedAmount !== '0.00'
      }
      const movements = [...rows.values()].filter(
        (row) =>
          !hidden || (row.excludedFromTotals !== true && row.transferId === null) || counts(row),
      )
      const pageSize = Number(query?.get('pageSize') ?? 200)
      return Promise.resolve(
        jsonResponse({
          movements: pageSize === 1 ? movements.slice(0, 1) : movements,
          pagination: { page: 1, pageSize, total: movements.length, totalPages: 1 },
          totals: figures(),
        }),
      )
    },
    bulkPatch: (body: unknown): Promise<Response> => {
      const { ids, excludedFromTotals } = (body ?? {}) as {
        ids?: number[]
        excludedFromTotals?: boolean
      }
      const movements = (ids ?? []).flatMap((id) => {
        const row = rows.get(id)
        if (!row) return []
        row.excludedFromTotals = excludedFromTotals
        row.updatedAt = '2026-09-29T10:00:00.000Z'
        return [{ ...row }]
      })
      return Promise.resolve(jsonResponse({ updated: movements.length, movements }))
    },
  }
}

// ─── Feature 31: deposit movements ─────────────────────────────────────────
// Invented, shaped like the contract (`movements[].deposit`, backend feature 57): an
// opening, a cancellation, a maturity whose interest is all that counts, and a doubtful
// maturity, all in October 2026 on the MyInvestor account.

/** The `deposit` object of a resolved opening, cancellation or maturity. */
const resolvedDeposit = (
  kind: 'opening' | 'cancellation' | 'maturity',
  principal: string,
  countedAmount = '0.00',
): Record<string, unknown> => ({
  kind,
  principal,
  countedAmount,
  ambiguous: false,
  reason: null,
  candidateMovementIds: [],
})

const october = (day: string): Record<string, unknown> => ({
  bookingDate: `2026-10-${day}`,
  valueDate: `2026-10-${day}`,
  accountId: 2,
  account: MYINVESTOR,
})

/** Money put into a deposit: counts 0. */
export const DEPOSIT_OPENING = movement({
  ...october('02'),
  id: 50,
  type: 'expense',
  amount: '25000.00',
  description: 'APERTURA DEP. 000001',
  deposit: resolvedDeposit('opening', '25000.00'),
})

/** A deposit cancelled before it matured: its money comes back and counts 0. */
export const DEPOSIT_CANCELLATION = movement({
  ...october('05'),
  id: 51,
  type: 'income',
  amount: '10000.00',
  description: 'CANCELACION DEP. 000002',
  deposit: resolvedDeposit('cancellation', '10000.00'),
})

/** A maturity: 25.037,07 € from the bank, of which only the 37,07 € of interest count. */
export const DEPOSIT_MATURITY = movement({
  ...october('09'),
  id: 52,
  type: 'income',
  amount: '25037.07',
  description: 'INTERESES DEP. 000003',
  deposit: resolvedDeposit('maturity', '25000.00', '37.07'),
})

/** A maturity with no deposit amount found for it: counts 0 for now. */
export const DEPOSIT_DOUBTFUL = movement({
  ...october('14'),
  id: 53,
  type: 'income',
  amount: '15021.30',
  description: 'INTERESES DEP. 000004',
  deposit: {
    kind: 'maturity',
    principal: null,
    countedAmount: '0.00',
    ambiguous: true,
    reason: 'principal_not_found',
    candidateMovementIds: [],
  },
})

/** The four of them, newest first, as the API sends a month. */
export const DEPOSIT_ROWS = [
  DEPOSIT_DOUBTFUL,
  DEPOSIT_MATURITY,
  DEPOSIT_CANCELLATION,
  DEPOSIT_OPENING,
]

/** The backend's figures for October: they never match a sum made from the rows. */
export const DEPOSIT_TOTALS = { income: '203.92', expense: '0.00', net: '203.92' }

/** October 2026: the four deposit movements in one page. */
export const DEPOSIT_MONTH_PAGE = {
  movements: DEPOSIT_ROWS,
  pagination: { page: 1, pageSize: 200, total: 4, totalPages: 1 },
  totals: DEPOSIT_TOTALS,
}

/**
 * A movement as a PATCH answers it: everything but `deposit` and `ownership`, which only
 * a GET carries.
 */
export const asPatchAnswer = (raw: Record<string, unknown>): Record<string, unknown> => {
  const answer = { ...raw }
  delete answer.deposit
  delete answer.ownership
  delete answer.investmentPurchase
  return answer
}

// ─── Feature 35: money between your own accounts ──────────────────────────
// Invented, shaped like the contract (`movements[].ownership`, backend feature 62), all
// in November 2026 on the Bankinter account. No real names, shops nor account numbers.

/** The `ownership` object of a movement. */
const ownershipOf = (
  status: 'own' | 'doubtful' | 'mine' | 'not_mine',
  ownAccountId: number | null,
  ownAccountName: string | null,
  matchedText: string | null,
): Record<string, unknown> => ({ status, ownAccountId, ownAccountName, matchedText })

const november = (day: string): Record<string, unknown> => ({
  bookingDate: `2026-11-${day}`,
  valueDate: `2026-11-${day}`,
})

/** Yours by a form of your name: `ownAccountId` null, as the contract says. Counts 0. */
export const OWN_BY_NAME = movement({
  ...november('03'),
  id: 60,
  type: 'expense',
  amount: '400.00',
  description: 'TRANSF /TITULAR INVENTADO',
  ownership: ownershipOf('own', null, null, 'Titular Inventado'),
})

/** Answered as yours: counts 0. */
export const OWN_ANSWERED_MINE = movement({
  ...november('06'),
  id: 61,
  type: 'income',
  amount: '150.00',
  description: 'TRANSF /BANCO FICTICIO SUR',
  ownership: ownershipOf('mine', 7, 'Ahorro inventado', 'Banco Ficticio Sur'),
})

/** Doubtful: only names the bank of one of your accounts. Still counts. */
export const OWN_DOUBTFUL = movement({
  ...november('10'),
  id: 62,
  type: 'expense',
  amount: '350.00',
  description: 'TRANSF /BANCO FICTICIO NORTE',
  ownership: ownershipOf('doubtful', 4, 'Cartera inventada', 'Banco Ficticio Norte'),
})

/** Answered as not yours: counts like any other movement. */
export const OWN_ANSWERED_NOT_MINE = movement({
  ...november('14'),
  id: 63,
  type: 'expense',
  amount: '80.00',
  description: 'TRANSF /BANCO FICTICIO NORTE PAGO',
  ownership: ownershipOf('not_mine', 4, 'Cartera inventada', 'Banco Ficticio Norte'),
})

/** A deposit opening whose concept also matches your table: the deposit rule wins. */
export const OWN_DEPOSIT_OPENING = movement({
  ...november('18'),
  id: 64,
  type: 'expense',
  accountId: 2,
  account: MYINVESTOR,
  amount: '5000.00',
  description: 'APERTURA DEP. 000006',
  deposit: resolvedDeposit('opening', '5000.00'),
  ownership: ownershipOf('own', 7, 'Ahorro inventado', 'Ahorro inventado'),
})

/** The five of them, newest first, as the API sends a month. */
export const OWN_ROWS = [
  OWN_DEPOSIT_OPENING,
  OWN_ANSWERED_NOT_MINE,
  OWN_DOUBTFUL,
  OWN_ANSWERED_MINE,
  OWN_BY_NAME,
]

/** November 2026: the five in one page, with the backend's figures. */
export const OWN_MONTH_PAGE = {
  movements: OWN_ROWS,
  pagination: { page: 1, pageSize: 200, total: 5, totalPages: 1 },
  totals: { income: '0.00', expense: '430.00', net: '-430.00' },
}

// ─── Investment purchases of MyInvestor (roadmap, loose end 55) ───────────────
// Invented, shaped like the contract (`movements[].investmentPurchase`, backend feature
// 71). None of them counts, certain or not, whatever its `ownership`.

/** A purchase: its concept ends in a number of shares. */
export const PURCHASE_CERTAIN = movement({
  ...november('20'),
  id: 80,
  type: 'expense',
  accountId: 2,
  account: MYINVESTOR,
  amount: '118.65',
  description: 'ETC INVENTADO METAL @ 3',
  investmentPurchase: { certain: true },
})

/** A purchase only because its concept is none of the bank's fixed ones. */
export const PURCHASE_UNCERTAIN = movement({
  ...november('19'),
  id: 81,
  type: 'expense',
  accountId: 2,
  account: MYINVESTOR,
  amount: '240.30',
  description: 'FONDO INVENTADO GLOBAL INDX',
  investmentPurchase: { certain: false },
})

/** A purchase that also names the bank of one of your accounts: it does not count. */
export const PURCHASE_DOUBTFUL_OWN = movement({
  ...november('17'),
  id: 82,
  type: 'expense',
  accountId: 2,
  account: MYINVESTOR,
  amount: '95.10',
  description: 'FONDO BANCO FICTICIO NORTE',
  ownership: ownershipOf('doubtful', 4, 'Cartera inventada', 'Banco Ficticio Norte'),
  investmentPurchase: { certain: false },
})

// ─── Feature 34: where the category came from ─────────────────────────────────

/** The root category the closing of an import puts the expenses in. Not in the tree. */
export const OTHER_EXPENSES = { id: 5, name: 'Otros gastos', kind: 'expense', parentId: null }

/** An expense whose category was set when the import was closed. */
export const CLOSING_EXPENSE = movement({
  id: 16,
  type: 'expense',
  bookingDate: '2026-09-01',
  valueDate: '2026-09-01',
  amount: '48.50',
  description: 'RECIBO /Academia Ficticia Norte',
  categoryId: 5,
  category: OTHER_EXPENSES,
  categorySource: 'closing',
})

// ─── Feature 45: the other movements that contain the same text ──────────────
// `GET /api/movements/:id/similar`, shaped like the contract. Invented values.

/** `GET /api/movements/<id>/similar`. */
export const SIMILAR_PATH = /^\/api\/movements\/(\d+)\/similar$/

/** The answer when nothing else contains its text (the contract's `matchText: null`). */
export const noneLike = (movementId: number): Record<string, unknown> => ({
  movementId,
  matchText: null,
  movements: [],
})

/** One of the other movements that contain the same text, as the contract sends it. */
export const similarMovement = (
  movementId: number,
  description: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> => ({
  movementId,
  accountId: 1,
  description,
  bookingDate: '2026-08-18',
  amount: '3.85',
  categoryId: 1,
  categoryName: 'Food',
  categorySource: 'rule',
  ...overrides,
})

/** Three others of `cafeteria central` for the touched EXPENSE: one set by hand. */
export const SIMILAR_CAFETERIA = {
  movementId: 10,
  matchText: 'cafeteria central',
  movements: [
    similarMovement(31, 'CAFETERÍA CENTRAL 0412'),
    similarMovement(37, 'CAFETERIA CENTRAL PLZ 0419', {
      bookingDate: '2026-08-25',
      amount: '4.10',
      categorySource: 'manual',
    }),
    similarMovement(43, 'CAFETERIA CENTRAL TPV 0502', {
      bookingDate: '2026-07-02',
      amount: '2.95',
      categoryId: null,
      categoryName: null,
      categorySource: null,
    }),
  ],
}

// ─── Feature 47: searching in every month ──────────────────────────────────

/** `bookingDate` DESC, then `daySequence` DESC, then `id` DESC, as the contract says. */
const newestFirst = (a: Record<string, unknown>, b: Record<string, unknown>): number =>
  String(b.bookingDate).localeCompare(String(a.bookingDate)) ||
  Number(b.daySequence) - Number(a.daySequence) ||
  Number(b.id) - Number(a.id)

/**
 * A backend with state for the whole history: it applies the filters of the contract, its
 * order and its pages, and keeps what the two PATCHes write. `totals` is made up and does
 * not add up with the rows on purpose: the screen must paint it as it comes.
 */
export function fakeHistory(seed: readonly Record<string, unknown>[]) {
  const rows = new Map(seed.map((row) => [row.id as number, { ...row }]))
  const matches = (query: URLSearchParams) =>
    [...rows.values()]
      .filter((row) => {
        const day = String(row.bookingDate)
        const text = String(row.description).toLowerCase()
        return (
          day >= (query.get('from') ?? '') &&
          day <= (query.get('to') ?? '9999') &&
          text.includes((query.get('q') ?? '').toLowerCase()) &&
          (query.get('accountId') ?? String(row.accountId)) === String(row.accountId) &&
          (query.get('categoryId') ?? String(row.categoryId)) === String(row.categoryId) &&
          (query.get('uncategorized') !== 'true' || row.categoryId === null) &&
          (query.get('hideNotCounted') !== 'true' ||
            (row.excludedFromTotals !== true && row.transferId === null))
        )
      })
      .sort(newestFirst)
  const write = (id: number, patch: Record<string, unknown>) => {
    const row = changed(rows.get(id) ?? {}, patch)
    rows.set(id, row)
    return asPatchAnswer(row)
  }

  return {
    rows,
    movements: (query: URLSearchParams): Promise<Response> => {
      const found = matches(query)
      const page = Number(query.get('page'))
      const pageSize = Number(query.get('pageSize'))
      // The real backend refuses a page past the last one, it does not answer an empty one.
      if (page > 1 && page > Math.ceil(found.length / pageSize)) {
        return json(VALIDATION_ERROR_BODY, 400)()
      }
      return json({
        movements: found.slice((page - 1) * pageSize, page * pageSize),
        pagination: {
          page,
          pageSize,
          total: found.length,
          totalPages: Math.ceil(found.length / pageSize),
        },
        totals: TOTALS,
      })()
    },
    patch: (id: number, body: unknown): Promise<Response> => {
      const { categoryId } = body as { categoryId: number | null }
      const category = [FOOD, SALARY, GROCERIES].find((one) => one.id === categoryId) ?? null
      return json(write(id, { categoryId, category }))()
    },
    bulkPatch: (body: unknown): Promise<Response> => {
      const { ids, excludedFromTotals } = body as { ids: number[]; excludedFromTotals: boolean }
      return json(bulkResult(ids.map((id) => write(id, { excludedFromTotals }))))()
    },
  }
}

/** `count` uncategorized expenses with the same words, one a day back from 2026-09-30. */
export const manyMatches = (count: number): Record<string, unknown>[] =>
  Array.from({ length: count }, (_, i) => {
    const day = new Date(Date.UTC(2026, 8, 30 - i)).toISOString().slice(0, 10)
    return movement({
      id: 1000 + i,
      type: 'expense',
      bookingDate: day,
      valueDate: day,
      amount: '23.47',
      description: `RECIBO GIMNASIO ${1000 + i}`,
    })
  })

/** Three movements that contain `gimnasio`, one per month and over two years, and one not. */
export const GYM_SEPTEMBER = movement({
  id: 91,
  type: 'expense',
  bookingDate: '2026-09-03',
  valueDate: '2026-09-03',
  amount: '31.90',
  description: 'RECIBO GIMNASIO NORTE',
})
export const GYM_MARCH = movement({
  id: 92,
  type: 'expense',
  bookingDate: '2026-03-05',
  valueDate: '2026-03-05',
  amount: '29.90',
  description: 'RECIBO GIMNASIO NORTE',
  categoryId: 1,
  category: FOOD,
})
export const GYM_LAST_YEAR = movement({
  id: 93,
  type: 'expense',
  bookingDate: '2025-11-04',
  valueDate: '2025-11-04',
  amount: '27.45',
  description: 'MATRICULA GIMNASIO NORTE',
  accountId: 2,
  account: MYINVESTOR,
})
export const GYM_HISTORY = [GYM_SEPTEMBER, GYM_MARCH, GYM_LAST_YEAR, EXPENSE]
