import { describe, it, expect } from 'vitest'

import { formatDate } from '@/shared/money'

import { parseNeedsAttention } from '../service'
import {
  ambiguousLine,
  differenceLine,
  entryKey,
  fileLine,
  gapName,
  gapRange,
  groupsOf,
  lineNumber,
  mismatchCheck,
  mismatchWhere,
  moreLine,
  movementNote,
  movementWhere,
  movementsLink,
  movementsMonth,
  reportCountLine,
  signedAmount,
  totalLine,
} from '../texts'
import { DOUBTFUL_OWN, GAP, MISMATCHES, needsAttention, rawNeedsAttention } from './fixtures'

// es-ES puts a no-break space (U+00A0) before `€`: generated, never typed.
const NBSP = String.fromCharCode(0xa0)
const eur = (figure: string): string => `${figure}${NBSP}€`

const read = (raw = needsAttention()) => parseNeedsAttention(raw).lists

describe('needs attention texts', () => {
  it('says the total in singular and plural', () => {
    expect(totalLine(14)).toBe('14 things to look at')
    expect(totalLine(1)).toBe('1 thing to look at')
  })

  it('says what an import brought new and what is pending in total', () => {
    expect(reportCountLine(3, 17)).toBe('3 new things to look at · 17 pending in total')
    expect(reportCountLine(1, 1)).toBe('1 new thing to look at · 1 pending in total')
    expect(reportCountLine(0, 14)).toBe('Nothing new to look at · 14 still pending from before')
    expect(reportCountLine(0, 1)).toBe('Nothing new to look at · 1 still pending from before')
    expect(reportCountLine(0, 0)).toBe('Nothing to look at.')
  })

  it('says how many more are hidden, and nothing when none is', () => {
    expect(moreLine(1)).toBe('and 1 more')
    expect(moreLine(12)).toBe('and 12 more')
    expect(moreLine(0)).toBeNull()
  })

  it('orders the groups resolvable first and leaves out the empty ones', () => {
    const all = groupsOf(read())
    expect(all.map((group) => [group.kind, group.title, group.count])).toEqual([
      ['ownershipDoubtful', 'Doubtful: between your accounts?', 1],
      ['ambiguousTransfers', 'Transfers to match', 1],
      ['balanceMismatches', 'Balance mismatches', 2],
      ['unparsedRows', 'Unread lines', 2],
      ['doubtfulDeposits', 'Doubtful deposit movements', 1],
      ['uncertainPurchases', 'Uncertain MyInvestor purchases', 1],
      ['gaps', 'Missing data', 1],
    ])

    // Only two types with something: two groups, still in the fixed order.
    const some = groupsOf(
      read(rawNeedsAttention({ gaps: [GAP], ownershipDoubtful: [DOUBTFUL_OWN] })),
    )
    expect(some.map((group) => group.kind)).toEqual(['ownershipDoubtful', 'gaps'])
    expect(groupsOf(read(rawNeedsAttention()))).toEqual([])
  })

  it('cuts each group at the limit and says how many more there are', () => {
    const twelve = Array.from({ length: 12 }, (_, i) => ({ ...MISMATCHES[0], id: 100 + i }))
    const [group] = groupsOf(read(rawNeedsAttention({ balanceMismatches: twelve })), 10)

    expect(group?.count).toBe(12)
    expect(group?.entries).toHaveLength(10)
    expect(group?.more).toBe('and 2 more')
    expect(groupsOf(read(rawNeedsAttention({ balanceMismatches: twelve })))[0]?.more).toBeNull()
  })

  it('says what each movement is: when, where, how much and why it is doubtful', () => {
    const lists = read()
    const own = lists.ownershipDoubtful[0]!
    const deposit = lists.doubtfulDeposits[0]!
    const purchase = lists.uncertainPurchases[0]!

    expect(movementWhere(own)).toBe(`${formatDate('2026-11-18')} · Bankinter ···0236`)
    expect(signedAmount(own)).toBe(eur('-263,40'))
    expect(signedAmount(deposit)).toBe(eur('3.012,47'))
    expect(movementNote('ownershipDoubtful', own)).toBe(
      'Doubtful · names Trade Republic · counts until you answer in Transfers',
    )
    expect(movementNote('doubtfulDeposits', deposit)).toBe(
      'Doubtful deposit maturity · no deposit amount found for it · not counted for now',
    )
    expect(movementNote('uncertainPurchases', purchase)).toBeNull()
    expect(movementWhere(purchase)).toBe(`${formatDate('2026-11-12')} · MyInvestor ···4417`)
  })

  it('says what a group to match, a mismatch, an unread line and a stretch are', () => {
    const lists = read()
    const group = lists.ambiguousTransfers[0]!
    const mismatch = lists.balanceMismatches[0]!
    const line = lists.unparsedRows[0]!
    const gap = lists.gaps[0]!

    expect(group.movements.map(ambiguousLine)).toEqual([
      `${formatDate('2026-09-02')} · Bankinter ···0236 · Out · TRANSFERENCIA INVENTADA`,
      `${formatDate('2026-09-03')} · Openbank ···1893 · In · TRANSFERENCIA RECIBIDA INVENTADA`,
    ])

    expect(mismatchWhere(mismatch)).toBe(`Bankinter ···0236 · ${formatDate('2026-11-04')}`)
    expect(mismatchCheck(mismatch)).toBe('Line-by-line check')
    expect(mismatchCheck(lists.balanceMismatches[1]!)).toBe('Statement balance check')
    expect(differenceLine(mismatch)).toBe(`Difference ${eur('-12,35')}`)
    expect(fileLine(mismatch.file)).toBe('Bankinter · 2026 · movs-inventado.xlsx')

    expect(fileLine(line.file)).toBe('Openbank · 2026 · extracto-inventado.xls')
    expect(lineNumber(line.row)).toBe('Line 42')

    expect(gapName(gap)).toBe('MyInvestor · Fondo inventado')
    expect(gapRange(gap)).toBe(`Missing ${formatDate('2026-02-01')} – ${formatDate('2026-03-31')}`)
    expect(gapRange(gap)).toBe('Missing 1 Feb 2026 – 31 Mar 2026')
  })

  it('opens Movements in the month of the doubtful deposit movement', () => {
    const deposit = read().doubtfulDeposits[0]!
    expect(movementsMonth(deposit)).toBe('2026-10')
    expect(movementsLink(deposit)).toEqual({ name: 'movements', query: { month: '2026-10' } })
  })

  it('gives every entry its own key', () => {
    const keys = groupsOf(read()).flatMap((group) => group.entries.map(entryKey))
    expect(new Set(keys).size).toBe(9)
    expect(keys).toContain('balanceMismatches:7')
    expect(keys).toContain('unparsedRows:3')
  })
})
