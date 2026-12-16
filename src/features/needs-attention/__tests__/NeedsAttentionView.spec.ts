import { describe, it, expect, afterEach, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'

import { formatDate } from '@/shared/money'

import NeedsAttentionView from '../views/NeedsAttentionView.vue'
import {
  AMBIGUOUS_GROUP,
  DEPOSIT_LOOKED_AT,
  DOUBTFUL_DEPOSIT,
  DOUBTFUL_OWN,
  GAP,
  GAP_LOOKED_AT,
  MARK_ROUTE,
  MISMATCHES,
  MISMATCH_ROUTE,
  PURCHASE_LOOKED_AT,
  READ_ROUTE,
  REMOVE_MARK_ROUTE,
  SERVER_ERROR_BODY,
  UNCERTAIN_PURCHASE,
  UNREAD_LINE_ROUTE,
  UNREAD_LINES,
  conflictBody,
  emptyNeedsAttention,
  held,
  json,
  lookedAt,
  mockNeedsAttention,
  needsAttention,
  networkDown,
  noContent,
  rawNeedsAttention,
  reviewedMismatch,
  reviewedUnreadLine,
  savedMark,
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

  it('says uncertain purchases, doubtful deposits and missing data cannot be resolved from the app yet', async () => {
    const { wrapper } = await mountView()

    for (const kind of ['uncertainPurchases', 'doubtfulDeposits', 'gaps']) {
      const all = items(wrapper, kind)
      expect(all.length).toBeGreaterThan(0)
      for (const one of all) {
        expect(one.get('[data-test="item-cannot-resolve"]').text()).toBe(CANNOT_RESOLVE)
        // Their only button is the one that marks them as looked at (feature 44).
        expect(one.findAll('button').map((button) => button.text())).toEqual(['Mark as looked at'])
      }
    }
    // Purchases and stretches lead nowhere; the deposit only to Movements.
    expect(items(wrapper, 'uncertainPurchases')[0]?.find('a').exists()).toBe(false)
    expect(items(wrapper, 'gaps')[0]?.find('a').exists()).toBe(false)
    expect(
      items(wrapper, 'doubtfulDeposits')[0]
        ?.findAll('a')
        .map((link) => link.attributes('data-test')),
    ).toEqual(['item-see-in-movements'])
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

  // ─── Feature 44: what was looked at ───────────────────────────────────────

  /** The three kinds that can be marked, each also with one already looked at. */
  const withLookedAt = () =>
    rawNeedsAttention(
      {
        uncertainPurchases: [UNCERTAIN_PURCHASE],
        doubtfulDeposits: [DOUBTFUL_DEPOSIT],
        gaps: [GAP],
      },
      {
        uncertainPurchases: [PURCHASE_LOOKED_AT],
        doubtfulDeposits: [DEPOSIT_LOOKED_AT],
        gaps: [GAP_LOOKED_AT],
      },
    )

  const section = (wrapper: View) => wrapper.get('[data-test="looked-at-section"]')
  const lookedAtItem = (wrapper: View, id: number) =>
    section(wrapper).get(`[data-test="needs-attention-item"][data-key="lookedAt:${id}"]`)
  const pendingKeys = (wrapper: View) =>
    wrapper
      .get('[data-test="needs-attention-groups"]')
      .findAll('[data-test="needs-attention-item"]')
      .map((one) => one.attributes('data-key'))

  it('offers Mark as looked at on uncertain purchases, doubtful deposits and missing data', async () => {
    const { api, wrapper } = await mountView()

    for (const key of ['uncertainPurchases:5207', 'doubtfulDeposits:5093', 'gaps:p7:2026-02-01']) {
      const one = item(wrapper, key)
      expect(textOf(one, 'item-mark-looked-at')).toBe('Mark as looked at')
      // Next to the sentence it already had.
      expect(textOf(one, 'item-cannot-resolve')).toBe(CANNOT_RESOLVE)
    }
    expect(wrapper.findAll('[data-test="item-mark-looked-at"]')).toHaveLength(3)
    expect(api.writes()).toEqual([])
  })

  it('asks for an optional note and sends nothing until Save', async () => {
    const { api, wrapper } = await mountView({
      [MARK_ROUTE]: [
        json(savedMark(21, { list: 'uncertainPurchases', movementId: 5207 }), 201),
        json(savedMark(22, { list: 'gaps', productId: 7 }), 201),
      ],
    })
    const purchase = () => item(wrapper, 'uncertainPurchases:5207')

    expect(purchase().find('[data-test="looked-at-form"]').exists()).toBe(false)
    await purchase().get('[data-test="item-mark-looked-at"]').trigger('click')

    // A field inside the element, with Save and Cancel; the button gives way to it.
    const form = purchase().get('[data-test="looked-at-form"]')
    expect(form.get('label').text()).toBe('Note (optional)')
    expect(form.get('input').attributes('type')).toBe('text')
    expect(textOf(form, 'looked-at-save')).toBe('Save')
    expect(textOf(form, 'looked-at-cancel')).toBe('Cancel')
    expect(purchase().find('[data-test="item-mark-looked-at"]').exists()).toBe(false)
    // Only that element opens it.
    expect(wrapper.findAll('[data-test="looked-at-form"]')).toHaveLength(1)
    await form.get('input').setValue('aportación de cada mes, inventado')
    await flushPromises()
    expect(api.writes()).toEqual([])

    // Cancel closes it and sends nothing.
    await form.get('[data-test="looked-at-cancel"]').trigger('click')
    expect(purchase().find('[data-test="looked-at-form"]').exists()).toBe(false)
    expect(purchase().find('[data-test="item-mark-looked-at"]').exists()).toBe(true)
    await flushPromises()
    expect(api.writes()).toEqual([])

    // Save sends the note, trimmed.
    await purchase().get('[data-test="item-mark-looked-at"]').trigger('click')
    await purchase().get('[data-test="looked-at-form"] input').setValue('  con nota, inventado ')
    await purchase().get('[data-test="looked-at-save"]').trigger('click')
    await flushPromises()

    // A stretch with nothing written: no note at all.
    const gap = item(wrapper, 'gaps:p7:2026-02-01')
    await gap.get('[data-test="item-mark-looked-at"]').trigger('click')
    await item(wrapper, 'gaps:p7:2026-02-01').get('[data-test="looked-at-save"]').trigger('click')
    await flushPromises()

    expect(api.writes().map((call) => [call.method, call.path, call.body])).toEqual([
      [
        'POST',
        '/api/needs-attention/checks',
        { list: 'uncertainPurchases', movementId: 5207, note: 'con nota, inventado' },
      ],
      [
        'POST',
        '/api/needs-attention/checks',
        { list: 'gaps', productId: 7, from: '2026-02-01', to: '2026-03-31' },
      ],
    ])
  })

  it('the note field takes 500 characters at most', async () => {
    const { wrapper } = await mountView()

    await item(wrapper, 'doubtfulDeposits:5093')
      .get('[data-test="item-mark-looked-at"]')
      .trigger('click')

    const input = item(wrapper, 'doubtfulDeposits:5093').get('[data-test="looked-at-form"] input')
    expect(input.attributes('maxlength')).toBe('500')
    expect((input.element as HTMLInputElement).maxLength).toBe(500)
  })

  it('offers no Mark as looked at on the other four types', async () => {
    const { wrapper } = await mountView()

    for (const kind of [
      'ownershipDoubtful',
      'ambiguousTransfers',
      'balanceMismatches',
      'unparsedRows',
    ]) {
      const all = items(wrapper, kind)
      expect(all.length).toBeGreaterThan(0)
      for (const one of all) {
        expect(one.find('[data-test="item-mark-looked-at"]').exists()).toBe(false)
        expect(one.text()).not.toContain('Mark as looked at')
      }
    }
    // They keep what they had in feature 43.
    expect(wrapper.findAll('[data-test="item-open-transfers"]')).toHaveLength(2)
    expect(wrapper.findAll('[data-test="item-mark-reviewed"]')).toHaveLength(4)
  })

  it('shows what was looked at apart, under what is pending', async () => {
    const { wrapper } = await mountView({
      [READ_ROUTE]: [
        json(
          rawNeedsAttention(
            {
              ownershipDoubtful: [DOUBTFUL_OWN],
              ambiguousTransfers: [AMBIGUOUS_GROUP],
              balanceMismatches: [...MISMATCHES],
              uncertainPurchases: [UNCERTAIN_PURCHASE],
            },
            {
              gaps: [GAP_LOOKED_AT],
              uncertainPurchases: [PURCHASE_LOOKED_AT],
              doubtfulDeposits: [DEPOSIT_LOOKED_AT],
            },
          ),
        ),
      ],
    })

    // The total counts only what is pending.
    expect(wrapper.get('[data-test="needs-attention-total"]').text()).toBe('5 things to look at')
    const apart = section(wrapper)
    expect(textOf(apart, 'looked-at-title')).toBe('Already looked at')
    expect(textOf(apart, 'looked-at-count')).toBe('3')
    expect(
      apart.findAll('[data-test="looked-at-group"]').map((one) => one.attributes('data-kind')),
    ).toEqual(['doubtfulDeposits', 'uncertainPurchases', 'gaps'])
    expect(apart.findAll('[data-test="looked-at-group-title"]').map((one) => one.text())).toEqual([
      'Doubtful deposit movements',
      'Uncertain MyInvestor purchases',
      'Missing data',
    ])
    // Under the pending groups, and none of its elements among them.
    const html = wrapper.html()
    expect(html.indexOf('data-test="needs-attention-groups"')).toBeLessThan(
      html.indexOf('data-test="looked-at-section"'),
    )
    expect(pendingKeys(wrapper)).not.toContain('uncertainPurchases:5168')
    expect(apart.find('[data-test="needs-attention-group"]').exists()).toBe(false)

    // With nothing pending, it goes under `Nothing needs your attention.`.
    vi.restoreAllMocks()
    const { wrapper: empty } = await mountView({
      [READ_ROUTE]: [json(rawNeedsAttention({}, { gaps: [GAP_LOOKED_AT] }))],
    })
    expect(empty.get('[data-test="needs-attention-total"]').text()).toBe(
      'Nothing needs your attention.',
    )
    expect(empty.find('[data-test="needs-attention-groups"]').exists()).toBe(false)
    expect(textOf(section(empty), 'looked-at-count')).toBe('1')
    const emptyHtml = empty.html()
    expect(emptyHtml.indexOf('data-test="needs-attention-total"')).toBeLessThan(
      emptyHtml.indexOf('data-test="looked-at-section"'),
    )
  })

  it('shows each looked at item with its note and the day', async () => {
    const { wrapper } = await mountView({ [READ_ROUTE]: [json(withLookedAt())] })

    // The same data as when pending.
    const purchase = lookedAtItem(wrapper, 11)
    expect(purchase.attributes('data-kind')).toBe('uncertainPurchases')
    expect(textOf(purchase, 'item-where')).toBe(`${formatDate('2026-10-28')} · MyInvestor ···4417`)
    expect(textOf(purchase, 'item-description')).toBe('FONDO INVENTADO EMERGENTES')
    expect(textOf(purchase, 'item-amount')).toBe(eur('-96,30'))
    // Its note, written by you, in Spanish, and its day.
    expect(textOf(purchase, 'item-looked-at-note')).toBe('aportación de cada mes, inventado')
    expect(purchase.get('[data-test="item-looked-at-note"]').attributes('lang')).toBe('es')
    expect(textOf(purchase, 'item-looked-at-day')).toMatch(/^Looked at on \d{1,2} \w+ 2026$/)

    // No note, no line for it.
    const deposit = lookedAtItem(wrapper, 12)
    expect(textOf(deposit, 'item-note')).toBe(
      'Doubtful deposit opening · no opening of this amount found · not counted for now',
    )
    expect(deposit.find('[data-test="item-looked-at-note"]').exists()).toBe(false)
    expect(textOf(deposit, 'item-looked-at-day')).toMatch(/^Looked at on \d{1,2} \w+ 2026$/)

    const gap = lookedAtItem(wrapper, 13)
    expect(textOf(gap, 'item-name')).toBe('Openbank · openbank ···1893')
    expect(textOf(gap, 'item-range')).toBe('Missing 2 May 2026 – 14 Jun 2026')
    expect(textOf(gap, 'item-looked-at-note')).toBe('ese mes no usé la cuenta, inventado')

    // Apart: no sentence, no link to Movements, no Mark as looked at; only Remove mark.
    for (const one of [purchase, deposit, gap]) {
      expect(one.find('[data-test="item-cannot-resolve"]').exists()).toBe(false)
      expect(one.find('a').exists()).toBe(false)
      expect(one.findAll('button').map((button) => button.text())).toEqual(['Remove mark'])
    }
  })

  it('removes a mark with one click and no question', async () => {
    const back = rawNeedsAttention(
      {
        uncertainPurchases: [UNCERTAIN_PURCHASE],
        doubtfulDeposits: [DOUBTFUL_DEPOSIT],
        gaps: [GAP, { ...GAP_LOOKED_AT, check: undefined }],
      },
      { uncertainPurchases: [PURCHASE_LOOKED_AT], doubtfulDeposits: [DEPOSIT_LOOKED_AT] },
    )
    const { api, wrapper } = await mountView({
      [READ_ROUTE]: [json(withLookedAt()), json(back)],
      [REMOVE_MARK_ROUTE]: [noContent],
    })
    expect(wrapper.get('[data-test="needs-attention-total"]').text()).toBe('3 things to look at')

    await lookedAtItem(wrapper, 13).get('[data-test="item-remove-mark"]').trigger('click')
    await flushPromises()

    // No question in between: the DELETE goes on the click.
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(api.writes().map((call) => [call.method, call.path])).toEqual([
      ['DELETE', '/api/needs-attention/checks/13'],
    ])
    // Back in pending and in the total; out of the section.
    expect(api.reads()).toHaveLength(2)
    expect(wrapper.get('[data-test="needs-attention-total"]').text()).toBe('4 things to look at')
    expect(pendingKeys(wrapper)).toContain('gaps:a3:2026-05-02')
    expect(section(wrapper).find('[data-key="lookedAt:13"]').exists()).toBe(false)
    expect(textOf(section(wrapper), 'looked-at-count')).toBe('2')
  })

  it('shows no looked at section when nothing is looked at', async () => {
    const { wrapper } = await mountView()
    expect(wrapper.find('[data-test="looked-at-section"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Already looked at')

    vi.restoreAllMocks()
    const { wrapper: empty } = await mountView({ [READ_ROUTE]: [json(emptyNeedsAttention())] })
    expect(empty.find('[data-test="looked-at-section"]').exists()).toBe(false)
  })

  it('opening the screen or trying again sends no mark and removes none', async () => {
    const { api, wrapper } = await mountView({
      [READ_ROUTE]: [networkDown, json(withLookedAt())],
      [MARK_ROUTE]: [json(savedMark(21, { list: 'uncertainPurchases', movementId: 5207 }), 201)],
      [REMOVE_MARK_ROUTE]: [noContent],
    })
    await flushPromises()
    expect(api.calls.map((call) => call.method)).toEqual(['GET'])

    await wrapper.get('[data-test="needs-attention-retry"]').trigger('click')
    await flushPromises()

    expect(section(wrapper).findAll('[data-test="needs-attention-item"]')).toHaveLength(3)
    expect(api.calls.map((call) => call.method)).toEqual(['GET', 'GET'])
    expect(api.writes()).toEqual([])
  })

  it('paints only what the last read says', async () => {
    // Before: a purchase pending, and a purchase and a stretch looked at.
    const first = rawNeedsAttention(
      { uncertainPurchases: [UNCERTAIN_PURCHASE] },
      { uncertainPurchases: [PURCHASE_LOOKED_AT], gaps: [GAP_LOOKED_AT] },
    )
    // After marking the pending one: the stretch looked at came back shortened, as
    // pending; the purchase looked at before resolved on its own and is nowhere.
    const shortened = { ...GAP_LOOKED_AT, check: undefined, from: '2026-05-20' }
    const second = rawNeedsAttention(
      { gaps: [shortened] },
      { uncertainPurchases: [lookedAt(UNCERTAIN_PURCHASE, 21, null)] },
    )
    const { wrapper } = await mountView({
      [READ_ROUTE]: [json(first), json(second)],
      [MARK_ROUTE]: [json(savedMark(21, { list: 'uncertainPurchases', movementId: 5207 }), 201)],
    })
    expect(pendingKeys(wrapper)).toEqual(['uncertainPurchases:5207'])

    await item(wrapper, 'uncertainPurchases:5207')
      .get('[data-test="item-mark-looked-at"]')
      .trigger('click')
    await item(wrapper, 'uncertainPurchases:5207')
      .get('[data-test="looked-at-save"]')
      .trigger('click')
    await flushPromises()

    expect(pendingKeys(wrapper)).toEqual(['gaps:a3:2026-05-20'])
    expect(textOf(item(wrapper, 'gaps:a3:2026-05-20'), 'item-range')).toBe(
      'Missing 20 May 2026 – 14 Jun 2026',
    )
    const apart = section(wrapper)
    expect(
      apart.findAll('[data-test="needs-attention-item"]').map((one) => one.attributes('data-key')),
    ).toEqual(['lookedAt:21'])
    expect(wrapper.find('[data-key="lookedAt:11"]').exists()).toBe(false)
    expect(wrapper.find('[data-key="lookedAt:13"]').exists()).toBe(false)
    expect(wrapper.find('[data-key="uncertainPurchases:5168"]').exists()).toBe(false)
  })

  it('says the list had changed above the lists', async () => {
    const { api, wrapper } = await mountView({
      [READ_ROUTE]: [json(needsAttention()), json(withLookedAt())],
      [MARK_ROUTE]: [json(conflictBody, 409)],
    })
    expect(wrapper.find('[data-test="needs-attention-changed"]').exists()).toBe(false)

    await item(wrapper, 'uncertainPurchases:5207')
      .get('[data-test="item-mark-looked-at"]')
      .trigger('click')
    await item(wrapper, 'uncertainPurchases:5207')
      .get('[data-test="looked-at-save"]')
      .trigger('click')
    await flushPromises()

    const changed = wrapper.get('[data-test="needs-attention-changed"]')
    expect(changed.text()).toBe('The list had changed, so it has been read again.')
    expect(changed.attributes('role')).toBe('status')
    // Above the lists, and the list is the new one.
    const html = wrapper.html()
    expect(html.indexOf('data-test="needs-attention-changed"')).toBeLessThan(
      html.indexOf('data-test="needs-attention-groups"'),
    )
    expect(api.reads()).toHaveLength(2)
    expect(section(wrapper).findAll('[data-test="needs-attention-item"]')).toHaveLength(3)
    expect(wrapper.find('[data-test="item-look-failed"]').exists()).toBe(false)
  })

  it('says under the element when a mark could not be saved or removed', async () => {
    const { api, wrapper } = await mountView({
      [READ_ROUTE]: [json(withLookedAt())],
      [MARK_ROUTE]: [json(SERVER_ERROR_BODY, 500)],
      [REMOVE_MARK_ROUTE]: [networkDown],
    })

    await item(wrapper, 'gaps:p7:2026-02-01')
      .get('[data-test="item-mark-looked-at"]')
      .trigger('click')
    await item(wrapper, 'gaps:p7:2026-02-01').get('[data-test="looked-at-save"]').trigger('click')
    await flushPromises()
    await lookedAtItem(wrapper, 12).get('[data-test="item-remove-mark"]').trigger('click')
    await flushPromises()

    const gap = item(wrapper, 'gaps:p7:2026-02-01')
    expect(textOf(gap, 'item-look-failed')).toBe("Couldn't save it as looked at.")
    expect(gap.get('[data-test="item-look-failed"]').classes()).toContain('text-negative')
    const deposit = lookedAtItem(wrapper, 12)
    expect(textOf(deposit, 'item-remove-failed')).toBe("Couldn't remove the mark.")
    expect(deposit.get('[data-test="item-remove-failed"]').classes()).toContain('text-negative')
    // Both stay where they were; nothing read again.
    expect(pendingKeys(wrapper)).toContain('gaps:p7:2026-02-01')
    expect(api.reads()).toHaveLength(1)
    expect(wrapper.findAll('[data-test="item-look-failed"]')).toHaveLength(1)
    expect(wrapper.findAll('[data-test="item-remove-failed"]')).toHaveLength(1)
  })
})
