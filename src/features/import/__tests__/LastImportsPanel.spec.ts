import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import { ApiError, API_NETWORK, ValidationError } from '@/shared/errors'
import type { AppError } from '@/shared/errors'
import { parseLastImports } from '@/shared/last-imports'
import type { LastImports } from '@/shared/last-imports'
import { formatDate } from '@/shared/money'

import LastImportsPanel from '../components/LastImportsPanel.vue'
import { emptyLastImports, lastImports } from './lastImportsFixtures'

const sample = (): LastImports => parseLastImports(lastImports())

const mountPanel = (
  props: Partial<{ data: LastImports | null; isLoading: boolean; error: AppError | null }>,
) =>
  mount(LastImportsPanel, {
    props: { data: null, isLoading: false, error: null, ...props },
  })

/** The lines of the window, as `name | type | dates | gaps…`. */
const linesOf = (wrapper: ReturnType<typeof mountPanel>) =>
  wrapper.findAll('[data-test="last-import-line"]').map((line) => ({
    name: line.get('[data-test="last-import-name"]').text(),
    type: line.find('[data-test="last-import-type"]').exists()
      ? line.get('[data-test="last-import-type"]').text()
      : null,
    dates: line.get('[data-test="last-import-dates"]').text(),
    gaps: line.findAll('[data-test="last-import-gap"]').map((gap) => gap.text()),
  }))

describe('LastImportsPanel (feature 42)', () => {
  it('is a dialog named Last imports, with that title', () => {
    const wrapper = mountPanel({ data: sample() })

    const panel = wrapper.get('[data-test="last-imports-panel"]')
    expect(panel.attributes('role')).toBe('dialog')
    const titleId = panel.attributes('aria-labelledby')
    expect(titleId).toBeTruthy()
    expect(wrapper.get(`[id="${titleId}"]`).text()).toBe('Last imports')
  })

  it('shows one line per account and per product, grouped by bank, with data until and imported dates', () => {
    const wrapper = mountPanel({ data: sample() })

    const banks = wrapper.findAll('[data-test="last-imports-bank"]')
    expect(banks.map((bank) => bank.get('[data-test="last-imports-bank-label"]').text())).toEqual([
      'Bankinter',
      'MyInvestor',
    ])
    expect(banks.map((bank) => bank.findAll('[data-test="last-import-line"]').length)).toEqual([
      2, 3,
    ])
    expect(linesOf(wrapper).map((line) => [line.name, line.type])).toEqual([
      ['Cuenta nómina', null],
      ['Cuenta Remunerada', 'Interest account'],
      ['Cuenta MyInvestor', null],
      ['Fondo Indexado Global', 'Fund'],
      ['Depósito 12 meses', 'Fixed-term deposit'],
    ])
    expect(linesOf(wrapper)[0]?.dates).toBe(
      `Data until ${formatDate('2026-10-27')} · Imported ${formatDate('2026-11-03')}`,
    )
    expect(linesOf(wrapper)[3]?.dates).toBe(
      `Data until ${formatDate('2026-10-14')} · Imported ${formatDate('2026-10-16')}`,
    )
    // The dates in the mono font, the words around them not.
    const dates = wrapper.findAll('[data-test="last-import-dates"]')[0]!
    expect(dates.findAll('.font-mono').map((date) => date.text())).toEqual([
      formatDate('2026-10-27'),
      formatDate('2026-11-03'),
    ])
    expect(dates.classes()).not.toContain('font-mono')
  })

  it('shows each gap with its dates, in amber', () => {
    const wrapper = mountPanel({ data: sample() })

    const lines = linesOf(wrapper)
    expect(lines[0]?.gaps).toEqual([
      `Missing ${formatDate('2026-06-14')} – ${formatDate('2026-07-22')}`,
    ])
    expect(lines[3]?.gaps).toEqual([
      `Missing ${formatDate('2026-03-01')} – ${formatDate('2026-04-30')}`,
      `Missing ${formatDate('2026-09-01')} – ${formatDate('2026-09-30')}`,
    ])
    expect(lines[1]?.gaps).toEqual([])
    const gaps = wrapper.findAll('[data-test="last-import-gap"]')
    expect(gaps).toHaveLength(3)
    for (const gap of gaps) {
      expect(gap.classes()).toContain('text-warning')
      expect(gap.get('svg').attributes('aria-hidden')).toBe('true')
    }
  })

  it('says a product has no monthly file instead of showing gaps or an empty date', () => {
    const wrapper = mountPanel({ data: sample() })

    const deposit = linesOf(wrapper)[4]!
    expect(deposit.dates).toBe(
      `No monthly file · Matures on ${formatDate('2027-05-20')} · Imported ${formatDate('2026-05-21')}`,
    )
    expect(deposit.gaps).toEqual([])
    expect(deposit.dates).not.toContain('Data until')
    expect(deposit.dates).not.toContain('No data yet')
  })

  it('says in words when there is no data or it was never imported, never a date or a zero', () => {
    const wrapper = mountPanel({ data: sample() })

    const empty = linesOf(wrapper)[2]!
    expect(empty.dates).toBe('No data yet · Never imported')
    expect(empty.dates).not.toMatch(/\d/)
    expect(empty.dates).not.toContain('—')
    expect(empty.gaps).toEqual([])
  })

  it('shows Loading while the answer has not arrived', () => {
    const wrapper = mountPanel({ isLoading: true })

    expect(wrapper.get('[data-test="last-imports-loading"]').text()).toBe('Loading…')
    expect(wrapper.find('[data-test="last-import-line"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="last-imports-error"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="last-imports-empty"]').exists()).toBe(false)
  })

  it('says the last imports could not be loaded and offers Try again', async () => {
    const wrapper = mountPanel({ error: new ApiError('Failed to fetch', API_NETWORK) })

    const error = wrapper.get('[data-test="last-imports-error"]')
    expect(error.text()).toContain("Couldn't load the last imports.")
    const retry = wrapper.get('[data-test="last-imports-retry"]')
    expect(retry.text()).toBe('Try again')
    expect(wrapper.find('[data-test="last-import-line"]').exists()).toBe(false)

    await retry.trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)

    // An answer out of contract reads the same.
    const unreadable = mountPanel({ error: new ValidationError('accounts is not an array') })
    expect(unreadable.get('[data-test="last-imports-error"]').text()).toContain(
      "Couldn't load the last imports.",
    )
  })

  it('says there are no accounts or products', () => {
    const wrapper = mountPanel({ data: parseLastImports(emptyLastImports()) })

    expect(wrapper.get('[data-test="last-imports-empty"]').text()).toBe(
      'No accounts or products yet.',
    )
    expect(wrapper.find('[data-test="last-imports-bank"]').exists()).toBe(false)
  })

  it('fits a narrow screen and hangs from the button from md up (R15)', () => {
    const wrapper = mountPanel({ data: sample() })

    const classes = wrapper.get('[data-test="last-imports-panel"]').classes()
    expect(classes).toEqual(
      expect.arrayContaining([
        'fixed',
        'inset-x-3',
        'top-[calc(var(--topbar-h)+0.5rem)]',
        'max-h-[70vh]',
        'overflow-y-auto',
        'md:absolute',
        'md:right-0',
        'md:top-full',
        'md:w-[26rem]',
      ]),
    )
  })
})
