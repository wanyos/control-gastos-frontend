import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'

import { investmentGains } from '@/features/investments/__tests__/fixtures'
import { useInvestmentsStore } from '@/features/investments/store'
import { needsAttention } from '@/features/needs-attention/__tests__/fixtures'
import { useNeedsAttentionStore } from '@/features/needs-attention/store'
import { accountLastImports, coherentNetWorth } from '@/features/net-worth/__tests__/fixtures'
import { useNetWorthStore } from '@/features/net-worth/store'
import { useOverviewStore } from '@/features/overview/store'
import { useReviewStore } from '@/features/review/store'
import StatementView from '@/features/statement/views/StatementView.vue'
import { useTransfersStore } from '@/features/transfers/store'
import { ApiError, ValidationError } from '@/shared/errors'

import { useImportStore } from '../store'
import {
  DRIVE_ERROR_BODY,
  FULL_REPORT,
  IMPORT_RUNNING_BODY,
  GET_DOUBTFUL,
  GET_MOVEMENTS,
  GET_NET_WORTH,
  GET_PENDING,
  PENDING_COUNT_PAGE,
  PENDING_NONE,
  PENDING_TWO,
  POST_IMPORT,
  deferred,
  doubtfulIdsPage,
  json,
  jsonResponse,
  mockApi,
  networkDown,
} from './fixtures'
import { GET_LAST_IMPORTS } from './lastImportsFixtures'

/** What each investment gains (feature 40), asked by the Investments screen. */
const GET_GAINS = 'GET /api/investments/gains'

/** `GET /api/movements` over a base with nothing in it (feature 25). */
const EMPTY_MOVEMENTS_PAGE = {
  movements: [],
  pagination: { page: 1, pageSize: 1, total: 0, totalPages: 0 },
  totals: { income: '0.00', expense: '0.00', net: '0.00' },
}

/** Opens the dialog on 2 pending files and leaves it at the confirmation. */
async function atConfirm(store: ReturnType<typeof useImportStore>) {
  await store.open()
  expect(store.flow.step).toBe('confirm')
}

describe('useImportStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('refreshPending (R2)', () => {
    it('makes one GET and keeps the pending files', async () => {
      const api = mockApi({ pending: json(PENDING_TWO) })
      const store = useImportStore()

      await store.refreshPending()

      expect(api.calls).toEqual([GET_PENDING])
      expect(store.pending?.totalPending).toBe(2)
    })

    it('leaves pending at null on a failure without throwing', async () => {
      mockApi({ pending: json(DRIVE_ERROR_BODY, 503) })
      const store = useImportStore()
      store.pending = { totalPending: 3, banks: [] }

      await expect(store.refreshPending()).resolves.toBeUndefined()

      expect(store.pending).toBeNull()
    })
  })

  describe('open and check (R2, R4, R5, R6)', () => {
    it('goes through checking with a single GET', async () => {
      const pending = deferred()
      const api = mockApi({ pending: pending.answer })
      const store = useImportStore()

      const opening = store.open()

      expect(store.flow.step).toBe('checking')
      pending.resolve(jsonResponse(PENDING_TWO))
      await opening
      expect(api.calls).toEqual([GET_PENDING])
    })

    it('ends up to date with 0 pending and never POSTs', async () => {
      const api = mockApi({ pending: json(PENDING_NONE) })
      const store = useImportStore()

      await store.open()

      expect(store.flow.step).toBe('upToDate')
      expect(api.count(POST_IMPORT)).toBe(0)
    })

    it('asks for confirmation with the pending files and refreshes the known pending', async () => {
      mockApi({ pending: json(PENDING_TWO) })
      const store = useImportStore()

      await store.open()

      expect(store.flow).toEqual({ step: 'confirm', pending: PENDING_TWO })
      expect(store.pending).toEqual(PENDING_TWO)
    })

    it('does nothing when the dialog is already open', async () => {
      const api = mockApi({ pending: json(PENDING_TWO) })
      const store = useImportStore()
      await store.open()

      await store.open()

      expect(api.count(GET_PENDING)).toBe(1)
    })

    it('fails as drive on a 503 DRIVE_CONNECTION_ERROR and forgets the pending files', async () => {
      mockApi({ pending: json(DRIVE_ERROR_BODY, 503) })
      const store = useImportStore()
      store.pending = { totalPending: 3, banks: [] }

      await store.open()

      expect(store.flow).toMatchObject({ step: 'checkFailed', kind: 'drive' })
      expect(store.pending).toBeNull()
    })

    it.each([
      ['a 500', json({ statusCode: 500, code: 'INTERNAL_SERVER_ERROR', message: 'x' }, 500)],
      ['a network failure', networkDown],
      ['a response that does not validate', json({ totalPending: 'two', banks: [] })],
    ])('fails as server on %s', async (_name, answer) => {
      mockApi({ pending: answer })
      const store = useImportStore()

      await store.open()

      expect(store.flow).toMatchObject({ step: 'checkFailed', kind: 'server' })
    })

    it('ignores a check that answers after the dialog was closed', async () => {
      const pending = deferred()
      mockApi({ pending: pending.answer })
      const store = useImportStore()

      const opening = store.open()
      store.close()
      pending.resolve(jsonResponse(PENDING_TWO))
      await opening

      expect(store.flow.step).toBe('closed')
      expect(store.pending).toEqual(PENDING_TWO)
    })

    it('retry from checkFailed checks again with one more GET', async () => {
      let answer = json(DRIVE_ERROR_BODY, 503)
      const api = mockApi({ pending: () => answer() })
      const store = useImportStore()
      await store.open()
      expect(store.flow.step).toBe('checkFailed')
      answer = json(PENDING_TWO)

      const retrying = store.retry()

      expect(store.flow.step).toBe('checking')
      await retrying
      expect(store.flow.step).toBe('confirm')
      expect(api.count(GET_PENDING)).toBe(2)
    })
  })

  describe('start (R7, R8, R11, R12)', () => {
    it('makes exactly one POST however many times it is called', async () => {
      const post = deferred()
      const api = mockApi({ pending: json(PENDING_TWO), import: post.answer })
      const store = useImportStore()
      await atConfirm(store)

      const first = store.start()
      void store.start()
      void store.start()

      expect(store.flow).toEqual({ step: 'importing', fileCount: 2 })
      await flushPromises()
      expect(api.count(POST_IMPORT)).toBe(1)
      post.resolve(jsonResponse(FULL_REPORT))
      await first
      expect(api.count(POST_IMPORT)).toBe(1)
    })

    it('does not close while importing', async () => {
      const post = deferred()
      mockApi({ pending: json(PENDING_TWO), import: post.answer })
      const store = useImportStore()
      await atConfirm(store)
      void store.start()

      store.close()

      expect(store.flow.step).toBe('importing')
      expect(store.isImporting).toBe(true)
    })

    it('finishes with the parsed report on a 200 and refreshes pending once more', async () => {
      const api = mockApi({ pending: json(PENDING_TWO), import: json(FULL_REPORT) })
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(store.flow.step).toBe('finished')
      expect(store.flow.step === 'finished' && store.flow.report.importedCount).toBe(39)
      expect(api.count(GET_PENDING)).toBe(2)
    })

    it('fails as drive on a 503 DRIVE_CONNECTION_ERROR, and refreshes pending', async () => {
      const api = mockApi({ pending: json(PENDING_TWO), import: json(DRIVE_ERROR_BODY, 503) })
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(store.flow).toMatchObject({ step: 'importFailed', kind: 'drive' })
      expect(store.flow.step === 'importFailed' && store.flow.error).toBeInstanceOf(ApiError)
      expect(api.count(GET_PENDING)).toBe(2)
    })

    it.each([
      ['a 500', json({ statusCode: 500, code: 'INTERNAL_SERVER_ERROR', message: 'x' }, 500)],
      ['a network failure', networkDown],
    ])('fails as server on %s', async (_name, answer) => {
      mockApi({ pending: json(PENDING_TWO), import: answer })
      const store = useImportStore()
      await atConfirm(store)

      await store.start()

      expect(store.flow).toMatchObject({ step: 'importFailed', kind: 'server' })
    })

    it('fails as busy only on a 409 CONFLICT: another import is running', async () => {
      for (const [status, code, kind] of [
        [409, 'CONFLICT', 'busy'],
        [409, 'SOMETHING_ELSE', 'server'],
        [500, 'CONFLICT', 'server'],
      ] as const) {
        setActivePinia(createPinia())
        vi.restoreAllMocks()
        mockApi({
          pending: json(PENDING_TWO),
          import: json({ ...IMPORT_RUNNING_BODY, statusCode: status, code }, status),
        })
        const store = useImportStore()
        await atConfirm(store)

        await store.start()
        await flushPromises()

        expect(store.flow).toMatchObject({ step: 'importFailed', kind })
      }
    })

    it('reports an unreadable report on a 200 that does not validate, and refreshes pending', async () => {
      const api = mockApi({
        pending: json(PENDING_TWO),
        import: json({ ...FULL_REPORT, files: {} }),
      })
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(store.flow.step).toBe('reportUnreadable')
      expect(store.flow.step === 'reportUnreadable' && store.flow.error).toBeInstanceOf(
        ValidationError,
      )
      expect(api.count(GET_PENDING)).toBe(2)
    })

    it('reports an unreadable report on a 200 whose body is not JSON (review)', async () => {
      mockApi({
        pending: json(PENDING_TWO),
        import: () => Promise.resolve(new Response('<html>ok</html>', { status: 200 })),
      })
      const store = useImportStore()
      await atConfirm(store)

      await store.start()

      expect(store.flow.step).toBe('reportUnreadable')
    })

    it('does nothing outside the confirmation', async () => {
      const api = mockApi({ pending: json(PENDING_NONE) })
      const store = useImportStore()

      await store.start()
      await store.open()
      await store.start()

      expect(api.count(POST_IMPORT)).toBe(0)
    })

    it('retry from importFailed checks Drive again instead of POSTing', async () => {
      const api = mockApi({ pending: json(PENDING_TWO), import: networkDown })
      const store = useImportStore()
      await atConfirm(store)
      await store.start()
      await flushPromises()

      const retrying = store.retry()

      expect(store.flow.step).toBe('checking')
      await retrying
      expect(store.flow.step).toBe('confirm')
      expect(api.count(POST_IMPORT)).toBe(1)
    })

    it.each([
      ['a 200', json(FULL_REPORT)],
      ['a 503', json(DRIVE_ERROR_BODY, 503)],
      ['an unreadable report', json({ ...FULL_REPORT, files: {} })],
    ])('reloads a net worth already loaded after %s', async (_name, answer) => {
      const api = mockApi({
        pending: json(PENDING_TWO),
        import: answer,
        netWorth: json(coherentNetWorth()),
      })
      const netWorth = useNetWorthStore()
      await netWorth.load()
      expect(netWorth.netWorth).not.toBeNull()
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(api.count(GET_NET_WORTH)).toBe(2)
    })

    it.each([
      ['a 200', json(FULL_REPORT)],
      ['a 503', json(DRIVE_ERROR_BODY, 503)],
      ['an unreadable report', json({ ...FULL_REPORT, files: {} })],
    ])('refreshes the review count after %s (feature 15, R2)', async (_name, answer) => {
      const api = mockApi({
        pending: json(PENDING_TWO),
        import: answer,
        movements: json(PENDING_COUNT_PAGE),
      })
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(api.count(GET_MOVEMENTS)).toBe(1)
      expect(useReviewStore().pendingCount).toBe(41)
    })

    it.each([
      ['a 200', json(FULL_REPORT)],
      ['a 503', json(DRIVE_ERROR_BODY, 503)],
    ])(
      'reloads a month at a glance already loaded after %s (feature 25, C3)',
      async (_n, answer) => {
        // An empty base: the overview reads its month and the date of the last data, 2 GET.
        const api = mockApi({
          pending: json(PENDING_TWO),
          import: answer,
          movements: json(EMPTY_MOVEMENTS_PAGE),
        })
        const overview = useOverviewStore()
        await overview.show('2026-08')
        expect(overview.core).toBe('ready')
        expect(api.count(GET_MOVEMENTS)).toBe(2)
        const store = useImportStore()
        await atConfirm(store)

        await store.start()
        await flushPromises()

        // The 2 of before, 1 of the review count and the 2 the overview reads again.
        expect(api.count(GET_MOVEMENTS)).toBe(5)
        expect(overview.core).toBe('ready')
        expect(overview.month).toBe('2026-08')
      },
    )

    it('does not read the month at a glance when it was never loaded (feature 25, C3)', async () => {
      const api = mockApi({
        pending: json(PENDING_TWO),
        import: json(FULL_REPORT),
        movements: json(EMPTY_MOVEMENTS_PAGE),
      })
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      // Only the review count.
      expect(api.count(GET_MOVEMENTS)).toBe(1)
      expect(useOverviewStore().core).toBe('idle')
    })

    // Feature 46: the date of each account comes with the net worth, so the reload of a net
    // worth already loaded asks it again too.
    it('refreshes the account dates after an import when net worth was loaded', async () => {
      const after = accountLastImports()
      after.accounts[0]!.dataUntil = '2026-09-11'
      const answers = [accountLastImports(), after]
      const api = mockApi({
        pending: json(PENDING_TWO),
        import: json(FULL_REPORT),
        netWorth: json(coherentNetWorth()),
        lastImports: () => Promise.resolve(jsonResponse(answers.shift())),
      })
      const netWorth = useNetWorthStore()
      await netWorth.load()
      expect(netWorth.lastImports?.accounts[0]?.dataUntil).toBe('2026-08-27')
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(api.count(GET_NET_WORTH)).toBe(2)
      expect(api.count(GET_LAST_IMPORTS)).toBe(2)
      expect(netWorth.lastImports?.accounts[0]?.dataUntil).toBe('2026-09-11')
      expect(netWorth.lastImportsError).toBeNull()
    })

    it('does not ask the account dates after an import when net worth was never loaded', async () => {
      const api = mockApi({
        pending: json(PENDING_TWO),
        import: json(FULL_REPORT),
        lastImports: json(accountLastImports()),
      })
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(api.count(GET_LAST_IMPORTS)).toBe(0)
      expect(useNetWorthStore().lastImports).toBeNull()
    })

    it('does not request the net worth when it was never loaded', async () => {
      const api = mockApi({ pending: json(PENDING_TWO), import: json(FULL_REPORT) })
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(useNetWorthStore().netWorth).toBeNull()
      expect(api.count(GET_NET_WORTH)).toBe(0)
      expect(api.count(GET_GAINS)).toBe(0)
    })

    // Spec 40, R13: the investments store asks the gains again after an import only if
    // it had them.
    it('asks the gains again after an import when they were loaded', async () => {
      const api = mockApi({
        pending: json(PENDING_TWO),
        import: json(FULL_REPORT),
        gains: json(investmentGains()),
      })
      const investments = useInvestmentsStore()
      await investments.loadGains()
      expect(investments.gains).toEqual(investmentGains())
      expect(api.count(GET_GAINS)).toBe(1)
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(api.count(GET_GAINS)).toBe(2)
      expect(investments.gains).toEqual(investmentGains())
      // The net worth was never loaded, so it is not asked: each screen goes on its own.
      expect(api.count(GET_NET_WORTH)).toBe(0)
    })

    it('does not ask the gains after an import when they were never loaded', async () => {
      const api = mockApi({
        pending: json(PENDING_TWO),
        import: json(FULL_REPORT),
        netWorth: json(coherentNetWorth()),
      })
      await useNetWorthStore().load()
      expect(api.count(GET_NET_WORTH)).toBe(1)
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(api.count(GET_NET_WORTH)).toBe(2)
      expect(api.count(GET_GAINS)).toBe(0)
      expect(useInvestmentsStore().gains).toBeNull()
    })
  })
})

describe('what an import asks for again on the screen in front of the user (2026-10-16)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('reloads the review page that was already on screen, not only its count', async () => {
    const api = mockApi({
      pending: json(PENDING_TWO),
      import: json(FULL_REPORT),
      movements: json(PENDING_COUNT_PAGE),
    })
    const review = useReviewStore()
    await review.load()
    expect(review.result).not.toBeNull()
    expect(api.count(GET_MOVEMENTS)).toBe(1)
    const store = useImportStore()
    await atConfirm(store)

    await store.start()
    await flushPromises()

    // The count, the page again and the number without a category.
    expect(api.count(GET_MOVEMENTS)).toBe(4)
  })

  it('reads nothing of the review page when it was never opened', async () => {
    const api = mockApi({
      pending: json(PENDING_TWO),
      import: json(FULL_REPORT),
      movements: json(PENDING_COUNT_PAGE),
    })
    const store = useImportStore()
    await atConfirm(store)

    await store.start()
    await flushPromises()

    expect(api.count(GET_MOVEMENTS)).toBe(1)
    expect(useReviewStore().result).toBeNull()
  })

  it('keeps the search of all months on Movements after an import (feature 47)', async () => {
    const api = mockApi({
      pending: json(PENDING_TWO),
      import: json(FULL_REPORT),
      movements: json(PENDING_COUNT_PAGE),
    })
    /** The reads of the list: the number next to `Review` asks for a single row. */
    const listQueries = () =>
      api.spy.mock.calls
        .map(([input]) => new URL(String(input)))
        .filter((url) => url.pathname === '/api/movements')
        .filter((url) => url.searchParams.get('pageSize') === '200')
        .map((url) => url.searchParams.toString())
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/movements', component: StatementView }],
    })
    await router.push('/movements?month=2026-03&q=gimnasio&all=true')
    const wrapper = mount(StatementView, { global: { plugins: [router] } })
    await flushPromises()
    expect(listQueries()).toEqual(['q=gimnasio&page=1&pageSize=200'])
    const store = useImportStore()
    await atConfirm(store)

    await store.start()
    await flushPromises()

    // Asked for again, with the text and without `from` nor `to`; and the box stays ticked.
    expect(listQueries()).toEqual(Array(2).fill('q=gimnasio&page=1&pageSize=200'))
    const box = wrapper.get<HTMLInputElement>('[data-test="filter-all-months"] input')
    expect(box.element.checked).toBe(true)
    expect(wrapper.find('[data-test="statement-nav"]').exists()).toBe(false)
    wrapper.unmount()
  })
})

// ─── Feature 35: the number of doubtful movements of own money, after an import ────
describe('the doubtful movements of own money around an import (features 35 and 43)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  /** The sidebar count (pageSize=1) answers `total`; any other read is a list. */
  const doubtfulCount = (total: number) => () =>
    json({
      ...doubtfulIdsPage(),
      pagination: { page: 1, pageSize: 1, total, totalPages: total },
    })()

  // Feature 43, R5: what the import brought comes in its report; no list is read around it.
  it('reads no doubtful movements around an import', async () => {
    for (const answer of [json(FULL_REPORT), json(DRIVE_ERROR_BODY, 503)]) {
      vi.restoreAllMocks()
      setActivePinia(createPinia())
      const api = mockApi({
        pending: json(PENDING_TWO),
        import: answer,
        doubtful: doubtfulCount(0),
      })
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(api.count(POST_IMPORT)).toBe(1)
      // Only the number next to Transfers, after the import: never a list of them.
      expect(api.doubtfulQueries).toEqual(['ownership=doubtful&page=1&pageSize=1'])
      expect(api.calls.indexOf(GET_DOUBTFUL)).toBeGreaterThan(api.calls.indexOf(POST_IMPORT))
      expect('newDoubtfulCount' in store).toBe(false)
    }
  })

  it('refreshes the doubtful count after an import', async () => {
    // After a report and after a failure alike, as the number of Review.
    for (const answer of [json(FULL_REPORT), json(DRIVE_ERROR_BODY, 503)]) {
      vi.restoreAllMocks()
      setActivePinia(createPinia())
      const api = mockApi({
        pending: json(PENDING_TWO),
        import: answer,
        doubtful: doubtfulCount(3),
      })
      const store = useImportStore()
      await atConfirm(store)
      expect(useTransfersStore().doubtfulCount).toBeNull()

      await store.start()
      await flushPromises()

      expect(useTransfersStore().doubtfulCount).toBe(3)
      expect(api.doubtfulQueries.at(-1)).toBe('ownership=doubtful&page=1&pageSize=1')
    }
  })
})

// ─── Feature 43: what needs your attention, after an import ─────────────────
describe('what needs your attention after an import (feature 43)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const GET_NEEDS_ATTENTION = 'GET /api/needs-attention'

  it('asks needs attention again after an import when it was loaded', async () => {
    // After a report and after a failure alike: the screen may be the one in front.
    for (const answer of [json(FULL_REPORT), json(DRIVE_ERROR_BODY, 503)]) {
      vi.restoreAllMocks()
      setActivePinia(createPinia())
      const api = mockApi({
        pending: json(PENDING_TWO),
        import: answer,
        needsAttention: json(needsAttention()),
      })
      const screen = useNeedsAttentionStore()
      await screen.load()
      expect(screen.data?.total).toBe(9)
      expect(api.count(GET_NEEDS_ATTENTION)).toBe(1)
      const store = useImportStore()
      await atConfirm(store)

      await store.start()
      await flushPromises()

      expect(api.count(GET_NEEDS_ATTENTION)).toBe(2)
      expect(api.calls.lastIndexOf(GET_NEEDS_ATTENTION)).toBeGreaterThan(
        api.calls.indexOf(POST_IMPORT),
      )
      expect(screen.data?.total).toBe(9)
    }
  })

  it('does not ask needs attention after an import when it was never read', async () => {
    const api = mockApi({
      pending: json(PENDING_TWO),
      import: json(FULL_REPORT),
      needsAttention: json(needsAttention()),
    })
    const store = useImportStore()
    await atConfirm(store)

    await store.start()
    await flushPromises()

    expect(api.count(GET_NEEDS_ATTENTION)).toBe(0)
    expect(useNeedsAttentionStore().data).toBeNull()
  })
})
