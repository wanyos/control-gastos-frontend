import { test, expect } from '@playwright/test'
import type { Page, Request } from '@playwright/test'

// The statement (feature 19) in a real browser, without a backend: every /api call
// is answered with page.route. This screen only reads, and the safety net below
// aborts anything it did not foresee, so nothing ever reaches the real backend on
// :3000 and no write can leak out.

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

/** The first words of the sentence always in sight under the figures (feature 29). */
const NOTE_START = 'These figures leave out the movements labelled'

const BANKINTER = {
  id: 1,
  iban: 'ES9820385778983000760236',
  bank: 'bankinter',
  alias: 'bankinter ···0236',
  type: 'checking',
}

const movement = (id: number, day: string, extra: Record<string, unknown> = {}) => ({
  id,
  type: 'expense',
  bookingDate: day,
  valueDate: day,
  amount: '45.37',
  description: `COMPRA ${id}`,
  balanceAfter: null,
  currency: 'EUR',
  note: null,
  accountId: 1,
  account: BANKINTER,
  categoryId: null,
  category: null,
  paymentMethod: null,
  origin: 'imported',
  status: 'confirmed',
  // Since the backend's feature 49 every movement carries it, born false (feature 22).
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

const ZERO = { income: '0.00', expense: '0.00', net: '0.00' }

/** The month the screen opens on, whatever day the suite runs. */
const currentMonth = (): string => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

const previousMonth = (month: string): string => {
  const [year = '2026', index = '01'] = month.split('-')
  return Number(index) === 1
    ? `${Number(year) - 1}-12`
    : `${year}-${String(Number(index) - 1).padStart(2, '0')}`
}

/** A month with two days and figures that are clearly the backend's, not a sum. */
const monthPage = (month: string, total: string) => ({
  movements: [
    movement(10, `${month}-11`, { transferId: 'tr_1', description: 'TRASPASO A MYINVESTOR' }),
    movement(11, `${month}-11`),
    movement(12, `${month}-04`, { type: 'income', amount: '1200.00', description: 'NOMINA' }),
  ],
  pagination: { page: 1, pageSize: 200, total: 93, totalPages: 1 },
  totals: { income: '57949.11', expense: total, net: '-1147.31' },
})

/** What the sidebar count asks for: the same endpoint, `pageSize=1`. */
const COUNT_PAGE = {
  movements: [],
  pagination: { page: 1, pageSize: 1, total: 7, totalPages: 7 },
  totals: ZERO,
}

/** The home the menu is reached from asks for this on mount (feature 9). */
const NET_WORTH_SAMPLE = {
  asOf: '2026-09-12',
  lastDataDate: '2026-09-12',
  total: '1500.00',
  accounts: {
    total: '1500.00',
    accounts: [
      { id: 1, iban: 'ES00', bank: 'n26', alias: 'Main', type: 'checking', balance: '1500.00' },
    ],
  },
  investments: { total: '0.00', products: [], issues: [] },
}

// Feature 46: Net Worth asks GET /api/last-imports for the date of each account, next to
// GET /api/net-worth. Invented values, for the account of NET_WORTH_SAMPLE.
const LAST_IMPORTS_SAMPLE = {
  asOf: '2026-09-12',
  accounts: [
    {
      accountId: 1,
      bank: 'n26',
      alias: 'Main',
      dataUntil: '2026-09-10',
      importedAt: '2026-09-12',
      expectedMonthly: true,
      gaps: [],
    },
  ],
  products: [],
}

const EMPTY_PAGE = {
  movements: [],
  pagination: { page: 1, pageSize: 200, total: 0, totalPages: 0 },
  totals: ZERO,
}

/** The same month narrowed by a filter (feature 20): fewer rows and its own figures. */
const FILTERED_PAGE = (month: string) => ({
  movements: [
    movement(12, `${month}-04`, { type: 'income', amount: '1200.00', description: 'NOMINA' }),
  ],
  pagination: { page: 1, pageSize: 200, total: 12, totalPages: 1 },
  totals: { income: '1200.00', expense: '45.37', net: '1154.63' },
})

/** What fills the two selects of the bar: every account and the whole category tree. */
const ACCOUNTS = [
  { ...BANKINTER, initialBalance: '0.00', balance: '9954.63' },
  {
    id: 2,
    iban: 'ES6301289999990123456789',
    bank: 'myinvestor',
    alias: 'myinvestor ···6789',
    type: 'checking',
    balance: '2874.61',
  },
]

const CATEGORIES = [
  {
    id: 1,
    name: 'Food',
    kind: 'expense',
    parentId: null,
    createdAt: '2026-08-06T18:30:00.000Z',
    children: [
      {
        id: 3,
        name: 'Groceries',
        kind: 'expense',
        parentId: 1,
        createdAt: '2026-08-06T18:31:00.000Z',
        children: [],
      },
    ],
  },
]

async function prepare(page: Page) {
  const watch = {
    requests: [] as Request[],
    consoleErrors: [] as string[],
    pageErrors: [] as Error[],
  }
  page.on('console', (msg) => {
    if (msg.type() === 'error') watch.consoleErrors.push(msg.text())
  })
  page.on('pageerror', (error) => watch.pageErrors.push(error))
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.pathname.startsWith('/api/') && !isDoubtfulRead(url)) watch.requests.push(request)
  })

  // Safety net first (later routes win): any other API call is aborted, never proxied.
  await page.route('**/api/**', (route) => route.abort())
  await page.route('**/api/ingestion/pending', (route) =>
    route.fulfill({ json: { totalPending: 0, banks: [] } }),
  )
  await page.route('**/api/net-worth', (route) => route.fulfill({ json: NET_WORTH_SAMPLE }))
  await page.route('**/api/last-imports', (route) => route.fulfill({ json: LAST_IMPORTS_SAMPLE }))
  await page.route('**/api/accounts', (route) => route.fulfill({ json: ACCOUNTS }))
  // Feature 23: the permanent note asks for this once per session; without the route
  // the safety net would abort it and Chromium would log the failure as an error.
  await page.route('**/api/transfers/ambiguous', (route) =>
    route.fulfill({ json: { ambiguousCount: 0, ambiguous: [] } }),
  )
  await page.route('**/api/categories', (route) => route.fulfill({ json: CATEGORIES }))
  await page.route('**/api/movements*', (route) => {
    const query = new URL(route.request().url()).searchParams
    if (query.get('pageSize') === '1') return route.fulfill({ json: COUNT_PAGE })
    const from = query.get('from') ?? ''
    const month = from.slice(0, 7)
    // Feature 20: a filtered month is a different answer, computed by the backend.
    if (query.get('q') !== null) return route.fulfill({ json: EMPTY_PAGE })
    if (query.get('uncategorized') === 'true' || query.get('accountId') !== null) {
      return route.fulfill({ json: FILTERED_PAGE(month) })
    }
    if (month === currentMonth()) return route.fulfill({ json: monthPage(month, '59096.42') })
    if (month === previousMonth(currentMonth())) {
      return route.fulfill({ json: monthPage(month, '1234.56') })
    }
    return route.fulfill({ json: EMPTY_PAGE })
  })
  await routeNoDoubtful(page)

  return watch
}

const statementQueries = (watch: Awaited<ReturnType<typeof prepare>>) =>
  watch.requests
    .map((request) => new URL(request.url()))
    .filter(
      (url) => url.pathname === '/api/movements' && url.searchParams.get('pageSize') === '200',
    )
    .map((url) => url.search)

test.use({ testIdAttribute: 'data-test' })

test('opens on the current month with its figures, its note and its days', async ({ page }) => {
  const watch = await prepare(page)

  await page.goto('/')
  await page.getByRole('link', { name: 'Movements' }).click()

  await expect(page).toHaveURL(/\/movements$/)
  await expect(page.getByTestId('statement-totals-count')).toHaveText('93 movements')
  await expect(page.getByTestId('statement-totals-in')).toContainText('57.949,11')
  await expect(page.getByTestId('statement-totals-out')).toContainText('59.096,42')
  await expect(page.getByTestId('statement-totals-net')).toContainText('-1.147,31')
  await expect(page.getByTestId('statement-totals-note')).toContainText(NOTE_START)
  await expect(page.getByTestId('statement-day')).toHaveCount(2)
  await expect(page.getByTestId('statement-row')).toHaveCount(3)
  await expect(page.getByTestId('statement-row-transfer')).toHaveCount(1)
  expect(statementQueries(watch)).toHaveLength(1)
  expect(statementQueries(watch)[0]).toContain('from=')

  expect(watch.requests.every((request) => request.method() === 'GET')).toBe(true)
  expect(watch.pageErrors).toEqual([])
  expect(watch.consoleErrors).toEqual([])
})

test('a movement that does not count is crossed out, greyed and labelled under its description', async ({
  page,
}) => {
  const watch = await prepare(page)
  const month = currentMonth()
  const FOOD = { id: 1, name: 'Food', kind: 'expense', parentId: null }
  // One of each: a paired transfer leg, a movement marked by hand that keeps its category,
  // and an expense and an income that count.
  await page.route('**/api/movements*', (route) => {
    const query = new URL(route.request().url()).searchParams
    if (query.get('pageSize') === '1') return route.fallback()
    return route.fulfill({
      json: {
        movements: [
          movement(20, `${month}-09`, { transferId: 'tr_7', description: 'TRASPASO A MYINVESTOR' }),
          movement(21, `${month}-09`, {
            type: 'income',
            amount: '312.80',
            description: 'DEVOLUCION FIANZA',
            excludedFromTotals: true,
            categoryId: 1,
            category: FOOD,
          }),
          movement(22, `${month}-06`, { categoryId: 1, category: FOOD }),
          movement(23, `${month}-06`, { type: 'income', amount: '1200.00', description: 'NOMINA' }),
        ],
        pagination: { page: 1, pageSize: 200, total: 4, totalPages: 1 },
        totals: { income: '1200.00', expense: '45.37', net: '1154.63' },
      },
    })
  })
  await routeNoDoubtful(page)

  await page.goto('/movements')
  const rows = page.getByTestId('statement-row')
  await expect(rows).toHaveCount(4)

  // What each alias of the theme paints, read from the page itself.
  const alias = (name: string) =>
    page.evaluate((variable) => {
      const probe = document.createElement('span')
      probe.style.color = `var(${variable})`
      document.body.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    }, name)
  const look = (row: number, part: string) =>
    rows
      .nth(row)
      .getByTestId(part)
      .evaluate((el) => {
        const computed = getComputedStyle(el)
        return {
          color: computed.color,
          line: computed.textDecorationLine,
          background: computed.backgroundColor,
        }
      })
  const [inkFaint, inkMuted, inkStrong, positive, sunken] = await Promise.all(
    ['--ink-faint', '--ink-muted', '--ink-strong', '--positive', '--surface-sunken'].map(alias),
  )

  // Left out, by the app or by hand, expense or income: the same faint, crossed-out amount.
  for (const row of [0, 1]) {
    expect(await look(row, 'statement-row-amount')).toMatchObject({
      color: inkFaint,
      line: 'line-through',
    })
    expect((await look(row, 'statement-row-description')).color).toBe(inkMuted)
  }
  // What counts keeps its colour and is never crossed out.
  expect(await look(2, 'statement-row-amount')).toMatchObject({ color: inkStrong, line: 'none' })
  expect(await look(3, 'statement-row-amount')).toMatchObject({ color: positive, line: 'none' })
  expect((await look(2, 'statement-row-description')).color).toBe(inkStrong)
  expect(new Set([inkFaint, inkMuted, inkStrong, positive]).size).toBe(4)

  // `Transfer` and `Not counted` are read under the description, on the account's line.
  for (const [row, label, text] of [
    [0, 'statement-row-transfer', 'Transfer'],
    [1, 'statement-row-excluded', 'Not counted'],
  ] as const) {
    const word = rows.nth(row).getByTestId(label)
    await expect(word).toBeVisible()
    await expect(word).toHaveText(text)
    expect((await look(row, label)).color).toBe(inkMuted)
    const description = await rows.nth(row).getByTestId('statement-row-description').boundingBox()
    const account = await rows.nth(row).getByTestId('statement-row-account').boundingBox()
    const box = await word.boundingBox()
    expect(box!.y).toBeGreaterThanOrEqual(description!.y + description!.height)
    expect(Math.abs(box!.y - account!.y)).toBeLessThan(2)
    expect(box!.x).toBeGreaterThan(account!.x + account!.width)
  }
  // The category of a movement that does not count is still there to read.
  await expect(rows.nth(1).getByTestId('statement-row-category')).toHaveText('Food')

  // With the mouse over a line, the row takes the sunken surface.
  await rows.nth(2).hover()
  await expect(rows.nth(2)).toHaveCSS('background-color', sunken!)

  expect(watch.requests.every((request) => request.method() === 'GET')).toBe(true)
  expect(watch.pageErrors).toEqual([])
  expect(watch.consoleErrors).toEqual([])
})

test('the category label keeps its own fill, with and without the mouse over its line', async ({
  page,
}) => {
  const watch = await prepare(page)
  const month = currentMonth()
  const FOOD = { id: 1, name: 'Food', kind: 'expense', parentId: null }
  await page.route('**/api/movements*', (route) => {
    const query = new URL(route.request().url()).searchParams
    if (query.get('pageSize') === '1') return route.fallback()
    return route.fulfill({
      json: {
        movements: [
          movement(40, `${month}-07`, {
            amount: '63.84',
            description: 'MERCADONA AV PUERTO',
            categoryId: 1,
            category: FOOD,
          }),
        ],
        pagination: { page: 1, pageSize: 200, total: 1, totalPages: 1 },
        totals: { income: '0.00', expense: '63.84', net: '-63.84' },
      },
    })
  })
  await routeNoDoubtful(page)

  await page.goto('/movements')
  const row = page.getByTestId('statement-row')
  await expect(row).toHaveCount(1)
  const label = row.getByTestId('statement-row-category')
  await expect(label).toHaveText('Food')

  const fill = (variable: string) =>
    page.evaluate((name) => {
      const probe = document.createElement('span')
      probe.style.backgroundColor = `var(${name})`
      document.body.append(probe)
      const color = getComputedStyle(probe).backgroundColor
      probe.remove()
      return color
    }, variable)
  const [card, sunken, hover] = await Promise.all(
    ['--surface-card', '--surface-sunken', '--surface-hover'].map(fill),
  )
  // The label's fill must differ from both colours its line can take (roadmap, item 34).
  expect(new Set([card, sunken, hover]).size).toBe(3)
  const rowFill = () =>
    row.evaluate((el) => {
      // The row paints nothing when idle: what shows is the first ancestor with a fill.
      for (let node: Element | null = el; node; node = node.parentElement) {
        const color = getComputedStyle(node).backgroundColor
        if (color !== 'rgba(0, 0, 0, 0)') return color
      }
      return ''
    })

  await page.mouse.move(0, 0)
  await expect(label).toHaveCSS('background-color', hover!)
  expect(await rowFill()).toBe(card)

  await row.hover()
  await expect(row).toHaveCSS('background-color', sunken!)
  await expect(label).toHaveCSS('background-color', hover!)
  expect(await rowFill()).not.toBe(hover)

  expect(watch.pageErrors).toEqual([])
  expect(watch.consoleErrors).toEqual([])
})

test('the month picker reads legibly with the design system tokens', async ({
  page,
  browserName,
}) => {
  const watch = await prepare(page)
  await page.goto('/movements')
  await expect(page.getByTestId('statement-totals')).toBeVisible()

  const field = page.getByTestId('statement-month-input').locator('input')
  const styles = await field.evaluate((el) => {
    const root = getComputedStyle(document.documentElement)
    const readVar = (name: string): string => {
      const raw = root.getPropertyValue(name).trim()
      const ref = /^var\((--[\w-]+)\)$/.exec(raw)
      return ref ? root.getPropertyValue(ref[1]!).trim() : raw
    }
    const computed = getComputedStyle(el)
    return {
      type: (el as HTMLInputElement).type,
      value: (el as HTMLInputElement).value,
      placeholder: (el as HTMLInputElement).placeholder,
      color: computed.color,
      background: computed.backgroundColor,
      scheme: getComputedStyle(document.documentElement).colorScheme,
      inkStrong: readVar('--ink-strong'),
      surfaceCard: readVar('--surface-card'),
    }
  })

  // Chromium draws its own month field. Firefox and WebKit do not know `type="month"`
  // and paint a plain text box: there the hint says how to write the month (roadmap,
  // item 44). The attribute is `month` in all three; what the browser makes of it is not.
  if (browserName === 'chromium') {
    expect(styles.type).toBe('month')
  } else {
    expect(styles.type).toBe('text')
  }
  expect(styles.value).toBe(currentMonth())
  expect(styles.placeholder).toBe('YYYY-MM')
  // The native field takes the tokens, and `color-scheme: dark` keeps its own
  // widgets (the picker glyph and the spinners) readable on a dark background.
  expect(styles.color).not.toBe(styles.background)
  expect(styles.scheme).toContain('dark')
  expect(styles.inkStrong).not.toBe('')
  expect(styles.surfaceCard).not.toBe('')

  if (browserName !== 'chromium') {
    // Emptied to type a month, the plain text box shows the hint.
    await field.fill('')
    expect(await field.evaluate((el) => el.matches(':placeholder-shown'))).toBe(true)
  }

  // Writing a whole month takes the statement there, in every browser.
  await field.fill('2024-01')
  await expect(page.getByTestId('statement-month-label')).toHaveText('January 2024')
  await expect(page).toHaveURL(/month=2024-01$/)
  expect(statementQueries(watch).at(-1)).toContain('from=2024-01-01')
  expect(watch.consoleErrors).toEqual([])
})

test('the back arrow changes the month, the URL and the figures, and a reload stays', async ({
  page,
}) => {
  const watch = await prepare(page)
  await page.goto('/movements')
  await expect(page.getByTestId('statement-totals-out')).toContainText('59.096,42')
  const previous = previousMonth(currentMonth())

  await page.getByTestId('statement-prev').click()

  await expect(page).toHaveURL(new RegExp(`month=${previous}$`))
  await expect(page.getByTestId('statement-totals-out')).toContainText('1.234,56')
  expect(statementQueries(watch).at(-1)).toContain(`from=${previous}-01`)

  await page.reload()

  await expect(page.getByTestId('statement-totals-out')).toContainText('1.234,56')
  await expect(page).toHaveURL(new RegExp(`month=${previous}$`))

  await page.goBack()

  await expect(page.getByTestId('statement-totals-out')).toContainText('59.096,42')
  expect(watch.requests.every((request) => request.method() === 'GET')).toBe(true)
  expect(watch.consoleErrors).toEqual([])
})

test('a month with nothing in it says so, and the arrow forward stops at today', async ({
  page,
}) => {
  const watch = await prepare(page)

  await page.goto('/movements?month=2023-05')

  await expect(page.getByTestId('statement-empty')).toHaveText('No movements in May 2023.')
  await expect(page.getByTestId('statement-row')).toHaveCount(0)
  await expect(page.getByTestId('statement-day')).toHaveCount(0)
  await expect(page.getByTestId('statement-error')).toHaveCount(0)

  await page.goto(`/movements?month=${currentMonth()}`)

  await expect(page.getByTestId('statement-next')).toBeDisabled()
  expect(watch.requests.every((request) => request.method() === 'GET')).toBe(true)
  expect(watch.consoleErrors).toEqual([])
})

test('filtering inside the month changes the figures and the count (feature 20)', async ({
  page,
}) => {
  const watch = await prepare(page)

  await page.goto('/movements')
  await expect(page.getByTestId('statement-totals-count')).toHaveText('93 movements')
  await expect(page.getByTestId('statement-scope')).toHaveCount(0)

  await page.getByTestId('filter-uncategorized').locator('input').check()

  await expect(page).toHaveURL(/uncategorized=true/)
  await expect(page.getByTestId('statement-totals-count')).toHaveText('12 movements')
  await expect(page.getByTestId('statement-totals-in')).toContainText('1.200,00')
  await expect(page.getByTestId('statement-totals-out')).toContainText('45,37')
  await expect(page.getByTestId('statement-scope')).toContainText(
    '12 movements match these filters',
  )
  await expect(page.getByTestId('statement-scope')).toContainText('Uncategorized')
  await expect(page.getByTestId('statement-row')).toHaveCount(1)
  // The permanent note of the F19 is still there, word for word and undismissable.
  await expect(page.getByTestId('statement-totals-note')).toContainText(NOTE_START)
  expect(statementQueries(watch).at(-1)).toContain('uncategorized=true')

  // Clearing leaves the month where it was.
  await page.getByTestId('clear-filters').click()

  await expect(page).toHaveURL(new RegExp(`month=${currentMonth()}$`))
  await expect(page.getByTestId('statement-totals-count')).toHaveText('93 movements')

  // A filter that matches nothing says so, apart from an empty month.
  await page.goto(`/movements?month=${currentMonth()}&q=zzzz`)

  await expect(page.getByTestId('statement-no-matches')).toContainText(
    'No movements match these filters in',
  )
  await expect(page.getByTestId('statement-empty')).toHaveCount(0)

  expect(watch.requests.every((request) => request.method() === 'GET')).toBe(true)
  expect(watch.pageErrors).toEqual([])
  expect(watch.consoleErrors).toEqual([])
})

test('a URL with a category and uncategorized together never asks for both (feature 20)', async ({
  page,
}) => {
  const watch = await prepare(page)

  await page.goto(`/movements?month=${currentMonth()}&category=3&uncategorized=true`)

  await expect(page.getByTestId('statement-totals-count')).toHaveText('12 movements')
  const asked = statementQueries(watch)
  expect(asked).toHaveLength(1)
  expect(asked[0]).toContain('uncategorized=true')
  expect(asked[0]).not.toContain('categoryId')
  // No 400 can be painted, because the forbidden request never left.
  await expect(page.getByTestId('statement-error')).toHaveCount(0)

  expect(watch.requests.every((request) => request.method() === 'GET')).toBe(true)
  expect(watch.consoleErrors).toEqual([])
})
