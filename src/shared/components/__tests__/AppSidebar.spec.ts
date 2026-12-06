import { describe, it, expect, vi, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import type { DOMWrapper } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'

import { routes } from '@/router'

import AppSidebar from '../AppSidebar.vue'

const DATA_LABELS = ['Net Worth', 'Overview', 'Expenses by category', 'Movements', 'Investments']
const MANAGE_LABELS = ['Needs attention', 'Review', 'Transfers', 'My accounts', 'Rules']

const pageOf = (total: number) =>
  new Response(
    JSON.stringify({
      movements: [],
      pagination: { page: 1, pageSize: 1, total, totalPages: total },
      totals: { income: '0.00', expense: '0.00', net: '0.00' },
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  )

/** The two badges ask for one-item pages; anything else would be an unexpected request. */
function mockCounts(pending: number, doubtful: number) {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/movements' && url.searchParams.get('status') === 'pending_review') {
      return Promise.resolve(pageOf(pending))
    }
    if (url.pathname === '/api/movements' && url.searchParams.get('ownership') === 'doubtful') {
      return Promise.resolve(pageOf(doubtful))
    }
    return Promise.reject(new Error(`unexpected request ${url.pathname}${url.search}`))
  })
}

async function mountSidebar(path = '/net-worth') {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(AppSidebar, { global: { plugins: [router, createPinia()] } })
  await flushPromises()
  return wrapper
}

const labelsOf = (links: DOMWrapper<Element>[]) =>
  links.map((link) => link.attributes('aria-label'))

describe('AppSidebar groups (feature 41)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('lists the five data screens first, in order', async () => {
    mockCounts(0, 0)
    const wrapper = await mountSidebar()

    const top = wrapper.get('[data-test="nav-group-data"]')
    expect(labelsOf(top.findAll('a'))).toEqual(DATA_LABELS)
    expect(top.find('[data-test="nav-divider"]').exists()).toBe(false)
    expect(top.find('[data-test="nav-group-title"]').exists()).toBe(false)
    // They are the first five entries of the whole menu, and the addresses do not change.
    expect(labelsOf(wrapper.findAll('nav a')).slice(0, 5)).toEqual(DATA_LABELS)
    expect(top.findAll('a').map((link) => link.attributes('href'))).toEqual([
      '/net-worth',
      '/overview',
      '/expenses-by-category',
      '/movements',
      '/investments',
    ])
  })

  it('lists Review, Transfers, My accounts and Rules under Manage, after a divider', async () => {
    mockCounts(0, 0)
    const wrapper = await mountSidebar()

    const groups = wrapper.findAll('nav > div')
    expect(groups.map((group) => group.attributes('data-test'))).toEqual([
      'nav-group-data',
      'nav-group-manage',
    ])
    const manage = wrapper.get('[data-test="nav-group-manage"]')
    expect(manage.attributes('role')).toBe('group')
    expect(manage.attributes('aria-label')).toBe('Manage')
    expect(labelsOf(manage.findAll('a'))).toEqual(MANAGE_LABELS)
    expect(manage.findAll('a').map((link) => link.attributes('href'))).toEqual([
      '/needs-attention',
      '/review',
      '/transfers',
      '/own-accounts',
      '/rules',
    ])

    // Line first, then the title, then the entries (five since feature 43).
    const children = manage.element.children
    expect(children[0]?.getAttribute('data-test')).toBe('nav-divider')
    expect(children[0]?.tagName).toBe('HR')
    expect(children[1]?.getAttribute('data-test')).toBe('nav-group-title')
    expect(children[1]?.textContent?.trim()).toBe('Manage')
    expect(children[2]?.tagName).toBe('A')
    // One line and one title in the whole menu, painted with theme tokens.
    expect(wrapper.findAll('[data-test="nav-divider"]')).toHaveLength(1)
    expect(wrapper.findAll('[data-test="nav-group-title"]')).toHaveLength(1)
    expect(wrapper.get('[data-test="nav-divider"]').classes()).toContain('border-ink-on-dark/40')
    expect(wrapper.get('[data-test="nav-group-title"]').classes()).toContain('text-ink-on-dark/70')
  })

  it('keeps the Review and Transfers counts in the Manage group', async () => {
    mockCounts(7, 3)
    const wrapper = await mountSidebar()

    const manage = wrapper.get('[data-test="nav-group-manage"]')
    const review = manage.findAll('a').find((link) => link.attributes('href') === '/review')
    const transfers = manage.findAll('a').find((link) => link.attributes('href') === '/transfers')

    expect(review?.get('[data-test="review-count"]').text()).toBe('7')
    expect(transfers?.get('[data-test="transfers-doubtful-count"]').text()).toBe('3')
    // Next to their own name and nowhere else.
    expect(wrapper.findAll('[data-test="review-count"]')).toHaveLength(1)
    expect(wrapper.findAll('[data-test="transfers-doubtful-count"]')).toHaveLength(1)
    expect(review?.text()).toBe('Review7')
    expect(transfers?.text()).toBe('Transfers3')
    const top = wrapper.get('[data-test="nav-group-data"]')
    expect(top.find('[data-test="review-count"]').exists()).toBe(false)
    expect(top.find('[data-test="transfers-doubtful-count"]').exists()).toBe(false)
  })

  // Feature 43: the entry has no number, and opening the menu asks nothing about it.
  it('shows no number next to Needs attention', async () => {
    mockCounts(7, 3)
    const wrapper = await mountSidebar()

    const entry = wrapper
      .get('[data-test="nav-group-manage"]')
      .findAll('a')
      .find((link) => link.attributes('href') === '/needs-attention')
    expect(entry?.text()).toBe('Needs attention')
    expect(entry?.find('[data-test="review-count"]').exists()).toBe(false)
    expect(entry?.find('[data-test="transfers-doubtful-count"]').exists()).toBe(false)
    expect(entry?.findAll('[data-test]')).toHaveLength(0)
    const asked = vi
      .mocked(globalThis.fetch)
      .mock.calls.map(([input]) => new URL(String(input)).pathname)
    expect(asked).not.toContain('/api/needs-attention')
  })

  // jsdom applies no CSS, so the narrow sidebar is read from the classes: `hidden` below
  // the `md` breakpoint, shown from it, as the labels of the entries.
  it('keeps the divider and hides the Manage title when the sidebar shows only icons', async () => {
    mockCounts(0, 0)
    const wrapper = await mountSidebar()

    const divider = wrapper.get('[data-test="nav-divider"]')
    expect(divider.classes()).not.toContain('hidden')
    expect(divider.classes().some((name) => name.startsWith('md:'))).toBe(false)

    const title = wrapper.get('[data-test="nav-group-title"]')
    expect(title.classes()).toEqual(expect.arrayContaining(['hidden', 'md:block']))
    const label = wrapper.get('nav a span span')
    expect(label.classes()).toEqual(expect.arrayContaining(['hidden', 'md:inline']))

    // The group keeps its name for assistive technology when the title is hidden.
    expect(wrapper.get('[data-test="nav-group-manage"]').attributes('aria-label')).toBe('Manage')
  })
})
