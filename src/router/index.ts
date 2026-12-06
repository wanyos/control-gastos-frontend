import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import {
  ArrowLeftRight,
  ChartBar,
  ChartLine,
  CircleAlert,
  Landmark,
  LayoutDashboard,
  Link2,
  ListChecks,
  Wallet,
  WandSparkles,
} from '@lucide/vue'
import type { LucideIcon } from '@lucide/vue'

import NetWorthView from '@/features/net-worth/views/NetWorthView.vue'
import RulesView from '@/features/category-rules/views/RulesView.vue'
import ExpensesByCategoryView from '@/features/expenses-by-category/views/ExpensesByCategoryView.vue'
import InvestmentsView from '@/features/investments/views/InvestmentsView.vue'
import NeedsAttentionView from '@/features/needs-attention/views/NeedsAttentionView.vue'
import OverviewView from '@/features/overview/views/OverviewView.vue'
import OwnAccountsView from '@/features/own-accounts/views/OwnAccountsView.vue'
import ReviewView from '@/features/review/views/ReviewView.vue'
import StatementView from '@/features/statement/views/StatementView.vue'
import TransfersView from '@/features/transfers/views/TransfersView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /** Sidebar label and topbar title. Only navigable routes carry it. */
    label?: string
    /** Sidebar icon, imported one by one so the icon set stays tree-shaken. */
    icon?: LucideIcon
    /** Listed in the lower sidebar group, under `Manage` (feature 41). */
    inManageGroup?: boolean
  }
}

export const HOME_ROUTE_NAME = 'net-worth'

/** The sidebar needs it to know which entry carries the pending count (feature 15). */
export const REVIEW_ROUTE_NAME = 'review'

/**
 * Routes double as the navigation model: `meta.label` and `meta.icon` are the
 * single source of truth for the sidebar entries and the topbar title, so a
 * route and its navigation entry can never drift apart.
 *
 * Array order is sidebar order. Since feature 41 the sidebar shows two groups: first the
 * screens to look at the data, then, under `Manage`, the ones marked `inManageGroup`
 * (Needs attention, Review, Transfers, My accounts, Rules), so those five go last. Every route has its own view since feature 39, which
 * put the Deposits card on `/investments` (the last one that showed the shared
 * placeholder, now removed). `/movements` is the statement since feature 19 — the whole
 * history month by month, a different screen from `/review`, which is the queue of what is still pending. `/overview` is the
 * month at a glance since feature 25; the home is still the net worth.
 * `/expenses-by-category` (feature 37), right below `/overview`, is what the spending of a month or
 * a year went on; it took the place of `/monthly-cost` (feature 32), which feature 37
 * removed: that old address is now treated like any unknown one and goes home.
 * `/own-accounts` (feature 36), right below `Transfers`, is the table of your own accounts.
 * `/needs-attention` (feature 43), the first of the Manage group, is everything still
 * pending to look at; it has no number next to it in the sidebar.
 */
export const routes: RouteRecordRaw[] = [
  { path: '/', redirect: { name: HOME_ROUTE_NAME } },
  {
    path: '/net-worth',
    name: HOME_ROUTE_NAME,
    component: NetWorthView,
    meta: { label: 'Net Worth', icon: Wallet },
  },
  {
    path: '/overview',
    name: 'overview',
    component: OverviewView,
    meta: { label: 'Overview', icon: LayoutDashboard },
  },
  {
    path: '/expenses-by-category',
    name: 'expenses-by-category',
    component: ExpensesByCategoryView,
    meta: { label: 'Expenses by category', icon: ChartBar },
  },
  {
    path: '/movements',
    name: 'movements',
    component: StatementView,
    meta: { label: 'Movements', icon: ArrowLeftRight },
  },
  {
    path: '/investments',
    name: 'investments',
    component: InvestmentsView,
    meta: { label: 'Investments', icon: ChartLine },
  },
  {
    path: '/needs-attention',
    name: 'needs-attention',
    component: NeedsAttentionView,
    meta: { label: 'Needs attention', icon: CircleAlert, inManageGroup: true },
  },
  {
    path: '/review',
    name: REVIEW_ROUTE_NAME,
    component: ReviewView,
    meta: { label: 'Review', icon: ListChecks, inManageGroup: true },
  },
  {
    path: '/transfers',
    name: 'transfers',
    component: TransfersView,
    meta: { label: 'Transfers', icon: Link2, inManageGroup: true },
  },
  {
    path: '/own-accounts',
    name: 'own-accounts',
    component: OwnAccountsView,
    meta: { label: 'My accounts', icon: Landmark, inManageGroup: true },
  },
  {
    path: '/rules',
    name: 'rules',
    component: RulesView,
    meta: { label: 'Rules', icon: WandSparkles, inManageGroup: true },
  },
  // A mistyped address used to leave the main area blank (2026-10-16): it goes home.
  { path: '/:pathMatch(.*)*', redirect: { name: HOME_ROUTE_NAME } },
]

export interface NavEntry {
  name: string
  label: string
  icon: LucideIcon
  inManageGroup: boolean
}

/** What the sidebar lists: every named route that declares a label and an icon. */
export const navEntries: NavEntry[] = routes.flatMap((route) =>
  route.name && route.meta?.label && route.meta.icon
    ? [
        {
          name: String(route.name),
          label: route.meta.label,
          icon: route.meta.icon,
          inManageGroup: route.meta.inManageGroup === true,
        },
      ]
    : [],
)

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
