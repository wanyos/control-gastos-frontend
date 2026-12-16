// GET /api/last-imports: up to when there is data and when each account and each live
// product was last imported. The last imports window read it first (feature 42, from
// `features/import`); feature 46 moved it here untouched because Net Worth needs the
// date of each account too, and `net-worth` may not import from `import` (that
// dependency only goes one way, architecture.md). `asOf` is checked but not shown.

import { http } from '@/services/http'
import type { HttpClient } from '@/services/http'
import type { DateOnly } from '@/shared/movements'
import { createValidators } from '@/shared/validation'

export const LAST_IMPORTS_PATH = '/api/last-imports'

export type LastImportsProductType =
  'fund' | 'etf' | 'managed_portfolio' | 'deposit' | 'savings_account'

export interface DataGap {
  from: DateOnly
  to: DateOnly
}

export interface LastImportsAccount {
  accountId: number
  bank: string
  alias: string
  dataUntil: DateOnly | null
  importedAt: DateOnly | null
  expectedMonthly: boolean
  gaps: DataGap[]
}

export interface LastImportsProduct {
  productId: number
  bank: string
  name: string
  type: LastImportsProductType
  maturityDate: DateOnly | null
  dataUntil: DateOnly | null
  importedAt: DateOnly | null
  expectedMonthly: boolean
  gaps: DataGap[]
}

export interface LastImports {
  asOf: DateOnly
  accounts: LastImportsAccount[]
  products: LastImportsProduct[]
}

const LAST_IMPORTS_PRODUCT_TYPES: readonly LastImportsProductType[] = [
  'fund',
  'etf',
  'managed_portfolio',
  'deposit',
  'savings_account',
]

const lastImportsChecks = createValidators(`GET ${LAST_IMPORTS_PATH}`)

/**
 * Maps `GET /api/last-imports`, or throws ValidationError. Only the shape is checked:
 * the backend's rules (order, empty gaps when not monthly) are painted as they come.
 */
export function parseLastImports(raw: unknown): LastImports {
  const v = lastImportsChecks

  const parseGaps = (value: unknown, path: string): DataGap[] =>
    v.asArray(value, path).map((item, i) => {
      const gapPath = `${path}[${i}]`
      const gap = v.asObject(item, gapPath)
      return {
        from: v.asDateOnly(gap.from, `${gapPath}.from`),
        to: v.asDateOnly(gap.to, `${gapPath}.to`),
      }
    })
  const parseLastImportsAccount = (value: unknown, path: string): LastImportsAccount => {
    const account = v.asObject(value, path)
    return {
      accountId: v.asInteger(account.accountId, `${path}.accountId`),
      bank: v.asText(account.bank, `${path}.bank`),
      alias: v.asString(account.alias, `${path}.alias`),
      dataUntil: v.asNullableDateOnly(account.dataUntil, `${path}.dataUntil`),
      importedAt: v.asNullableDateOnly(account.importedAt, `${path}.importedAt`),
      expectedMonthly: v.asFlag(account.expectedMonthly, `${path}.expectedMonthly`),
      gaps: parseGaps(account.gaps, `${path}.gaps`),
    }
  }
  const parseLastImportsProduct = (value: unknown, path: string): LastImportsProduct => {
    const product = v.asObject(value, path)
    return {
      productId: v.asInteger(product.productId, `${path}.productId`),
      bank: v.asText(product.bank, `${path}.bank`),
      name: v.asString(product.name, `${path}.name`),
      type: v.asMember(product.type, LAST_IMPORTS_PRODUCT_TYPES, `${path}.type`),
      maturityDate: v.asNullableDateOnly(product.maturityDate, `${path}.maturityDate`),
      dataUntil: v.asNullableDateOnly(product.dataUntil, `${path}.dataUntil`),
      importedAt: v.asNullableDateOnly(product.importedAt, `${path}.importedAt`),
      expectedMonthly: v.asFlag(product.expectedMonthly, `${path}.expectedMonthly`),
      gaps: parseGaps(product.gaps, `${path}.gaps`),
    }
  }

  const body = v.asObject(raw, 'response')
  return {
    asOf: v.asDateOnly(body.asOf, 'asOf'),
    accounts: v
      .asArray(body.accounts, 'accounts')
      .map((item, i) => parseLastImportsAccount(item, `accounts[${i}]`)),
    products: v
      .asArray(body.products, 'products')
      .map((item, i) => parseLastImportsProduct(item, `products[${i}]`)),
  }
}

/** Up to when there is data and when each account and live product was last imported. Read only. */
export async function getLastImports(client: HttpClient = http): Promise<LastImports> {
  return parseLastImports(await client<unknown>(LAST_IMPORTS_PATH))
}
