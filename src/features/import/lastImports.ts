// Texts and bank groups of the last imports window (feature 42). Pure functions: the
// window paints what they return. Every date goes through formatDate.

import { holdingTypeLabel } from '@/features/net-worth/issues'
import { bankLabel } from '@/shared/banks'
import type { LastImports, LastImportsAccount, LastImportsProduct } from '@/shared/last-imports'
import { formatDate } from '@/shared/money'

export const LAST_IMPORTS_TITLE = 'Last imports'

type Entry = LastImportsAccount | LastImportsProduct

export type LastImportsLine =
  | { kind: 'account'; key: string; name: string; typeLabel: null; dates: string; gaps: string[] }
  | { kind: 'product'; key: string; name: string; typeLabel: string; dates: string; gaps: string[] }

export interface BankGroup {
  bank: string
  label: string
  lines: LastImportsLine[]
}

/** The maturity date when the entry is a product; an account never has one. */
const maturityOf = (entry: Entry): string | null =>
  'maturityDate' in entry ? entry.maturityDate : null

function dataText(entry: Entry): string {
  if (!entry.expectedMonthly) {
    const maturity = maturityOf(entry)
    return maturity === null
      ? 'No monthly file'
      : `No monthly file · Matures on ${formatDate(maturity)}`
  }
  return entry.dataUntil === null ? 'No data yet' : `Data until ${formatDate(entry.dataUntil)}`
}

function importedText(entry: Entry): string {
  return entry.importedAt === null ? 'Never imported' : `Imported ${formatDate(entry.importedAt)}`
}

/** `Data until 15 Oct 2026 · Imported 2 Nov 2026`, or its words when a date is missing. */
export function datesText(entry: Entry): string {
  return `${dataText(entry)} · ${importedText(entry)}`
}

/** One `Missing <from> – <to>` per gap, in the order they came; none when not monthly. */
export function gapTexts(entry: Entry): string[] {
  if (!entry.expectedMonthly) return []
  return entry.gaps.map((gap) => `Missing ${formatDate(gap.from)} – ${formatDate(gap.to)}`)
}

/** Banks by slug; inside each, the accounts and then the products, as they came. */
export function bankGroups(data: LastImports): BankGroup[] {
  const groups = new Map<string, LastImportsLine[]>()
  const linesOf = (bank: string): LastImportsLine[] => {
    let lines = groups.get(bank)
    if (lines === undefined) {
      lines = []
      groups.set(bank, lines)
    }
    return lines
  }

  for (const account of data.accounts) {
    linesOf(account.bank).push({
      kind: 'account',
      key: `account-${account.accountId}`,
      name: account.alias,
      typeLabel: null,
      dates: datesText(account),
      gaps: gapTexts(account),
    })
  }
  for (const product of data.products) {
    linesOf(product.bank).push({
      kind: 'product',
      key: `product-${product.productId}`,
      name: product.name,
      typeLabel: holdingTypeLabel(product.type),
      dates: datesText(product),
      gaps: gapTexts(product),
    })
  }

  return [...groups.keys()]
    .sort((a, b) => a.localeCompare(b))
    .map((bank) => ({ bank, label: bankLabel(bank), lines: groups.get(bank) ?? [] }))
}
