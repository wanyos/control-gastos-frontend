import { test, expect } from '@playwright/test'
import type { Page, Request } from '@playwright/test'

// Import dialog (feature 13) in a real browser, without a backend: every /api call
// is answered with page.route. POST /api/import is NEVER let through to a real
// server: it moves files in Drive and rewrites the database.

/**
 * Feature 35: the sidebar asks on every screen how many doubtful movements of own money
 * there are (`GET /api/movements?ownership=doubtful&pageSize=1`), for the number next to
 * `Transfers`. Here there are none. Registered after every route of `/api/movements`, so
 * it wins. Since feature 43 the import no longer reads them before and after: what it
 * brought comes in its report (`needsAttention`).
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

const NET_WORTH_SAMPLE = {
  asOf: '2026-09-15',
  lastDataDate: '2026-09-15',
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
  asOf: '2026-09-15',
  accounts: [
    {
      accountId: 1,
      bank: 'n26',
      alias: 'Main',
      dataUntil: '2026-09-12',
      importedAt: '2026-09-15',
      expectedMonthly: true,
      gaps: [],
    },
  ],
  products: [],
}

const PENDING_TWO = {
  totalPending: 2,
  banks: [
    {
      bank: 'bankinter',
      years: [
        { year: '2026', pendingCount: 1, pending: [{ fileId: 'a1', name: 'movs-agosto.xlsx' }] },
      ],
    },
    {
      bank: 'myinvestor',
      years: [{ year: '2026', pendingCount: 1, pending: [{ fileId: 'b1', name: 'extracto.csv' }] }],
    },
  ],
}

const statement = {
  bank: 'bankinter',
  year: '2026',
  fileId: 'a1',
  name: 'movs-agosto.xlsx',
  status: 'imported',
  account: {
    id: 3,
    iban: 'ES2101280000000000000236',
    bank: 'bankinter',
    alias: 'bankinter 0236',
    type: 'checking',
    created: false,
    appliedDefaults: { alias: false, type: false },
    balanceAnchor: '1500.00',
  },
  imported: 39,
  duplicates: 2,
  anchored: false,
  balancesFilled: 0,
  unparsedCount: 0,
  unparsedRows: [],
  balanceMismatches: [],
  movedToProcessed: true,
}

/** Feature 43: the seven lists of what needs attention, all empty. */
const NO_LISTS = {
  ownershipDoubtful: [],
  uncertainPurchases: [],
  doubtfulDeposits: [],
  balanceMismatches: [],
  unparsedRows: [],
  ambiguousTransfers: [],
  gaps: [],
}

/** The report's block with nothing new and nothing pending. */
const NOTHING_TO_LOOK_AT = { ...NO_LISTS, newCount: 0, pendingTotal: 0 }

const PARTIAL_REPORT = {
  importedCount: 39,
  duplicateCount: 2,
  unparsedCount: 0,
  failedCount: 1,
  skippedCount: 0,
  balanceMismatchCount: 0,
  importedProductCount: 0,
  anchoredCount: 0,
  balanceFilledCount: 0,
  files: [
    statement,
    {
      ...statement,
      bank: 'myinvestor',
      fileId: 'b1',
      name: 'extracto.csv',
      status: 'failed',
      account: null,
      imported: 0,
      duplicates: 0,
      movedToProcessed: false,
      error: { code: 'NOT_UTF8', message: 'Los bytes del archivo no son UTF-8 válido.' },
    },
  ],
  transfers: { pairsCreated: 0, ambiguousCount: 0, ambiguous: [] },
  categorization: { categorized: 0, conflictCount: 0, conflicts: [], unmatched: 0 },
  closing: { categorized: { expense: 0, income: 0 }, confirmed: 0 },
  needsAttention: NOTHING_TO_LOOK_AT,
}

interface Watch {
  consoleErrors: { text: string; url: string }[]
  pageErrors: Error[]
  importRequests: Request[]
}

async function prepare(page: Page, answerImport: Parameters<Page['route']>[1]): Promise<Watch> {
  const watch: Watch = { consoleErrors: [], pageErrors: [], importRequests: [] }
  page.on('console', (msg) => {
    if (msg.type() === 'error')
      watch.consoleErrors.push({ text: msg.text(), url: msg.location().url })
  })
  page.on('pageerror', (error) => watch.pageErrors.push(error))
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/import') watch.importRequests.push(request)
  })

  // Safety net first (later routes win): any other API call is aborted, never proxied.
  await page.route('**/api/**', (route) => route.abort())
  await page.route('**/api/net-worth', (route) => route.fulfill({ json: NET_WORTH_SAMPLE }))
  await page.route('**/api/last-imports', (route) => route.fulfill({ json: LAST_IMPORTS_SAMPLE }))
  await page.route('**/api/ingestion/pending', (route) => route.fulfill({ json: PENDING_TWO }))
  // The sidebar asks for the review count on mount and after every import (feature 15).
  await page.route('**/api/movements*', (route) =>
    route.fulfill({
      json: {
        movements: [],
        pagination: { page: 1, pageSize: 1, total: 41, totalPages: 41 },
        totals: { income: '0.00', expense: '0.00', net: '0.00' },
      },
    }),
  )
  await routeNoDoubtful(page)
  await page.route('**/api/import', answerImport)
  return watch
}

async function confirmImport(page: Page) {
  await page.goto('/')
  await expect(page.getByTestId('pending-badge')).toHaveText('2 new files')

  await page.getByTestId('import-button').click()
  const dialog = page.getByRole('dialog', { name: 'Import from Google Drive' })
  await expect(dialog).toContainText('2 new files found')
  await dialog.getByRole('button', { name: 'Import 2 files' }).click()
  return dialog
}

test.use({ testIdAttribute: 'data-test' })

test('imports with one POST without body or Content-Type and shows a partial result', async ({
  page,
}) => {
  const watch = await prepare(page, (route) => route.fulfill({ json: PARTIAL_REPORT }))

  const dialog = await confirmImport(page)

  await expect(dialog.getByTestId('outcome-headline')).toHaveText('Partially imported')
  await expect(dialog.getByTestId('file-issue')).toHaveCount(1)
  await expect(dialog.getByTestId('file-issue-message')).toHaveText(
    "The file isn't saved as UTF-8. Save it as UTF-8 and try again.",
  )

  expect(watch.importRequests).toHaveLength(1)
  const [post] = watch.importRequests
  expect(post?.method()).toBe('POST')
  expect(post?.postData()).toBeNull()
  expect(Object.keys((await post?.allHeaders()) ?? {})).not.toContain('content-type')

  expect(watch.pageErrors).toEqual([])
  expect(watch.consoleErrors).toEqual([])
})

test('warns that some files may be in when the import gets a Drive 503', async ({ page }) => {
  const watch = await prepare(page, (route) =>
    route.fulfill({
      status: 503,
      json: {
        statusCode: 503,
        code: 'DRIVE_CONNECTION_ERROR',
        message: 'No se puede conectar con Google Drive',
      },
    }),
  )

  const dialog = await confirmImport(page)

  await expect(dialog.getByTestId('failure-title')).toHaveText("Couldn't reach Google Drive")
  await expect(dialog.getByTestId('failure-detail')).toHaveText(
    'Some files may already have been imported. Trying again is safe: nothing is imported twice.',
  )
  await expect(dialog.getByRole('button', { name: 'Try again' })).toBeVisible()

  expect(watch.importRequests).toHaveLength(1)
  expect(watch.pageErrors).toEqual([])
  // The only console error allowed is the browser reporting the expected 503.
  expect(watch.consoleErrors.filter((error) => !error.url.endsWith('/api/import'))).toEqual([])
})

// Feature 14: a large report must not push the title or Close out of the window.
// Built here, not imported from the unit fixtures: those load vitest.
function largeReport() {
  const files = Array.from({ length: 40 }, (_, i) => ({
    ...statement,
    fileId: `large-${i}`,
    name: `movs-${String(i + 1).padStart(2, '0')}.xlsx`,
    ...(i === 0
      ? {
          unparsedCount: 30,
          unparsedRows: Array.from({ length: 30 }, (_row, row) => ({
            row: row + 2,
            reason: 'fecha no interpretable',
          })),
        }
      : {}),
  }))
  return {
    ...PARTIAL_REPORT,
    importedCount: 39 * 40,
    duplicateCount: 2 * 40,
    unparsedCount: 30,
    failedCount: 0,
    files,
    transfers: {
      pairsCreated: 0,
      ambiguousCount: 12,
      ambiguous: Array.from({ length: 12 }, (_, i) => ({
        amount: `${100 + i}.00`,
        movements: [
          {
            id: 100 + i * 2,
            accountId: 1,
            accountAlias: 'bankinter 0236',
            accountBank: 'bankinter',
            accountIban: 'ES0000000000000000000236',
            type: 'expense',
            bookingDate: '2026-08-02',
            description: `TRANSFERENCIA EMITIDA ${i}`,
          },
          {
            id: 101 + i * 2,
            accountId: 2,
            accountAlias: 'openbank 1111',
            accountBank: 'openbank',
            accountIban: 'ES0000000000000000001111',
            type: 'income',
            bookingDate: '2026-08-02',
            description: `TRANSFERENCIA RECIBIDA ${i}`,
          },
        ],
      })),
    },
    categorization: {
      categorized: 0,
      conflictCount: 11,
      conflicts: Array.from({ length: 11 }, (_, i) => ({
        movementId: 500 + i,
        description: `COMPRA EJEMPLO ${i}`,
        bookingDate: '2026-08-10',
        matches: [
          { ruleId: 1, matchText: 'compra', categoryId: 4, categoryName: 'Supermercado' },
          { ruleId: 2, matchText: 'ejemplo', categoryId: 6, categoryName: 'Compras' },
        ],
      })),
      unmatched: 0,
    },
  }
}

test('keeps the title and Close in view with a large report fully unfolded', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  const watch = await prepare(page, (route) => route.fulfill({ json: largeReport() }))

  const dialog = await confirmImport(page)

  await expect(dialog.getByTestId('outcome-headline')).toHaveText(
    'Imported, with a few things to check',
  )
  const details = dialog.getByTestId('import-details')
  const summaries = details.locator('summary')
  await expect(summaries).toHaveCount(4)
  for (const summary of await summaries.all()) await summary.click()
  await expect(details.locator('details[open]')).toHaveCount(4)
  await expect(dialog.getByTestId('unread-line')).toHaveCount(5)
  await expect(dialog.getByTestId('imported-file')).toHaveCount(40)

  const body = dialog.getByTestId('dialog-body')
  await body.evaluate((element) => element.scrollTo(0, element.scrollHeight))
  const scroll = await body.evaluate((element) => ({
    top: element.scrollTop,
    overflowing: element.scrollHeight > element.clientHeight,
  }))
  expect(scroll.overflowing).toBe(true)
  expect(scroll.top).toBeGreaterThan(0)

  await expect(dialog.getByTestId('import-close')).toBeInViewport()
  await expect(dialog.getByRole('heading', { name: 'Import from Google Drive' })).toBeInViewport()
  const box = await dialog.boundingBox()
  expect(box?.height ?? Infinity).toBeLessThanOrEqual(720)

  expect(watch.importRequests).toHaveLength(1)
  expect(watch.pageErrors).toEqual([])
  expect(watch.consoleErrors).toEqual([])
})

// Feature 43: what the import left to look at, and the way to the screen. Invented data
// with the shape of the contract's example.
const NEW_MISMATCH = {
  id: 31,
  file: { bank: 'bankinter', year: '2026', name: 'movs-agosto.xlsx' },
  accountId: 3,
  accountAlias: 'bankinter ···0236',
  accountBank: 'bankinter',
  accountIban: 'ES0000000000000000000236',
  date: '2026-08-14',
  computed: '-51.30',
  fromFile: '-38.95',
  difference: '-12.35',
  check: 'per-line',
  status: 'pending',
  note: null,
  detectedAt: '2026-09-15T08:12:00.000Z',
  lastSeenAt: '2026-09-15T08:12:00.000Z',
}
const NEW_GROUP = {
  amount: '487.30',
  movements: [
    {
      id: 4812,
      accountId: 3,
      accountAlias: 'bankinter ···0236',
      accountBank: 'bankinter',
      accountIban: 'ES0000000000000000000236',
      type: 'expense',
      bookingDate: '2026-08-02',
      description: 'TRANSFERENCIA INVENTADA',
    },
    {
      id: 4907,
      accountId: 4,
      accountAlias: 'openbank ···1893',
      accountBank: 'openbank',
      accountIban: 'ES0000000000000000001893',
      type: 'income',
      bookingDate: '2026-08-03',
      description: 'TRANSFERENCIA RECIBIDA INVENTADA',
    },
  ],
}
const OLD_GAP = {
  accountId: null,
  productId: 7,
  bank: 'myinvestor',
  name: 'Fondo inventado',
  from: '2026-02-01',
  to: '2026-03-31',
}

test('shows what is new to look at after an import and goes to Needs attention', async ({
  page,
}) => {
  const report = {
    ...PARTIAL_REPORT,
    needsAttention: {
      ...NOTHING_TO_LOOK_AT,
      balanceMismatches: [NEW_MISMATCH],
      ambiguousTransfers: [NEW_GROUP],
      newCount: 2,
      pendingTotal: 3,
    },
  }
  const watch = await prepare(page, (route) => route.fulfill({ json: report }))
  const apiCalls: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.pathname.startsWith('/api/')) apiCalls.push(`${request.method()} ${url.pathname}`)
  })
  const doubtfulQueries: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (isDoubtfulRead(url)) doubtfulQueries.push(url.searchParams.get('pageSize') ?? '')
  })
  // The screen reads everything pending once it opens: the two new ones and one from before.
  await page.route('**/api/needs-attention', (route) =>
    route.fulfill({
      json: {
        ...NO_LISTS,
        balanceMismatches: [NEW_MISMATCH],
        ambiguousTransfers: [NEW_GROUP],
        gaps: [OLD_GAP],
        total: 3,
        // Nothing looked at (feature 44): the block comes always.
        checked: { uncertainPurchases: [], doubtfulDeposits: [], gaps: [], total: 0 },
      },
    }),
  )

  const dialog = await confirmImport(page)

  const block = dialog.getByTestId('import-needs-attention')
  await expect(block.getByRole('heading', { name: 'Needs attention' })).toBeVisible()
  await expect(block.getByTestId('na-count')).toHaveText(
    '2 new things to look at · 3 pending in total',
  )
  const groups = block.getByTestId('needs-attention-group')
  await expect(groups).toHaveCount(2)
  await expect(groups.getByTestId('group-title')).toHaveText([
    'Transfers to match',
    'Balance mismatches',
  ])
  // Read only: nothing to press inside the groups.
  await expect(block.getByTestId('needs-attention-groups').getByRole('button')).toHaveCount(0)
  await expect(block.getByTestId('needs-attention-groups').getByRole('link')).toHaveCount(0)
  await expect(dialog.getByTestId('import-new-doubtful')).toHaveCount(0)

  await block.getByRole('link', { name: 'See everything that needs attention' }).click()

  await expect(page.getByRole('dialog', { name: 'Import from Google Drive' })).toHaveCount(0)
  await expect(page).toHaveURL(/\/needs-attention$/)
  const screen = page.getByTestId('needs-attention-view')
  await expect(screen.getByRole('heading', { level: 1, name: 'Needs attention' })).toBeVisible()
  await expect(screen.getByTestId('needs-attention-total')).toHaveText('3 things to look at')
  await expect(screen.getByTestId('needs-attention-group')).toHaveCount(3)

  // One POST, then only reads: nothing was marked, and no list of doubtful movements was
  // read around the import (only the number next to Transfers, one per page).
  expect(watch.importRequests).toHaveLength(1)
  expect(apiCalls.filter((call) => !call.startsWith('GET '))).toEqual(['POST /api/import'])
  expect(apiCalls.filter((call) => call === 'GET /api/needs-attention')).toHaveLength(1)
  expect(doubtfulQueries.every((size) => size === '1')).toBe(true)
  expect(watch.pageErrors).toEqual([])
  expect(watch.consoleErrors).toEqual([])
})
