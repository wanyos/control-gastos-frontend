import { describe, it, expect, afterEach, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'

import { formatDate } from '@/shared/money'

import NeedsAttentionView from '../views/NeedsAttentionView.vue'
import {
  GAP,
  MISMATCH_ROUTE,
  READ_ROUTE,
  SERVER_ERROR_BODY,
  UNCERTAIN_PURCHASE,
  UNREAD_LINE_ROUTE,
  UNREAD_LINES,
  emptyNeedsAttention,
  held,
  json,
  mockNeedsAttention,
  needsAttention,
  networkDown,
  rawNeedsAttention,
  reviewedMismatch,
  reviewedUnreadLine,
} from './fixtures'
import type { Reply } from './fixtures'

// The screen mounted with a real router and a real store; only the HTTP boundary is
// simulated, and anything not routed is rejected, so no request reaches a real backend.

// es-ES puts a no-break space (U+00A0) before `€`: generated, never typed.
const NBSP = String.fromCharCode(0xa0)
const eur = (figure: string): string => `${figure}${NBSP}€`

const CANNOT_RESOLVE = "Can't be resolved from the app yet."

async function mountView(routes: Record<string, Reply[]> = {}) {
  const api = mockNeedsAttention({ [READ_ROUTE]: [json(needsAttention())], ...routes })
  const stub = { render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/needs-attention', name: 'needs-attention', component: NeedsAttentionView },
      { path: '/transfers', name: 'transfers', component: stub },
      { path: '/movements', name: 'movements', component: stub },
    ],
  })
  await router.push('/needs-attention')
  await router.isReady()
  const wrapper = mount(NeedsAttentionView, { global: { plugins: [router, createPinia()] } })
  await flushPromises()
  return { api, router, wrapper }
}

type View = Awaited<ReturnType<typeof mountView>>['wrapper']

const groupKinds = (wrapper: View) =>
  wrapper
    .findAll('[data-test="needs-attention-group"]')
    .map((group) => group.attributes('data-kind'))
const group = (wrapper: View, kind: string) =>
  wrapper.get(`[data-test="needs-attention-group"][data-kind="${kind}"]`)
const items = (wrapper: View, kind: string) =>
  wrapper.findAll(`[data-test="needs-attention-item"][data-kind="${kind}"]`)
const item = (wrapper: View, key: string) =>
  wrapper.get(`[data-test="needs-attention-item"][data-key="${key}"]`)
const textOf = (element: ReturnType<View['get']>, name: string): string =>
  element.get(`[data-test="${name}"]`).text()

describe('NeedsAttentionView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows the total and one group per type with something, in a fixed order', async () => {
    const { wrapper } = await mountView()

    expect(wrapper.get('h1').text()).toBe('Needs attention')
    expect(wrapper.get('[data-test="needs-attention-total"]').text()).toBe('9 things to look at')
    expect(groupKinds(wrapper)).toEqual([
      'ownershipDoubtful',
      'ambiguousTransfers',
      'balanceMismatches',
      'unparsedRows',
      'doubtfulDeposits',
      'uncertainPurchases',
      'gaps',
    ])
    const titles = wrapper.findAll('[data-test="group-title"]').map((title) => title.text())
    expect(titles).toEqual([
      'Doubtful: between your accounts?',
      'Transfers to match',
      'Balance mismatches',
      'Unread lines',
      'Doubtful deposit movements',
      'Uncertain MyInvestor purchases',
      'Missing data',
    ])
    const counts = wrapper.findAll('[data-test="group-count"]').map((count) => count.text())
    expect(counts).toEqual(['1', '1', '2', '2', '1', '1', '1'])
    // On the screen nothing is cut.
    expect(wrapper.find('[data-test="group-more"]').exists()).toBe(false)
  })

  it('shows no group for a type with nothing, and says the total in singular', async () => {
    const { wrapper } = await mountView({
      [READ_ROUTE]: [json(rawNeedsAttention({ gaps: [GAP] }))],
    })

    expect(wrapper.get('[data-test="needs-attention-total"]').text()).toBe('1 thing to look at')
    expect(groupKinds(wrapper)).toEqual(['gaps'])
  })

  it('shows Loading… and no group until the answer arrives', async () => {
    const slow = held(needsAttention())
    const { wrapper } = await mountView({ [READ_ROUTE]: [slow.reply] })

    expect(wrapper.get('[data-test="needs-attention-loading"]').text()).toBe('Loading…')
    expect(wrapper.find('[data-test="needs-attention-group"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="needs-attention-total"]').exists()).toBe(false)

    slow.release()
    await flushPromises()
    expect(wrapper.find('[data-test="needs-attention-loading"]').exists()).toBe(false)
    expect(groupKinds(wrapper)).toHaveLength(7)
  })

  it('paints what each movement is: when, where, what, why and how much', async () => {
    const { wrapper } = await mountView()

    const own = item(wrapper, 'ownershipDoubtful:5214')
    expect(textOf(own, 'item-where')).toBe(`${formatDate('2026-11-18')} · Bankinter ···0236`)
    expect(textOf(own, 'item-description')).toBe('TRANSF A CARTERA INVENTADA')
    expect(own.get('[data-test="item-description"]').attributes('lang')).toBe('es')
    expect(textOf(own, 'item-note')).toBe(
      'Doubtful · names Trade Republic · counts until you answer in Transfers',
    )
    expect(textOf(own, 'item-amount')).toBe(eur('-263,40'))

    const deposit = item(wrapper, 'doubtfulDeposits:5093')
    expect(textOf(deposit, 'item-where')).toBe(`${formatDate('2026-10-03')} · MyInvestor ···4417`)
    expect(textOf(deposit, 'item-note')).toBe(
      'Doubtful deposit maturity · no deposit amount found for it · not counted for now',
    )
    expect(textOf(deposit, 'item-amount')).toBe(eur('3.012,47'))

    const purchase = item(wrapper, 'uncertainPurchases:5207')
    expect(textOf(purchase, 'item-description')).toBe('FONDO INVENTADO GLOBAL INDX')
    expect(textOf(purchase, 'item-amount')).toBe(eur('-118,65'))
    expect(purchase.find('[data-test="item-note"]').exists()).toBe(false)
  })

  it('paints what a group to match, a mismatch, an unread line and a stretch are', async () => {
    const { wrapper } = await mountView()

    const [match] = items(wrapper, 'ambiguousTransfers')
    expect(match?.get('[data-test="item-amount"]').text()).toBe(eur('487,30'))
    expect(match?.findAll('[data-test="item-leg"]').map((leg) => leg.text())).toEqual([
      `${formatDate('2026-09-02')} · Bankinter ···0236 · Out · TRANSFERENCIA INVENTADA`,
      `${formatDate('2026-09-03')} · Openbank ···1893 · In · TRANSFERENCIA RECIBIDA INVENTADA`,
    ])

    const mismatch = item(wrapper, 'balanceMismatches:7')
    expect(textOf(mismatch, 'item-where')).toBe(`Bankinter ···0236 · ${formatDate('2026-11-04')}`)
    expect(textOf(mismatch, 'item-check')).toBe('Line-by-line check')
    expect(textOf(mismatch, 'item-difference')).toBe(`Difference ${eur('-12,35')}`)
    expect(textOf(mismatch, 'item-file')).toBe('Bankinter · 2026 · movs-inventado.xlsx')
    expect(textOf(item(wrapper, 'balanceMismatches:5'), 'item-check')).toBe(
      'Statement balance check',
    )

    const line = item(wrapper, 'unparsedRows:3')
    expect(textOf(line, 'item-file')).toBe('Openbank · 2026 · extracto-inventado.xls')
    expect(textOf(line, 'item-line')).toBe('Line 42')
    expect(textOf(line, 'item-reason')).toBe('importe no interpretable')
    expect(line.get('[data-test="item-reason"]').attributes('lang')).toBe('es')

    const [gap] = items(wrapper, 'gaps')
    expect(gap?.get('[data-test="item-name"]').text()).toBe('MyInvestor · Fondo inventado')
    const range = gap?.get('[data-test="item-range"]')
    expect(range?.text()).toBe('Missing 1 Feb 2026 – 31 Mar 2026')
    expect(range?.classes()).toContain('text-warning')
  })

  it('links doubtful movements between your accounts and transfers to match to Transfers', async () => {
    const { router, wrapper } = await mountView()

    const own = item(wrapper, 'ownershipDoubtful:5214').get('[data-test="item-open-transfers"]')
    const [match] = items(wrapper, 'ambiguousTransfers')
    const matchLink = match?.get('[data-test="item-open-transfers"]')

    expect(own.text()).toBe('Open Transfers')
    expect(own.attributes('href')).toBe('/transfers')
    expect(matchLink?.text()).toBe('Open Transfers')
    expect(matchLink?.attributes('href')).toBe('/transfers')
    // Two links in the whole screen: one per element of those two types.
    expect(wrapper.findAll('[data-test="item-open-transfers"]')).toHaveLength(2)

    await own.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/transfers')
  })

  it('says uncertain purchases, doubtful deposits and missing data cannot be resolved from the app yet, with no button', async () => {
    const { wrapper } = await mountView()

    for (const kind of ['uncertainPurchases', 'doubtfulDeposits', 'gaps']) {
      const all = items(wrapper, kind)
      expect(all.length).toBeGreaterThan(0)
      for (const one of all) {
        expect(one.get('[data-test="item-cannot-resolve"]').text()).toBe(CANNOT_RESOLVE)
        expect(one.find('button').exists()).toBe(false)
      }
    }
    // Purchases and stretches lead nowhere: no link either.
    expect(items(wrapper, 'uncertainPurchases')[0]?.find('a').exists()).toBe(false)
    expect(items(wrapper, 'gaps')[0]?.find('a').exists()).toBe(false)
    // The sentence is only theirs.
    expect(wrapper.findAll('[data-test="item-cannot-resolve"]')).toHaveLength(3)
  })

  it('links a doubtful deposit movement to Movements in its month', async () => {
    const { router, wrapper } = await mountView()

    const link = item(wrapper, 'doubtfulDeposits:5093').get('[data-test="item-see-in-movements"]')
    expect(link.text()).toBe('See it in Movements')
    expect(link.attributes('href')).toBe('/movements?month=2026-10')

    await link.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/movements')
    expect(router.currentRoute.value.query).toEqual({ month: '2026-10' })
  })

  it('marks a mismatch and an unread line as reviewed and takes them off the screen', async () => {
    const { api, wrapper } = await mountView({
      [MISMATCH_ROUTE]: [json(reviewedMismatch(7))],
      [UNREAD_LINE_ROUTE]: [json(reviewedUnreadLine(3))],
    })

    const buttons = wrapper.findAll('[data-test="item-mark-reviewed"]')
    expect(buttons.map((button) => button.text())).toEqual(Array(4).fill('Mark as reviewed'))

    await item(wrapper, 'balanceMismatches:7')
      .get('[data-test="item-mark-reviewed"]')
      .trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-key="balanceMismatches:7"]').exists()).toBe(false)
    expect(textOf(group(wrapper, 'balanceMismatches'), 'group-count')).toBe('1')
    expect(wrapper.get('[data-test="needs-attention-total"]').text()).toBe('8 things to look at')

    await item(wrapper, 'unparsedRows:3').get('[data-test="item-mark-reviewed"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-key="unparsedRows:3"]').exists()).toBe(false)
    expect(textOf(group(wrapper, 'unparsedRows'), 'group-count')).toBe('1')
    expect(wrapper.get('[data-test="needs-attention-total"]').text()).toBe('7 things to look at')

    expect(api.writes().map((call) => [call.path, call.body])).toEqual([
      ['/api/import/warnings/balance-mismatches/7', { status: 'reviewed' }],
      ['/api/import/warnings/unparsed-rows/3', { status: 'reviewed' }],
    ])
    expect(api.reads()).toHaveLength(1)
  })

  it('takes the group off when its last element is marked', async () => {
    const { wrapper } = await mountView({
      [READ_ROUTE]: [json(rawNeedsAttention({ unparsedRows: [...UNREAD_LINES] }))],
      [UNREAD_LINE_ROUTE]: [json(reviewedUnreadLine(3)), json(reviewedUnreadLine(2))],
    })
    expect(groupKinds(wrapper)).toEqual(['unparsedRows'])

    for (const key of ['unparsedRows:3', 'unparsedRows:2']) {
      await item(wrapper, key).get('[data-test="item-mark-reviewed"]').trigger('click')
      await flushPromises()
    }

    expect(groupKinds(wrapper)).toEqual([])
    expect(wrapper.get('[data-test="needs-attention-total"]').text()).toBe(
      'Nothing needs your attention.',
    )
  })

  it("says Couldn't mark it as reviewed. under the element and lets it be pressed again", async () => {
    const slow = held(reviewedMismatch(7))
    const { wrapper } = await mountView({
      [MISMATCH_ROUTE]: [json(SERVER_ERROR_BODY, 500), slow.reply],
    })

    const mismatch = () => item(wrapper, 'balanceMismatches:7')
    await mismatch().get('[data-test="item-mark-reviewed"]').trigger('click')
    await flushPromises()

    expect(textOf(mismatch(), 'item-mark-failed')).toBe("Couldn't mark it as reviewed.")
    expect(mismatch().get('[data-test="item-mark-failed"]').classes()).toContain('text-negative')
    expect(mismatch().get('button').attributes('disabled')).toBeUndefined()
    expect(wrapper.get('[data-test="needs-attention-total"]').text()).toBe('9 things to look at')
    // Only that element says it.
    expect(wrapper.findAll('[data-test="item-mark-failed"]')).toHaveLength(1)

    // Pressed again: the button turns and cannot be pressed while the PATCH is in flight.
    await mismatch().get('[data-test="item-mark-reviewed"]').trigger('click')
    await flushPromises()
    expect(mismatch().get('button').attributes('disabled')).toBeDefined()
    expect(mismatch().get('button').attributes('aria-busy')).toBe('true')
    expect(mismatch().find('[data-test="item-mark-failed"]').exists()).toBe(false)

    slow.release()
    await flushPromises()
    expect(wrapper.find('[data-key="balanceMismatches:7"]').exists()).toBe(false)
  })

  it('says nothing needs your attention when the total is 0', async () => {
    const { wrapper } = await mountView({ [READ_ROUTE]: [json(emptyNeedsAttention())] })

    expect(wrapper.get('[data-test="needs-attention-total"]').text()).toBe(
      'Nothing needs your attention.',
    )
    expect(wrapper.find('[data-test="needs-attention-group"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="needs-attention-failed"]').exists()).toBe(false)
  })

  it('says it could not load what needs your attention and offers Try again', async () => {
    const { api, wrapper } = await mountView({
      [READ_ROUTE]: [networkDown, json(SERVER_ERROR_BODY, 500), json(needsAttention())],
    })

    const failed = () => wrapper.get('[data-test="needs-attention-failed"]')
    expect(textOf(failed(), 'needs-attention-error')).toBe(
      "Couldn't load what needs your attention.",
    )
    expect(failed().get('[data-test="needs-attention-retry"]').text()).toBe('Try again')
    expect(wrapper.find('[data-test="needs-attention-group"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="needs-attention-total"]').exists()).toBe(false)
    // The backend's own message never shows.
    expect(wrapper.text()).not.toContain(SERVER_ERROR_BODY.message)

    // Each press asks once more.
    await failed().get('[data-test="needs-attention-retry"]').trigger('click')
    await flushPromises()
    expect(api.reads()).toHaveLength(2)
    expect(wrapper.text()).not.toContain(SERVER_ERROR_BODY.message)
    await failed().get('[data-test="needs-attention-retry"]').trigger('click')
    await flushPromises()
    expect(api.reads()).toHaveLength(3)
    expect(wrapper.find('[data-test="needs-attention-failed"]').exists()).toBe(false)
    expect(groupKinds(wrapper)).toHaveLength(7)
  })

  it('says it could not load when the answer does not match the contract', async () => {
    const { wrapper } = await mountView({
      [READ_ROUTE]: [
        json({ ...rawNeedsAttention({ uncertainPurchases: [UNCERTAIN_PURCHASE] }), total: 2 }),
      ],
    })

    expect(wrapper.get('[data-test="needs-attention-error"]').text()).toBe(
      "Couldn't load what needs your attention.",
    )
    expect(wrapper.find('[data-test="needs-attention-group"]').exists()).toBe(false)
  })

  it('asks only once on opening and never marks anything without a click', async () => {
    const { api, wrapper } = await mountView({
      [MISMATCH_ROUTE]: [json(reviewedMismatch(7))],
      [UNREAD_LINE_ROUTE]: [json(reviewedUnreadLine(3))],
    })
    await flushPromises()

    expect(api.calls).toEqual([
      expect.objectContaining({ method: 'GET', path: '/api/needs-attention' }),
    ])
    expect(api.writes()).toEqual([])
    expect(wrapper.findAll('[data-test="needs-attention-item"]')).toHaveLength(9)

    // Following a link marks nothing either.
    await item(wrapper, 'ownershipDoubtful:5214')
      .get('[data-test="item-open-transfers"]')
      .trigger('click')
    await flushPromises()
    expect(api.writes()).toEqual([])
  })
})
