import { describe, it, expect } from 'vitest'

import { parseLastImports } from '@/shared/last-imports'
import type { LastImports } from '@/shared/last-imports'
import { formatDate } from '@/shared/money'

import { bankGroups, datesText, gapTexts } from '../lastImports'
import { lastImports } from './lastImportsFixtures'

const sample = (): LastImports => parseLastImports(lastImports())

const account = (index: number) => sample().accounts[index]!
const product = (index: number) => sample().products[index]!

describe('lastImports (feature 42)', () => {
  it('groups the lines by bank, accounts first and then products', () => {
    const groups = bankGroups(sample())

    expect(groups.map((group) => group.bank)).toEqual(['bankinter', 'myinvestor'])
    expect(groups.map((group) => group.label)).toEqual(['Bankinter', 'MyInvestor'])
    expect(groups.map((group) => group.lines.map((line) => line.key))).toEqual([
      ['account-3', 'product-12'],
      ['account-8', 'product-7', 'product-9'],
    ])
    expect(groups[1]?.lines.map((line) => line.name)).toEqual([
      'Cuenta MyInvestor',
      'Fondo Indexado Global',
      'Depósito 12 meses',
    ])
    // A product carries its type as Net Worth names it; an account does not.
    expect(groups[1]?.lines.map((line) => line.typeLabel)).toEqual([
      null,
      'Fund',
      'Fixed-term deposit',
    ])
    expect(groups[0]?.lines[1]?.typeLabel).toBe('Interest account')

    // Banks by their slug whatever the order they come in; inside, the order they came.
    const data = sample()
    const shuffled: LastImports = {
      ...data,
      accounts: [data.accounts[1]!, data.accounts[0]!],
      products: [data.products[2]!, data.products[0]!, data.products[1]!],
    }
    expect(
      bankGroups(shuffled).map((group) => [group.bank, group.lines.map((line) => line.key)]),
    ).toEqual([
      ['bankinter', ['account-3', 'product-12']],
      ['myinvestor', ['account-8', 'product-9', 'product-7']],
    ])

    // Several accounts of one bank keep the order they came in: neither by alias nor by id.
    const base = data.accounts[0]!
    const threeAccounts: LastImports = {
      ...data,
      accounts: [
        { ...base, accountId: 21, alias: 'Cuenta hogar' },
        { ...base, accountId: 5, alias: 'Ahorro viaje' },
        { ...base, accountId: 14, alias: 'Nómina' },
      ],
      products: [],
    }
    expect(bankGroups(threeAccounts).map((group) => group.lines.map((line) => line.key))).toEqual([
      ['account-21', 'account-5', 'account-14'],
    ])

    // An unknown bank keeps its slug as the heading.
    const unknown: LastImports = {
      ...data,
      accounts: [{ ...data.accounts[0]!, bank: 'caja-nueva' }],
      products: [],
    }
    expect(bankGroups(unknown).map((group) => group.label)).toEqual(['caja-nueva'])
  })

  it('writes data until and imported dates as the rest of the app', () => {
    expect(datesText(account(0))).toBe(
      `Data until ${formatDate('2026-10-27')} · Imported ${formatDate('2026-11-03')}`,
    )
    expect(datesText(product(1))).toBe(
      `Data until ${formatDate('2026-10-14')} · Imported ${formatDate('2026-10-16')}`,
    )
    expect(bankGroups(sample())[0]?.lines[1]?.dates).toBe(
      `Data until ${formatDate('2026-10-31')} · Imported ${formatDate('2026-11-03')}`,
    )
  })

  it('writes one missing line per gap with its dates', () => {
    expect(gapTexts(product(1))).toEqual([
      `Missing ${formatDate('2026-03-01')} – ${formatDate('2026-04-30')}`,
      `Missing ${formatDate('2026-09-01')} – ${formatDate('2026-09-30')}`,
    ])
    expect(gapTexts(account(0))).toEqual([
      `Missing ${formatDate('2026-06-14')} – ${formatDate('2026-07-22')}`,
    ])
    // An en dash U+2013 with one space at each side.
    expect(gapTexts(account(0))[0]).toContain(` ${String.fromCharCode(0x2013)} `)
    expect(gapTexts(product(0))).toEqual([])
  })

  it('says no monthly file and its maturity date instead of gaps or a date', () => {
    const deposit = product(2)

    expect(datesText(deposit)).toBe(
      `No monthly file · Matures on ${formatDate('2027-05-20')} · Imported ${formatDate('2026-05-21')}`,
    )
    expect(datesText(deposit)).not.toContain('Data until')
    expect(datesText(deposit)).not.toContain('No data yet')
    // Without a maturity date, only the words.
    expect(datesText({ ...deposit, maturityDate: null })).toBe(
      `No monthly file · Imported ${formatDate('2026-05-21')}`,
    )
    // No gaps, even if some came.
    expect(gapTexts({ ...deposit, gaps: [{ from: '2026-09-01', to: '2026-09-30' }] })).toEqual([])
    // Not monthly wins over a data until date, if one came.
    expect(datesText({ ...deposit, dataUntil: '2026-10-01' })).toContain('No monthly file')
  })

  it('says no data yet and never imported in words, never a date or a zero', () => {
    const empty = account(1)

    expect(datesText(empty)).toBe('No data yet · Never imported')
    expect(datesText(empty)).not.toMatch(/\d/)
    expect(datesText(empty)).not.toContain('—')
    // Each of the two on its own.
    expect(datesText({ ...empty, importedAt: '2026-11-03' })).toBe(
      `No data yet · Imported ${formatDate('2026-11-03')}`,
    )
    expect(datesText({ ...empty, dataUntil: '2026-10-27' })).toBe(
      `Data until ${formatDate('2026-10-27')} · Never imported`,
    )
  })
})
