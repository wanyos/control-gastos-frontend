import { describe, it, expect, vi, afterEach } from 'vitest'

import { ApiError, API_HTTP, API_NETWORK, ValidationError } from '@/shared/errors'

import {
  getLastImports,
  getPendingFiles,
  isDriveError,
  parseImportReport,
  parseLastImports,
  parsePendingFiles,
  runImport,
} from '../service'
import {
  CLOSING_ERROR,
  CLOSING_EXAMPLE,
  DEPOSIT_IMPORTED,
  DRIVE_ERROR_BODY,
  FULL_REPORT,
  NEEDS_ATTENTION_FAILED,
  NEEDS_ATTENTION_NEW,
  PENDING_TWO,
  PRODUCT_FAILED,
  SKIPPED_FILE,
  STATEMENT_FAILED_NO_ERROR,
  STATEMENT_IMPORTED,
  STATEMENT_MISSING_ACCOUNT,
  jsonResponse,
} from './fixtures'
import { lastImports } from './lastImportsFixtures'

const requestOf = (spy: ReturnType<typeof vi.spyOn>, index = 0) => {
  const [url, init] = spy.mock.calls[index] as [URL, RequestInit | undefined]
  return { url: String(url), init }
}

describe('import service', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('getPendingFiles', () => {
    it('GETs /api/ingestion/pending and maps the response', async () => {
      const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(PENDING_TWO))

      const pending = await getPendingFiles()

      expect(requestOf(spy).url).toMatch(/\/api\/ingestion\/pending$/)
      expect(requestOf(spy).init?.method).toBeUndefined()
      expect(pending).toEqual(PENDING_TWO)
    })

    it('rejects a response that does not match the contract, naming the field', () => {
      expect(() => parsePendingFiles({ totalPending: '2', banks: [] })).toThrow(
        /^GET \/api\/ingestion\/pending: totalPending is not an integer$/,
      )
      expect(() =>
        parsePendingFiles({ totalPending: 1, banks: [{ bank: 'n26', years: {} }] }),
      ).toThrow(ValidationError)
    })
  })

  describe('runImport (R7)', () => {
    it('POSTs /api/import without body and without Content-Type', async () => {
      const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(FULL_REPORT))

      await runImport()

      expect(spy).toHaveBeenCalledTimes(1)
      const { url, init } = requestOf(spy)
      expect(url).toMatch(/\/api\/import$/)
      expect(init?.method).toBe('POST')
      expect(init?.body).toBeUndefined()
      const headers = new Headers(init?.headers)
      expect(headers.has('content-type')).toBe(false)
    })
  })

  describe('parseImportReport', () => {
    it('maps the whole report, every file shape included', () => {
      const report = parseImportReport(FULL_REPORT)

      expect(report.importedCount).toBe(39)
      expect(report.importedProductCount).toBe(2)
      expect(report.files.map((file) => file.kind)).toEqual([
        'statement',
        'statement',
        'statement',
        'product',
        'product',
        'product',
        'skipped',
      ])
      expect(report.transfers.ambiguous[0]?.movements).toHaveLength(2)
      expect(report.transfers.error).toBeNull()
      expect(report.categorization.conflicts[0]?.matches[1]?.categoryName).toBe('Compras')
      expect(report.categorization.error).toBeNull()
      expect(report.closing).toEqual(CLOSING_EXAMPLE)
      expect(report.closingError).toBeNull()

      const [statement] = report.files
      expect(statement).toMatchObject({
        kind: 'statement',
        status: 'imported',
        account: { created: true, balanceAnchor: '1500.00' },
        unparsedRows: [{ row: 42, reason: 'importe no interpretable' }],
        balanceMismatches: [{ difference: '-20.00', check: 'per-line' }],
        error: null,
      })
    })

    // Cabo 33: the bank slug and the IBAN travel with every doubtful movement and mismatch.
    it('reads the bank and the IBAN of a doubtful movement and of a mismatch', () => {
      const report = parseImportReport(FULL_REPORT)

      expect(report.transfers.ambiguous[0]?.movements[0]).toMatchObject({
        accountAlias: 'bankinter 0236',
        accountBank: 'bankinter',
        accountIban: 'ES0000000000000000000236',
      })
      const [statement] = report.files
      expect(statement?.kind === 'statement' && statement.balanceMismatches[0]).toMatchObject({
        accountBank: 'bankinter',
        accountIban: 'ES0000000000000000000236',
      })
    })

    it('rejects a doubtful movement or a mismatch without its bank or IBAN', () => {
      const [group] = FULL_REPORT.transfers.ambiguous
      const [movement] = group?.movements ?? []
      if (!group || !movement) throw new Error('fixture without ambiguous movement')
      const { accountIban: _iban, ...withoutIban } = movement
      const { accountBank: _bank, ...mismatchWithoutBank } =
        STATEMENT_IMPORTED.balanceMismatches[0]!

      expect(() =>
        parseImportReport({
          ...FULL_REPORT,
          transfers: {
            ...FULL_REPORT.transfers,
            ambiguous: [{ ...group, movements: [withoutIban] }],
          },
        }),
      ).toThrow('POST /api/import: transfers.ambiguous[0].movements[0].accountIban')
      expect(() =>
        parseImportReport({
          ...FULL_REPORT,
          files: [{ ...STATEMENT_IMPORTED, balanceMismatches: [mismatchWithoutBank] }],
        }),
      ).toThrow('POST /api/import: files[0].balanceMismatches[0].accountBank')
    })

    // The closing pass (2026-10-16): `closing` is always present, `closingError` only on a failure.
    it('maps a null closing, and a closingError when the closing failed', () => {
      const missingCategory = parseImportReport({ ...FULL_REPORT, closing: null })
      expect(missingCategory.closing).toBeNull()
      expect(missingCategory.closingError).toBeNull()

      const failed = parseImportReport({
        ...FULL_REPORT,
        closing: null,
        closingError: CLOSING_ERROR,
      })
      expect(failed.closing).toBeNull()
      expect(failed.closingError).toEqual(CLOSING_ERROR)
    })

    // Feature 43: the needs attention block (R3).
    it('reads the new things to look at and how many are pending in total', () => {
      const { needsAttention } = parseImportReport(FULL_REPORT)

      expect(needsAttention.status).toBe('checked')
      if (needsAttention.status !== 'checked') return
      expect(needsAttention.newCount).toBe(3)
      expect(needsAttention.pendingTotal).toBe(17)
      expect(needsAttention.lists.balanceMismatches.map((m) => m.id)).toEqual([7])
      expect(needsAttention.lists.unparsedRows.map((line) => line.row)).toEqual([42])
      expect(needsAttention.lists.ambiguousTransfers[0]?.movements.map((m) => m.id)).toEqual([
        4812, 4907,
      ])
      expect(needsAttention.lists.ownershipDoubtful).toEqual([])
      expect(needsAttention.lists.gaps).toEqual([])
    })

    it('reads a missing or broken needs attention block as not checked and keeps the report', () => {
      const { needsAttention: _block, ...withoutBlock } = FULL_REPORT
      const { balanceMismatches: _list, ...withoutList } = NEEDS_ATTENTION_NEW
      const broken: [string, unknown][] = [
        ['missing', withoutBlock],
        ['with an error', { ...FULL_REPORT, needsAttention: NEEDS_ATTENTION_FAILED }],
        [
          'with an error but a pending total',
          {
            ...FULL_REPORT,
            needsAttention: { ...NEEDS_ATTENTION_NEW, error: NEEDS_ATTENTION_FAILED.error },
          },
        ],
        [
          'with a null pending total',
          { ...FULL_REPORT, needsAttention: { ...NEEDS_ATTENTION_NEW, pendingTotal: null } },
        ],
        ['without a list', { ...FULL_REPORT, needsAttention: withoutList }],
        [
          'with a new count that is not an integer',
          { ...FULL_REPORT, needsAttention: { ...NEEDS_ATTENTION_NEW, newCount: '3' } },
        ],
        [
          'with a mismatch without its id',
          {
            ...FULL_REPORT,
            needsAttention: {
              ...NEEDS_ATTENTION_NEW,
              balanceMismatches: [{ ...NEEDS_ATTENTION_NEW.balanceMismatches[0], id: null }],
            },
          },
        ],
        ['that is not an object', { ...FULL_REPORT, needsAttention: 'pendiente' }],
        ['null', { ...FULL_REPORT, needsAttention: null }],
      ]
      const whole = parseImportReport(FULL_REPORT)

      for (const [, raw] of broken) {
        const report = parseImportReport(raw)
        expect(report.needsAttention).toEqual({ status: 'notChecked' })
        const { needsAttention: _a, ...rest } = report
        const { needsAttention: _b, ...wholeRest } = whole
        expect(rest).toEqual(wholeRest)
      }
    })

    it('still rejects the rest of the report when the needs attention block is fine', () => {
      expect(() => parseImportReport({ ...FULL_REPORT, importedCount: '39' })).toThrow(
        'POST /api/import: importedCount is not an integer',
      )
    })

    it('rejects a report without closing or with a closing that is not whole', () => {
      const { closing: _closing, ...withoutClosing } = FULL_REPORT

      expect(() => parseImportReport(withoutClosing)).toThrow(
        'POST /api/import: closing is not an object',
      )
      expect(() =>
        parseImportReport({
          ...FULL_REPORT,
          closing: { categorized: { expense: 1 }, confirmed: 2 },
        }),
      ).toThrow('POST /api/import: closing.categorized.income')
    })

    it('tells a failed product apart by the product key, even when it is null', () => {
      const report = parseImportReport({
        ...FULL_REPORT,
        files: [PRODUCT_FAILED, DEPOSIT_IMPORTED],
      })

      expect(report.files[0]).toMatchObject({
        kind: 'product',
        status: 'failed',
        product: null,
        snapshot: null,
        error: { code: 'VALIDATION_ERROR' },
      })
      expect(report.files[1]).toMatchObject({ kind: 'product', snapshot: null })
    })

    it('maps a skipped file with its reason and no error', () => {
      const report = parseImportReport(FULL_REPORT)

      expect(report.files[6]).toEqual({
        kind: 'skipped',
        status: 'skipped',
        bank: 'n26',
        year: '2026',
        fileId: '8Wxy',
        name: 'captura.png',
        movedToProcessed: false,
        reason: 'No hay parser para la extensión .png del banco n26',
      })
    })

    it('maps an absent error to null', () => {
      const report = parseImportReport({ ...FULL_REPORT, files: [STATEMENT_FAILED_NO_ERROR] })

      expect(report.files[0]).toMatchObject({ status: 'failed', error: null })
    })

    it('accepts unknown error codes, account types, product types and checks', () => {
      const raw = {
        ...FULL_REPORT,
        files: [
          {
            ...STATEMENT_IMPORTED,
            account: { ...STATEMENT_IMPORTED.account, type: 'brokerage' },
            balanceMismatches: [{ ...STATEMENT_IMPORTED.balanceMismatches[0], check: 'new-check' }],
            error: { code: 'SOMETHING_NEW', message: 'algo nuevo' },
          },
          { ...DEPOSIT_IMPORTED, product: { ...DEPOSIT_IMPORTED.product, type: 'crypto' } },
        ],
        transfers: { ...FULL_REPORT.transfers, error: { code: 'NEW_FAILURE', message: 'x' } },
      }

      const report = parseImportReport(raw)

      expect(report.files[0]).toMatchObject({
        account: { type: 'brokerage' },
        balanceMismatches: [{ check: 'new-check' }],
        error: { code: 'SOMETHING_NEW' },
      })
      expect(report.files[1]).toMatchObject({ product: { type: 'crypto' } })
      expect(report.transfers.error).toEqual({ code: 'NEW_FAILURE', message: 'x' })
    })

    it('accepts empty free text but keeps identifiers and codes strict (review)', () => {
      const [ambiguous] = FULL_REPORT.transfers.ambiguous
      const [conflict] = FULL_REPORT.categorization.conflicts
      if (!ambiguous || !conflict) throw new Error('fixture without ambiguous or conflict')
      const raw = {
        ...FULL_REPORT,
        files: [
          {
            ...STATEMENT_IMPORTED,
            name: '',
            account: { ...STATEMENT_IMPORTED.account, alias: '' },
            unparsedRows: [{ row: 1, reason: '' }],
            balanceMismatches: [{ ...STATEMENT_IMPORTED.balanceMismatches[0], accountAlias: '' }],
          },
          { ...PRODUCT_FAILED, error: { code: 'VALIDATION_ERROR', message: '' } },
          { ...DEPOSIT_IMPORTED, product: { ...DEPOSIT_IMPORTED.product, name: '' } },
          { ...SKIPPED_FILE, reason: '' },
        ],
        transfers: {
          ...FULL_REPORT.transfers,
          ambiguous: [
            {
              ...ambiguous,
              movements: ambiguous.movements.map((m) => ({
                ...m,
                description: '',
                accountAlias: '',
              })),
            },
          ],
        },
        categorization: {
          ...FULL_REPORT.categorization,
          conflicts: [
            {
              ...conflict,
              description: '',
              matches: conflict.matches.map((m) => ({ ...m, matchText: '', categoryName: '' })),
            },
          ],
        },
      }

      const report = parseImportReport(raw)

      expect(report.transfers.ambiguous[0]?.movements[0]?.description).toBe('')
      expect(report.categorization.conflicts[0]?.description).toBe('')
      expect(report.categorization.conflicts[0]?.matches[0]?.categoryName).toBe('')
      expect(report.files[3]).toMatchObject({ kind: 'skipped', reason: '' })
      expect(() =>
        parseImportReport({ ...FULL_REPORT, files: [{ ...STATEMENT_IMPORTED, bank: '' }] }),
      ).toThrow('POST /api/import: files[0].bank is not a non-empty string')
      expect(() =>
        parseImportReport({
          ...FULL_REPORT,
          files: [{ ...STATEMENT_MISSING_ACCOUNT, error: { code: '', message: 'x' } }],
        }),
      ).toThrow('POST /api/import: files[0].error.code is not a non-empty string')
    })

    // Feature 30: the backend sends the same list `POST /api/category-rules/apply`
    // does. Import neither shows nor keeps it, and must go on reading the report.
    it('reads a report whose categorization carries the categorized movements', () => {
      const raw = {
        ...FULL_REPORT,
        categorization: {
          ...FULL_REPORT.categorization,
          categorized: 1,
          categorizedMovements: [
            {
              movementId: 198,
              description: 'COMPRA SINTETICO COLMADO NORTE',
              bookingDate: '2026-08-11',
              amount: '41.37',
              type: 'expense',
              categoryId: 4,
              categoryName: 'Supermercado',
              rules: [{ ruleId: 3, matchText: 'sintetico colmado' }],
            },
          ],
        },
      }

      const report = parseImportReport(raw)

      expect(report.categorization.categorized).toBe(1)
      expect(report.categorization.unmatched).toBe(5)
      expect(report.categorization.conflictCount).toBe(1)
      expect(report.categorization.conflicts).toHaveLength(1)
      expect(report.categorization.conflicts[0]?.description).toBe('PAGO SINTETICO EJEMPLO')
      expect(report.categorization.error).toBeNull()
      expect(report.categorization).not.toHaveProperty('categorizedMovements')
      expect(JSON.stringify(report)).not.toContain('COMPRA SINTETICO COLMADO NORTE')
    })

    it('rejects an unknown file status', () => {
      const raw = { ...FULL_REPORT, files: [{ ...STATEMENT_FAILED_NO_ERROR, status: 'pending' }] }

      expect(() => parseImportReport(raw)).toThrow(
        /^POST \/api\/import: files\[0\]\.status is not one of imported \| failed$/,
      )
    })

    it('rejects files that are not an array, with the POST /api/import context (R11)', () => {
      expect(() => parseImportReport({ ...FULL_REPORT, files: {} })).toThrow(ValidationError)
      expect(() => parseImportReport({ ...FULL_REPORT, files: {} })).toThrow(
        'POST /api/import: files is not an array',
      )
    })
  })

  describe('isDriveError (R6, R11, R13)', () => {
    it('is true only for an ApiError whose apiCode is DRIVE_CONNECTION_ERROR', () => {
      expect(
        isDriveError(
          new ApiError('x', API_HTTP, { status: 503, apiCode: 'DRIVE_CONNECTION_ERROR' }),
        ),
      ).toBe(true)
      expect(isDriveError(new ApiError('x', API_HTTP, { status: 503 }))).toBe(false)
      expect(
        isDriveError(
          new ApiError('x', API_HTTP, { status: 500, apiCode: 'INTERNAL_SERVER_ERROR' }),
        ),
      ).toBe(false)
      expect(isDriveError(new ApiError('x', API_NETWORK))).toBe(false)
      expect(isDriveError(new ValidationError('DRIVE_CONNECTION_ERROR'))).toBe(false)
    })

    it('recognizes the 503 the backend sends through the real HTTP client', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        jsonResponse(DRIVE_ERROR_BODY, { status: 503 }),
      )

      const error: unknown = await getPendingFiles().catch((e: unknown) => e)

      expect(isDriveError(error)).toBe(true)
    })
  })
  // Feature 42: the last imports window (R3, R12).
  describe('getLastImports', () => {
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
      const { url, init } = requestOf(spy)
      const parsed = new URL(url)
      expect(parsed.pathname).toBe('/api/last-imports')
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
})
