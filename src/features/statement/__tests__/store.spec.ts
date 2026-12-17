import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

import { useCategorizeSimilarStore } from '@/features/categorize-similar/store'
import { useCategoryRulesStore } from '@/features/category-rules/store'
import type { HttpClient } from '@/services/http'
import { ApiError, ValidationError } from '@/shared/errors'

import { EMPTY_FILTERS } from '../filters'
import type { StatementFilters } from '../filters'
import { useStatementStore } from '../store'
import {
  ACCOUNTS,
  CATEGORIES,
  CREATED_RULE,
  DEPOSIT_DOUBTFUL,
  DEPOSIT_MATURITY,
  DEPOSIT_MONTH_PAGE,
  DEPOSIT_OPENING,
  EXPENSE,
  EXPENSE_SAME_DAY,
  FOOD,
  GYM_HISTORY,
  GYM_SEPTEMBER,
  SALARY,
  asPatchAnswer,
  INCOME,
  bulkResult,
  excluded,
  fakeHistory,
  fakeMonth,
  manyMatches,
  movement as rawMovement,
  GROCERIES,
  NOT_FOUND_BODY,
  NEUTRAL,
  OWN_BY_NAME,
  PURCHASE_CERTAIN,
  PURCHASE_DOUBTFUL_OWN,
  PURCHASE_UNCERTAIN,
  OWN_MONTH_PAGE,
  PENDING_EXPENSE,
  changed,
  BIG_MONTH_PAGE_ONE,
  BIG_MONTH_PAGE_TWO,
  COUNT_PAGE,
  EMPTY_MONTH_PAGE,
  HIDDEN_MONTH_PAGE,
  TRANSFER,
  ambiguousGroups,
  MONTH_PAGE,
  OTHER_MONTH_PAGE,
  TOTALS,
  VALIDATION_ERROR_BODY,
  deferred,
  json,
  jsonResponse,
  mockApi,
  networkDown,
} from './fixtures'

/** A 409 of the contract: the backend refused the write. Words made up for the test. */
const CONFLICT_BODY = {
  statusCode: 409,
  code: 'CONFLICT',
  message: 'Otra escritura llegó antes durante la transacción. No se escribe nada.',
}

/** Every row of `manyMatches` in one list, whatever its month (feature 47). */
const ANY_MONTH = { allMonths: true, q: 'gimnasio' }

describe('useStatementStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('asks for the whole month, with no status filter (R1)', async () => {
    const api = mockApi({ movements: json(MONTH_PAGE) })
    const store = useStatementStore()

    await store.show('2026-09')

    expect(api.queries()).toEqual(['from=2026-09-01&to=2026-09-30&page=1&pageSize=200'])
    expect(api.methods()).toEqual(['GET'])
    expect(store.result?.totals).toEqual(TOTALS)
    expect(store.days.map((day) => day.date)).toEqual(['2026-09-11', '2026-09-04', '2026-09-02'])
    expect(store.isLoading).toBe(false)
    expect(store.error).toBeNull()
  })

  it('replaces the month on screen when another one is shown (R2)', async () => {
    const api = mockApi({
      movements: (query) =>
        json(query.get('from') === '2026-08-01' ? OTHER_MONTH_PAGE : MONTH_PAGE)(),
    })
    const store = useStatementStore()
    await store.show('2026-09')

    await store.shift(-1)

    expect(store.month).toBe('2026-08')
    expect(api.queries().at(-1)).toBe('from=2026-08-01&to=2026-08-31&page=1&pageSize=200')
    expect(store.result?.totals.expense).toBe('99.99')
    expect(store.days.map((day) => day.date)).toEqual(['2026-08-14'])
  })

  it('discards a late answer of a month that is no longer the one asked for (R15)', async () => {
    const slow = deferred()
    mockApi({
      movements: (query) =>
        query.get('from') === '2026-07-01' ? slow.answer() : json(MONTH_PAGE)(),
    })
    const store = useStatementStore()

    const stale = store.show('2026-07')
    await store.show('2026-09')
    slow.resolve(jsonResponse(OTHER_MONTH_PAGE))
    await stale

    expect(store.month).toBe('2026-09')
    expect(store.result?.totals).toEqual(TOTALS)
    expect(store.days.map((day) => day.date)).toEqual(['2026-09-11', '2026-09-04', '2026-09-02'])
    expect(store.isLoading).toBe(false)
  })

  it('shows the loading flag while the month is in flight (R14)', async () => {
    const slow = deferred()
    mockApi({ movements: slow.answer })
    const store = useStatementStore()

    const loading = store.show('2026-09')

    expect(store.isLoading).toBe(true)
    expect(store.result).toBeNull()
    slow.resolve(jsonResponse(MONTH_PAGE))
    await loading
    expect(store.isLoading).toBe(false)
  })

  it('keeps an empty month as a plain answer, not as a failure (R11)', async () => {
    mockApi({ movements: json(EMPTY_MONTH_PAGE) })
    const store = useStatementStore()

    await store.show('2024-01')

    expect(store.error).toBeNull()
    expect(store.result?.pagination.total).toBe(0)
    expect(store.days).toEqual([])
    expect(store.hasMore).toBe(false)
  })

  describe('a failure never throws (R12)', () => {
    it('keeps a network failure in `error`', async () => {
      mockApi({ movements: networkDown })
      const store = useStatementStore()

      await expect(store.show('2026-09')).resolves.toBeUndefined()

      expect(store.error).toBeInstanceOf(ApiError)
      expect(store.result).toBeNull()
      expect(store.isLoading).toBe(false)
    })

    it('keeps a rejected month in `error`', async () => {
      mockApi({ movements: json(VALIDATION_ERROR_BODY, 400) })
      const store = useStatementStore()

      await store.show('2026-09')

      expect((store.error as ApiError).status).toBe(400)
    })

    it('keeps a response that breaks the contract in `error`', async () => {
      mockApi({ movements: json({ ...MONTH_PAGE, totals: { income: '1.00' } }) })
      const store = useStatementStore()

      await store.show('2026-09')

      expect(store.error).toBeInstanceOf(ValidationError)
      expect(store.result).toBeNull()
    })

    it('forgets a past failure when a month loads (R12)', async () => {
      let down = true
      mockApi({ movements: () => (down ? networkDown() : json(MONTH_PAGE)()) })
      const store = useStatementStore()
      await store.show('2026-09')
      down = false

      await store.show('2026-09')

      expect(store.error).toBeNull()
      expect(store.result).not.toBeNull()
    })
  })

  describe('Load more inside the month (R13)', () => {
    const bigMonth = () =>
      mockApi({
        movements: (query) =>
          json(query.get('page') === '2' ? BIG_MONTH_PAGE_TWO : BIG_MONTH_PAGE_ONE)(),
      })

    it('appends the next page of the same month without moving the figures', async () => {
      const api = bigMonth()
      const store = useStatementStore()
      await store.show('2026-09')
      expect(store.hasMore).toBe(true)
      expect(store.shown).toBe(2)

      await store.loadMore()

      expect(api.queries().at(-1)).toBe('from=2026-09-01&to=2026-09-30&page=2&pageSize=200')
      expect(store.shown).toBe(3)
      expect(store.days.map((day) => day.date)).toEqual(['2026-09-11', '2026-09-04', '2026-09-01'])
      expect(store.result?.pagination.total).toBe(412)
      expect(store.result?.totals).toEqual(TOTALS)
      expect(store.hasMore).toBe(false)
    })

    it('does nothing once the whole month is on screen', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()
      await store.show('2026-09')

      await store.loadMore()

      expect(api.queries()).toHaveLength(1)
    })

    it('drops what Load more brought when another month is shown', async () => {
      const api = mockApi({
        movements: (query) => {
          if (query.get('from') === '2026-08-01') return json(OTHER_MONTH_PAGE)()
          return json(query.get('page') === '2' ? BIG_MONTH_PAGE_TWO : BIG_MONTH_PAGE_ONE)()
        },
      })
      const store = useStatementStore()
      await store.show('2026-09')
      await store.loadMore()
      expect(store.shown).toBe(3)

      await store.shift(-1)

      expect(store.extra).toEqual([])
      expect(store.shown).toBe(1)
      expect(store.hasMore).toBe(false)
      expect(api.methods()).toEqual(['GET'])
    })

    // Cabo 37a: the quiet refresh after a write asks page 1 again; what `Load more` had
    // brought must not come back a second time through the next `Load more`.
    it('never shows a row twice after a write and another Load more', async () => {
      const api = mockApi({
        movements: (query) => {
          if (query.get('page') === '2') return json(BIG_MONTH_PAGE_TWO)()
          // Page 3 answers the rows of page 1 on purpose: whatever a page carries, a row
          // already on screen is not added again.
          return json({
            ...BIG_MONTH_PAGE_ONE,
            pagination: { ...BIG_MONTH_PAGE_ONE.pagination, totalPages: 3 },
          })()
        },
        bulkPatch: json(bulkResult([excluded(EXPENSE)])),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      await store.loadMore()
      expect(store.shown).toBe(3)
      store.startSelecting()
      store.toggleSelected(10)

      await store.setExcluded(true)
      // Both pages on screen are read again (loose end 61), never one after them.
      expect(api.queries().slice(-2)).toEqual([
        'from=2026-09-01&to=2026-09-30&page=1&pageSize=200',
        'from=2026-09-01&to=2026-09-30&page=2&pageSize=200',
      ])
      await store.loadMore()

      const ids = store.shownMovements.map((row) => row.id)
      expect(new Set(ids).size).toBe(ids.length)
      expect(ids).toEqual([10, 12, 30])
      // The page reached is kept, so the next page asked for is the one after it.
      expect(api.queries().at(-1)).toBe('from=2026-09-01&to=2026-09-30&page=3&pageSize=200')
    })

    it('a failed Load more keeps the month on screen', async () => {
      mockApi({
        movements: (query) =>
          query.get('page') === '2' ? networkDown() : json(BIG_MONTH_PAGE_ONE)(),
      })
      const store = useStatementStore()
      await store.show('2026-09')

      await store.loadMore()

      expect(store.error).toBeInstanceOf(ApiError)
      expect(store.shown).toBe(2)
      expect(store.result?.totals).toEqual(TOTALS)
      expect(store.isLoadingMore).toBe(false)
    })
  })

  describe('the filters of the month (feature 20)', () => {
    const filters = (patch: Partial<StatementFilters>): StatementFilters => ({
      ...EMPTY_FILTERS,
      ...patch,
    })

    it('carries the month and the filters in one request (R1, R4)', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()

      await store.show('2026-03', filters({ accountId: 2, q: ' luz ' }))

      expect(api.queries()).toEqual([
        'accountId=2&from=2026-03-01&to=2026-03-31&q=luz&page=1&pageSize=200',
      ])
      expect(api.methods()).toEqual(['GET'])
      // The figures are the filtered ones the backend sent, never a sum of the rows.
      expect(store.result?.totals).toEqual(TOTALS)
    })

    it('asks for uncategorized alone, never with a category (R9)', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()

      await store.show('2026-03', filters({ categoryId: 3, uncategorized: true }))

      expect(api.queries()[0]).toContain('uncategorized=true')
      expect(api.queries()[0]).not.toContain('categoryId')
    })

    it('applyFilters stays on the month and throws away what Load more brought (R3)', async () => {
      const api = mockApi({
        movements: (query) =>
          json(query.get('page') === '2' ? BIG_MONTH_PAGE_TWO : BIG_MONTH_PAGE_ONE)(),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      await store.loadMore()
      expect(store.shown).toBe(3)

      await store.applyFilters(filters({ uncategorized: true }))

      expect(store.month).toBe('2026-09')
      expect(store.extra).toEqual([])
      expect(store.page).toBe(1)
      expect(api.queries().at(-1)).toBe(
        'from=2026-09-01&to=2026-09-30&uncategorized=true&page=1&pageSize=200',
      )
    })

    it('keeps the filters when the month changes (R12)', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()
      await store.show('2026-09', filters({ uncategorized: true }))

      await store.shift(-1)

      expect(store.month).toBe('2026-08')
      expect(store.filters.uncategorized).toBe(true)
      expect(api.queries().at(-1)).toBe(
        'from=2026-08-01&to=2026-08-31&uncategorized=true&page=1&pageSize=200',
      )
    })

    it('Load more asks the next page with the filters put (R3)', async () => {
      const api = mockApi({
        movements: (query) =>
          json(query.get('page') === '2' ? BIG_MONTH_PAGE_TWO : BIG_MONTH_PAGE_ONE)(),
      })
      const store = useStatementStore()
      await store.show('2026-09', filters({ accountId: 2 }))

      await store.loadMore()

      expect(api.queries().at(-1)).toBe(
        'accountId=2&from=2026-09-01&to=2026-09-30&page=2&pageSize=200',
      )
      expect(store.shown).toBe(3)
    })

    it('discards a late answer of filters that are no longer the ones asked for (R15)', async () => {
      const slow = deferred()
      mockApi({
        movements: (query) =>
          query.get('uncategorized') === 'true' ? slow.answer() : json(MONTH_PAGE)(),
      })
      const store = useStatementStore()

      const stale = store.show('2026-09', filters({ uncategorized: true }))
      await store.applyFilters({ ...EMPTY_FILTERS })
      slow.resolve(jsonResponse(OTHER_MONTH_PAGE))
      await stale

      expect(store.filters).toEqual(EMPTY_FILTERS)
      expect(store.result?.totals).toEqual(TOTALS)
    })

    it('a filter with no matches is a plain answer, not a failure (R13)', async () => {
      mockApi({ movements: json(EMPTY_MONTH_PAGE) })
      const store = useStatementStore()

      await store.show('2026-03', filters({ q: 'zzzz' }))

      expect(store.error).toBeNull()
      expect(store.result?.pagination.total).toBe(0)
      expect(store.days).toEqual([])
    })
  })

  describe('the lists that fill the selects (R14, R15)', () => {
    it('asks each list once per session and keeps every account and category', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()

      await store.loadAccounts()
      await store.loadCategories()
      await store.loadAccounts()
      await store.loadCategories()

      expect(store.accounts?.map((account) => account.bank)).toEqual(['bankinter', 'myinvestor'])
      expect(store.categories?.map((category) => category.name)).toEqual(['Food', 'Salary'])
      expect(store.accountsFailed).toBe(false)
      expect(store.categoriesFailed).toBe(false)
      expect(api.calls.filter((call) => call.path === '/api/accounts')).toHaveLength(1)
      expect(api.calls.filter((call) => call.path === '/api/categories')).toHaveLength(1)
      expect(api.methods()).toEqual(['GET'])
      expect(ACCOUNTS).toHaveLength(2)
      expect(CATEGORIES).toHaveLength(2)
    })

    it('a failed account list only switches its own select off (R15)', async () => {
      mockApi({ movements: json(MONTH_PAGE), accounts: networkDown })
      const store = useStatementStore()

      await expect(store.loadAccounts()).resolves.toBeUndefined()
      await store.loadCategories()
      await store.show('2026-09')

      expect(store.accountsFailed).toBe(true)
      expect(store.accounts).toBeNull()
      expect(store.categoriesFailed).toBe(false)
      expect(store.categories).not.toBeNull()
      // The month itself is untouched: the screen keeps working.
      expect(store.error).toBeNull()
      expect(store.result?.totals).toEqual(TOTALS)
    })

    it('a failed category list only switches its own select off (R15)', async () => {
      mockApi({ movements: json(MONTH_PAGE), categories: json({ nope: true }) })
      const store = useStatementStore()

      await store.loadAccounts()
      await expect(store.loadCategories()).resolves.toBeUndefined()

      expect(store.categoriesFailed).toBe(true)
      expect(store.categories).toBeNull()
      expect(store.accountsFailed).toBe(false)
      expect(store.accounts).not.toBeNull()
    })
  })
  // --- Correcting a category (feature 21) ---

  describe('correcting a category from the statement (feature 21)', () => {
    const filters = (patch: Partial<StatementFilters>): StatementFilters => ({
      ...EMPTY_FILTERS,
      ...patch,
    })

    /** The month with one pending row added, so both statuses are on screen (R6). */
    const MIXED_PAGE = {
      ...MONTH_PAGE,
      movements: [EXPENSE, PENDING_EXPENSE, ...MONTH_PAGE.movements.slice(1)],
      pagination: { page: 1, pageSize: 200, total: 6, totalPages: 1 },
    }

    const GROCERIES_EXPENSE = changed(EXPENSE, { categoryId: 2, category: GROCERIES })

    it('sends one PATCH with only the category and adopts the answer (R1, R7)', async () => {
      const api = mockApi({ movements: json(MIXED_PAGE), patch: json(GROCERIES_EXPENSE) })
      const store = useStatementStore()
      await store.show('2026-09')

      await store.categorize(10, 2)

      expect(api.patches()).toHaveLength(1)
      expect(api.patches()[0]?.path).toBe('/api/movements/10')
      expect(api.patches()[0]?.rawBody).toBe('{"categoryId":2}')
      const row = store.result?.movements.find((movement) => movement.id === 10)
      expect(row?.category?.name).toBe('Groceries')
      expect(store.lastAction).toEqual({
        summary: 'Categorized as Groceries',
        movementId: 10,
        previousCategoryId: 1,
      })
      expect(store.actionNotice).toBe('Categorized as Groceries')
      expect(store.actionMessage).toBeNull()
      expect(store.editingId).toBeNull()
    })

    it('categorize gives back the movement the PATCH answered or null', async () => {
      mockApi({ movements: json(MIXED_PAGE), patch: json(GROCERIES_EXPENSE) })
      const store = useStatementStore()
      await store.show('2026-09')

      // Feature 45: the screen asks about the movements with the same text with this answer.
      const updated = await store.categorize(10, 2)
      expect(updated?.id).toBe(10)
      expect(updated?.categoryId).toBe(2)
      expect(updated?.category?.name).toBe('Groceries')

      // Nothing written: a rejection, a line that is not on screen, or another write in
      // flight.
      setActivePinia(createPinia())
      vi.restoreAllMocks()
      mockApi({ movements: json(MIXED_PAGE), patch: json(VALIDATION_ERROR_BODY, 400) })
      const rejected = useStatementStore()
      await rejected.show('2026-09')
      await expect(rejected.categorize(10, 2)).resolves.toBeNull()
      await expect(rejected.categorize(999, 2)).resolves.toBeNull()

      setActivePinia(createPinia())
      vi.restoreAllMocks()
      const slow = deferred()
      mockApi({ movements: json(MIXED_PAGE), patch: slow.answer })
      const busy = useStatementStore()
      await busy.show('2026-09')
      const first = busy.categorize(10, 2)
      await expect(busy.categorize(15, 2)).resolves.toBeNull()
      slow.resolve(jsonResponse(GROCERIES_EXPENSE))
      expect((await first)?.id).toBe(10)
    })

    it('works the same on a confirmed movement, and no status moves (R6)', async () => {
      const api = mockApi({
        movements: json(MIXED_PAGE),
        patch: json(changed(PENDING_EXPENSE, { categoryId: 2, category: GROCERIES })),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      // The very same call on a confirmed row: nothing about it is special.
      await store.categorize(10, 2)
      const confirmedBody = api.patches()[0]?.rawBody

      await store.categorize(15, 2)

      expect(confirmedBody).toBe('{"categoryId":2}')
      expect(api.patches()[1]?.rawBody).toBe('{"categoryId":2}')
      expect(api.patches().every((call) => !(call.rawBody ?? '').includes('status'))).toBe(true)
      expect(store.result?.movements.find((movement) => movement.id === 15)?.status).toBe(
        'pending_review',
      )
      expect(store.result?.movements.find((movement) => movement.id === 12)?.status).toBe(
        'confirmed',
      )
    })

    it('removes the category when `No category` is chosen', async () => {
      const api = mockApi({
        movements: json(MONTH_PAGE),
        patch: json(changed(EXPENSE, { categoryId: null, category: null })),
      })
      const store = useStatementStore()
      await store.show('2026-09')

      await store.categorize(10, null)

      expect(api.patches()[0]?.rawBody).toBe('{"categoryId":null}')
      expect(store.actionNotice).toBe('Category removed')
      expect(store.result?.movements.find((movement) => movement.id === 10)?.category).toBeNull()
    })

    it('asks for nothing else when no category filter is on (R9)', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE), patch: json(GROCERIES_EXPENSE) })
      const store = useStatementStore()
      await store.show('2026-09', filters({ accountId: 1, q: 'cafe' }))
      const readsBefore = api.queries().length

      await store.categorize(10, 2)

      expect(api.queries()).toHaveLength(readsBefore)
      expect(store.result?.totals).toEqual(TOTALS)
    })

    it('with `uncategorized` on, the row goes at once and the figures come again (R8, R9)', async () => {
      const after = {
        movements: [PENDING_EXPENSE],
        pagination: { page: 1, pageSize: 200, total: 1, totalPages: 1 },
        totals: { income: '0.00', expense: '20.00', net: '-20.00' },
      }
      let reads = 0
      const api = mockApi({
        movements: () => {
          reads += 1
          return json(
            reads === 1 ? { ...MIXED_PAGE, movements: [EXPENSE, PENDING_EXPENSE] } : after,
          )()
        },
        patch: json(GROCERIES_EXPENSE),
      })
      const store = useStatementStore()
      await store.show('2026-09', filters({ uncategorized: true }))

      await store.categorize(10, 2)

      expect(store.result?.movements.map((movement) => movement.id)).toEqual([15])
      expect(store.result?.totals.expense).toBe('20.00')
      expect(store.result?.pagination.total).toBe(1)
      expect(api.queries()).toHaveLength(2)
      expect(api.queries().at(-1)).toContain('uncategorized=true')
    })

    it('filtering by one category, a row given another one also goes (R8)', async () => {
      // The refresh of the figures is made to fail on purpose: the row must be gone
      // because the answer of the PATCH said so, not because a later GET said so.
      let reads = 0
      mockApi({
        movements: () => {
          reads += 1
          return reads === 1 ? json(MONTH_PAGE)() : networkDown()
        },
        patch: json(GROCERIES_EXPENSE),
      })
      const store = useStatementStore()
      await store.show('2026-09', filters({ categoryId: 1 }))
      expect(store.result?.movements.map((movement) => movement.id)).toContain(10)

      await store.categorize(10, 2)

      const onScreen = store.days.flatMap((day) => day.movements).map((movement) => movement.id)
      expect(onScreen).not.toContain(10)
      expect(store.lastAction?.previousCategoryId).toBe(1)
      // A failed refresh says nothing: the write did go through.
      expect(store.actionMessage).toBeNull()
      expect(store.result?.totals).toEqual(TOTALS)
    })

    it('a row brought by `Load more` is replaced where it is (R7)', async () => {
      const brought = BIG_MONTH_PAGE_TWO.movements[0] as Record<string, unknown>
      const api = mockApi({
        movements: (query) =>
          json(query.get('page') === '2' ? BIG_MONTH_PAGE_TWO : BIG_MONTH_PAGE_ONE)(),
        patch: json(changed(brought, { categoryId: 2, category: GROCERIES })),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      await store.loadMore()

      await store.categorize(30, 2)

      expect(api.patches()[0]?.path).toBe('/api/movements/30')
      expect(store.extra.find((movement) => movement.id === 30)?.category?.name).toBe('Groceries')
      expect(store.shown).toBe(3)
    })

    it('never recomputes the figures of the month in the client (R10)', async () => {
      mockApi({ movements: json(MONTH_PAGE), patch: json(GROCERIES_EXPENSE) })
      const store = useStatementStore()
      await store.show('2026-09')

      await store.categorize(10, 2)

      expect(store.result?.totals).toEqual(TOTALS)
      expect(store.result?.pagination.total).toBe(5)
    })

    it('the undo sends the previous category and leaves nothing to put back (R12)', async () => {
      let patches = 0
      const api = mockApi({
        movements: json(MONTH_PAGE),
        patch: () => {
          patches += 1
          return json(patches === 1 ? GROCERIES_EXPENSE : EXPENSE)()
        },
      })
      const store = useStatementStore()
      await store.show('2026-09')
      await store.categorize(10, 2)

      await store.undoLast()

      expect(api.patches().map((call) => call.rawBody)).toEqual([
        '{"categoryId":2}',
        '{"categoryId":1}',
      ])
      expect(store.result?.movements.find((movement) => movement.id === 10)?.category?.name).toBe(
        'Food',
      )
      expect(store.lastAction).toBeNull()
      expect(store.actionNotice).toBe('Change undone')

      // Nothing is redone: a second Undo sends no request at all.
      await store.undoLast()
      expect(api.patches()).toHaveLength(2)
    })

    it('forgets the editor and the undo when the month or a filter changes (R13)', async () => {
      mockApi({ movements: json(MONTH_PAGE), patch: json(GROCERIES_EXPENSE) })
      const store = useStatementStore()
      await store.show('2026-09')
      store.openEditor(10)
      await store.categorize(10, 2)
      expect(store.lastAction).not.toBeNull()

      await store.shift(-1)

      expect(store.lastAction).toBeNull()
      expect(store.actionNotice).toBeNull()
      expect(store.editingId).toBeNull()

      store.openEditor(10)
      await store.applyFilters(filters({ uncategorized: true }))

      expect(store.editingId).toBeNull()
    })

    it('opens one editor at a time and closes it on demand (R3, C2)', async () => {
      mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()
      await store.show('2026-09')

      store.openEditor(10)
      expect(store.editingId).toBe(10)
      store.openEditor(12)
      expect(store.editingId).toBe(12)
      store.closeEditor()
      expect(store.editingId).toBeNull()
    })

    it('a 400 says it in English and does NOT reload the month (R14, R15)', async () => {
      const api = mockApi({
        movements: json(MONTH_PAGE),
        patch: json(VALIDATION_ERROR_BODY, 400),
      })
      const store = useStatementStore()
      await store.show('2026-09')

      // Never throws; since feature 34 it says nothing was written.
      await expect(store.categorize(14, 2)).resolves.toBeNull()

      expect(store.actionMessage).toBe(
        "Nothing changed. That movement doesn't accept that category.",
      )
      expect(store.actionMessage).not.toContain('par')
      expect(store.actionError).toBeInstanceOf(ApiError)
      expect(api.queries()).toHaveLength(1)
      expect(store.result?.movements.find((movement) => movement.id === 14)?.category).toBeNull()
      expect(store.lastAction).toBeNull()
    })

    it('a network failure reloads the month: the write may have been heard (2026-10-16)', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE), patch: networkDown })
      const store = useStatementStore()
      await store.show('2026-09')

      await store.categorize(10, 2)

      expect(store.actionMessage).toBe(
        "Couldn't reach the server. Reloading, to be sure of what was written.",
      )
      expect(api.queries()).toHaveLength(2)
    })

    it('a 404 reloads the month before believing what is on screen (R15)', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE), patch: json(NOT_FOUND_BODY, 404) })
      const store = useStatementStore()
      await store.show('2026-09')

      await store.categorize(10, 2)

      expect(store.actionMessage).toBe(
        'Nothing changed: the movement or the category no longer exists. Reloading the month.',
      )
      expect(store.actionMessage).not.toContain('No existe')
      expect(api.queries()).toHaveLength(2)
      expect(store.result?.pagination.total).toBe(5)
    })

    // Roadmap, loose end 47: the reload took the list off the screen while it travelled,
    // the page was left one window tall and the browser took it back to the top.
    it('the reload after a failed write keeps the list on screen until the answer arrives', async () => {
      const reload = deferred()
      let reads = 0
      const api = mockApi({
        movements: (query) => {
          if (query.get('page') === '2') return json(BIG_MONTH_PAGE_TWO)()
          reads += 1
          return reads === 1 ? json(BIG_MONTH_PAGE_ONE)() : reload.answer()
        },
        patch: json(CONFLICT_BODY, 409),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      await store.loadMore()
      expect(store.shown).toBe(3)

      const writing = store.categorize(10, 2)
      await flushPromises()

      // The PATCH has failed and the month is being asked for again.
      expect(api.queries()).toHaveLength(3)
      expect(store.isLoading).toBe(false)
      expect(store.result).not.toBeNull()
      expect(store.shown).toBe(3)

      reload.resolve(jsonResponse(BIG_MONTH_PAGE_ONE))
      await writing

      // Then it leaves what `show` of the month leaves: page 1 only, and the failure.
      expect(store.shown).toBe(2)
      expect(store.page).toBe(1)
      expect(store.hasMore).toBe(true)
      expect(store.lastAction).toBeNull()
      expect(store.actionMessage).toBe(
        'Something went wrong. Reloading the month to show what really happened.',
      )
    })

    it('Load more does nothing while the month is asked for again after a failed write', async () => {
      // A month of three pages, made up: page 2 already on screen when the write fails.
      const threePages = (base: typeof BIG_MONTH_PAGE_ONE, page: number) => ({
        ...base,
        pagination: { ...base.pagination, page, total: 603, totalPages: 3 },
      })
      const pageOne = threePages(BIG_MONTH_PAGE_ONE, 1)
      const pageTwo = threePages(BIG_MONTH_PAGE_TWO, 2)
      const pageThree = {
        ...threePages(BIG_MONTH_PAGE_TWO, 3),
        movements: [
          rawMovement({
            id: 41,
            type: 'expense',
            bookingDate: '2026-09-01',
            valueDate: '2026-09-01',
            amount: '13.85',
            description: 'COMPRA FARMACIA SAN ROQUE',
          }),
        ],
      }
      const reload = deferred()
      const third = deferred()
      let firstPageReads = 0
      const api = mockApi({
        movements: (query) => {
          if (query.get('page') === '2') return json(pageTwo)()
          if (query.get('page') === '3') return third.answer()
          firstPageReads += 1
          return firstPageReads === 1 ? json(pageOne)() : reload.answer()
        },
        patch: json(CONFLICT_BODY, 409),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      await store.loadMore()
      expect(store.shown).toBe(3)

      const writing = store.categorize(10, 2)
      await flushPromises()
      const more = store.loadMore()
      // The reload answers before any page 3 could.
      reload.resolve(jsonResponse(pageOne))
      await writing
      third.resolve(jsonResponse(pageThree))
      await more

      expect(
        api.queries().filter((query) => new URLSearchParams(query).get('page') === '3'),
      ).toHaveLength(0)
      expect(store.page).toBe(1)
      expect(store.shown).toBe(2)
      expect(store.hasMore).toBe(true)
      expect(store.isLoadingMore).toBe(false)

      // Once the reload is over, Load more works again from page 2.
      await store.loadMore()
      expect(store.page).toBe(2)
      expect(store.shown).toBe(3)
    })

    it('a reload after a failed write that fails too paints the failure of the month', async () => {
      let reads = 0
      mockApi({
        movements: () => {
          reads += 1
          return reads === 1 ? json(MONTH_PAGE)() : networkDown()
        },
        patch: json(CONFLICT_BODY, 409),
      })
      const store = useStatementStore()
      await store.show('2026-09')

      await store.categorize(10, 2)

      expect(store.result).toBeNull()
      expect(store.error).not.toBeNull()
      expect(store.isLoading).toBe(false)
      expect(store.actionMessage).toBe(
        'Something went wrong. Reloading the month to show what really happened.',
      )
    })

    it('a second click while one write is in flight starts nothing (C2)', async () => {
      const slow = deferred()
      const api = mockApi({ movements: json(MONTH_PAGE), patch: slow.answer })
      const store = useStatementStore()
      await store.show('2026-09')

      const first = store.categorize(10, 2)
      expect(store.isActing).toBe(true)
      await store.categorize(12, 4)
      expect(api.patches()).toHaveLength(1)

      slow.resolve(jsonResponse(GROCERIES_EXPENSE))
      await first

      expect(api.patches()).toHaveLength(1)
      expect(store.isActing).toBe(false)
    })

    it('a row that is not on screen is not written at all', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE), patch: json(GROCERIES_EXPENSE) })
      const store = useStatementStore()
      await store.show('2026-09')

      await store.categorize(9999, 2)

      expect(api.patches()).toHaveLength(0)
      expect(store.lastAction).toBeNull()
    })
  })

  // --- Marking movements as not counted (feature 22) ---

  describe('the selection mode (R4, R5, R6, R7)', () => {
    it('starts off, with nothing selected', async () => {
      mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()
      await store.show('2026-09')

      expect(store.isSelecting).toBe(false)
      expect(store.selectedIds).toEqual([])
      expect(store.selectedCount).toBe(0)
    })

    it('closes the open category editor when it is turned on (R6)', async () => {
      mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()
      await store.show('2026-09')
      store.openEditor(10)

      store.startSelecting()

      expect(store.isSelecting).toBe(true)
      expect(store.editingId).toBeNull()
    })

    it('ticks and unticks a row, and empties the selection when turned off (R7)', async () => {
      mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()
      await store.show('2026-09')
      store.startSelecting()

      store.toggleSelected(10)
      store.toggleSelected(11)
      store.toggleSelected(10)
      expect(store.selectedIds).toEqual([11])

      store.stopSelecting()

      expect(store.isSelecting).toBe(false)
      expect(store.selectedIds).toEqual([])
    })

    it('selects every row on screen, and clears them again', async () => {
      mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()
      await store.show('2026-09')
      store.startSelecting()

      store.selectAllShown()
      expect(store.selectedIds).toEqual([10, 11, 12, 13, 14])

      store.clearSelection()
      expect(store.selectedIds).toEqual([])
    })

    it('never ticks more than the 200 ids the contract accepts (R2)', async () => {
      const many = Array.from({ length: 220 }, (_item, index) =>
        rawMovement({
          id: 1000 + index,
          type: 'expense',
          bookingDate: '2026-09-03',
          valueDate: '2026-09-03',
          amount: '1.00',
          description: `RECIBO ${index}`,
        }),
      )
      mockApi({
        movements: json({
          movements: many,
          pagination: { page: 1, pageSize: 200, total: 220, totalPages: 1 },
          totals: TOTALS,
        }),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      store.startSelecting()

      store.selectAllShown()
      expect(store.selectedIds).toHaveLength(200)

      // One more click on a row that is not ticked yet changes nothing.
      store.toggleSelected(1215)
      expect(store.selectedIds).toHaveLength(200)
      expect(store.selectedIds).not.toContain(1215)
    })

    it('empties the selection when the month changes, and keeps the mode on (R7)', async () => {
      mockApi({
        movements: (query) =>
          json(query.get('from') === '2026-08-01' ? OTHER_MONTH_PAGE : MONTH_PAGE)(),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      store.startSelecting()
      store.selectAllShown()

      await store.shift(-1)

      expect(store.selectedIds).toEqual([])
      expect(store.isSelecting).toBe(true)
    })

    it('empties the selection when a filter changes (R7)', async () => {
      mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()
      await store.show('2026-09')
      store.startSelecting()
      store.toggleSelected(10)

      await store.applyFilters({ ...EMPTY_FILTERS, accountId: 2 })

      expect(store.selectedIds).toEqual([])
    })
  })

  describe('marking a selection as not counted (R1, R2, R3, R9 ... R16)', () => {
    /** Ticks the given rows with the checkboxes, exactly as the bar does. */
    const select = (store: ReturnType<typeof useStatementStore>, ids: number[]): void => {
      store.startSelecting()
      for (const id of ids) store.toggleSelected(id)
    }

    const MONTH_FIGURES = { income: '1200.00', expense: '57.37', net: '1142.63' }

    it('sends ONE request with the two ids and asks the month once more (R1, R11, R12)', async () => {
      const month = fakeMonth()
      const api = mockApi({ movements: month.movements, bulkPatch: month.bulkPatch })
      const store = useStatementStore()
      await store.show('2026-09')
      expect(store.result?.totals).toEqual(MONTH_FIGURES)
      select(store, [10, 11])

      await store.setExcluded(true)

      expect(api.patches()).toHaveLength(1)
      expect(api.patches()[0]?.path).toBe('/api/movements')
      expect(api.patches()[0]?.rawBody).toBe('{"ids":[10,11],"excludedFromTotals":true}')
      // One GET of the month before the write, ONE after it: the quiet refresh (R12).
      expect(api.queries()).toHaveLength(2)
      expect(api.queries()[1]).toBe('from=2026-09-01&to=2026-09-30&page=1&pageSize=200')
      expect(store.isLoading).toBe(false)
      // The rows say it, and the figures are the backend's new ones (C3).
      expect(
        store.result?.movements.filter((row) => row.excludedFromTotals).map((row) => row.id),
      ).toEqual([10, 11])
      expect(store.result?.totals).toEqual({ income: '1200.00', expense: '0.00', net: '1200.00' })
      expect(store.actionNotice).toBe('2 movements excluded from totals')
      expect(store.actionMessage).toBeNull()
      expect(store.selectedIds).toEqual([])
      expect(store.lastExclusion).toEqual({ ids: [10, 11], excluded: true })
    })

    it('sends only the ids that really change (R2)', async () => {
      const month = fakeMonth([excluded(EXPENSE), excluded(EXPENSE_SAME_DAY), INCOME])
      const api = mockApi({ movements: month.movements, bulkPatch: month.bulkPatch })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10, 11, 12])

      await store.setExcluded(true)

      expect(api.patches()).toHaveLength(1)
      expect(api.patches()[0]?.rawBody).toBe('{"ids":[12],"excludedFromTotals":true}')
      expect(store.actionNotice).toBe('1 movement excluded from totals')
      expect(store.lastExclusion).toEqual({ ids: [12], excluded: true })
    })

    it('sends NOTHING when everything ticked is already like that (R3)', async () => {
      const month = fakeMonth([excluded(EXPENSE), excluded(EXPENSE_SAME_DAY)])
      const api = mockApi({ movements: month.movements, bulkPatch: month.bulkPatch })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10, 11])

      await store.setExcluded(true)

      expect(api.patches()).toHaveLength(0)
      expect(api.queries()).toHaveLength(1)
      expect(store.actionNotice).toBe('Nothing to change: those movements are already like that.')
      expect(store.lastExclusion).toBeNull()
      expect(store.canUndo).toBe(false)
      // The selection is still there: nothing happened to it.
      expect(store.selectedIds).toEqual([10, 11])
    })

    it('puts a selection back in the totals with `false` (R1)', async () => {
      const month = fakeMonth([excluded(EXPENSE), EXPENSE_SAME_DAY, INCOME])
      const api = mockApi({ movements: month.movements, bulkPatch: month.bulkPatch })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10])

      await store.setExcluded(false)

      expect(api.patches()[0]?.rawBody).toBe('{"ids":[10],"excludedFromTotals":false}')
      expect(store.result?.movements.find((row) => row.id === 10)?.excludedFromTotals).toBe(false)
      expect(store.actionNotice).toBe('1 movement back in totals')
    })

    it('marks a neutral movement and a transfer leg like any other (R10)', async () => {
      const month = fakeMonth()
      const api = mockApi({ movements: month.movements, bulkPatch: month.bulkPatch })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [13, 14])

      await store.setExcluded(true)

      expect(api.patches()[0]?.rawBody).toBe('{"ids":[13,14],"excludedFromTotals":true}')
      expect(store.result?.movements.find((row) => row.id === 13)?.excludedFromTotals).toBe(true)
      expect(store.result?.movements.find((row) => row.id === 14)?.excludedFromTotals).toBe(true)
    })

    it('hides, filters and reorders nothing: the marked rows stay put (R9)', async () => {
      const month = fakeMonth()
      mockApi({ movements: month.movements, bulkPatch: month.bulkPatch })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10, 12])

      await store.setExcluded(true)

      expect(store.result?.movements.map((row) => row.id)).toEqual([10, 11, 12, 13, 14])
      expect(store.days.map((day) => day.date)).toEqual(['2026-09-11', '2026-09-04', '2026-09-02'])
    })

    it('puts back exactly the ids of the last batch, with the opposite value (R14)', async () => {
      const month = fakeMonth()
      const api = mockApi({ movements: month.movements, bulkPatch: month.bulkPatch })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10, 11])
      await store.setExcluded(true)
      expect(store.canUndo).toBe(true)

      await store.undo()

      expect(api.patches()).toHaveLength(2)
      expect(api.patches()[1]?.rawBody).toBe('{"ids":[10,11],"excludedFromTotals":false}')
      expect(store.result?.movements.every((row) => !row.excludedFromTotals)).toBe(true)
      expect(store.result?.totals).toEqual(MONTH_FIGURES)
      expect(store.actionNotice).toBe('2 movements back in totals')
      expect(store.lastExclusion).toBeNull()
      expect(store.canUndo).toBe(false)
    })

    it('undoes only the ids that changed, not the whole selection (R2, R14)', async () => {
      const month = fakeMonth([excluded(EXPENSE), EXPENSE_SAME_DAY, INCOME])
      const api = mockApi({ movements: month.movements, bulkPatch: month.bulkPatch })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10, 11, 12])
      await store.setExcluded(true)

      await store.undo()

      expect(api.patches()[1]?.rawBody).toBe('{"ids":[11,12],"excludedFromTotals":false}')
      // The one that was already marked before the batch is left alone.
      expect(store.result?.movements.find((row) => row.id === 10)?.excludedFromTotals).toBe(true)
    })

    it('ignores a second click while one write is in flight (C5)', async () => {
      const slow = deferred()
      const api = mockApi({ movements: json(MONTH_PAGE), bulkPatch: slow.answer })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10, 11])

      const first = store.setExcluded(true)
      expect(store.isActing).toBe(true)
      await store.setExcluded(true)
      slow.resolve(jsonResponse(bulkResult([excluded(EXPENSE), excluded(EXPENSE_SAME_DAY)])))
      await first

      expect(api.patches()).toHaveLength(1)
      expect(store.isActing).toBe(false)
    })

    it('a 400 says so in English and does NOT reload the month (R15, R16)', async () => {
      const api = mockApi({
        movements: json(MONTH_PAGE),
        bulkPatch: json(VALIDATION_ERROR_BODY, 400),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10, 11])

      await store.setExcluded(true)

      expect(api.queries()).toHaveLength(1)
      expect(store.actionMessage).toBe('Nothing changed. The server rejected that change.')
      expect(store.actionMessage).not.toContain('parametro')
      expect(store.actionNotice).toBeNull()
      expect(store.lastExclusion).toBeNull()
      // Nothing was written, so the selection stays and the gesture can be retried.
      expect(store.selectedIds).toEqual([10, 11])
    })

    it('a 404 reloads the month before painting the failure (R16)', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE), bulkPatch: json(NOT_FOUND_BODY, 404) })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10, 11])

      await store.setExcluded(true)

      expect(api.queries()).toHaveLength(2)
      expect(store.actionMessage).toBe(
        'Nothing changed: one of those movements no longer exists. Reloading the month.',
      )
      expect(store.actionMessage).not.toContain('existe')
      expect(store.lastExclusion).toBeNull()
    })

    it('the reload after a failed batch keeps the list on screen until the answer arrives (roadmap, loose end 47)', async () => {
      const reload = deferred()
      let reads = 0
      mockApi({
        movements: () => {
          reads += 1
          return reads === 1 ? json(MONTH_PAGE)() : reload.answer()
        },
        bulkPatch: json(CONFLICT_BODY, 409),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10, 11])

      const writing = store.setExcluded(true)
      await flushPromises()

      expect(reads).toBe(2)
      expect(store.isLoading).toBe(false)
      expect(store.result?.movements).toHaveLength(MONTH_PAGE.movements.length)

      reload.resolve(jsonResponse(MONTH_PAGE))
      await writing

      expect(store.selectedIds).toEqual([])
      expect(store.actionMessage).toBe(
        'Something went wrong. Reloading the month to show what really happened.',
      )
    })

    it('a network failure reloads the month: the write may have been heard (2026-10-16)', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE), bulkPatch: networkDown })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10])

      await expect(store.setExcluded(true)).resolves.toBeUndefined()

      expect(api.queries()).toHaveLength(2)
      expect(store.actionMessage).toBe(
        "Couldn't reach the server. Reloading, to be sure of what was written.",
      )
    })

    it('never computes a figure itself: they are the ones of the last answer (C3)', async () => {
      // The answer carries figures that do NOT match the movements on screen, so a
      // client that subtracted the marked amounts would show something else entirely.
      const api = mockApi({
        movements: json(MONTH_PAGE),
        bulkPatch: json(bulkResult([excluded(EXPENSE), excluded(INCOME)])),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10, 12])

      await store.setExcluded(true)

      expect(api.patches()).toHaveLength(1)
      expect(store.result?.totals).toEqual(TOTALS)
      expect(store.result?.pagination.total).toBe(5)
    })

    it('a quiet refresh that fails leaves the rows already changed (design §6)', async () => {
      let first = true
      const api = mockApi({
        movements: () => {
          if (first) {
            first = false
            return json(MONTH_PAGE)()
          }
          return networkDown()
        },
        bulkPatch: json(bulkResult([excluded(EXPENSE)])),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10])

      await store.setExcluded(true)

      expect(api.queries()).toHaveLength(2)
      expect(store.result?.movements.find((row) => row.id === 10)?.excludedFromTotals).toBe(true)
      expect(store.actionNotice).toBe('1 movement excluded from totals')
      expect(store.error).toBeNull()
    })

    it('forgets the Undo when the month changes (R7)', async () => {
      const month = fakeMonth()
      mockApi({
        movements: (query) =>
          query.get('from') === '2026-08-01' ? json(OTHER_MONTH_PAGE)() : month.movements(),
        bulkPatch: month.bulkPatch,
      })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10])
      await store.setExcluded(true)

      await store.shift(-1)

      expect(store.lastExclusion).toBeNull()
      expect(store.canUndo).toBe(false)
      expect(store.actionNotice).toBeNull()
    })

    it('only one Undo is offered at a time: a category write replaces the batch', async () => {
      const month = fakeMonth()
      mockApi({
        movements: month.movements,
        bulkPatch: month.bulkPatch,
        patch: json(changed(EXPENSE_SAME_DAY, { categoryId: 2, category: GROCERIES })),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10])
      await store.setExcluded(true)
      expect(store.lastExclusion).not.toBeNull()

      await store.categorize(11, 2)

      expect(store.lastExclusion).toBeNull()
      expect(store.lastAction?.movementId).toBe(11)
      expect(store.canUndo).toBe(true)
    })
  })
  // ─── The noise switch (feature 23: R1 … R15) ──────────────────────────────
  describe('the noise switch', () => {
    const filters = (patch: Partial<StatementFilters>): StatementFilters => ({
      ...EMPTY_FILTERS,
      ...patch,
    })

    const select = (store: ReturnType<typeof useStatementStore>, ids: number[]): void => {
      store.startSelecting()
      for (const id of ids) store.toggleSelected(id)
    }

    it('starts off: no scope travels and no count is asked for (R1)', async () => {
      const api = mockApi({ movements: json(MONTH_PAGE) })
      const store = useStatementStore()

      await store.show('2026-09')

      expect(store.hideNoise).toBe(false)
      expect(api.queries()).toEqual(['from=2026-09-01&to=2026-09-30&page=1&pageSize=200'])
      expect(store.hiddenCount).toBeNull()
    })

    it('on, it asks the month with hideNotCounted and then counts, in that order (R2, R7)', async () => {
      const api = mockApi({
        movements: (query) =>
          (query.get('pageSize') === '1' ? json(COUNT_PAGE) : json(HIDDEN_MONTH_PAGE))(),
      })
      const store = useStatementStore()

      await store.show('2026-09', EMPTY_FILTERS, true)

      expect(api.queries()).toEqual([
        'from=2026-09-01&to=2026-09-30&hideNotCounted=true&page=1&pageSize=200',
        'from=2026-09-01&to=2026-09-30&page=1&pageSize=1',
      ])
      expect(api.methods()).toEqual(['GET'])
      // 5 in the whole month, 4 on screen: one movement is being held back (R7).
      expect(store.hiddenCount).toBe(1)
      expect(store.result?.pagination.total).toBe(4)
    })

    it('carries the switch with the filters in ONE request, and neither wins (R10)', async () => {
      const api = mockApi({
        movements: (query) =>
          (query.get('pageSize') === '1' ? json(COUNT_PAGE) : json(HIDDEN_MONTH_PAGE))(),
      })
      const store = useStatementStore()

      await store.show('2026-09', filters({ accountId: 2, uncategorized: true }), true)

      expect(api.queries()[0]).toBe(
        'accountId=2&from=2026-09-01&to=2026-09-30&uncategorized=true&hideNotCounted=true&page=1&pageSize=200',
      )
      // The count is measured against the same filters, without the scopes (R7).
      expect(api.queries()[1]).toBe(
        'accountId=2&from=2026-09-01&to=2026-09-30&uncategorized=true&page=1&pageSize=1',
      )
    })

    it('turning it off asks the same month and the same filters with no scope (R3)', async () => {
      const api = mockApi({
        movements: (query) =>
          (query.get('pageSize') === '1' ? json(COUNT_PAGE) : json(MONTH_PAGE))(),
      })
      const store = useStatementStore()
      await store.show('2026-09', filters({ accountId: 2 }), true)

      await store.show('2026-09', filters({ accountId: 2 }), false)

      expect(api.queries().at(-1)).toBe(
        'accountId=2&from=2026-09-01&to=2026-09-30&page=1&pageSize=200',
      )
      expect(store.hiddenCount).toBeNull()
      expect(store.hideNoise).toBe(false)
    })

    it('the switch rides along to the next page of the month (R2)', async () => {
      const api = mockApi({
        movements: (query) =>
          query.get('pageSize') === '1'
            ? json(COUNT_PAGE)()
            : json(query.get('page') === '2' ? BIG_MONTH_PAGE_TWO : BIG_MONTH_PAGE_ONE)(),
      })
      const store = useStatementStore()
      await store.show('2026-09', EMPTY_FILTERS, true)

      await store.loadMore()

      expect(api.queries().at(-1)).toBe(
        'from=2026-09-01&to=2026-09-30&hideNotCounted=true&page=2&pageSize=200',
      )
    })

    it('the figures are the ones of the answer, untouched (R6, C3)', async () => {
      mockApi({
        movements: (query) =>
          (query.get('pageSize') === '1' ? json(COUNT_PAGE) : json(HIDDEN_MONTH_PAGE))(),
      })
      const store = useStatementStore()

      await store.show('2026-09', EMPTY_FILTERS, true)

      // The very same three figures the whole month answers with (design §1).
      expect(store.result?.totals).toEqual(TOTALS)
      expect(store.result?.totals).toEqual(MONTH_PAGE.totals)
    })

    it('a failed count leaves the month, the figures and the list intact (R9)', async () => {
      mockApi({
        movements: (query) =>
          query.get('pageSize') === '1' ? networkDown() : json(HIDDEN_MONTH_PAGE)(),
      })
      const store = useStatementStore()

      await store.show('2026-09', EMPTY_FILTERS, true)

      expect(store.hiddenCount).toBeNull()
      expect(store.error).toBeNull()
      expect(store.result?.totals).toEqual(TOTALS)
      expect(store.days).toHaveLength(3)
      expect(store.isLoading).toBe(false)
    })

    it('a month that failed asks for no count at all', async () => {
      const api = mockApi({ movements: networkDown })
      const store = useStatementStore()

      await store.show('2026-09', EMPTY_FILTERS, true)

      expect(api.queries()).toHaveLength(1)
      expect(store.hiddenCount).toBeNull()
      expect(store.error).not.toBeNull()
    })

    it('drops the count of a month nobody is looking at any more (R15 of the F19)', async () => {
      const late = deferred()
      mockApi({
        movements: (query) => {
          if (query.get('pageSize') === '1') return late.answer()
          return json(query.get('from') === '2026-07-01' ? HIDDEN_MONTH_PAGE : MONTH_PAGE)()
        },
      })
      const store = useStatementStore()

      const stale = store.show('2026-07', EMPTY_FILTERS, true)
      await store.show('2026-09', EMPTY_FILTERS, false)
      late.resolve(jsonResponse(COUNT_PAGE))
      await stale

      expect(store.month).toBe('2026-09')
      expect(store.hiddenCount).toBeNull()
    })

    it('empties the selection and keeps the mode when the switch moves (R11)', async () => {
      mockApi({
        movements: (query) =>
          (query.get('pageSize') === '1' ? json(COUNT_PAGE) : json(MONTH_PAGE))(),
      })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10, 11])

      await store.show('2026-09', EMPTY_FILTERS, true)

      expect(store.selectedIds).toEqual([])
      expect(store.isSelecting).toBe(true)
      expect(store.canUndo).toBe(false)
      expect(store.actionNotice).toBeNull()
    })

    it('marking a row with the switch on takes it off the list, Undo included (R13)', async () => {
      const month = fakeMonth()
      mockApi({ movements: (query) => month.movements(query), bulkPatch: month.bulkPatch })
      const store = useStatementStore()
      await store.show('2026-09', EMPTY_FILTERS, true)
      // The paired transfer is already out: four rows, and one held back.
      expect(store.shownMovements.map((row) => row.id)).toEqual([10, 11, 12, 14])
      expect(store.hiddenCount).toBe(1)
      select(store, [10])

      await store.setExcluded(true)

      expect(store.shownMovements.map((row) => row.id)).toEqual([11, 12, 14])
      expect(store.actionNotice).toBe('1 movement excluded from totals')
      expect(store.canUndo).toBe(true)
      expect(store.hiddenCount).toBe(2)

      await store.undo()

      expect(store.shownMovements.map((row) => row.id)).toEqual([10, 11, 12, 14])
      expect(store.hiddenCount).toBe(1)
    })

    // Roadmap 37 (b), 2026-11-06: with `hideNotCounted=true` a marked AND paired maturity
    // that adds its interest stays; with the two scopes it sent before, it went. The fake
    // backend applies the contract's rule and only that parameter.
    it('on, keeps a marked and paired maturity that adds its interest, and counts the rest', async () => {
      const month = fakeMonth([
        excluded(changed(DEPOSIT_MATURITY, { transferId: 'tr_2026_10_09_1' })),
        excluded(DEPOSIT_DOUBTFUL),
        DEPOSIT_OPENING,
        EXPENSE,
      ])
      const api = mockApi({ movements: (query) => month.movements(query) })
      const store = useStatementStore()

      await store.show('2026-10', EMPTY_FILTERS, true)

      expect(api.queries()[0]).toBe(
        'from=2026-10-01&to=2026-10-31&hideNotCounted=true&page=1&pageSize=200',
      )
      expect(store.shownMovements.map((row) => row.id)).toEqual([DEPOSIT_MATURITY.id, EXPENSE.id])
      // The doubtful one, by the backend, plus the opening, in the browser.
      expect(store.hiddenCount).toBe(2)
    })

    // Cabo 37 (b): marking, with the switch on, a maturity that adds its interest does not
    // take it off the list, not even when the read after the PATCH fails (the backend
    // would still list it with `hideNotCounted=true`).
    it.each([
      ['the reload after it works', false],
      ['the reload after it fails', true],
    ])(
      'on, marking a maturity that adds its interest keeps it on the list (%s)',
      async (_label, reloadFails) => {
        const month = fakeMonth([DEPOSIT_MATURITY, EXPENSE])
        let patched = false
        mockApi({
          movements: (query) => (patched && reloadFails ? networkDown() : month.movements(query)),
          bulkPatch: (body) => {
            patched = true
            return month.bulkPatch(body)
          },
        })
        const store = useStatementStore()
        await store.show('2026-10', EMPTY_FILTERS, true)
        expect(store.shownMovements.map((row) => row.id)).toEqual([DEPOSIT_MATURITY.id, EXPENSE.id])
        select(store, [DEPOSIT_MATURITY.id as number])

        await store.setExcluded(true)

        expect(patched).toBe(true)
        expect(store.shownMovements.map((row) => row.id)).toEqual([DEPOSIT_MATURITY.id, EXPENSE.id])
        expect(
          store.shownMovements.find((row) => row.id === DEPOSIT_MATURITY.id)?.excludedFromTotals,
        ).toBe(true)
      },
    )

    // Feature 29: the count read already carries the total of the month with nothing
    // hidden; the store keeps it so the view can tell an empty month from a hidden one.
    it('keeps the total of the month without hiding from the read it already makes', async () => {
      let countAnswer: () => Promise<Response> = json(COUNT_PAGE)
      const api = mockApi({
        movements: (query) => {
          if (query.get('pageSize') === '1') return countAnswer()
          return json(query.get('hideNotCounted') === 'true' ? HIDDEN_MONTH_PAGE : MONTH_PAGE)()
        },
      })
      const store = useStatementStore()

      // Checkbox off: one read, and nothing is known nor asked.
      await store.show('2026-09')
      expect(store.totalWithoutHiding).toBeNull()
      expect(api.queries()).toHaveLength(1)

      // Checkbox on: it is the `pagination.total` of the SECOND answer, as it came.
      await store.show('2026-09', EMPTY_FILTERS, true)
      expect(api.queries()).toHaveLength(3)
      expect(api.queries().at(-1)).toBe('from=2026-09-01&to=2026-09-30&page=1&pageSize=1')
      expect(store.totalWithoutHiding).toBe(COUNT_PAGE.pagination.total)
      expect(store.totalWithoutHiding).toBe(5)
      expect(store.result?.pagination.total).toBe(4)
      expect(store.hiddenCount).toBe(1)

      // An empty month answers zero, which is a number and not «unknown».
      countAnswer = json({
        ...EMPTY_MONTH_PAGE,
        pagination: { ...COUNT_PAGE.pagination, total: 0 },
      })
      await store.show('2026-08', EMPTY_FILTERS, true)
      expect(store.totalWithoutHiding).toBe(0)

      // Changing the month blanks it until the read of the new month answers.
      const late = deferred()
      countAnswer = late.answer
      const loading = store.show('2026-07', EMPTY_FILTERS, true)
      expect(store.totalWithoutHiding).toBeNull()
      late.resolve(jsonResponse(COUNT_PAGE))
      await loading
      expect(store.totalWithoutHiding).toBe(5)

      // A failure of that read leaves it unknown, and paints no error.
      countAnswer = networkDown
      await store.show('2026-06', EMPTY_FILTERS, true)
      expect(store.totalWithoutHiding).toBeNull()
      expect(store.hiddenCount).toBeNull()
      expect(store.error).toBeNull()

      // Back on, then the checkbox off again: null, with no second read.
      countAnswer = json(COUNT_PAGE)
      await store.show('2026-06', EMPTY_FILTERS, true)
      expect(store.totalWithoutHiding).toBe(5)
      const readsBefore = api.queries().length
      await store.show('2026-06', EMPTY_FILTERS, false)
      expect(store.totalWithoutHiding).toBeNull()
      expect(api.queries()).toHaveLength(readsBefore + 1)
      expect(api.methods()).toEqual(['GET'])
    })

    it('drops the total without hiding of a month nobody is looking at any more', async () => {
      const late = deferred()
      mockApi({
        movements: (query) => {
          if (query.get('pageSize') === '1') {
            return query.get('from') === '2026-07-01' ? late.answer() : json(COUNT_PAGE)()
          }
          return json(HIDDEN_MONTH_PAGE)()
        },
      })
      const store = useStatementStore()

      const stale = store.show('2026-07', EMPTY_FILTERS, true)
      await store.show('2026-09', EMPTY_FILTERS, true)
      expect(store.totalWithoutHiding).toBe(5)
      late.resolve(
        jsonResponse({ ...COUNT_PAGE, pagination: { ...COUNT_PAGE.pagination, total: 77 } }),
      )
      await stale

      expect(store.month).toBe('2026-09')
      expect(store.totalWithoutHiding).toBe(5)
    })

    it('with the switch off a marked row stays exactly where it was (F22, R9)', async () => {
      const month = fakeMonth()
      mockApi({ movements: (query) => month.movements(query), bulkPatch: month.bulkPatch })
      const store = useStatementStore()
      await store.show('2026-09')
      select(store, [10])

      await store.setExcluded(true)

      expect(store.shownMovements.map((row) => row.id)).toEqual([10, 11, 12, 13, 14])
    })

    it('never writes anything: every request of the switch is a GET (C1)', async () => {
      const api = mockApi({
        movements: (query) =>
          (query.get('pageSize') === '1' ? json(COUNT_PAGE) : json(HIDDEN_MONTH_PAGE))(),
      })
      const store = useStatementStore()

      await store.show('2026-09', EMPTY_FILTERS, true)
      await store.loadAmbiguous()
      await store.show('2026-09', EMPTY_FILTERS, false)

      expect(api.methods()).toEqual(['GET'])
      expect(api.patches()).toHaveLength(0)
      expect(TRANSFER.transferId).not.toBeNull()
    })

    describe('the live figure of the note (R15)', () => {
      it('reads the groups once per session, whatever the month and the filters do', async () => {
        const api = mockApi({ movements: json(MONTH_PAGE), ambiguous: json(ambiguousGroups(3)) })
        const store = useStatementStore()

        await store.loadAmbiguous()
        await store.loadAmbiguous()
        await store.show('2026-08')
        await store.applyFilters(filters({ accountId: 2 }))
        await store.loadAmbiguous()

        expect(store.ambiguousGroups).toBe(3)
        expect(api.calls.filter((call) => call.path === '/api/transfers/ambiguous')).toHaveLength(1)
      })

      it('zero groups is a plain answer, not a failure', async () => {
        mockApi({ movements: json(MONTH_PAGE), ambiguous: json(ambiguousGroups(0)) })
        const store = useStatementStore()

        await store.loadAmbiguous()

        expect(store.ambiguousGroups).toBe(0)
      })

      it('a failure leaves it unknown and paints no error anywhere', async () => {
        mockApi({ movements: json(MONTH_PAGE), ambiguous: networkDown })
        const store = useStatementStore()
        await store.show('2026-09')

        await store.loadAmbiguous()

        expect(store.ambiguousGroups).toBeNull()
        expect(store.error).toBeNull()
        expect(store.actionMessage).toBeNull()
        expect(store.result).not.toBeNull()
      })

      it('an answer that breaks the contract is a failure like any other', async () => {
        mockApi({ movements: json(MONTH_PAGE), ambiguous: json({ ambiguousCount: '3' }) })
        const store = useStatementStore()

        await store.loadAmbiguous()

        expect(store.ambiguousGroups).toBeNull()
      })
    })
  })

  // Feature 31: the PATCH answers never carry `deposit` (contract), so the row keeps the
  // one of the last read; without it a maturity would be painted as a whole income (R2).
  it('keeps the deposit of a line after changing its category', async () => {
    const answer = asPatchAnswer(changed(DEPOSIT_MATURITY, { categoryId: 4, category: SALARY }))
    expect('deposit' in answer).toBe(false)
    const api = mockApi({ movements: json(DEPOSIT_MONTH_PAGE), patch: json(answer) })
    const store = useStatementStore()
    await store.show('2026-10')
    const before = store.shownMovements.find((row) => row.id === 52)?.deposit

    await store.categorize(52, 4)

    const after = store.shownMovements.find((row) => row.id === 52)
    expect(api.patches()).toHaveLength(1)
    expect(after?.categoryId).toBe(4)
    expect(after?.deposit).toEqual(before)
    expect(after?.deposit).toEqual({
      kind: 'maturity',
      principal: '25000.00',
      countedAmount: '37.07',
      ambiguous: false,
      reason: null,
      candidateMovementIds: [],
    })

    // And again after its Undo, which is another PATCH without it.
    await store.undoLast()

    const undone = store.shownMovements.find((row) => row.id === 52)
    expect(api.patches()).toHaveLength(2)
    expect(undone?.deposit?.countedAmount).toBe('37.07')
  })

  // Feature 35: nor `ownership`, so the row keeps the one of the last read; without it a
  // movement between your accounts would be painted as counting (R2).
  it('keeps the ownership of a line after changing its category', async () => {
    const answer = asPatchAnswer(changed(OWN_BY_NAME, { categoryId: 1, category: FOOD }))
    expect('ownership' in answer).toBe(false)
    const api = mockApi({ movements: json(OWN_MONTH_PAGE), patch: json(answer) })
    const store = useStatementStore()
    await store.show('2026-11')
    const before = store.shownMovements.find((row) => row.id === 60)?.ownership

    await store.categorize(60, 1)

    const after = store.shownMovements.find((row) => row.id === 60)
    expect(api.patches()).toHaveLength(1)
    expect(after?.categoryId).toBe(1)
    expect(after?.ownership).toEqual(before)
    expect(after?.ownership).toEqual({
      status: 'own',
      ownAccountId: null,
      ownAccountName: null,
      matchedText: 'Titular Inventado',
    })

    // And again after its Undo, which is another PATCH without it.
    await store.undoLast()

    const undone = store.shownMovements.find((row) => row.id === 60)
    expect(api.patches()).toHaveLength(2)
    expect(undone?.ownership?.status).toBe('own')
  })

  // ─── After a rule is created or changed (feature 33, R14) ──────────────────

  it('asks for the month again when a rule is created or changed', async () => {
    const api = mockApi({ movements: json(MONTH_PAGE), createRule: json(CREATED_RULE, 201) })
    const rules = useCategoryRulesStore()
    const store = useStatementStore()

    // No month on screen yet: creating a rule asks for nothing about it.
    await rules.create({ matchText: 'cafeteria central', categoryId: 2 })
    await flushPromises()
    expect(api.queries()).toEqual([])

    await store.show('2026-09')
    expect(api.queries()).toHaveLength(1)

    await rules.create({ matchText: 'panaderia inventada', categoryId: 2 })
    await flushPromises()
    expect(api.queries()).toHaveLength(2)
    expect(api.queries()[1]).toBe(api.queries()[0])

    // A change answers through its own client; the month is asked for again all the same.
    const patchOnly = (async () => ({
      ...CREATED_RULE,
      categoryId: 1,
    })) as unknown as HttpClient
    await rules.update(71, { matchText: 'cafeteria central', categoryId: 1 }, patchOnly)
    await flushPromises()
    expect(api.queries()).toHaveLength(3)

    // Quietly: the month on screen stays while it is asked for, and only GETs went out.
    expect(store.isLoading).toBe(false)
    expect(store.result).not.toBeNull()
    expect(api.calls.filter((call) => call.method !== 'GET').map((call) => call.method)).toEqual([
      'POST',
      'POST',
    ])
  })

  // ─── After the other movements with the same text were changed (feature 45, R8) ──

  it('asks the month again quietly when other movements were changed', async () => {
    const api = mockApi({
      movements: json(MONTH_PAGE),
      patch: json(changed(EXPENSE, { categoryId: 2, category: GROCERIES })),
    })
    const similar = useCategorizeSimilarStore()
    const store = useStatementStore()

    // No month on screen yet: nothing is asked about it.
    similar.changedRun += 1
    await flushPromises()
    expect(api.queries()).toEqual([])

    await store.show('2026-09')
    await store.categorize(10, 2)
    const undo = store.lastAction
    expect(undo).not.toBeNull()
    expect(api.queries()).toHaveLength(1)

    similar.changedRun += 1
    await flushPromises()

    // Quietly: the same month, no spinner, and the line of the change and its Undo stay.
    expect(api.queries()).toHaveLength(2)
    expect(api.queries()[1]).toBe(api.queries()[0])
    expect(store.isLoading).toBe(false)
    expect(store.lastAction).toEqual(undo)
    expect(store.actionNotice).toBe('Categorized as Groceries')
    expect(api.patches()).toHaveLength(1)
  })

  // ─── Roadmap, loose end 54 ─────────────────────────────────────────────────

  describe('the Undo of a line that left the list (cabo 54)', () => {
    /** A backend with state that applies the category filter, as the contract says. */
    const filteredMonth = () => {
      const rows = new Map(
        [EXPENSE, EXPENSE_SAME_DAY, INCOME].map((row) => [row.id as number, { ...row }]),
      )
      return {
        movements: (query: URLSearchParams) => {
          const movements = [...rows.values()].filter((row) =>
            query.get('uncategorized') === 'true'
              ? row.categoryId === null
              : query.get('categoryId') === null ||
                String(row.categoryId) === query.get('categoryId'),
          )
          return json({
            movements,
            pagination: { page: 1, pageSize: 200, total: movements.length, totalPages: 1 },
            totals: TOTALS,
          })()
        },
        patch: (id: number, body: unknown) => {
          const { categoryId } = body as { categoryId: number | null }
          const category = [FOOD, GROCERIES].find((one) => one.id === categoryId) ?? null
          const row = changed(rows.get(id) ?? {}, { categoryId, category })
          rows.set(id, row)
          return json(asPatchAnswer(row))()
        },
      }
    }

    it.each([
      ['Uncategorized', { uncategorized: true }, 11, null],
      ['a category', { categoryId: 1 }, 10, 1],
    ])(
      'with %s in the filter it sends the inverse PATCH and the line comes back',
      async (_label, narrowed, id, previous) => {
        const api = mockApi(filteredMonth())
        const store = useStatementStore()
        await store.show('2026-09', { ...EMPTY_FILTERS, ...narrowed })
        expect(store.shownMovements.map((row) => row.id)).toEqual([id])

        await store.categorize(id, 2)
        expect(store.shownMovements).toEqual([])
        expect(store.canUndo).toBe(true)

        await store.undo()

        expect(api.patches().map((call) => [call.path, call.rawBody])).toEqual([
          [`/api/movements/${id}`, '{"categoryId":2}'],
          [`/api/movements/${id}`, JSON.stringify({ categoryId: previous })],
        ])
        expect(store.shownMovements.map((row) => row.id)).toEqual([id])
        expect(store.actionNotice).toBe('Change undone')
        expect(store.canUndo).toBe(false)
      },
    )
  })

  // ─── Roadmap, loose end 55 ─────────────────────────────────────────────────

  describe('the investment purchases of MyInvestor (cabo 55)', () => {
    const PURCHASES = [PURCHASE_CERTAIN, PURCHASE_UNCERTAIN, PURCHASE_DOUBTFUL_OWN]

    it('the checkbox takes them off the list and counts them as hidden', async () => {
      const month = fakeMonth([...PURCHASES, EXPENSE, TRANSFER])
      mockApi({ movements: month.movements })
      const store = useStatementStore()

      await store.show('2026-11')
      expect(store.shown).toBe(5)

      await store.show('2026-11', EMPTY_FILTERS, true)

      expect(store.shownMovements.map((row) => row.id)).toEqual([10])
      expect(store.visibleTotal).toBe(1)
      // The paired transfer, by the backend, plus the three purchases, in the browser.
      expect(store.hiddenCount).toBe(4)
    })

    it('a line keeps being a purchase after a PATCH, whose answer does not say it', async () => {
      const answer = asPatchAnswer(changed(PURCHASE_CERTAIN, { categoryId: 1, category: FOOD }))
      expect('investmentPurchase' in answer).toBe(false)
      mockApi({ movements: fakeMonth(PURCHASES).movements, patch: json(answer) })
      const store = useStatementStore()
      await store.show('2026-11')

      await store.categorize(80, 1)

      const after = store.shownMovements.find((row) => row.id === 80)
      expect(after?.categoryId).toBe(1)
      expect(after).toHaveProperty('investmentPurchase', { certain: true })
    })
  })

  // ─── Roadmap, loose end 57 ─────────────────────────────────────────────────

  describe('another month or filter while something is being written (cabo 57)', () => {
    /** September on screen; every later read of the movements waits in `reads`. */
    const writing = async () => {
      const patch = deferred()
      const reads: ((one: Response | Error) => void)[] = []
      let held = false
      mockApi({
        movements: () =>
          held
            ? new Promise<Response>((resolve, reject) => {
                reads.push((one) => (one instanceof Error ? reject(one) : resolve(one)))
              })
            : json(MONTH_PAGE)(),
        bulkPatch: patch.answer,
      })
      const store = useStatementStore()
      await store.show('2026-09')
      held = true
      store.startSelecting()
      store.toggleSelected(10)
      const write = store.setExcluded(true)
      const answerWrite = async () => {
        patch.resolve(jsonResponse(bulkResult([asPatchAnswer(excluded(EXPENSE))])))
        await flushPromises()
      }
      return { store, reads, write, answerWrite }
    }

    it.each([
      ['another month', '2026-08', EMPTY_FILTERS],
      ['another filter', '2026-09', { ...EMPTY_FILTERS, q: 'luz' }],
    ])('%s ends up on screen, not loading forever', async (_label, month, filters) => {
      const { store, reads, write, answerWrite } = await writing()

      const loading = store.show(month, filters)
      await answerWrite()
      // Every read in flight answers, the oldest first.
      for (const answer of reads) answer(jsonResponse(OTHER_MONTH_PAGE))
      await Promise.all([loading, write])

      expect(store.isLoading).toBe(false)
      expect(store.error).toBeNull()
      expect(store.month).toBe(month)
      expect(store.filters).toEqual(filters)
      expect(store.result?.totals.expense).toBe('99.99')
      expect(store.shownMovements.map((row) => row.bookingDate)).toEqual(['2026-08-14'])
    })

    it('when the read after the write fails it says so, instead of loading forever', async () => {
      const { store, reads, write, answerWrite } = await writing()

      const loading = store.show('2026-08')
      await answerWrite()
      for (const answer of reads) answer(new TypeError('Failed to fetch'))
      await Promise.all([loading, write])

      expect(store.isLoading).toBe(false)
      expect(store.error?.code).toBe('API_NETWORK')
      // Never the figures of September under the name of August.
      expect(store.result).toBeNull()
    })

    it('a quiet refresh with no month in flight still fails without a word', async () => {
      const { store, reads, write, answerWrite } = await writing()

      await answerWrite()
      for (const answer of reads) answer(new TypeError('Failed to fetch'))
      await write

      expect(store.error).toBeNull()
      expect(store.shown).toBe(5)
    })
  })

  // ─── Roadmap, loose end 59 ─────────────────────────────────────────────────

  describe('taking `Not counted` off what still does not count (cabo 59)', () => {
    /** `seed` on screen and all of it ticked; the PATCH answers as the contract says. */
    const ticked = async (seed: Record<string, unknown>[], hideNoise = false) => {
      const month = fakeMonth(seed)
      mockApi({
        movements: month.movements,
        bulkPatch: async (body) => {
          const answer = (await (await month.bulkPatch(body)).json()) as {
            movements: Record<string, unknown>[]
          }
          return jsonResponse(bulkResult(answer.movements.map(asPatchAnswer)))
        },
      })
      const store = useStatementStore()
      await store.show('2026-11', EMPTY_FILTERS, hideNoise)
      store.startSelecting()
      store.selectAllShown()
      return store
    }

    it.each([
      ['money between your accounts', OWN_BY_NAME],
      ['a MyInvestor purchase', PURCHASE_CERTAIN],
      ['one of a paired transfer', TRANSFER],
      ['a neutral movement', NEUTRAL],
      ['a deposit opening', DEPOSIT_OPENING],
    ])('does not say that %s is back in the totals', async (_label, raw) => {
      const store = await ticked([excluded(raw)])

      await store.setExcluded(false)

      expect(store.actionNotice).toBe('Mark removed: 1 movement still not in totals')
    })

    it('says how many are back and how many are not', async () => {
      const store = await ticked(
        [EXPENSE, OWN_BY_NAME, PURCHASE_CERTAIN].map((raw) => excluded(raw)),
      )

      await store.setExcluded(false)

      expect(store.actionNotice).toBe('1 movement back in totals, 2 still not in totals')
    })

    it('the Undo says it too, also of lines the checkbox took off the list', async () => {
      const store = await ticked([EXPENSE, DEPOSIT_DOUBTFUL], true)
      await store.setExcluded(true)
      expect(store.shownMovements).toEqual([])

      await store.undo()

      expect(store.shownMovements.map((row) => row.id)).toEqual([EXPENSE.id, DEPOSIT_DOUBTFUL.id])
      expect(store.actionNotice).toBe('1 movement back in totals, 1 still not in totals')
    })
  })

  // Roadmap, loose end 57: the quiet refresh takes over from the reload after a failed
  // write as well, and must leave `Load more` working (loose end 48, case 1).
  it('Load more works after a quiet refresh during the reload of a failed write (cabo 57)', async () => {
    const held: ((response: Response) => void)[] = []
    let hold = false
    mockApi({
      movements: (query) => {
        if (hold) return new Promise<Response>((resolve) => held.push(resolve))
        return json(query.get('page') === '2' ? BIG_MONTH_PAGE_TWO : BIG_MONTH_PAGE_ONE)()
      },
      patch: networkDown,
    })
    const similar = useCategorizeSimilarStore()
    const store = useStatementStore()
    await store.show('2026-09')
    const first = store.shownMovements[0]
    if (!first) throw new Error('no rows')
    hold = true

    const write = store.categorize(first.id, 2)
    await flushPromises()
    similar.changedRun += 1
    await flushPromises()
    expect(held).toHaveLength(2)
    for (const answer of held) answer(jsonResponse(BIG_MONTH_PAGE_ONE))
    await write
    await flushPromises()
    hold = false
    const before = store.shown
    await store.loadMore()

    expect(store.shown).toBeGreaterThan(before)
  })

  it('the list that arrives after a month that failed takes its error away (cabo 57)', async () => {
    const patch = deferred()
    let down = false
    mockApi({
      movements: () => (down ? networkDown() : json(MONTH_PAGE)()),
      bulkPatch: patch.answer,
    })
    const store = useStatementStore()
    await store.show('2026-09')
    store.startSelecting()
    store.toggleSelected(10)
    const write = store.setExcluded(true)
    down = true
    await store.show('2026-08')
    expect(store.error).not.toBeNull()
    down = false

    patch.resolve(jsonResponse(bulkResult([asPatchAnswer(excluded(EXPENSE))])))
    await write

    expect(store.error).toBeNull()
    expect(store.shown).toBe(5)
  })

  // ─── Feature 47 ────────────────────────────────────────────────────────────

  describe('searching in all months (feature 47)', () => {
    it('keeps the other filters when searching all months', async () => {
      const gym = { ...EMPTY_FILTERS, ...ANY_MONTH }
      const api = mockApi(
        fakeHistory([...GYM_HISTORY, changed(GYM_SEPTEMBER, { id: 94, excludedFromTotals: true })]),
      )
      const store = useStatementStore()
      const seen = () => store.shownMovements.map((row) => row.id)

      await store.show('2026-09', gym)
      expect(seen()).toEqual([94, 91, 92, 93])
      await store.applyFilters({ ...gym, accountId: 2 })
      expect(seen()).toEqual([93])
      await store.applyFilters({ ...gym, categoryId: 1 })
      expect(seen()).toEqual([92])
      await store.show('2026-09', { ...gym, uncategorized: true }, true)
      expect(seen()).toEqual([91, 93])
      expect(store.hiddenCount).toBe(1)

      expect(api.queries()).toEqual([
        'q=gimnasio&page=1&pageSize=200',
        'accountId=2&q=gimnasio&page=1&pageSize=200',
        'categoryId=1&q=gimnasio&page=1&pageSize=200',
        'uncategorized=true&q=gimnasio&hideNotCounted=true&page=1&pageSize=200',
        'uncategorized=true&q=gimnasio&page=1&pageSize=1',
      ])
    })

    it('loads more matches of all months', async () => {
      const api = mockApi(fakeHistory(manyMatches(250)))
      const store = useStatementStore()
      await store.show('2026-09', { ...EMPTY_FILTERS, ...ANY_MONTH })
      expect(store.shown).toBe(200)
      expect(store.hasMore).toBe(true)

      await store.loadMore()

      expect(api.queries()).toEqual([
        'q=gimnasio&page=1&pageSize=200',
        'q=gimnasio&page=2&pageSize=200',
      ])
      expect(store.shown).toBe(250)
      expect(store.days).toHaveLength(250)
      expect(store.hasMore).toBe(false)
      expect(store.result?.totals).toEqual(TOTALS)
    })

    it.each([
      ['the month', { ...EMPTY_FILTERS, q: 'gimnasio' }, { ...EMPTY_FILTERS, ...ANY_MONTH }, 3],
      ['all months', { ...EMPTY_FILTERS, ...ANY_MONTH }, { ...EMPTY_FILTERS, q: 'gimnasio' }, 1],
    ])('drops a late answer of %s', async (_label, old, next, rows) => {
      const history = fakeHistory(GYM_HISTORY)
      const slow = deferred()
      let reads = 0
      let late = new URLSearchParams()
      mockApi({
        movements: (query) => {
          reads += 1
          if (reads > 1) return history.movements(query)
          late = query
          return slow.answer()
        },
      })
      const store = useStatementStore()

      const stale = store.show('2026-09', old)
      await store.show('2026-09', next)
      slow.resolve(await history.movements(late))
      await stale

      expect(store.shown).toBe(rows)
      expect(store.filters).toEqual(next)
    })

    it('the reads after a rule, other lines changed or a failed write stay on all months', async () => {
      const api = mockApi({
        ...fakeHistory(GYM_HISTORY),
        patch: json(CONFLICT_BODY, 409),
        createRule: json(CREATED_RULE, 201),
      })
      const store = useStatementStore()
      await store.show('2026-09', { ...EMPTY_FILTERS, ...ANY_MONTH })

      await useCategoryRulesStore().create({ matchText: 'gimnasio norte', categoryId: 2 })
      await flushPromises()
      useCategorizeSimilarStore().changedRun += 1
      await flushPromises()
      await store.categorize(93, 2)

      expect(api.queries()).toEqual(Array(4).fill('q=gimnasio&page=1&pageSize=200'))
      expect(store.shown).toBe(3)
      expect(store.actionMessage).toBe(
        'Something went wrong. Reloading the list to show what really happened.',
      )
    })
  })

  // ─── Roadmap, loose end 61 ─────────────────────────────────────────────────

  describe('a write with several pages loaded (cabo 61)', () => {
    /** `count` uncategorized rows, seen with `Uncategorized` on and `pages` pages brought. */
    const loaded = async (count: number, pages: number) => {
      mockApi(fakeHistory(manyMatches(count)))
      const store = useStatementStore()
      await store.show('2026-09', { ...EMPTY_FILTERS, uncategorized: true, ...ANY_MONTH })
      for (let page = 2; page <= pages; page += 1) await store.loadMore()
      return { store }
    }
    const ids = (store: ReturnType<typeof useStatementStore>) =>
      store.shownMovements.map((row) => row.id)
    const firstIds = (count: number) => Array.from({ length: count }, (_, i) => 1000 + i)

    it('keeps every loaded row after an undo with several pages', async () => {
      const { store } = await loaded(250, 2)
      expect(ids(store)).toEqual(firstIds(250))

      await store.categorize(1005, 2)
      expect(ids(store)).toEqual(firstIds(250).filter((id) => id !== 1005))
      await store.undo()

      // Before, 1200 was gone: the row that went from the first page to the second one.
      expect(ids(store)).toEqual(firstIds(250))
      expect(store.hasMore).toBe(false)
    })

    it('keeps them too when the last page had a single row', async () => {
      const { store } = await loaded(201, 2)

      await store.categorize(1005, 2)
      // Only one page is left: the second one is not asked for, the backend refuses it.
      expect(store.result?.pagination.total).toBe(200)
      expect(store.shown).toBe(200)
      expect(store.hasMore).toBe(false)
      await store.undo()

      expect(ids(store)).toEqual(firstIds(201))
    })

    it('the next Load more skips no row after a write that took one off', async () => {
      const { store } = await loaded(450, 2)
      await store.categorize(1005, 2)

      await store.loadMore()

      expect(ids(store)).toEqual(firstIds(450).filter((id) => id !== 1005))
    })

    it('a Load more pressed during the read after the write waits for it and loses no row', async () => {
      const history = fakeHistory(manyMatches(450))
      const slow = deferred()
      let held = false
      const api = mockApi({
        ...history,
        movements: (query) =>
          held && query.get('page') === '1' ? slow.answer() : history.movements(query),
      })
      const store = useStatementStore()
      await store.show('2026-09', { ...EMPTY_FILTERS, uncategorized: true, ...ANY_MONTH })
      await store.loadMore()
      held = true

      const write = store.categorize(1005, 2)
      await flushPromises()
      const more = store.loadMore()
      await flushPromises()
      expect(store.isLoadingMore).toBe(true)
      expect(api.queries().some((query) => query.includes('page=3&'))).toBe(false)
      held = false
      slow.resolve(
        await history.movements(
          new URLSearchParams('q=gimnasio&uncategorized=true&page=1&pageSize=200'),
        ),
      )
      await Promise.all([write, more])

      expect(ids(store)).toEqual(firstIds(450).filter((id) => id !== 1005))
      expect(store.isLoadingMore).toBe(false)
      expect(store.hasMore).toBe(false)
    })
  })

  // ─── Roadmap, loose end 48 ─────────────────────────────────────────────────

  describe('Load more crossed by another request (cabo 48)', () => {
    type Store = ReturnType<typeof useStatementStore>

    it.each<[string, (store: Store) => Promise<unknown>, boolean]>([
      ['another filter', (store) => store.applyFilters({ ...EMPTY_FILTERS, ...ANY_MONTH }), false],
      ['a write that goes well', (store) => store.categorize(1005, 2), false],
      ['a write that fails', (store) => store.categorize(1005, 2), true],
    ])('load more answers again after a crossed request: %s', async (_label, cross, fails) => {
      const history = fakeHistory(manyMatches(450))
      const slow = deferred()
      let held = true
      mockApi({
        ...history,
        movements: (query) =>
          held && query.get('page') === '2' ? slow.answer() : history.movements(query),
        ...(fails ? { patch: json(CONFLICT_BODY, 409) } : {}),
      })
      const store = useStatementStore()
      await store.show('2026-09', { ...EMPTY_FILTERS, uncategorized: true, ...ANY_MONTH })

      const crossed = store.loadMore()
      await cross(store)
      held = false
      slow.resolve(await history.movements(new URLSearchParams('page=2&pageSize=200')))
      await crossed

      expect(store.isLoadingMore).toBe(false)
      // The late page belonged to the previous read: it is not added.
      expect(store.page).toBe(1)
      expect(store.hasMore).toBe(true)
      await store.loadMore()
      expect(store.page).toBe(2)
      expect(store.shown).toBe(400)
    })
  })
})
