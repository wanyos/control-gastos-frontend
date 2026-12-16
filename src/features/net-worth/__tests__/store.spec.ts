import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { AppError, API_HTTP, API_NETWORK, UNKNOWN, ValidationError } from '@/shared/errors'
import { LAST_IMPORTS_PATH } from '@/shared/last-imports'

import { NET_WORTH_PATH } from '../service'
import { useNetWorthStore } from '../store'
import { accountLastImports, coherentNetWorth } from './fixtures'

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
}

type Answer = () => Promise<Response>

const pathOf = (input: unknown) => new URL(String(input)).pathname

/** `GET /api/last-imports` gets `lastImports`; any other call, `netWorth`. */
function mockApi(netWorth: Answer, lastImports: Answer) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation((input) =>
      pathOf(input) === LAST_IMPORTS_PATH ? lastImports() : netWorth(),
    )
}

/** A response that only arrives when the test says so. */
function deferred() {
  let resolve: (response: Response) => void = () => {}
  const promise = new Promise<Response>((r) => (resolve = r))
  return { answer: () => promise, resolve }
}

describe('useNetWorthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('load() fetches the net worth once and keeps it (R1)', async () => {
    const fetchSpy = mockApi(
      () => Promise.resolve(jsonResponse(coherentNetWorth())),
      () => Promise.resolve(jsonResponse(accountLastImports())),
    )
    const store = useNetWorthStore()

    await store.load()

    // Feature 46: the dates of each account are the second request, and the only other.
    const paths = fetchSpy.mock.calls.map(([input]) => pathOf(input))
    expect(paths.filter((path) => path === NET_WORTH_PATH)).toHaveLength(1)
    expect(paths).toHaveLength(2)
    expect(store.netWorth).toEqual(coherentNetWorth())
    expect(store.error).toBeNull()
  })

  it('is loading while the request is in flight, and not after (R2)', async () => {
    const netWorth = deferred()
    mockApi(netWorth.answer, () => Promise.resolve(jsonResponse(accountLastImports())))
    const store = useNetWorthStore()

    const loading = store.load()
    expect(store.isLoading).toBe(true)

    netWorth.resolve(jsonResponse(coherentNetWorth()))
    await loading
    expect(store.isLoading).toBe(false)
  })

  it('keeps the ApiError instance of an HTTP failure and does not rethrow (R3)', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(jsonResponse({ message: 'boom' }, { status: 500 })),
    )
    const store = useNetWorthStore()

    await expect(store.load()).resolves.toBeUndefined()

    expect(store.error).toBeInstanceOf(AppError)
    expect(store.error?.code).toBe(API_HTTP)
    expect(store.error?.message).toBe('HTTP 500: boom')
    expect(store.netWorth).toBeNull()
    expect(store.isLoading).toBe(false)
  })

  it('normalizes a non-Error rejection with toAppError (R3)', async () => {
    const store = useNetWorthStore()
    const client = () => Promise.reject('plain string') as never

    await store.load(client)

    expect(store.error).toBeInstanceOf(AppError)
    expect(store.error?.code).toBe(UNKNOWN)
    expect(store.error?.message).toBe('plain string')
  })

  it('clears a previous error when a later load succeeds', async () => {
    const store = useNetWorthStore()
    await store.load(() => Promise.reject(new Error('down')) as never)
    expect(store.error).not.toBeNull()

    await store.load(<T>() => Promise.resolve(coherentNetWorth() as T))

    expect(store.error).toBeNull()
    expect(store.netWorth?.total).toBe('39924.05')
  })

  // Feature 39: the deposits are read by the Investments screen, not with the net worth.
  it('does not ask for the deposits', async () => {
    const fetchSpy = mockApi(
      () => Promise.resolve(jsonResponse(coherentNetWorth())),
      () => Promise.resolve(jsonResponse(accountLastImports())),
    )
    const store = useNetWorthStore()

    await store.load()

    const paths = fetchSpy.mock.calls.map(([input]) => pathOf(input))
    // Feature 46 added the dates of each account, and nothing else.
    expect(paths).toEqual([NET_WORTH_PATH, LAST_IMPORTS_PATH])
    expect(paths).not.toContain('/api/investments/deposits')
    expect(Object.keys(store.$state)).toEqual([
      'netWorth',
      'isLoading',
      'error',
      'lastImports',
      'lastImportsError',
    ])
  })

  // Feature 46: the dates of each account come with the net worth, with their own error.
  describe('the dates of each account (feature 46)', () => {
    it('asks the net worth and the dates at once, before either answers', async () => {
      const netWorth = deferred()
      const dates = deferred()
      const fetchSpy = mockApi(netWorth.answer, dates.answer)
      const store = useNetWorthStore()

      const loading = store.load()
      await vi.waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(2))

      expect(fetchSpy.mock.calls.map(([input]) => pathOf(input))).toEqual([
        NET_WORTH_PATH,
        LAST_IMPORTS_PATH,
      ])
      netWorth.resolve(jsonResponse(coherentNetWorth()))
      dates.resolve(jsonResponse(accountLastImports()))
      await loading
      expect(store.lastImports?.accounts.map((entry) => entry.dataUntil)).toEqual([
        '2026-08-27',
        '2026-08-19',
        '2026-07-30',
      ])
      expect(store.lastImportsError).toBeNull()
    })

    it('has the net worth ready while the dates have not answered', async () => {
      const dates = deferred()
      mockApi(() => Promise.resolve(jsonResponse(coherentNetWorth())), dates.answer)
      const store = useNetWorthStore()

      const loading = store.load()
      await vi.waitFor(() => expect(store.netWorth).not.toBeNull())

      expect(store.isLoading).toBe(false)
      expect(store.lastImports).toBeNull()
      expect(store.lastImportsError).toBeNull()

      dates.resolve(jsonResponse(accountLastImports()))
      await loading
      expect(store.lastImports).not.toBeNull()
    })

    it.each<[string, Answer, string]>([
      ['network down', () => Promise.reject(new TypeError('Failed to fetch')), API_NETWORK],
      [
        'HTTP 500',
        () => Promise.resolve(jsonResponse({ message: 'boom' }, { status: 500 })),
        API_HTTP,
      ],
    ])('keeps a failure of the dates apart from the net worth (%s)', async (_n, answer, code) => {
      mockApi(() => Promise.resolve(jsonResponse(coherentNetWorth())), answer)
      const store = useNetWorthStore()

      await expect(store.load()).resolves.toBeUndefined()

      expect(store.lastImportsError?.code).toBe(code)
      expect(store.lastImports).toBeNull()
      expect(store.error).toBeNull()
      expect(store.isLoading).toBe(false)
      expect(store.netWorth).toEqual(coherentNetWorth())
    })

    it('keeps an answer off the contract as a failure of the dates', async () => {
      mockApi(
        () => Promise.resolve(jsonResponse(coherentNetWorth())),
        () => Promise.resolve(jsonResponse({ ...accountLastImports(), accounts: null })),
      )
      const store = useNetWorthStore()

      await store.load()

      expect(store.lastImportsError).toBeInstanceOf(ValidationError)
      expect(store.error).toBeNull()
      expect(store.netWorth).not.toBeNull()
    })

    it('never throws when both requests fail', async () => {
      mockApi(
        () => Promise.reject(new TypeError('Failed to fetch')),
        () => Promise.reject(new TypeError('Failed to fetch')),
      )
      const store = useNetWorthStore()

      await expect(store.load()).resolves.toBeUndefined()

      expect(store.error?.code).toBe(API_NETWORK)
      expect(store.lastImportsError?.code).toBe(API_NETWORK)
    })

    it('forgets the dates of before while a new load waits for them', async () => {
      const second = deferred()
      let call = 0
      mockApi(
        () => Promise.resolve(jsonResponse(coherentNetWorth())),
        () => (++call === 1 ? Promise.reject(new TypeError('Failed to fetch')) : second.answer()),
      )
      const store = useNetWorthStore()
      await store.load()
      expect(store.lastImportsError).not.toBeNull()

      const loading = store.load()

      expect(store.lastImportsError).toBeNull()
      expect(store.lastImports).toBeNull()
      second.resolve(jsonResponse(accountLastImports()))
      await loading
      expect(store.lastImports).not.toBeNull()
    })

    it('does not let a late answer of an older load overwrite the newer one', async () => {
      const older = deferred()
      const newer = deferred()
      const answers = [older.answer, newer.answer]
      mockApi(
        () => Promise.resolve(jsonResponse(coherentNetWorth())),
        () => answers.shift()!(),
      )
      const store = useNetWorthStore()
      const first = store.load()
      const second = store.load()

      const fresh = accountLastImports()
      fresh.accounts[0]!.dataUntil = '2026-09-10'
      newer.resolve(jsonResponse(fresh))
      await second
      older.resolve(jsonResponse(accountLastImports()))
      await first

      expect(store.lastImports?.accounts[0]?.dataUntil).toBe('2026-09-10')
    })

    it('does not let a late failure of an older load overwrite the newer answer', async () => {
      const older = deferred()
      const answers = [older.answer, () => Promise.resolve(jsonResponse(accountLastImports()))]
      mockApi(
        () => Promise.resolve(jsonResponse(coherentNetWorth())),
        () => answers.shift()!(),
      )
      const store = useNetWorthStore()
      const first = store.load()
      await store.load()

      older.resolve(jsonResponse({ message: 'boom' }, { status: 500 }))
      await first

      expect(store.lastImportsError).toBeNull()
      expect(store.lastImports).not.toBeNull()
    })
  })
})
