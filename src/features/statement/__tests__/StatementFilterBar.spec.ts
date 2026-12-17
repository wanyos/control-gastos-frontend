import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

import { parseAccounts } from '@/shared/accounts'
import { parseCategories } from '@/shared/categories'
import { SEARCH_TOO_LONG } from '@/shared/movement-filters'
import { SEARCH_DEBOUNCE_MS } from '@/shared/movements'

import StatementFilterBar from '../components/StatementFilterBar.vue'
import { EMPTY_FILTERS } from '../filters'
import type { StatementFilters } from '../filters'
import { ACCOUNTS, CATEGORIES } from './fixtures'

const accounts = parseAccounts(ACCOUNTS)
const categories = parseCategories(CATEGORIES)

const barOf = (filters: Partial<StatementFilters> = {}, overrides: Record<string, unknown> = {}) =>
  mount(StatementFilterBar, {
    props: {
      filters: { ...EMPTY_FILTERS, ...filters },
      accounts,
      accountsFailed: false,
      categories,
      categoriesFailed: false,
      ...overrides,
    },
  })

const lastChange = (wrapper: ReturnType<typeof barOf>): StatementFilters => {
  const last = (wrapper.emitted('change') ?? []).at(-1)
  if (!last) throw new Error('no change was emitted')
  return last[0] as StatementFilters
}

describe('StatementFilterBar (R2, R7, R9, R11, R15)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows its four filters and the all-months checkbox, and nothing else (R2)', () => {
    const wrapper = barOf()

    expect(wrapper.find('[data-test="statement-search"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="filter-account"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="filter-category"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="filter-uncategorized"]').exists()).toBe(true)
    expect(wrapper.findAll('select')).toHaveLength(2)
    expect(wrapper.find('[data-test="filter-all-months"]').exists()).toBe(true)
    expect(wrapper.findAll('input')).toHaveLength(3)
  })

  it('has no type, no status and no date range control (R2)', () => {
    const wrapper = barOf()

    expect(wrapper.find('[data-test="filter-type"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="filter-from"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="filter-to"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="filter-status"]').exists()).toBe(false)
    expect(wrapper.find('input[type="date"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('All types')
    expect(wrapper.text()).not.toContain('Pending')
  })

  it('lists every account there is, not only the ones of the month (R14)', () => {
    const options = barOf().get('[data-test="filter-account"] select').findAll('option')

    expect(options.map((option) => option.text())).toEqual([
      'All accounts',
      'Bankinter ···0236',
      'MyInvestor ···6789',
    ])
  })

  it('names each account as the bank and its last four digits, without repeating the bank', () => {
    const labels = barOf()
      .get('[data-test="filter-account"] select')
      .findAll('option')
      .map((option) => option.text())

    expect(labels).toEqual(['All accounts', 'Bankinter ···0236', 'MyInvestor ···6789'])
    expect(labels.join(' ')).not.toContain('bankinter')
    expect(labels.join(' ')).not.toContain('myinvestor')
  })

  it('tells two accounts of the same bank apart in the select (feature 28)', () => {
    const twoOfOneBank = parseAccounts([
      { ...ACCOUNTS[0], id: 7, iban: 'ES5521009316072841950381' },
      { ...ACCOUNTS[0], id: 8, iban: 'ES1721004428716309582246' },
    ])

    const labels = barOf({}, { accounts: twoOfOneBank })
      .get('[data-test="filter-account"] select')
      .findAll('option')
      .map((option) => option.text())

    expect(labels).toEqual(['All accounts', 'Bankinter ···0381', 'Bankinter ···2246'])
  })

  it('keeps the account the URL chose even when the list no longer holds it', () => {
    const options = barOf({ accountId: 99 })
      .get('[data-test="filter-account"] select')
      .findAll('option')

    expect(options.map((option) => option.text())).toContain('Account #99')
  })

  it('lists the categories as a tree, roots pickable too (R14)', () => {
    const select = barOf().get('[data-test="filter-category"] select')

    // Salary has no children: a loose option, with no group title (feature 28).
    expect(select.findAll('optgroup').map((group) => group.attributes('label'))).toEqual(['Food'])
    expect(select.findAll('optgroup option').map((option) => option.text())).toEqual([
      'Food',
      'Groceries',
    ])
    expect(select.findAll('option').map((option) => option.text())).toEqual([
      'All categories',
      'Food',
      'Groceries',
      'Salary',
    ])
  })

  it.each([
    ['filter-account', '2', { accountId: 2 }],
    ['filter-category', '2', { categoryId: 2 }],
  ] as const)('announces the whole filter set when %s changes', async (test, value, patch) => {
    const wrapper = barOf()

    await wrapper.get(`[data-test="${test}"] select`).setValue(value)

    expect(lastChange(wrapper)).toEqual({ ...EMPTY_FILTERS, ...patch })
  })

  it('waits 350 ms for the typing to stop: three keystrokes make one change (R7)', async () => {
    vi.useFakeTimers()
    const wrapper = barOf()
    const field = wrapper.get('[data-test="statement-search"] input')

    await field.setValue('lu')
    await field.setValue('luz')
    await field.setValue('luz ')
    expect(wrapper.emitted('change')).toBeUndefined()

    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)

    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(lastChange(wrapper).q).toBe('luz ')
    expect(SEARCH_DEBOUNCE_MS).toBe(350)
  })

  it('explains what the search looks at', () => {
    expect(barOf().text()).toContain('Searches the description, ignoring case and accents')
  })

  it('warns over a hundred characters and sends nothing (R7)', async () => {
    vi.useFakeTimers()
    const wrapper = barOf()

    await wrapper.get('[data-test="statement-search"] input').setValue('x'.repeat(101))
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 10)

    expect(wrapper.text()).toContain(SEARCH_TOO_LONG)
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('picking a category clears Uncategorized, and marking it clears the category (R9)', async () => {
    const chosen = barOf({ uncategorized: true })
    await chosen.get('[data-test="filter-category"] select').setValue('2')

    expect(lastChange(chosen)).toMatchObject({ categoryId: 2, uncategorized: false })

    const marked = barOf({ categoryId: 2 })
    await marked.get('[data-test="filter-uncategorized"] input').setValue(true)

    expect(lastChange(marked)).toMatchObject({ categoryId: null, uncategorized: true })
  })

  it('starts with Uncategorized off (🔴 5)', () => {
    const box = barOf().get('[data-test="filter-uncategorized"] input')

    expect((box.element as HTMLInputElement).checked).toBe(false)
  })

  it('offers Clear filters only when something is filtering, and clears the four (R11)', async () => {
    expect(barOf().find('[data-test="clear-filters"]').exists()).toBe(false)

    const wrapper = barOf({ uncategorized: true, q: 'luz' })
    await wrapper.get('[data-test="clear-filters"]').trigger('click')

    expect(lastChange(wrapper)).toEqual(EMPTY_FILTERS)
  })

  it('Clear filters forgets the search still waiting to be sent', async () => {
    vi.useFakeTimers()
    const wrapper = barOf({ uncategorized: true })
    const field = wrapper.get<HTMLInputElement>('[data-test="statement-search"] input')
    await field.setValue('luz')

    await wrapper.get('[data-test="clear-filters"]').trigger('click')
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2)

    expect(wrapper.emitted('change')).toEqual([[EMPTY_FILTERS]])
    expect(field.element.value).toBe('')
  })

  it('follows the search the URL brings back', async () => {
    const wrapper = barOf({ q: 'luz' })
    const value = () =>
      (wrapper.get('[data-test="statement-search"] input').element as HTMLInputElement).value

    expect(value()).toBe('luz')

    await wrapper.setProps({ filters: { ...EMPTY_FILTERS, q: 'gas' } })

    expect(value()).toBe('gas')
  })

  describe('the all-months checkbox (feature 47)', () => {
    const boxOf = (wrapper: ReturnType<typeof barOf>) =>
      wrapper.get('[data-test="filter-all-months"] input')
    const typeIn = (wrapper: ReturnType<typeof barOf>, text: string) =>
      wrapper.get('[data-test="statement-search"] input').setValue(text)

    it('is disabled until the text has the two characters a search needs', async () => {
      const wrapper = barOf()
      expect(wrapper.get('[data-test="filter-all-months"]').text()).toBe('Search all months')
      expect(boxOf(wrapper).attributes('disabled')).toBeDefined()

      await typeIn(wrapper, ' g ')
      expect(boxOf(wrapper).attributes('disabled')).toBeDefined()

      await typeIn(wrapper, 'gi')
      expect(boxOf(wrapper).attributes('disabled')).toBeUndefined()
    })

    it('ticked while the text still waits, it sends both in one change', async () => {
      vi.useFakeTimers()
      const wrapper = barOf()
      await typeIn(wrapper, 'gimnasio')

      await boxOf(wrapper).setValue(true)
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2)

      expect(wrapper.emitted('change')).toHaveLength(1)
      expect(lastChange(wrapper)).toEqual({ ...EMPTY_FILTERS, q: 'gimnasio', allMonths: true })
    })

    it('ticked, it can be taken off with a text too long to search, and keeps the last one', async () => {
      vi.useFakeTimers()
      const wrapper = barOf({ q: 'gimnasio', allMonths: true })
      await typeIn(wrapper, 'x'.repeat(101))
      expect(boxOf(wrapper).attributes('disabled')).toBeUndefined()

      await boxOf(wrapper).setValue(false)

      expect(lastChange(wrapper)).toEqual({ ...EMPTY_FILTERS, q: 'gimnasio' })
      // Off, it cannot be ticked again until the text can be searched.
      await wrapper.setProps({ filters: { ...EMPTY_FILTERS, q: 'gimnasio' } })
      expect(boxOf(wrapper).attributes('disabled')).toBeDefined()
      expect(wrapper.text()).toContain(SEARCH_TOO_LONG)
    })

    it('a text too short takes it off, and another filter or text keeps it', async () => {
      vi.useFakeTimers()
      const wrapper = barOf({ q: 'gimnasio', allMonths: true })

      await wrapper.get('[data-test="filter-account"] select').setValue('2')
      expect(lastChange(wrapper)).toMatchObject({ accountId: 2, allMonths: true })
      await typeIn(wrapper, 'norte')
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
      expect(lastChange(wrapper)).toMatchObject({ q: 'norte', allMonths: true })

      await typeIn(wrapper, 'n')
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
      expect(lastChange(wrapper)).toMatchObject({ q: 'n', allMonths: false })
    })
  })

  describe('a list that did not load (R15)', () => {
    it('switches off only the account select, with its own notice', () => {
      const wrapper = barOf({}, { accounts: null, accountsFailed: true })

      expect(
        wrapper.get('[data-test="filter-account"] select').attributes('disabled'),
      ).toBeDefined()
      expect(wrapper.text()).toContain('Accounts unavailable')
      expect(
        wrapper.get('[data-test="filter-category"] select').attributes('disabled'),
      ).toBeUndefined()
      expect(wrapper.find('[data-test="filter-uncategorized"]').exists()).toBe(true)
    })

    it('switches off only the category select, with its own notice', () => {
      const wrapper = barOf({}, { categories: null, categoriesFailed: true })

      expect(
        wrapper.get('[data-test="filter-category"] select').attributes('disabled'),
      ).toBeDefined()
      expect(wrapper.text()).toContain('Categories unavailable')
      expect(
        wrapper.get('[data-test="filter-account"] select').attributes('disabled'),
      ).toBeUndefined()
    })
  })
})
