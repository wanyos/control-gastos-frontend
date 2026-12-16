import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

// The last imports window (feature 42): a small button right after Import opens it, and it
// shows up to when there is data and when each account and live product was last imported,
// from GET /api/last-imports. Read only. EVERY /api CALL IS INTERCEPTED: the first route
// aborts any call this spec did not foresee and writes it down, so nothing reaches the real
// backend on :3000 and an unforeseen call turns the test red.

// Invented values, shaped like the contract example.
const LAST_IMPORTS_SAMPLE = {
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

// The home, so the app has a screen behind the window.
const NET_WORTH_SAMPLE = {
  asOf: '2026-11-08',
  lastDataDate: '2026-11-08',
  total: '2140.37',
  accounts: {
    total: '2140.37',
    accounts: [
      { id: 1, iban: 'ES00', bank: 'n26', alias: 'Main', type: 'checking', balance: '2140.37' },
    ],
  },
  investments: { total: '0.00', products: [], issues: [] },
}

const EMPTY_PAGE = {
  movements: [],
  pagination: { page: 1, pageSize: 1, total: 0, totalPages: 0 },
  totals: { income: '0.00', expense: '0.00', net: '0.00' },
}

test.use({ testIdAttribute: 'data-test' })

/** Answers what the app asks on any screen and the last imports; records every call. */
async function answerTheApi(page: Page) {
  const consoleErrors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const aborted: string[] = []
  const calls: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path.startsWith('/api/')) calls.push(`${request.method()} ${path}`)
  })

  // Safety net first (later routes win).
  await page.route('**/api/**', (route) => {
    aborted.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`)
    return route.abort()
  })
  await page.route('**/api/net-worth', (route) => route.fulfill({ json: NET_WORTH_SAMPLE }))
  // The topbar and the sidebar ask these on every screen (features 13, 15 and 35).
  await page.route('**/api/ingestion/pending', (route) =>
    route.fulfill({ json: { totalPending: 0, banks: [] } }),
  )
  await page.route('**/api/movements*', (route) => route.fulfill({ json: EMPTY_PAGE }))
  await page.route('**/api/last-imports', (route) => route.fulfill({ json: LAST_IMPORTS_SAMPLE }))

  return { calls, aborted, consoleErrors, pageErrors }
}

test('opens the last imports next to Import and sees each account and product', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const api = await answerTheApi(page)

  await page.goto('/')
  await expect(page.getByTestId('topbar-title')).toHaveText('Net Worth')
  // Since feature 46 Net Worth asks it once for the date of each account; its account is
  // not in this sample, so its line says so once the answer has arrived.
  await expect(page.getByTestId('holding-date')).toHaveText('Date not available')
  const lastImportsCalls = () => api.calls.filter((call) => call === 'GET /api/last-imports')
  // The window asks nothing until it opens: only the one of Net Worth so far.
  expect(lastImportsCalls()).toHaveLength(1)

  const button = page.getByRole('button', { name: 'Last imports' })
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  // Right after Import, in the topbar.
  const importBox = await page.getByTestId('import-button').boundingBox()
  const buttonBox = await button.boundingBox()
  expect(importBox && buttonBox && buttonBox.x > importBox.x + importBox.width - 1).toBe(true)

  await button.click()

  const dialog = page.getByRole('dialog', { name: 'Last imports' })
  await expect(dialog).toBeVisible()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  await expect(dialog.getByTestId('last-imports-bank-label')).toHaveText([
    'Bankinter',
    'MyInvestor',
  ])
  await expect(dialog.getByTestId('last-import-name')).toHaveText([
    'Cuenta nómina',
    'Cuenta Remunerada',
    'Cuenta MyInvestor',
    'Fondo Indexado Global',
    'Depósito 12 meses',
  ])
  await expect(dialog.getByTestId('last-import-dates')).toHaveText([
    'Data until 27 Oct 2026 · Imported 3 Nov 2026',
    'Data until 31 Oct 2026 · Imported 3 Nov 2026',
    'No data yet · Never imported',
    'Data until 14 Oct 2026 · Imported 16 Oct 2026',
    'No monthly file · Matures on 20 May 2027 · Imported 21 May 2026',
  ])
  // The gaps, the dates read as the browser formats them (September may be `Sept`).
  const gaps = dialog.getByTestId('last-import-gap')
  await expect(gaps).toHaveCount(3)
  await expect(gaps.nth(0)).toHaveText('Missing 14 Jun 2026 – 22 Jul 2026')
  await expect(gaps.nth(1)).toHaveText('Missing 1 Mar 2026 – 30 Apr 2026')
  await expect(gaps.nth(2)).toHaveText(/^Missing 1 Sept? 2026 – 30 Sept? 2026$/)

  await page.keyboard.press('Escape')

  await expect(dialog).toHaveCount(0)
  await expect(button).toBeFocused()
  await expect(button).toHaveAttribute('aria-expanded', 'false')

  // Opening the window asked it once more, and only once.
  expect(lastImportsCalls()).toHaveLength(2)
  expect(api.calls.every((call) => call.startsWith('GET '))).toBe(true)
  expect(api.aborted).toEqual([])
  expect(api.consoleErrors).toEqual([])
  expect(api.pageErrors).toEqual([])
})

test('keeps the last imports window inside a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  const api = await answerTheApi(page)

  await page.goto('/')
  await expect(page.getByTestId('topbar-title')).toHaveText('Net Worth')

  await page.getByRole('button', { name: 'Last imports' }).click()

  const dialog = page.getByRole('dialog', { name: 'Last imports' })
  await expect(dialog.getByTestId('last-import-name')).toHaveCount(5)
  const box = await dialog.boundingBox()
  expect(box).not.toBeNull()
  // Inside the screen: the whole width under the topbar, 12 px from each of its sides.
  // The topbar starts after the narrow sidebar, and its backdrop filter makes it the box
  // a `fixed` child is placed in.
  const bar = await page
    .locator('header')
    .filter({ has: page.getByTestId('topbar-title') })
    .boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(375)
  expect(Math.round(box!.x - bar!.x)).toBe(12)
  expect(Math.round(bar!.x + bar!.width - (box!.x + box!.width))).toBe(12)
  expect(box!.y).toBeGreaterThanOrEqual(bar!.y + bar!.height)
  // Its own scroll past 70 % of the height.
  expect(box!.height).toBeLessThanOrEqual(Math.ceil(667 * 0.7))

  // A click outside closes it.
  await page.getByTestId('topbar-title').click()
  await expect(dialog).toHaveCount(0)

  expect(api.aborted).toEqual([])
  expect(api.consoleErrors).toEqual([])
  expect(api.pageErrors).toEqual([])
})
