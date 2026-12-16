import { test, expect } from '@playwright/test'
import type { Page, Route } from '@playwright/test'

// The screen of what needs your attention (feature 43) in a real browser: reached from
// the menu, a balance mismatch marked as reviewed, and gone. Feature 44: an uncertain
// purchase marked as looked at with a note, seen apart, and its mark removed.
//
// There is no backend: every /api call is answered with page.route. The first route
// aborts ANY /api call (later routes win) and writes it down in a list each test checks
// to be empty at the end. The dev server proxies /api to a real backend on :3000, so
// without that first route the PATCH, POST and DELETE of this file would really be sent.
//
// Invented data, with the shape of the contract's example: account numbers are zeros but
// the last four digits, names and descriptions say «inventado». The banks are real names.

type Raw = Record<string, unknown>

const STAMP = '2026-11-20T08:12:00.000Z'

const MYINVESTOR = {
  id: 2,
  iban: 'ES0000000000000000004417',
  bank: 'myinvestor',
  alias: 'myinvestor ···4417',
  type: 'checking',
}

const UNCERTAIN_PURCHASE: Raw = {
  id: 5207,
  type: 'expense',
  bookingDate: '2026-11-12',
  valueDate: '2026-11-13',
  amount: '118.65',
  description: 'FONDO INVENTADO GLOBAL INDX',
  balanceAfter: '1452.09',
  currency: 'EUR',
  note: null,
  accountId: 2,
  account: MYINVESTOR,
  categoryId: 9,
  categorySource: 'closing',
  category: { id: 9, name: 'Otros gastos', kind: 'expense', parentId: null },
  paymentMethod: null,
  origin: 'imported',
  status: 'confirmed',
  transferId: null,
  excludedFromTotals: false,
  ownershipDecision: null,
  daySequence: 1,
  createdAt: STAMP,
  updatedAt: STAMP,
  deposit: null,
  ownership: null,
  investmentPurchase: { certain: false },
}

const mismatch = (id: number, date: string, difference: string): Raw => ({
  id,
  file: { bank: 'bankinter', year: '2026', name: 'movs-inventado.xlsx' },
  accountId: 1,
  accountAlias: 'bankinter ···0236',
  accountBank: 'bankinter',
  accountIban: 'ES0000000000000000000236',
  date,
  computed: '-37.20',
  fromFile: '-24.85',
  difference,
  check: 'per-line',
  status: 'pending',
  note: null,
  detectedAt: STAMP,
  lastSeenAt: STAMP,
})

const GAP: Raw = {
  accountId: null,
  productId: 7,
  bank: 'myinvestor',
  name: 'Fondo inventado',
  from: '2026-02-01',
  to: '2026-03-31',
}

interface Watch {
  /** Every /api call no route of this file foresaw: it was aborted, and it fails the test. */
  aborted: string[]
  /** Every /api call that is not a GET, with its body. */
  writes: { method: string; path: string; body: unknown }[]
  reads: number
  consoleErrors: string[]
  pageErrors: Error[]
}

async function prepare(page: Page): Promise<Watch> {
  const watch: Watch = { aborted: [], writes: [], reads: 0, consoleErrors: [], pageErrors: [] }
  page.on('console', (msg) => {
    if (msg.type() === 'error') watch.consoleErrors.push(msg.text())
  })
  page.on('pageerror', (error) => watch.pageErrors.push(error))
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (!path.startsWith('/api/') || request.method() === 'GET') return
    const data = request.postData()
    watch.writes.push({
      method: request.method(),
      path,
      body: data === null ? undefined : JSON.parse(data),
    })
  })
  const stop = (route: Route): Promise<void> => {
    const request = route.request()
    watch.aborted.push(`${request.method()} ${new URL(request.url()).pathname}`)
    return route.abort()
  }

  const mismatches = [mismatch(7, '2026-11-04', '-12.35'), mismatch(5, '2026-10-21', '8.10')]

  // First route: any /api call not answered below is aborted, never proxied to :3000.
  await page.route('**/api/**', stop)

  // What the menu, the top bar and the Transfers screen ask for on the way in.
  await page.route('**/api/ingestion/pending', (route) =>
    route.fulfill({ json: { totalPending: 0, banks: [] } }),
  )
  await page.route('**/api/transfers', (route) =>
    route.request().method() === 'GET' ? route.fulfill({ json: { pairs: [] } }) : stop(route),
  )
  await page.route('**/api/transfers/ambiguous', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ json: { ambiguousCount: 0, ambiguous: [] } })
      : stop(route),
  )
  // The number next to Review and the one next to Transfers: nothing.
  await page.route('**/api/movements*', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() !== 'GET' || url.pathname !== '/api/movements') return stop(route)
    const pageSize = Number(url.searchParams.get('pageSize') ?? 50)
    return route.fulfill({
      json: {
        movements: [],
        pagination: { page: 1, pageSize, total: 0, totalPages: 0 },
        totals: { income: '0.00', expense: '0.00', net: '0.00' },
      },
    })
  })

  // The marks of what was looked at, kept by this test as the backend would keep them.
  const marks: { id: number; movementId: number; note: string | null; checkedAt: string }[] = []

  // What needs your attention: a purchase, two mismatches and a stretch; the purchase
  // leaves the pending list and goes to `checked` while it has a mark.
  await page.route('**/api/needs-attention', (route) => {
    if (route.request().method() !== 'GET') return stop(route)
    watch.reads += 1
    const mark = marks.find((one) => one.movementId === UNCERTAIN_PURCHASE.id)
    const lists = {
      ownershipDoubtful: [],
      uncertainPurchases: mark === undefined ? [UNCERTAIN_PURCHASE] : [],
      doubtfulDeposits: [],
      balanceMismatches: mismatches,
      unparsedRows: [],
      ambiguousTransfers: [],
      gaps: [GAP],
    }
    const lookedAt =
      mark === undefined
        ? []
        : [
            {
              ...UNCERTAIN_PURCHASE,
              check: { id: mark.id, note: mark.note, checkedAt: mark.checkedAt },
            },
          ]
    return route.fulfill({
      json: {
        ...lists,
        total: lists.uncertainPurchases.length + mismatches.length + lists.gaps.length,
        checked: {
          uncertainPurchases: lookedAt,
          doubtfulDeposits: [],
          gaps: [],
          total: lookedAt.length,
        },
      },
    })
  })

  // Marking the purchase as looked at: 201 with the mark saved.
  await page.route('**/api/needs-attention/checks', (route) => {
    const request = route.request()
    if (request.method() !== 'POST') return stop(route)
    const body = request.postDataJSON() as Raw
    if (body.list !== 'uncertainPurchases' || body.movementId !== UNCERTAIN_PURCHASE.id) {
      return stop(route)
    }
    const saved = {
      id: 31,
      movementId: UNCERTAIN_PURCHASE.id as number,
      note: typeof body.note === 'string' ? body.note : null,
      checkedAt: '2026-12-08T10:15:32.000Z',
    }
    marks.push(saved)
    return route.fulfill({
      status: 201,
      json: {
        id: saved.id,
        list: 'uncertainPurchases',
        movementId: saved.movementId,
        accountId: null,
        productId: null,
        from: null,
        to: null,
        note: saved.note,
        checkedAt: saved.checkedAt,
      },
    })
  })

  // Removing a mark: 204, and the purchase is pending again.
  await page.route('**/api/needs-attention/checks/*', (route) => {
    const request = route.request()
    if (request.method() !== 'DELETE') return stop(route)
    const id = Number(new URL(request.url()).pathname.split('/').at(-1))
    const index = marks.findIndex((one) => one.id === id)
    if (index === -1) return stop(route)
    marks.splice(index, 1)
    return route.fulfill({ status: 204, body: '' })
  })

  // Marking a mismatch as reviewed: it answers the mismatch and drops it from the list.
  await page.route('**/api/import/warnings/balance-mismatches/*', (route) => {
    const request = route.request()
    if (request.method() !== 'PATCH') return stop(route)
    const id = Number(new URL(request.url()).pathname.split('/').at(-1))
    const index = mismatches.findIndex((one) => one.id === id)
    if (index === -1) return stop(route)
    const [marked] = mismatches.splice(index, 1)
    return route.fulfill({ json: { ...marked, status: 'reviewed' } })
  })

  return watch
}

test.use({ testIdAttribute: 'data-test' })

test('opens Needs attention from the menu, marks a balance mismatch as reviewed and it leaves the list', async ({
  page,
}) => {
  const watch = await prepare(page)

  await page.goto('/transfers')
  const manage = page.getByTestId('nav-group-manage').locator('a')
  await expect(manage.first()).toHaveText('Needs attention')
  // Nothing is asked about it until the screen opens.
  expect(watch.reads).toBe(0)
  await manage.first().click()
  await expect(page).toHaveURL(/\/needs-attention$/)
  await expect(page.getByTestId('topbar-title')).toHaveText('Needs attention')

  await expect(page.getByTestId('needs-attention-total')).toHaveText('4 things to look at')
  const groups = page.getByTestId('needs-attention-group')
  await expect(groups).toHaveCount(3)
  await expect(page.getByTestId('group-title')).toHaveText([
    'Balance mismatches',
    'Uncertain MyInvestor purchases',
    'Missing data',
  ])
  const mismatchGroup = page.locator(
    '[data-test="needs-attention-group"][data-kind="balanceMismatches"]',
  )
  await expect(mismatchGroup.getByTestId('group-count')).toHaveText('2')

  const marked = page.locator('[data-key="balanceMismatches:7"]')
  await expect(marked.getByTestId('item-check')).toHaveText('Line-by-line check')
  await marked.getByTestId('item-mark-reviewed').click()

  await expect(marked).toHaveCount(0)
  await expect(page.locator('[data-key="balanceMismatches:5"]')).toHaveCount(1)
  await expect(mismatchGroup.getByTestId('group-count')).toHaveText('1')
  await expect(page.getByTestId('needs-attention-total')).toHaveText('3 things to look at')

  // One read on opening, and the only write of the session is that PATCH with only `status`.
  expect(watch.reads).toBe(1)
  expect(watch.writes).toEqual([
    {
      method: 'PATCH',
      path: '/api/import/warnings/balance-mismatches/7',
      body: { status: 'reviewed' },
    },
  ])
  expect(watch.aborted).toEqual([])
  expect(watch.pageErrors).toEqual([])
  expect(watch.consoleErrors).toEqual([])
})

test('marks an uncertain purchase as looked at with a note, sees it apart and removes the mark', async ({
  page,
}) => {
  const watch = await prepare(page)

  await page.goto('/needs-attention')
  await expect(page.getByTestId('needs-attention-total')).toHaveText('4 things to look at')
  await expect(page.getByTestId('looked-at-section')).toHaveCount(0)

  const purchase = page.locator('[data-key="uncertainPurchases:5207"]')
  await purchase.getByTestId('item-mark-looked-at').click()
  await purchase.getByLabel('Note (optional)').fill('aportación de cada mes, inventado')
  await purchase.getByTestId('looked-at-save').click()

  // Out of pending and of the total; apart, with its note and its day.
  await expect(page.getByTestId('needs-attention-total')).toHaveText('3 things to look at')
  await expect(purchase).toHaveCount(0)
  const section = page.getByTestId('looked-at-section')
  await expect(section.getByTestId('looked-at-title')).toHaveText('Already looked at')
  await expect(section.getByTestId('looked-at-count')).toHaveText('1')
  const marked = section.locator('[data-key="lookedAt:31"]')
  await expect(marked.getByTestId('item-description')).toHaveText('FONDO INVENTADO GLOBAL INDX')
  await expect(marked.getByTestId('item-looked-at-note')).toHaveText(
    'aportación de cada mes, inventado',
  )
  await expect(marked.getByTestId('item-looked-at-day')).toHaveText('Looked at on 8 Dec 2026')

  await marked.getByTestId('item-remove-mark').click()

  // Back in pending and in the total; the section goes, as nothing is looked at.
  await expect(page.getByTestId('needs-attention-total')).toHaveText('4 things to look at')
  await expect(purchase.getByTestId('item-mark-looked-at')).toHaveText('Mark as looked at')
  await expect(section).toHaveCount(0)

  // A read on opening and one after each write; the only writes are the POST and the DELETE.
  expect(watch.reads).toBe(3)
  expect(watch.writes).toEqual([
    {
      method: 'POST',
      path: '/api/needs-attention/checks',
      body: {
        list: 'uncertainPurchases',
        movementId: 5207,
        note: 'aportación de cada mes, inventado',
      },
    },
    { method: 'DELETE', path: '/api/needs-attention/checks/31', body: undefined },
  ])
  expect(watch.aborted).toEqual([])
  expect(watch.pageErrors).toEqual([])
  expect(watch.consoleErrors).toEqual([])
})
