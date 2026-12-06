import { describe, it, expect } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ChartBar, ChartLine, CircleAlert, Landmark, LayoutDashboard, Link2 } from '@lucide/vue'

import ExpensesByCategoryView from '@/features/expenses-by-category/views/ExpensesByCategoryView.vue'
import InvestmentsView from '@/features/investments/views/InvestmentsView.vue'
import NeedsAttentionView from '@/features/needs-attention/views/NeedsAttentionView.vue'
import OverviewView from '@/features/overview/views/OverviewView.vue'
import OwnAccountsView from '@/features/own-accounts/views/OwnAccountsView.vue'
import StatementView from '@/features/statement/views/StatementView.vue'
import TransfersView from '@/features/transfers/views/TransfersView.vue'

import { HOME_ROUTE_NAME, REVIEW_ROUTE_NAME, navEntries, routes } from '../index'

/** The Spanish labels the design system's Shell.jsx ships; none may survive the port. */
const DESIGN_SYSTEM_LABELS = [
  'Resumen',
  'Cuentas',
  'Movimientos',
  'Presupuestos',
  'Inversiones',
  'Metas de ahorro',
]

const newRouter = () => createRouter({ history: createMemoryHistory(), routes })

describe('router', () => {
  // The list grew with /rules in feature 17 (right below Review) and with /transfers in
  // feature 24 (right below Rules), with /monthly-cost in feature 32 (right below Overview),
  // and with /own-accounts in feature 36 (right below Transfers). Feature 37 put
  // /expenses-by-category in the place of /monthly-cost, which it removed. Feature 43 added
  // /needs-attention, the first of the Manage group.
  it('declares the ten navigable routes with English paths', () => {
    const paths = routes.filter((route) => route.name).map((route) => route.path)

    // Sidebar order since feature 41: the five data screens, then the Manage group.
    expect(paths).toEqual([
      '/net-worth',
      '/overview',
      '/expenses-by-category',
      '/movements',
      '/investments',
      '/needs-attention',
      '/review',
      '/transfers',
      '/own-accounts',
      '/rules',
    ])
  })

  it('sends the root path to the net worth home', async () => {
    const router = newRouter()

    await router.push('/')
    await router.isReady()

    expect(router.currentRoute.value.name).toBe(HOME_ROUTE_NAME)
    expect(router.currentRoute.value.path).toBe('/net-worth')
  })

  it.each([
    '/net-worth',
    '/review',
    '/rules',
    '/transfers',
    '/own-accounts',
    '/overview',
    '/expenses-by-category',
    '/movements',
    '/investments',
    '/needs-attention',
  ])('resolves %s to a component', (path) => {
    const matched = newRouter().resolve(path).matched

    expect(matched).toHaveLength(1)
    expect(matched[0]?.components?.default).toBeTruthy()
  })

  it('mounts the transfers screen on /transfers, with the Link2 icon (feature 24)', () => {
    expect(newRouter().resolve('/transfers').matched[0]?.components?.default).toBe(TransfersView)
    expect(navEntries.find((entry) => entry.name === 'transfers')?.icon).toBe(Link2)
  })

  // Feature 25 retired the placeholder of /overview. Same entry, same icon, same place;
  // the home is still the net worth.
  it('mounts the month at a glance on /overview (feature 25)', () => {
    const overview = newRouter().resolve('/overview').matched[0]?.components?.default

    expect(overview).toBe(OverviewView)
    expect(navEntries.find((entry) => entry.name === 'overview')).toMatchObject({
      label: 'Overview',
      icon: LayoutDashboard,
    })
    expect(HOME_ROUTE_NAME).toBe('net-worth')
  })

  it('lists Expenses by category in the menu right below Overview', () => {
    expect(newRouter().resolve('/expenses-by-category').matched[0]?.components?.default).toBe(
      ExpensesByCategoryView,
    )
    const names = navEntries.map((entry) => entry.name)
    expect(names.indexOf('expenses-by-category')).toBe(names.indexOf('overview') + 1)
    expect(navEntries.find((entry) => entry.name === 'expenses-by-category')).toEqual({
      name: 'expenses-by-category',
      label: 'Expenses by category',
      icon: ChartBar,
      inManageGroup: false,
    })
  })

  // Feature 37 removed the screen of feature 32: no entry, no route, and its old address
  // is treated like any unknown one.
  it('no longer lists Monthly cost and sends its old address to the net worth home', async () => {
    expect(navEntries.some((entry) => entry.label === 'Monthly cost')).toBe(false)
    expect(navEntries.some((entry) => entry.name === 'monthly-cost')).toBe(false)
    expect(routes.some((route) => route.name === 'monthly-cost')).toBe(false)

    const router = newRouter()
    await router.push('/monthly-cost')
    await router.isReady()
    expect(router.currentRoute.value.name).toBe(HOME_ROUTE_NAME)
    expect(router.currentRoute.value.path).toBe('/net-worth')
  })

  // Right below Transfers since feature 36; both in the Manage group since feature 41.
  it('lists My accounts in the menu right below Transfers', () => {
    expect(newRouter().resolve('/own-accounts').matched[0]?.components?.default).toBe(
      OwnAccountsView,
    )
    const names = navEntries.map((entry) => entry.name)
    expect(names.indexOf('own-accounts')).toBe(names.indexOf('transfers') + 1)
    expect(navEntries.find((entry) => entry.name === 'own-accounts')).toEqual({
      name: 'own-accounts',
      label: 'My accounts',
      icon: Landmark,
      inManageGroup: true,
    })
  })

  // Feature 43: everything still pending to look at, first in Manage, right above Review.
  it('mounts Needs attention on /needs-attention, first in the Manage group', () => {
    expect(newRouter().resolve('/needs-attention').matched[0]?.components?.default).toBe(
      NeedsAttentionView,
    )
    const manage = navEntries.filter((entry) => entry.inManageGroup)
    expect(manage[0]).toEqual({
      name: 'needs-attention',
      label: 'Needs attention',
      icon: CircleAlert,
      inManageGroup: true,
    })
    expect(manage[1]?.name).toBe(REVIEW_ROUTE_NAME)
  })

  it('no longer resolves /import: importing lives in the topbar (feature 13)', async () => {
    const router = newRouter()
    await router.push('/import')
    await router.isReady()
    expect(router.currentRoute.value.name).toBe(HOME_ROUTE_NAME)
    expect(routes.some((route) => route.name === 'import')).toBe(false)
  })

  // Feature 19 retired the placeholder: /movements is the statement, and it is still
  // not the review queue (the two screens never became one).
  it('mounts the statement on /movements, and it is not the review queue', () => {
    const review = newRouter().resolve('/review').matched[0]?.components?.default
    const movements = newRouter().resolve('/movements').matched[0]?.components?.default

    expect(review).toBeTruthy()
    expect(movements).toBe(StatementView)
    expect(movements).not.toBe(review)
  })

  // Feature 39 put the Deposits card of feature 38 on /investments, the last route that
  // still showed the shared placeholder. Same entry and icon; since feature 41 it is the
  // last of the data screens, right above the Manage group.
  it('mounts the investments screen on /investments (feature 39)', () => {
    expect(newRouter().resolve('/investments').matched[0]?.components?.default).toBe(
      InvestmentsView,
    )
    expect(navEntries.filter((entry) => !entry.inManageGroup).at(-1)).toEqual({
      name: 'investments',
      label: 'Investments',
      icon: ChartLine,
      inManageGroup: false,
    })
  })

  it('sends an unknown path to the net worth home instead of a blank screen (2026-10-16)', async () => {
    const router = newRouter()
    await router.push('/nope/at/all')
    await router.isReady()
    expect(router.currentRoute.value.name).toBe(HOME_ROUTE_NAME)
  })

  it('exposes one navigation entry per navigable route, in sidebar order', () => {
    expect(navEntries.map((entry) => entry.name)).toEqual([
      HOME_ROUTE_NAME,
      'overview',
      'expenses-by-category',
      'movements',
      'investments',
      'needs-attention',
      REVIEW_ROUTE_NAME,
      'transfers',
      'own-accounts',
      'rules',
    ])
    expect(navEntries.map((entry) => entry.label)).toEqual([
      'Net Worth',
      'Overview',
      'Expenses by category',
      'Movements',
      'Investments',
      'Needs attention',
      'Review',
      'Transfers',
      'My accounts',
      'Rules',
    ])
    // Feature 41: the Manage group goes last (five entries since feature 43), the first five above it.
    expect(navEntries.map((entry) => entry.inManageGroup)).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
      true,
      true,
      true,
      true,
    ])
    for (const entry of navEntries) {
      expect(entry.icon, `${entry.name} has no icon`).toBeTruthy()
    }
  })

  it('leaves no Spanish label or path behind from the design system', () => {
    const surface = [
      ...navEntries.map((entry) => entry.label),
      ...routes.map((route) => route.path),
      ...routes.map((route) => String(route.name ?? '')),
    ].join(' ')

    for (const label of DESIGN_SYSTEM_LABELS) {
      expect(surface).not.toContain(label)
    }
  })
})
