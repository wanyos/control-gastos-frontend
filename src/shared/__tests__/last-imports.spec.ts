import { describe, it, expect, vi, afterEach } from 'vitest'

import { ValidationError } from '@/shared/errors'
import { LAST_IMPORTS_PATH, getLastImports, parseLastImports } from '@/shared/last-imports'

// `GET /api/last-imports` moved here from `features/import/service.ts` in feature 46, with
// the tests it had there (feature 42, R3 and R12): the last imports window and Net Worth
// read it.

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
}

/** Shaped like the contract example. Invented values. */
function lastImports() {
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

describe('shared/last-imports', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('maps every field of the last imports contract example', async () => {
    const raw = lastImports()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(raw))

    const result = await getLastImports()

    // Every field kept as it came, nulls included; nothing added or dropped.
    expect(result).toEqual(raw)
    expect(result.accounts[1]?.dataUntil).toBeNull()
    expect(result.products[2]?.maturityDate).toBe('2027-05-20')
    expect(result.products[1]?.gaps).toEqual([
      { from: '2026-03-01', to: '2026-04-30' },
      { from: '2026-09-01', to: '2026-09-30' },
    ])
  })

  it('asks the last imports path with no method, body or query', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(lastImports()))

    await getLastImports()

    expect(spy).toHaveBeenCalledTimes(1)
    const [url, init] = spy.mock.calls[0] as [URL, RequestInit | undefined]
    const parsed = new URL(String(url))
    expect(parsed.pathname).toBe('/api/last-imports')
    expect(parsed.pathname).toBe(LAST_IMPORTS_PATH)
    expect(parsed.search).toBe('')
    expect(init?.method).toBeUndefined()
    expect(init?.body).toBeUndefined()
  })

  it('rejects a last imports response that does not match the contract', async () => {
    const withProduct = (patch: Record<string, unknown>) => {
      const raw = lastImports()
      return { ...raw, products: [{ ...raw.products[0], ...patch }] }
    }
    const withAccount = (patch: Record<string, unknown>) => {
      const raw = lastImports()
      return { ...raw, accounts: [{ ...raw.accounts[0], ...patch }] }
    }

    expect(() => parseLastImports(withProduct({ type: 'crypto' }))).toThrow(
      'GET /api/last-imports: products[0].type is not one of fund | etf | managed_portfolio | deposit | savings_account',
    )
    expect(() => parseLastImports(withAccount({ dataUntil: '15/10/2026' }))).toThrow(
      'GET /api/last-imports: accounts[0].dataUntil is not a YYYY-MM-DD date',
    )
    expect(() =>
      parseLastImports(withProduct({ gaps: [{ from: '2026-09-01', to: '2026-9-30' }] })),
    ).toThrow('GET /api/last-imports: products[0].gaps[0].to is not a YYYY-MM-DD date')
    expect(() => parseLastImports(withAccount({ gaps: {} }))).toThrow(
      'GET /api/last-imports: accounts[0].gaps is not an array',
    )
    expect(() => parseLastImports({ ...lastImports(), products: null })).toThrow(ValidationError)

    // Through the request too: the caller gets a ValidationError, as with a failure.
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(withProduct({ type: 'crypto' })))
    await expect(getLastImports()).rejects.toBeInstanceOf(ValidationError)
  })
})
