import { vi } from 'vitest'

import type { Answer } from './fixtures'

// Raw `GET /api/last-imports` payloads for the last imports window (feature 42), shaped
// like the example of gastos-backend/docs/api-contract.md. Invented values. Tests parse
// them through the service, so they stay raw JSON here.

export const GET_LAST_IMPORTS = 'GET /api/last-imports'

/**
 * Two banks, in the order the backend sends them (accounts by bank and id, products by
 * bank and name), so that one response shows every case at once:
 * - bankinter: an account with one gap, and an interest account with no gaps;
 * - myinvestor: an account with no movements, a fund with two gaps and a deposit that
 *   is not expected every month.
 */
export function lastImports() {
  return {
    asOf: '2026-11-08',
    accounts: [
      {
        accountId: 3,
        bank: 'bankinter',
        alias: 'Cuenta nómina',
        dataUntil: '2026-10-27',
        importedAt: '2026-11-03',
        expectedMonthly: true,
        gaps: [{ from: '2026-06-14', to: '2026-07-22' }],
      },
      {
        accountId: 8,
        bank: 'myinvestor',
        alias: 'Cuenta MyInvestor',
        dataUntil: null,
        importedAt: null,
        expectedMonthly: true,
        gaps: [],
      },
    ],
    products: [
      {
        productId: 12,
        bank: 'bankinter',
        name: 'Cuenta Remunerada',
        type: 'savings_account',
        maturityDate: null,
        dataUntil: '2026-10-31',
        importedAt: '2026-11-03',
        expectedMonthly: true,
        gaps: [],
      },
      {
        productId: 7,
        bank: 'myinvestor',
        name: 'Fondo Indexado Global',
        type: 'fund',
        maturityDate: null,
        dataUntil: '2026-10-14',
        importedAt: '2026-10-16',
        expectedMonthly: true,
        gaps: [
          { from: '2026-03-01', to: '2026-04-30' },
          { from: '2026-09-01', to: '2026-09-30' },
        ],
      },
      {
        productId: 9,
        bank: 'myinvestor',
        name: 'Depósito 12 meses',
        type: 'deposit',
        maturityDate: '2027-05-20',
        dataUntil: null,
        importedAt: '2026-05-21',
        expectedMonthly: false,
        gaps: [],
      },
    ],
  }
}

/** A base with no accounts and no products: 200 with both lists empty. */
export function emptyLastImports() {
  return { asOf: '2026-11-08', accounts: [], products: [] }
}

/**
 * A fetch that answers only `GET /api/last-imports`, with `answer` each time; any other
 * call is rejected. Every call is recorded as `METHOD path?query`.
 */
export function mockLastImports(answer: Answer) {
  const calls: string[] = []
  const requests: { url: URL; init: RequestInit | undefined }[] = []
  const spy = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = new URL(String(input))
    const method = init?.method ?? 'GET'
    calls.push(`${method} ${url.pathname}${url.search}`)
    requests.push({ url, init })
    return method === 'GET' && url.pathname === '/api/last-imports'
      ? answer()
      : Promise.reject(new TypeError(`unexpected ${method} ${url.pathname}`))
  })
  const count = () => calls.filter((call) => call === GET_LAST_IMPORTS).length
  return { calls, requests, spy, count }
}
