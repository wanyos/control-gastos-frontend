import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { Router } from 'vue-router'

import { navEntries, routes } from '@/router'

import AppShell from '../AppShell.vue'

const mountShell = async (path: string) => {
  const router: Router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()

  const wrapper = mount(AppShell, { global: { plugins: [router, createPinia()] } })
  await wrapper.vm.$nextTick()

  return { router, wrapper }
}

const linkTexts = (wrapper: Awaited<ReturnType<typeof mountShell>>['wrapper']) =>
  wrapper.findAll('nav a').map((link) => link.text())

describe('AppShell', () => {
  // /net-worth renders the real view and the topbar asks for the pending Drive files,
  // both on mount: the HTTP boundary is held pending so the shell is tested without a backend.
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise<Response>(() => {}))
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mounts a sidebar listing every navigation entry and a topbar', async () => {
    const { wrapper } = await mountShell('/net-worth')

    expect(wrapper.find('aside').exists()).toBe(true)
    expect(wrapper.find('header').exists()).toBe(true)
    expect(linkTexts(wrapper)).toEqual(navEntries.map((entry) => entry.label))
  })

  it('renders an icon next to every sidebar entry', async () => {
    const { wrapper } = await mountShell('/net-worth')

    const icons = wrapper.findAll('nav a svg')
    expect(icons).toHaveLength(navEntries.length)
  })

  it('shows the current route label in the topbar', async () => {
    const { wrapper } = await mountShell('/investments')

    expect(wrapper.get('[data-test="topbar-title"]').text()).toBe('Investments')
  })

  // /investments since feature 25; since feature 40 it shows what each investment gains
  // (before, feature 39's Deposits card): its request is held pending, so it says it is loading.
  it('renders the routed view inside the shell', async () => {
    const { wrapper } = await mountShell('/investments')

    const view = wrapper.get('[data-test="investments-view"]')
    expect(view.find('[data-test="gains-loading"]').exists()).toBe(true)
    expect(wrapper.get('main').element.contains(view.element)).toBe(true)
  })

  it('marks exactly the active entry, and it is the one for the current route', async () => {
    const { wrapper } = await mountShell('/movements')

    const active = wrapper.findAll('nav a[aria-current="page"]')
    expect(active).toHaveLength(1)
    expect(active[0]?.text()).toBe('Movements')
  })

  it('moves the active mark and the title when the route changes', async () => {
    const { router, wrapper } = await mountShell('/net-worth')

    expect(wrapper.get('nav a[aria-current="page"]').text()).toBe('Net Worth')

    await router.push('/investments')
    await wrapper.vm.$nextTick()

    expect(wrapper.get('nav a[aria-current="page"]').text()).toBe('Investments')
    expect(wrapper.get('[data-test="topbar-title"]').text()).toBe('Investments')
    expect(wrapper.find('[data-test="investments-view"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="net-worth-loading"]').exists()).toBe(false)
  })

  it('lands on the net worth home from a route outside the navigation (2026-10-16)', async () => {
    const { wrapper, router } = await mountShell('/nope')

    expect(router.currentRoute.value.name).toBe('net-worth')
    expect(wrapper.get('[data-test="topbar-title"]').text()).toBe('Net Worth')
    expect(wrapper.findAll('nav a[aria-current="page"]')).toHaveLength(1)
  })

  it.each(['/net-worth', '/overview', '/nope'])(
    'shows the Import button inside the topbar on %s (feature 13, R1)',
    async (path) => {
      const { wrapper } = await mountShell(path)

      const button = wrapper.get('header [data-test="import-button"]')
      expect(button.text()).toBe('Import')
      expect(wrapper.findAll('nav a').map((link) => link.text())).not.toContain('Import')
    },
  )

  // Feature 42: the small button of the last imports, right after Import, asking nothing
  // until it is pressed. On a screen that does not read them itself: since feature 46 Net
  // Worth asks GET /api/last-imports for the date of each account.
  it('puts the last imports button right after the Import button in the topbar', async () => {
    const { wrapper } = await mountShell('/investments')

    const actions = wrapper.get('header [data-test="import-button"]').element.closest('header')!
    const buttons = [...actions.querySelectorAll('button')]
    const importIndex = buttons.findIndex((b) => b.dataset.test === 'import-button')
    expect(importIndex).toBeGreaterThanOrEqual(0)
    const next = buttons[importIndex + 1]
    expect(next?.dataset.test).toBe('last-imports-button')
    expect(next?.getAttribute('aria-label')).toBe('Last imports')
    expect(next?.getAttribute('aria-expanded')).toBe('false')
    // Only one, and not in the menu.
    expect(wrapper.findAll('[data-test="last-imports-button"]')).toHaveLength(1)
    expect(wrapper.findAll('nav a').map((link) => link.text())).not.toContain('Last imports')
    const asked = vi
      .mocked(globalThis.fetch)
      .mock.calls.map(([input]) => new URL(String(input)).pathname)
    expect(asked).not.toContain('/api/last-imports')
  })

  it('lists a Review entry that goes to /review (feature 15, R1)', async () => {
    const { wrapper } = await mountShell('/net-worth')

    const review = wrapper.findAll('nav a').find((link) => link.text() === 'Review')
    expect(review?.attributes('href')).toBe('/review')
  })

  it('shows an English wordmark, not the design system Spanish one', async () => {
    const { wrapper } = await mountShell('/net-worth')

    const wordmark = wrapper.get('[data-test="wordmark"]').text()
    expect(wordmark).toContain('accounts')
    expect(wordmark).not.toContain('cuentas')
  })

  // Feature 35: the number of doubtful movements of own money, next to `Transfers` only.
  it('puts the doubtful count next to Transfers and nowhere else', async () => {
    vi.restoreAllMocks()
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = new URL(String(input))
      if (url.pathname === '/api/movements' && url.searchParams.get('ownership') === 'doubtful') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              movements: [],
              pagination: { page: 1, pageSize: 1, total: 3, totalPages: 3 },
              totals: { income: '0.00', expense: '0.00', net: '0.00' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
      }
      // Everything else stays pending, as in the other tests of the shell.
      return new Promise<Response>(() => {})
    })
    const { wrapper } = await mountShell('/net-worth')
    await flushPromises()

    const badges = wrapper.findAll('[data-test="transfers-doubtful-count"]')
    expect(badges).toHaveLength(1)
    expect(badges[0]?.text()).toBe('3')
    const transfers = wrapper
      .findAll('nav a')
      .find((link) => link.attributes('href') === '/transfers')
    expect(transfers?.element.contains(badges[0]!.element)).toBe(true)
    // Same place and same breakpoints as the number of Review.
    expect(badges[0]?.classes()).toEqual(expect.arrayContaining(['hidden', 'md:inline-flex']))
    // The order, labels and icons of the entries do not change.
    expect(wrapper.findAll('nav a').map((link) => link.attributes('aria-label'))).toEqual(
      navEntries.map((entry) => entry.label),
    )
    expect(wrapper.findAll('nav a svg')).toHaveLength(navEntries.length)
  })
})
