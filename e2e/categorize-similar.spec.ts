import { test, expect } from '@playwright/test'
import type { Locator, Page, Route } from '@playwright/test'

// Feature 45 in a real browser: after changing the category of one line of `Movements`,
// the screen asks which other movements contain the same text
// (`GET /api/movements/:id/similar`) and lists them with a box each. Saying yes sends
// the ticked ones with `PATCH /api/movements`, 200 at most per request; saying no sends
// nothing more. No rule is ever created.
//
// There is no backend: every /api call is answered with page.route. The first route
// aborts ANY /api call (later routes win) and writes it down in a list that each test
// checks to be empty at the end. The dev server proxies /api to a real backend on :3000,
// so without that first route the PATCH of this file would really be sent.

/**
 * Feature 35: the sidebar asks on every screen how many doubtful movements of own money
 * there are (`GET /api/movements?ownership=doubtful`). Here there are none. Registered
 * after every route of `/api/movements`, so it wins; and kept out of the reads the tests
 * of this file watch.
 */
const isDoubtfulRead = (url: URL): boolean =>
  url.pathname === '/api/movements' && url.searchParams.get('ownership') === 'doubtful'
const NO_DOUBTFUL_PAGE = {
  movements: [],
  pagination: { page: 1, pageSize: 1, total: 0, totalPages: 0 },
  totals: { income: '0.00', expense: '0.00', net: '0.00' },
}
const routeNoDoubtful = (page: Page): Promise<void> =>
  page.route(isDoubtfulRead, (route) => route.fulfill({ json: NO_DOUBTFUL_PAGE }))

type Raw = Record<string, unknown>

const CHECKING = {
  id: 2,
  iban: 'ES7100302053091234567895',
  bank: 'bankinter',
  alias: 'bankinter ···7895',
  type: 'checking',
}

const HOME = { id: 6, name: 'Hogar', kind: 'expense', parentId: null }
const LEISURE = { id: 8, name: 'Ocio', kind: 'expense', parentId: null }

const CATEGORY_BY_ID = new Map<number, Raw>(
  [HOME, LEISURE].map((category) => [category.id, category]),
)

const CATEGORIES = [HOME, LEISURE].map((category, index) => ({
  ...category,
  createdAt: `2026-08-06T18:3${index}:00.000Z`,
  children: [],
}))

/** The month the screen opens on, whatever day the suite runs. */
const currentMonth = (): string => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

/** The line changed by hand. */
const CHANGED_ID = 9101
/** Another line of the month with the same text, set by a rule: it stays ticked. */
const SAME_TEXT_TICKED = 9102
/** Another line of the month with the same text and no category: the one unticked. */
const SAME_TEXT_UNTICKED = 9103
/** The text the backend found in the description of the changed line. */
const MATCH_TEXT = 'lavanderia ficticia centro'
/** How many other movements contain it: enough to need two requests of 200. */
const OTHERS = 205

/** One movement as `GET /api/movements` gives it back. Invented values. */
const movementRow = (
  id: number,
  bookingDate: string,
  description: string,
  amount: string,
  extra: Raw = {},
): Raw => ({
  id,
  type: 'expense',
  bookingDate,
  valueDate: bookingDate,
  amount,
  description,
  balanceAfter: null,
  currency: 'EUR',
  note: null,
  accountId: CHECKING.id,
  account: CHECKING,
  categoryId: HOME.id,
  categorySource: 'rule',
  category: HOME,
  paymentMethod: null,
  origin: 'imported',
  status: 'confirmed',
  excludedFromTotals: false,
  deposit: null,
  ownership: null,
  investmentPurchase: null,
  transferId: null,
  daySequence: 1,
  createdAt: '2026-09-12T18:30:00.000Z',
  updatedAt: '2026-09-12T18:30:00.000Z',
  ...extra,
})

/**
 * The made-up data: four lines in the month on screen (the changed one, two more with
 * its text and one with another text) and 203 more with the text in earlier months.
 */
function makeRows(month: string) {
  const day = (dd: string): string => `${month}-${dd}`
  const inMonth = [
    movementRow(CHANGED_ID, day('17'), 'COMPRA TARJ. LAVANDERIA FICTICIA CENTRO', '18.40'),
    movementRow(
      SAME_TEXT_TICKED,
      day('11'),
      'COMPRA TARJ. LAVANDERIA FICTICIA CENTRO PLAZA',
      '12.95',
    ),
    movementRow(SAME_TEXT_UNTICKED, day('06'), 'LAVANDERIA FICTICIA CENTRO BONO', '36.10', {
      categoryId: null,
      categorySource: null,
      category: null,
      status: 'pending_review',
    }),
    movementRow(9104, day('03'), 'RECIBO AGUAS MUNICIPALES', '27.63'),
  ]
  const earlier = Array.from({ length: OTHERS - 2 }, (_item, index) =>
    movementRow(
      20001 + index,
      `2025-${String((index % 12) + 1).padStart(2, '0')}-${String((index % 27) + 1).padStart(2, '0')}`,
      `COMPRA TARJ. LAVANDERIA FICTICIA CENTRO ${String(index + 3).padStart(3, '0')}`,
      (9.35 + (index % 41) * 0.73).toFixed(2),
    ),
  )
  return { inMonth, all: [...inMonth, ...earlier] }
}

interface Watch {
  /** Every /api call no route of this file foresaw: it was aborted, and it fails the test. */
  aborted: string[]
  /** Every request that was not a GET, as `<METHOD> <path> <body>`. */
  writes: string[]
  /** The id of every `GET /api/movements/:id/similar`. */
  similar: number[]
  /** How many times the month on screen was read. */
  monthReads: number
  consoleErrors: string[]
  pageErrors: Error[]
}

/**
 * A fake with state: both PATCH really write on their rows, and `/similar` answers what
 * contains the text of the changed line now, as the contract says. `failSecondBulk`
 * rejects the second `PATCH /api/movements` with a 500 and writes nothing.
 */
async function prepare(page: Page, options: { failSecondBulk?: boolean } = {}): Promise<Watch> {
  const watch: Watch = {
    aborted: [],
    writes: [],
    similar: [],
    monthReads: 0,
    consoleErrors: [],
    pageErrors: [],
  }
  page.on('console', (msg) => {
    if (msg.type() === 'error') watch.consoleErrors.push(msg.text())
  })
  page.on('pageerror', (error) => watch.pageErrors.push(error))
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (!path.startsWith('/api/') || request.method() === 'GET') return
    watch.writes.push(`${request.method()} ${path} ${request.postData() ?? ''}`)
  })

  const month = currentMonth()
  const { inMonth, all } = makeRows(month)
  const byId = new Map(all.map((row) => [row.id as number, row]))
  const stop = (route: Route): Promise<void> => {
    const request = route.request()
    watch.aborted.push(`${request.method()} ${new URL(request.url()).pathname}`)
    return route.abort()
  }
  const setCategory = (row: Raw, categoryId: number | null): void => {
    row.categoryId = categoryId
    row.category = categoryId === null ? null : (CATEGORY_BY_ID.get(categoryId) ?? null)
    row.categorySource = categoryId === null ? null : 'manual'
  }

  // First route: any /api call not answered below is aborted, never proxied to :3000.
  await page.route('**/api/**', stop)
  await page.route('**/api/ingestion/pending', (route) =>
    route.fulfill({ json: { totalPending: 0, banks: [] } }),
  )
  await page.route('**/api/accounts', (route) =>
    route.fulfill({ json: [{ ...CHECKING, balance: '3127.58' }] }),
  )
  await page.route('**/api/transfers/ambiguous', (route) =>
    route.fulfill({ json: { ambiguousCount: 0, ambiguous: [] } }),
  )
  await page.route('**/api/categories', (route) => route.fulfill({ json: CATEGORIES }))

  // The change of one line.
  await page.route('**/api/movements/*', (route) => {
    const request = route.request()
    if (request.method() !== 'PATCH') return stop(route)
    const id = Number(new URL(request.url()).pathname.split('/').at(-1))
    const body = JSON.parse(request.postData() ?? '{}') as { categoryId: number | null }
    const row = byId.get(id)
    if (!row) return stop(route)
    setCategory(row, body.categoryId)
    return route.fulfill({ json: { ...row } })
  })

  // The month on screen, the sidebar count and the change in bulk.
  let bulkRequests = 0
  await page.route('**/api/movements*', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname !== '/api/movements') return stop(route)
    if (request.method() === 'PATCH') {
      bulkRequests += 1
      if (options.failSecondBulk && bulkRequests === 2) {
        return route.fulfill({
          status: 500,
          json: { statusCode: 500, code: 'INTERNAL_ERROR', message: 'Error interno' },
        })
      }
      const body = JSON.parse(request.postData() ?? '{}') as { ids: number[]; categoryId: number }
      const changed = body.ids.flatMap((id) => {
        const row = byId.get(id)
        if (!row) return []
        setCategory(row, body.categoryId)
        return [{ ...row }]
      })
      return route.fulfill({ json: { updated: changed.length, movements: changed } })
    }
    if (request.method() !== 'GET') return stop(route)
    const query = url.searchParams
    if (query.get('pageSize') === '1') {
      return route.fulfill({
        json: {
          movements: [],
          pagination: { page: 1, pageSize: 1, total: 1, totalPages: 1 },
          totals: { income: '0.00', expense: '0.00', net: '0.00' },
        },
      })
    }
    if ((query.get('from') ?? '').slice(0, 7) !== month) return stop(route)
    watch.monthReads += 1
    const expense = inMonth.reduce((sum, row) => sum + Number(row.amount), 0)
    return route.fulfill({
      json: {
        movements: inMonth.map((row) => ({ ...row })),
        pagination: { page: 1, pageSize: 200, total: inMonth.length, totalPages: 1 },
        totals: { income: '0.00', expense: expense.toFixed(2), net: (-expense).toFixed(2) },
      },
    })
  })
  await routeNoDoubtful(page)

  // The other movements that contain the text of the changed one, as the contract says.
  await page.route('**/api/movements/*/similar', (route) => {
    const request = route.request()
    if (request.method() !== 'GET') return stop(route)
    const id = Number(new URL(request.url()).pathname.split('/').at(-2))
    watch.similar.push(id)
    if (id !== CHANGED_ID) return stop(route)
    return route.fulfill({
      json: {
        movementId: id,
        matchText: MATCH_TEXT,
        movements: all
          .filter((row) => row.id !== id)
          .filter((row) => String(row.description).toLowerCase().includes(MATCH_TEXT))
          .map((row) => ({
            movementId: row.id,
            accountId: row.accountId,
            description: row.description,
            bookingDate: row.bookingDate,
            amount: row.amount,
            categoryId: row.categoryId,
            categoryName: (row.category as { name?: string } | null)?.name ?? null,
            categorySource: row.categorySource,
          })),
      },
    })
  })

  return watch
}

/** When the test asked for a rejection, Chromium's own line about that 500 is expected. */
function expectNothingUnforeseen(watch: Watch, options: { rejection?: boolean } = {}): void {
  expect(watch.aborted).toEqual([])
  expect(watch.pageErrors).toEqual([])
  const errors = options.rejection
    ? watch.consoleErrors.filter((text) => !text.includes('Failed to load resource'))
    : watch.consoleErrors
  expect(errors).toEqual([])
}

test.use({ testIdAttribute: 'data-test' })

const line = (page: Page, id: number): Locator => page.locator(`[data-movement-id="${id}"]`)

const PATCH_LEISURE = `PATCH /api/movements/${CHANGED_ID} {"categoryId":${LEISURE.id}}`

/** The bulk writes, as the ids and the body each one carried. */
const bulkBodies = (watch: Watch): { ids: number[]; categoryId: number }[] =>
  watch.writes
    .filter((write) => write.startsWith('PATCH /api/movements {'))
    .map((write) => JSON.parse(write.slice('PATCH /api/movements '.length)))

/** Opens `Movements`, changes the first line to Ocio and waits for the question. */
async function changeAndSeeTheQuestion(page: Page, watch: Watch): Promise<Locator> {
  await page.goto('/movements')
  await expect(page.getByTestId('statement-row')).toHaveCount(4)
  const row = line(page, CHANGED_ID)
  await row.getByTestId('statement-row-category-button').click()
  await row.getByTestId('row-category-select').locator('select').selectOption(String(LEISURE.id))
  await expect(page.getByTestId('statement-action-summary')).toContainText('Categorized as Ocio')

  const question = page.locator('[data-test="sticky-below-top-bar"] [data-test="similar-question"]')
  await expect(question).toHaveCount(1)
  await expect(question.getByTestId('similar-headline')).toHaveText(
    `${OTHERS} other movements contain "${MATCH_TEXT}". Change them to Ocio too?`,
  )
  await expect(question.getByTestId('similar-item')).toHaveCount(OTHERS)
  await expect(question.getByTestId('similar-accept')).toHaveText(`Change ${OTHERS} movements`)
  expect(watch.similar).toEqual([CHANGED_ID])
  // Before any answer, the only write is the change of that one line (R4).
  expect(watch.writes).toEqual([PATCH_LEISURE])
  return question
}

test('in Movements unticking one and saying yes changes only the ticked ones in two requests and says how many', async ({
  page,
}) => {
  const watch = await prepare(page)
  const question = await changeAndSeeTheQuestion(page, watch)

  // Each line of the list: date, description, signed amount, category and its source.
  const unticked = question
    .getByTestId('similar-item')
    .filter({ hasText: 'LAVANDERIA FICTICIA CENTRO BONO' })
  await expect(unticked).toContainText('-36,10')
  await expect(unticked).toContainText('No category')
  const ticked = question
    .getByTestId('similar-item')
    .filter({ hasText: 'LAVANDERIA FICTICIA CENTRO PLAZA' })
  await expect(ticked).toContainText('Hogar')
  await expect(ticked).toContainText('Set by a rule')

  await unticked.getByRole('checkbox').uncheck()
  await expect(question.getByTestId('similar-accept')).toHaveText(`Change ${OTHERS - 1} movements`)
  const readsBefore = watch.monthReads
  await question.getByTestId('similar-accept').click()

  await expect(page.getByTestId('similar-changed')).toHaveText(
    `Changed ${OTHERS - 1} other movements to Ocio.`,
  )
  await expect(page.getByTestId('similar-question')).toHaveCount(0)

  // Two requests, one after the other: 200 and the 4 left. Only ids and the category;
  // neither the changed line nor the unticked one.
  const bodies = bulkBodies(watch)
  expect(bodies.map((body) => body.ids.length)).toEqual([200, OTHERS - 1 - 200])
  for (const body of bodies) expect(Object.keys(body)).toEqual(['ids', 'categoryId'])
  expect(bodies.every((body) => body.categoryId === LEISURE.id)).toBe(true)
  const sent = bodies.flatMap((body) => body.ids)
  expect(new Set(sent).size).toBe(OTHERS - 1)
  expect(sent).not.toContain(CHANGED_ID)
  expect(sent).not.toContain(SAME_TEXT_UNTICKED)
  expect(watch.writes).toHaveLength(3)
  expect(watch.writes[0]).toBe(PATCH_LEISURE)

  // The month was read again: the ticked line has the new category, the unticked one
  // stays as it was. The line of the change and its Undo are still there (R8).
  expect(watch.monthReads).toBeGreaterThan(readsBefore)
  await expect(line(page, SAME_TEXT_TICKED).getByTestId('statement-row-category')).toHaveText(
    'Ocio',
  )
  await expect(line(page, SAME_TEXT_UNTICKED).getByTestId('statement-row-category')).not.toHaveText(
    'Ocio',
  )
  await expect(page.getByTestId('statement-action-summary')).toContainText('Categorized as Ocio')
  await expect(page.getByTestId('statement-action-undo')).toHaveCount(1)
  expect(watch.writes.some((write) => write.includes('/api/category-rules'))).toBe(false)
  expectNothingUnforeseen(watch)
})

test('saying no in Movements sends nothing more than the change of the one movement', async ({
  page,
}) => {
  const watch = await prepare(page)
  const question = await changeAndSeeTheQuestion(page, watch)

  await question.getByTestId('similar-dismiss').click()

  await expect(page.getByTestId('similar-question')).toHaveCount(0)
  // The line of the change and its Undo are still there; nothing else moved.
  await expect(page.getByTestId('statement-action-summary')).toContainText('Categorized as Ocio')
  await expect(page.getByTestId('statement-action-undo')).toHaveCount(1)
  await expect(line(page, SAME_TEXT_TICKED).getByTestId('statement-row-category')).toHaveText(
    'Hogar',
  )
  await expect(page.getByTestId('rule-created-notice')).toHaveCount(0)

  expect(watch.writes).toEqual([PATCH_LEISURE])
  expect(watch.similar).toEqual([CHANGED_ID])
  expectNothingUnforeseen(watch)
})

test('a failed second request says how many changed and how many not', async ({ page }) => {
  const watch = await prepare(page, { failSecondBulk: true })
  const question = await changeAndSeeTheQuestion(page, watch)

  await question.getByTestId('similar-accept').click()

  await expect(page.getByTestId('similar-partial')).toHaveText(
    `Changed 200 of ${OTHERS} movements to Ocio. Couldn't change the other ${OTHERS - 200}.`,
  )
  // The first 200 stay changed; nothing was sent after the failure.
  const bodies = bulkBodies(watch)
  expect(bodies.map((body) => body.ids.length)).toEqual([200, OTHERS - 200])
  expect(watch.writes).toHaveLength(3)
  await expect(line(page, SAME_TEXT_TICKED).getByTestId('statement-row-category')).toHaveText(
    'Ocio',
  )
  await expect(page.getByTestId('statement-action-undo')).toHaveCount(1)
  expectNothingUnforeseen(watch, { rejection: true })
})
