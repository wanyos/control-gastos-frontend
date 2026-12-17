import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

// Searching in all months (feature 47) in a real browser, without a backend: every /api
// call is answered with page.route, and anything not foreseen is aborted, so nothing ever
// reaches the real backend on :3000. Every value is invented.

const ACCOUNT = {
  id: 1,
  iban: 'ES9820385778983000760236',
  bank: 'bankinter',
  alias: 'bankinter ···0236',
  type: 'checking',
}

const movement = (id: number, day: string, description: string) => ({
  id,
  type: 'expense',
  bookingDate: day,
  valueDate: day,
  amount: '31.90',
  description,
  balanceAfter: null,
  currency: 'EUR',
  note: null,
  accountId: 1,
  account: ACCOUNT,
  categoryId: null,
  category: null,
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
})

const ROWS = [
  movement(91, '2026-09-03', 'RECIBO GIMNASIO NORTE'),
  movement(90, '2026-03-18', 'COMPRA FARMACIA SAN ROQUE'),
  movement(92, '2026-03-05', 'RECIBO GIMNASIO NORTE'),
  movement(93, '2025-11-04', 'MATRICULA GIMNASIO NORTE'),
]

/** Answers the API and gives back the queries of the list, in order. */
async function prepare(page: Page): Promise<string[]> {
  const queries: string[] = []
  await page.route('**/api/**', (route) => route.abort())
  await page.route('**/api/ingestion/pending', (route) =>
    route.fulfill({ json: { totalPending: 0, banks: [] } }),
  )
  await page.route('**/api/accounts', (route) =>
    route.fulfill({ json: [{ ...ACCOUNT, initialBalance: '0.00', balance: '954.63' }] }),
  )
  await page.route('**/api/categories', (route) => route.fulfill({ json: [] }))
  await page.route('**/api/transfers/ambiguous', (route) =>
    route.fulfill({ json: { ambiguousCount: 0, ambiguous: [] } }),
  )
  await page.route('**/api/movements*', (route) => {
    const query = new URL(route.request().url()).searchParams
    // The two numbers of the sidebar ask for one row: they are not the list.
    const isList = query.get('pageSize') === '200'
    if (isList) queries.push(query.toString())
    const rows = !isList
      ? []
      : ROWS.filter(
          (row) =>
            row.bookingDate >= (query.get('from') ?? '') &&
            row.bookingDate <= (query.get('to') ?? '9999') &&
            row.description.toLowerCase().includes((query.get('q') ?? '').toLowerCase()),
        )
    return route.fulfill({
      json: {
        movements: rows,
        pagination: {
          page: 1,
          pageSize: isList ? 200 : 1,
          total: rows.length,
          totalPages: Math.min(rows.length, 1),
        },
        totals: { income: '0.00', expense: '123.45', net: '-123.45' },
      },
    })
  })
  return queries
}

test.use({ testIdAttribute: 'data-test' })

test('searches in all months, survives a reload and goes back to the month', async ({ page }) => {
  const queries = await prepare(page)
  await page.goto('/movements?month=2026-03')
  await expect(page.getByTestId('statement-row')).toHaveCount(2)
  const box = page.getByLabel('Search all months')
  await expect(box).toBeDisabled()

  await page.getByTestId('statement-search').locator('input').fill('gimnasio')
  await expect(page.getByTestId('statement-row')).toHaveCount(1)
  await box.check()

  await expect(page).toHaveURL(/month=2026-03&q=gimnasio&all=true/)
  const days = page.getByTestId('statement-day-label')
  await expect(days).toHaveText([/3 Sept? 2026/, /5 Mar 2026/, /4 Nov 2025/])
  await expect(page.getByTestId('statement-scope')).toContainText(
    '3 movements match these filters in all months',
  )
  await expect(page.getByTestId('statement-nav')).toHaveCount(0)
  expect(queries.at(-1)).toBe('q=gimnasio&page=1&pageSize=200')

  await page.reload()
  await expect(box).toBeChecked()
  await expect(days).toHaveCount(3)

  await box.uncheck()
  await expect(page.getByTestId('statement-month-label')).toHaveText('March 2026')
  await expect(page.getByTestId('statement-row')).toHaveCount(1)
  await expect(page).not.toHaveURL(/all=/)

  await box.check()
  await expect(days).toHaveCount(3)
  await page.getByTestId('statement-search').locator('input').fill('')
  await expect(page.getByTestId('statement-month-label')).toHaveText('March 2026')
  await expect(page.getByTestId('statement-row')).toHaveCount(2)
  await expect(box).not.toBeChecked()
  await expect(box).toBeDisabled()
  expect(queries.at(-1)).toBe('from=2026-03-01&to=2026-03-31&page=1&pageSize=200')
})
