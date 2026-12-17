import { vi } from 'vitest'

// Raw API payloads for the transfers tests (feature 24), shaped like
// gastos-backend/docs/api-contract.md → GET /api/transfers[/ambiguous]. They stay raw
// JSON: the tests push them through the service, which is what proves the boundary.
//
// The two fines and the three good pairs carry the ids and booking dates of real
// movements read (GET only) on 2026-10-02; the IBANs are made up, and the Bizum
// descriptions of the fines carry nobody's name: no test needs more than the word.
// The doubtful groups are fabricated: the real data had none.

const BANKINTER = {
  id: 8127,
  iban: 'ES0000000000000000006182',
  bank: 'bankinter',
  alias: 'bankinter ···6182',
  type: 'checking',
}
const N26 = {
  id: 6205,
  iban: 'DE00000000000000007719',
  bank: 'n26',
  alias: 'n26 ···7719',
  type: 'checking',
}
const OPENBANK = {
  id: 7318,
  iban: 'ES0000000000000000003954',
  bank: 'openbank',
  alias: 'openbank ···3954',
  type: 'checking',
}

type Raw = Record<string, unknown>

const leg = (
  id: number,
  type: 'expense' | 'income',
  account: typeof BANKINTER,
  bookingDate: string,
  amount: string,
  description: string,
  transferId: string,
  extra: Raw = {},
): Raw => ({
  id,
  type,
  bookingDate,
  valueDate: bookingDate,
  amount,
  description,
  balanceAfter: null,
  currency: 'EUR',
  note: null,
  accountId: account.id,
  account,
  categoryId: null,
  category: null,
  paymentMethod: null,
  origin: 'imported',
  status: 'pending_review',
  excludedFromTotals: false,
  transferId,
  daySequence: 1,
  createdAt: '2026-09-11T19:23:40.908Z',
  updatedAt: '2026-09-11T19:23:50.206Z',
  ...extra,
})

const pair = (transferId: string, expense: Raw, income: Raw): Raw => ({
  transferId,
  movements: [expense, income],
})

/** The 100,00 € fine: paid from n26, paid back by somebody else's Bizum to openbank. */
export const FINE_100_ID = 'fine-100'
export const FINE_100 = pair(
  FINE_100_ID,
  leg(33339, 'expense', N26, '2025-06-30', '100.00', 'AYTO MADRID PAGO INTER', FINE_100_ID),
  leg(
    24377,
    'income',
    OPENBANK,
    '2025-06-27',
    '100.00',
    'BIZUM DE <persona> CONCEPTO multa',
    FINE_100_ID,
  ),
)

/** The 50,00 € fine, same story. */
export const FINE_50_ID = 'fine-50'
export const FINE_50 = pair(
  FINE_50_ID,
  leg(33108, 'expense', N26, '2024-09-14', '50.00', 'DGT SANCIONES INTERNET', FINE_50_ID),
  leg(
    24441,
    'income',
    OPENBANK,
    '2024-09-17',
    '50.00',
    'BIZUM DE <persona> CONCEPTO multa',
    FINE_50_ID,
  ),
)

export const GOOD_1_ID = '1112afec-c0c5-46e4-a712-3c009e50b89a'
export const GOOD_1 = pair(
  GOOD_1_ID,
  leg(42369, 'expense', BANKINTER, '2026-09-09', '1000.00', 'TRANS INM/ N26', GOOD_1_ID),
  leg(42519, 'income', N26, '2026-09-09', '1000.00', 'JUAN JOSE ROMERO RAMOS - INGRESO', GOOD_1_ID),
)

export const GOOD_2_ID = '016b67aa-76d5-4388-92cb-f213edb127a2'
export const GOOD_2 = pair(
  GOOD_2_ID,
  leg(42377, 'expense', BANKINTER, '2026-08-25', '1000.00', 'TRANS INM/ Openbank', GOOD_2_ID),
  leg(
    42526,
    'income',
    OPENBANK,
    '2026-08-25',
    '1000.00',
    'TRANSFERENCIA INMEDIATA DE JUAN JOSE ROMERO RAMOS CONCEPTO INGRESO ING',
    GOOD_2_ID,
  ),
)

export const GOOD_3_ID = '05f79ffa-895d-4da3-b9ea-e9094c6a6f94'
export const GOOD_3 = pair(
  GOOD_3_ID,
  leg(42383, 'expense', BANKINTER, '2026-08-06', '1000.00', 'TRANS INM/ N26', GOOD_3_ID),
  leg(21906, 'income', N26, '2026-08-04', '1000.00', 'JUAN JOSE ROMERO RAMOS - INGRESO', GOOD_3_ID),
)

export const GOOD_PAIRS = [GOOD_1, GOOD_2, GOOD_3]

/** Four pairs in the backend's order: the fine sits third, among the good ones. */
export const FOUR_PAIRS = { pairs: [GOOD_1, GOOD_2, FINE_100, GOOD_3] }
export const NO_PAIRS = { pairs: [] }

/** The same pair with some legs marked as not counted. */
export const marked = (raw: Raw, out: boolean, into: boolean): Raw => {
  const [expense, income] = raw.movements as [Raw, Raw]
  return {
    ...raw,
    movements: [
      { ...expense, excludedFromTotals: out },
      { ...income, excludedFromTotals: into },
    ],
  }
}

const doubtful = (
  id: number,
  type: 'expense' | 'income',
  account: typeof BANKINTER,
  bookingDate: string,
  description: string,
): Raw => ({
  id,
  accountId: account.id,
  accountAlias: account.alias,
  accountBank: account.bank,
  accountIban: account.iban,
  type,
  bookingDate,
  description,
})

/** Fabricated: the simplest group, one out and one in, different accounts. */
export const GROUP_OF_2 = {
  amount: '250.00',
  movements: [
    doubtful(701, 'expense', BANKINTER, '2026-08-01', 'TRANSFERENCIA'),
    doubtful(702, 'income', N26, '2026-08-09', 'ABONO'),
  ],
}

/** Fabricated: one out and two candidates in (the contract's own example shape). */
export const GROUP_OF_3 = {
  amount: '500.00',
  movements: [
    doubtful(812, 'expense', BANKINTER, '2026-08-01', 'TRANSFERENCIA'),
    doubtful(840, 'income', OPENBANK, '2026-08-01', 'TRANSFERENCIA RECIBIDA'),
    doubtful(841, 'income', N26, '2026-08-02', 'ABONO'),
  ],
}

/**
 * Fabricated: two outs and two ins, interleaved, and one in (904) lives in the same
 * account as one out (901) — the pair the contract would answer 400 to.
 */
export const GROUP_OF_4 = {
  amount: '300.00',
  movements: [
    doubtful(901, 'expense', BANKINTER, '2026-07-01', 'TRASPASO A'),
    doubtful(903, 'income', N26, '2026-07-01', 'INGRESO A'),
    doubtful(902, 'expense', OPENBANK, '2026-07-02', 'TRASPASO B'),
    doubtful(904, 'income', BANKINTER, '2026-07-02', 'INGRESO B'),
  ],
}

/** Fabricated and not something the contract produces: only one column has movements. */
export const GROUP_ONE_SIDED = {
  amount: '75.00',
  movements: [
    doubtful(951, 'expense', BANKINTER, '2026-06-01', 'TRASPASO'),
    doubtful(952, 'expense', OPENBANK, '2026-06-01', 'TRASPASO'),
  ],
}

export const ambiguous = (...groups: Raw[]): Raw => ({
  ambiguousCount: groups.length,
  ambiguous: groups,
})
export const NO_AMBIGUOUS = ambiguous()

// ─── Feature 35: doubtful movements of own money ──────────────────────────
// Invented, shaped like the contract (`GET /api/movements`, `ownership`, backend feature
// 62): no real names, shops nor account numbers.

const doubtfulOwn = (
  id: number,
  type: 'expense' | 'income',
  account: typeof BANKINTER,
  bookingDate: string,
  amount: string,
  description: string,
  ownAccountName: string,
  matchedText: string,
): Raw => ({
  ...leg(id, type, account, bookingDate, amount, description, '', { transferId: null }),
  categorySource: null,
  status: 'confirmed',
  deposit: null,
  ownership: { status: 'doubtful', ownAccountId: 4, ownAccountName, matchedText },
  investmentPurchase: null,
})

/** An expense that only names the bank of one of your accounts. */
export const DOUBTFUL_OWN_OUT = doubtfulOwn(
  9101,
  'expense',
  BANKINTER,
  '2026-10-13',
  '350.00',
  'TRANSF /BANCO FICTICIO NORTE',
  'Cartera inventada',
  'Banco Ficticio Norte',
)

/** An income that does the same, in another account. */
export const DOUBTFUL_OWN_IN = doubtfulOwn(
  9102,
  'income',
  N26,
  '2026-10-08',
  '120.50',
  'ABONO BANCO FICTICIO NORTE',
  'Cartera inventada',
  'Banco Ficticio Norte',
)

/** A page of `GET /api/movements?ownership=doubtful`, newest first. */
export const doubtfulPage = (...movements: Raw[]): Raw => ({
  movements,
  pagination: {
    page: 1,
    pageSize: 200,
    total: movements.length,
    totalPages: movements.length === 0 ? 0 : 1,
  },
  totals: { income: '0.00', expense: '0.00', net: '0.00' },
})
export const NO_DOUBTFUL_OWN = doubtfulPage()
export const TWO_DOUBTFUL_OWN = doubtfulPage(DOUBTFUL_OWN_OUT, DOUBTFUL_OWN_IN)

/** What `PATCH /api/movements/:id` answers: the movement, without `deposit` nor `ownership`. */
export const answeredMovement = (raw: Raw): Raw => {
  const answer = { ...raw }
  delete answer.deposit
  delete answer.ownership
  delete answer.investmentPurchase
  return answer
}

/** The 201 of `POST /api/transfers`. */
export const linked = (transferId: string): Raw => ({ transferId, movements: [] })

/** The backend's own error bodies, in Spanish as the real ones. */
export const NOT_FOUND_BODY = {
  statusCode: 404,
  code: 'NOT_FOUND',
  message: 'Ningún movimiento lleva ese transferId',
}
export const CONFLICT_BODY = {
  statusCode: 409,
  code: 'CONFLICT',
  message: 'Alguna de las dos piernas ya tiene transferId',
}
export const VALIDATION_BODY = {
  statusCode: 400,
  code: 'VALIDATION_ERROR',
  message: 'Las dos piernas son de la misma cuenta',
}
export const SERVER_ERROR_BODY = {
  statusCode: 500,
  code: 'INTERNAL_SERVER_ERROR',
  message: 'Error interno',
}

/** Every Spanish backend message above: none may ever reach the screen. */
export const BACKEND_MESSAGES = [
  NOT_FOUND_BODY.message,
  CONFLICT_BODY.message,
  VALIDATION_BODY.message,
  SERVER_ERROR_BODY.message,
]

type Answer = () => Promise<Response>

export const json =
  (body: unknown, status = 200): Answer =>
  () =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

export const noContent: Answer = () => Promise.resolve(new Response(null, { status: 204 }))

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
  /** The querystring, only when there is one (feature 35: `GET /api/movements`). */
  query?: string
  /** The body exactly as it travelled, so a test can read it letter by letter. */
  rawBody?: string
}

export const TRANSFERS = '/api/transfers'
export const AMBIGUOUS = '/api/transfers/ambiguous'
export const MOVEMENTS = '/api/movements'

/**
 * Mocks the HTTP boundary and records every call. Anything that is not one of the calls
 * of the screen is rejected, so nothing can leave towards a real backend. Since feature
 * 35: `GET /api/movements?ownership=doubtful` (both page sizes; empty by default) and
 * `PATCH /api/movements/:id`.
 */
export function mockApi(answers: {
  pairs?: Answer
  ambiguous?: Answer
  link?: Answer
  unlink?: Answer
  doubtful?: Answer
  answer?: Answer
}) {
  const calls: ApiCall[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = new URL(String(input))
    const method = init?.method ?? 'GET'
    const rawBody = typeof init?.body === 'string' ? init.body : undefined
    const query = url.search.replace(/^\?/, '')
    calls.push(
      query === ''
        ? { method, path: url.pathname, rawBody }
        : { method, path: url.pathname, query, rawBody },
    )
    if (
      method === 'GET' &&
      url.pathname === MOVEMENTS &&
      url.searchParams.get('ownership') === 'doubtful'
    ) {
      return (answers.doubtful ?? json(NO_DOUBTFUL_OWN))()
    }
    if (method === 'PATCH' && url.pathname.startsWith(`${MOVEMENTS}/`) && answers.answer) {
      return answers.answer()
    }
    if (method === 'GET' && url.pathname === TRANSFERS) return (answers.pairs ?? json(NO_PAIRS))()
    if (method === 'GET' && url.pathname === AMBIGUOUS) {
      return (answers.ambiguous ?? json(NO_AMBIGUOUS))()
    }
    if (method === 'POST' && url.pathname === TRANSFERS && answers.link) return answers.link()
    if (method === 'DELETE' && url.pathname.startsWith(`${TRANSFERS}/`) && answers.unlink) {
      return answers.unlink()
    }
    return Promise.reject(new TypeError(`unexpected ${method} ${url.pathname}`))
  })
  return {
    calls,
    /** `METHOD path` of every call, in order. */
    log: () => calls.map((call) => `${call.method} ${call.path}`),
    reads: (path: string) => calls.filter((c) => c.method === 'GET' && c.path === path).length,
    writes: () => calls.filter((call) => call.method !== 'GET'),
  }
}
