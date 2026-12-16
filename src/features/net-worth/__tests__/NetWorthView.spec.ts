import { describe, it, expect, vi, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import { formatDate } from '@/shared/money'

import type { NetWorth } from '../types'
import NetWorthView from '../views/NetWorthView.vue'
import {
  accountLastImports,
  coherentNetWorth,
  emptyNetWorth,
  inconsistentNetWorth,
} from './fixtures'

const NBSP = String.fromCharCode(0xa0)
const euros = (figure: string) => `${figure}${NBSP}€`

// Class names are composed at runtime: a literal in a spec would end up in the
// production CSS, because Tailwind scans src/ as text (docs/stack.md).
const cls = (...parts: string[]) => parts.join('-')

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
}

type Answer = () => Promise<Response>

const datesOfEachAccount: Answer = () => Promise.resolve(jsonResponse(accountLastImports()))

/**
 * Mocks only the HTTP boundary: store, service and http client run for real.
 * `GET /api/last-imports` (feature 46) gets `lastImports`; any other call, `netWorth`.
 */
function mockApi(netWorth: Answer, lastImports: Answer = datesOfEachAccount) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation((input) =>
      new URL(String(input)).pathname === '/api/last-imports' ? lastImports() : netWorth(),
    )
}

async function mountLoaded(netWorth: NetWorth, lastImports: Answer = datesOfEachAccount) {
  const fetchSpy = mockApi(() => Promise.resolve(jsonResponse(netWorth)), lastImports)
  const wrapper = mount(NetWorthView, { global: { plugins: [createPinia()] } })
  await flushPromises()
  return { wrapper, fetchSpy }
}

type Wrapper = Awaited<ReturnType<typeof mountLoaded>>['wrapper']

const rowByLabel = (wrapper: Wrapper, test: string, label: string) => {
  const row = wrapper.findAll(`[data-test="${test}"]`).find((item) => item.text().includes(label))
  if (!row) throw new Error(`no ${test} for ${label}`)
  return row
}

const holdingRow = (wrapper: Wrapper, name: string) => rowByLabel(wrapper, 'holding-row', name)

describe('NetWorthView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('requests the net worth exactly once on mount (R1)', async () => {
    const { fetchSpy } = await mountLoaded(coherentNetWorth())

    // Feature 46: the dates of each account are the only other request.
    const paths = fetchSpy.mock.calls.map(([input]) => new URL(String(input)).pathname)
    expect(paths.filter((path) => path === '/api/net-worth')).toHaveLength(1)
    expect(paths.filter((path) => path === '/api/last-imports')).toHaveLength(1)
    expect(paths).toHaveLength(2)
  })

  it('shows a loading state and no blocks while the request is pending (R2)', async () => {
    mockApi(() => new Promise<Response>(() => {}))
    const wrapper = mount(NetWorthView, { global: { plugins: [createPinia()] } })
    await flushPromises()

    expect(wrapper.find('[data-test="net-worth-loading"]').exists()).toBe(true)
    for (const block of ['a', 'b', 'e']) {
      expect(wrapper.find(`[data-test="net-worth-block-${block}"]`).exists()).toBe(false)
    }
  })

  it('shows the store error message and no blocks when the request fails (R3)', async () => {
    mockApi(() => Promise.resolve(jsonResponse({ message: 'database down' }, { status: 500 })))
    const wrapper = mount(NetWorthView, { global: { plugins: [createPinia()] } })
    await flushPromises()

    const error = wrapper.get('[data-test="net-worth-error"]')
    expect(error.text()).toContain("Couldn't load your net worth")
    expect(error.text()).toContain('HTTP 500: database down')
    expect(wrapper.find('[data-test="net-worth-loading"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="net-worth-block-a"]').exists()).toBe(false)
  })

  it('shows a contract drift (ValidationError) as an error too (R3)', async () => {
    mockApi(() => Promise.resolve(jsonResponse({ ...coherentNetWorth(), total: 12 })))
    const wrapper = mount(NetWorthView, { global: { plugins: [createPinia()] } })
    await flushPromises()

    expect(wrapper.get('[data-test="net-worth-error"]').text()).toContain('total is not')
  })

  it('shows the API total as is, never a client-side sum (R4)', async () => {
    const { wrapper } = await mountLoaded(inconsistentNetWorth())

    const blockA = wrapper.get('[data-test="net-worth-block-a"]')
    expect(blockA.get('[data-test="money"]').text()).toBe(euros('999,99'))
  })

  it('warns about a breakdown that does not add up, with both figures (R9)', async () => {
    const { wrapper } = await mountLoaded(inconsistentNetWorth())

    const mismatches = wrapper
      .get('[data-test="net-worth-block-b"]')
      .findAll('[data-test="breakdown-mismatch"]')
    expect(mismatches).toHaveLength(2)
    for (const mismatch of mismatches) {
      expect(mismatch.text()).toContain(euros('39.924,05'))
      expect(mismatch.text()).toContain(euros('999,99'))
    }
    // Nothing is corrected: the groups keep their own amounts.
    expect(rowByLabel(wrapper, 'nature-row', 'Savings').text()).toContain(euros('11.208,40'))
  })

  it('shows no mismatch warning for a coherent response (R9)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    expect(wrapper.find('[data-test="breakdown-mismatch"]').exists()).toBe(false)
  })

  it('shows the interpreted sentence inside block A (R5)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    expect(wrapper.get('[data-test="net-worth-block-a"]').text()).toContain(
      `Data up to ${formatDate('2026-08-31')}, you have ${euros('39.924,05')} across 5 banks.`,
    )
  })

  it('paints every figure in mono tabular numbers (R6)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    const figures = wrapper.findAll('[data-test="money"], [data-test="share"]')
    expect(figures.length).toBeGreaterThan(20)
    for (const figure of figures) {
      expect(figure.classes()).toEqual(
        expect.arrayContaining([cls('font', 'mono'), cls('tabular', 'nums')]),
      )
    }
  })

  it('shows one nature row per group with its amount, share and bar width (R7)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    const rows = wrapper.findAll('[data-test="nature-row"]')
    expect(rows.map((row) => row.get('[data-test="group-label"]').text())).toEqual([
      'Checking accounts',
      'Savings',
      'Market investments',
      'Fixed-term deposits',
    ])
    const market = rowByLabel(wrapper, 'nature-row', 'Market investments')
    // 15310.75 / 39924.05 = 38,349 % → 383 tenths
    expect(market.get('[data-test="money"]').text()).toBe(euros('15.310,75'))
    expect(market.get('[data-test="share"]').text()).toBe(`38,3${NBSP}%`)
    const fill = market.get('[data-test="share-bar-fill"]').element as HTMLElement
    expect(fill.style.width).toBe('38.3%')
  })

  it('draws no shares nor bars when the total is not positive (R7)', async () => {
    const netWorth = emptyNetWorth()
    netWorth.accounts.accounts = [
      { id: 2, iban: 'ES02', bank: 'n26', alias: 'Card', type: 'checking', balance: '-45.30' },
    ]
    netWorth.accounts.total = '-45.30'
    netWorth.total = '-45.30'
    const { wrapper } = await mountLoaded(netWorth)

    const row = rowByLabel(wrapper, 'nature-row', 'Checking accounts')
    expect(row.get('[data-test="money"]').text()).toBe(euros('-45,30'))
    expect(row.find('[data-test="share-bar-fill"]').exists()).toBe(false)
    expect(row.find('[data-test="share"]').exists()).toBe(false)
  })

  it('marks idle money on the checking accounts row only (R10)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    const badges = wrapper.findAll('[data-test="idle-money"]')
    expect(badges).toHaveLength(1)
    expect(badges[0]?.text()).toBe('Idle money')
    const checking = rowByLabel(wrapper, 'nature-row', 'Checking accounts')
    expect(checking.find('[data-test="idle-money"]').exists()).toBe(true)
  })

  it('does not mark idle money without checking accounts (R10)', async () => {
    const netWorth = emptyNetWorth()
    netWorth.accounts.accounts = [
      { id: 3, iban: 'ES03', bank: 'openbank', alias: 'Pot', type: 'savings', balance: '6000.00' },
    ]
    netWorth.accounts.total = '6000.00'
    netWorth.total = '6000.00'
    const { wrapper } = await mountLoaded(netWorth)

    expect(wrapper.find('[data-test="idle-money"]').exists()).toBe(false)
  })

  it('shows the bank breakdown with readable names by amount (R11)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    const rows = wrapper.findAll('[data-test="bank-row"]')
    expect(rows.map((row) => row.get('[data-test="group-label"]').text())).toEqual([
      'MyInvestor',
      'Openbank',
      'Trade Republic',
      'Bankinter',
      'N26',
    ])
    expect(rows[0]?.get('[data-test="money"]').text()).toBe(euros('25.310,75'))
    // A negative bank keeps its amount and draws an empty bar.
    const n26 = rowByLabel(wrapper, 'bank-row', 'N26')
    expect(n26.get('[data-test="money"]').text()).toBe(euros('-45,30'))
    expect((n26.get('[data-test="share-bar-fill"]').element as HTMLElement).style.width).toBe('0%')
  })

  it('shows a card per bank and a row per account and product, with its data date (R12)', async () => {
    const netWorth = coherentNetWorth()
    const { wrapper } = await mountLoaded(netWorth)

    expect(wrapper.findAll('[data-test="bank-card"]')).toHaveLength(5)
    expect(wrapper.findAll('[data-test="holding-row"]')).toHaveLength(
      netWorth.accounts.accounts.length + netWorth.investments.products.length,
    )
    const fund = holdingRow(wrapper, 'Global Fund')
    expect(fund.text()).toContain('Fund')
    expect(fund.get('[data-test="holding-date"]').text()).toBe(`Valued ${formatDate('2026-08-29')}`)
    const deposit = holdingRow(wrapper, 'Deposit 12m')
    expect(deposit.text()).toContain('Fixed-term deposit')
    expect(deposit.get('[data-test="holding-date"]').text()).toBe(
      `Matured ${formatDate('2026-08-15')}`,
    )
    const account = holdingRow(wrapper, 'Bankinter ···1332')
    expect(account.text()).toContain('Checking account')
    expect(account.text()).toContain('1332')
    expect(account.get('[data-test="holding-date"]').text()).toBe(
      `Data up to ${formatDate('2026-08-27')}`,
    )
    const myInvestor = rowByLabel(wrapper, 'bank-card', 'MyInvestor')
    expect(myInvestor.findAll('[data-test="holding-row"]')).toHaveLength(4)
  })

  it('names each account as the bank and its last four digits, not by its alias (feature 28)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    const names = ['Bankinter ···1332', 'N26 ···3000', 'Openbank ···6789']
    for (const name of names) {
      expect(holdingRow(wrapper, name).text()).toContain(name)
    }
    expect(wrapper.text()).not.toContain('Main account')
    expect(wrapper.text()).not.toContain('Daily card')
    expect(wrapper.text()).not.toContain('Rainy day')
  })

  it('shows the last four digits of an account only once in its row (feature 28)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    const tails = [
      ['Bankinter ···1332', '1332', '2026-08-27'],
      ['N26 ···3000', '3000', '2026-08-19'],
      ['Openbank ···6789', '6789', '2026-07-30'],
    ] as const
    for (const [name, tail, date] of tails) {
      const row = holdingRow(wrapper, name)
      expect(row.text().split(tail)).toHaveLength(2)
      // The line under the name keeps the type and the data date of the account.
      expect(row.get('[data-test="holding-date"]').text()).toBe(`Data up to ${formatDate(date)}`)
    }
    expect(holdingRow(wrapper, 'Bankinter ···1332').text()).toContain('Checking account')
  })

  it('shows a gap for a product without valuation, never a zero (R13)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    const etf = holdingRow(wrapper, 'World ETF')
    expect(etf.get('[data-test="value-gap"]').text()).toBe('No valuation')
    expect(etf.find('[data-test="money"]').exists()).toBe(false)
    expect(etf.text()).not.toContain(euros('0,00'))
    expect(etf.find('[data-test="holding-date"]').exists()).toBe(false)
  })

  it('keeps a card for a bank that only holds a gap, outside the breakdown (R13)', async () => {
    const netWorth = coherentNetWorth()
    const etf = netWorth.investments.products.find((product) => product.id === 12)
    if (etf) etf.bank = 'new-bank'
    const { wrapper } = await mountLoaded(netWorth)

    const card = rowByLabel(wrapper, 'bank-card', 'new-bank')
    expect(card.find('[data-test="value-gap"]').exists()).toBe(true)
    expect(card.find('[data-test="money"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-test="bank-row"]')).toHaveLength(5)
  })

  it('shows one readable warning per issue (R14)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    const warnings = wrapper.findAll('[data-test="data-warning"]')
    expect(warnings).toHaveLength(3)
    expect(warnings[0]?.text()).toContain(
      'World ETF has no valuation yet, so it is not counted in your net worth.',
    )
    expect(warnings[1]?.text()).toContain(`Deposit 12m matured on ${formatDate('2026-08-15')}`)
    expect(warnings[2]?.text()).toContain(
      `Interest Pot was last valued on ${formatDate('2026-06-30')}`,
    )
  })

  it('renders no warnings panel without issues (R14)', async () => {
    const netWorth = coherentNetWorth()
    netWorth.investments.issues = []
    const { wrapper } = await mountLoaded(netWorth)

    expect(wrapper.findAll('[data-test="data-warning"]')).toHaveLength(0)
    expect(wrapper.find('[data-test="data-warnings"]').exists()).toBe(false)
  })

  it('shows its own texts in English only (R15)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    const text = wrapper.text()
    for (const spanish of [
      'Patrimonio',
      'Cuenta',
      'Saldo',
      'Depósito',
      'Fondo',
      'Aviso',
      'Vencido',
    ]) {
      expect(text).not.toContain(spanish)
    }
    for (const title of ['Net worth', 'By type', 'By bank', 'Details', 'Data warnings']) {
      expect(text).toContain(title)
    }
  })

  it('renders only blocks A, B and E: no waterfall nor evolution (C1)', async () => {
    const { wrapper } = await mountLoaded(coherentNetWorth())

    const blocks = wrapper
      .findAll('[data-test^="net-worth-block-"]')
      .map((block) => block.attributes('data-test'))
    expect(blocks).toEqual(['net-worth-block-a', 'net-worth-block-b', 'net-worth-block-e'])
  })

  // Feature 39 moved the Deposits card of feature 38 to Investments: Net Worth is back
  // to what it was before feature 38.
  it('does not show the deposits card', async () => {
    const { wrapper, fetchSpy } = await mountLoaded(coherentNetWorth())

    expect(wrapper.find('[data-test="deposit-earnings"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="deposits-loading"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="deposits-error"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Earned by your deposits')
    expect(wrapper.text()).not.toContain('Loading your deposits')
    const paths = fetchSpy.mock.calls.map(([input]) => new URL(String(input)).pathname)
    // Feature 46 added the dates of each account, and nothing else.
    expect(paths).toEqual(['/api/net-worth', '/api/last-imports'])
  })

  // Feature 46: each account shows the date of its own last movement.
  describe('the date of each account (feature 46)', () => {
    const accountDate = (wrapper: Wrapper, name: string) =>
      holdingRow(wrapper, name).find('[data-test="holding-date"]')

    const ACCOUNTS = ['Bankinter ···1332', 'N26 ···3000', 'Openbank ···6789'] as const

    /** The last imports answer with `change` applied to its accounts. */
    const datesWith =
      (change: (accounts: ReturnType<typeof accountLastImports>['accounts']) => unknown[]) =>
      (): Promise<Response> => {
        const raw = accountLastImports()
        return Promise.resolve(jsonResponse({ ...raw, accounts: change(raw.accounts) }))
      }

    it('shows each account its own data date', async () => {
      const { wrapper } = await mountLoaded(coherentNetWorth())

      expect(accountDate(wrapper, 'Bankinter ···1332').text()).toBe(
        `Data up to ${formatDate('2026-08-27')}`,
      )
      expect(accountDate(wrapper, 'N26 ···3000').text()).toBe(
        `Data up to ${formatDate('2026-08-19')}`,
      )
      expect(accountDate(wrapper, 'Openbank ···6789').text()).toBe(
        `Data up to ${formatDate('2026-07-30')}`,
      )
      // The date of the whole app is in no account line.
      for (const name of ACCOUNTS) {
        expect(accountDate(wrapper, name).text()).not.toContain(formatDate('2026-08-31'))
      }
    })

    it('matches each date by the account id, whatever the type of the account', async () => {
      // The answer in another order, and the savings account of Openbank first.
      const { wrapper } = await mountLoaded(
        coherentNetWorth(),
        datesWith((accounts) => [...accounts].sort((a, b) => b.accountId - a.accountId)),
      )

      expect(accountDate(wrapper, 'Openbank ···6789').text()).toBe(
        `Data up to ${formatDate('2026-07-30')}`,
      )
      expect(holdingRow(wrapper, 'Openbank ···6789').text()).toContain('Savings account')
      expect(accountDate(wrapper, 'Bankinter ···1332').text()).toBe(
        `Data up to ${formatDate('2026-08-27')}`,
      )
    })

    it('shows No data yet for an account without movements', async () => {
      const { wrapper } = await mountLoaded(
        coherentNetWorth(),
        datesWith((accounts) =>
          accounts.map((entry) =>
            entry.accountId === 2 ? { ...entry, dataUntil: null, importedAt: null } : entry,
          ),
        ),
      )

      expect(accountDate(wrapper, 'N26 ···3000').text()).toBe('No data yet')
      expect(accountDate(wrapper, 'Bankinter ···1332').text()).toBe(
        `Data up to ${formatDate('2026-08-27')}`,
      )
    })

    it.each<[string, Answer]>([
      ['network down', () => Promise.reject(new TypeError('Failed to fetch'))],
      ['HTTP 500', () => Promise.resolve(jsonResponse({ message: 'boom' }, { status: 500 }))],
      [
        'an answer off the contract',
        () => Promise.resolve(jsonResponse({ ...accountLastImports(), accounts: {} })),
      ],
    ])(
      'keeps the page and shows Date not available when last imports fails (%s)',
      async (_name, failure) => {
        const ok = await mountLoaded(coherentNetWorth())
        const blocksOf = (wrapper: Wrapper) =>
          ['a', 'b'].map((block) => wrapper.get(`[data-test="net-worth-block-${block}"]`).html())
        const figuresOf = (wrapper: Wrapper) =>
          wrapper.findAll('[data-test="money"]').map((money) => money.text())
        const expectedBlocks = blocksOf(ok.wrapper)
        const expectedFigures = figuresOf(ok.wrapper)
        ok.wrapper.unmount()
        vi.restoreAllMocks()

        const { wrapper } = await mountLoaded(coherentNetWorth(), failure)

        expect(wrapper.find('[data-test="net-worth-error"]').exists()).toBe(false)
        expect(wrapper.find('[data-test="net-worth-loading"]').exists()).toBe(false)
        // Total, sentence, both breakdowns and every figure, as with the dates.
        expect(blocksOf(wrapper)).toEqual(expectedBlocks)
        expect(figuresOf(wrapper)).toEqual(expectedFigures)
        expect(wrapper.findAll('[data-test="bank-card"]')).toHaveLength(5)
        for (const name of ACCOUNTS) {
          expect(accountDate(wrapper, name).text()).toBe('Date not available')
        }
        // Never the date of the whole app instead.
        expect(wrapper.get('[data-test="net-worth-block-e"]').text()).not.toContain(
          `Data up to ${formatDate('2026-08-31')}`,
        )
        expect(accountDate(wrapper, 'Global Fund').text()).toBe(
          `Valued ${formatDate('2026-08-29')}`,
        )
      },
    )

    it('shows Date not available for an account missing from last imports', async () => {
      const { wrapper } = await mountLoaded(
        coherentNetWorth(),
        datesWith((accounts) => accounts.filter((entry) => entry.accountId !== 3)),
      )

      expect(accountDate(wrapper, 'Openbank ···6789').text()).toBe('Date not available')
      expect(accountDate(wrapper, 'Bankinter ···1332').text()).toBe(
        `Data up to ${formatDate('2026-08-27')}`,
      )
      expect(accountDate(wrapper, 'N26 ···3000').text()).toBe(
        `Data up to ${formatDate('2026-08-19')}`,
      )
    })

    it('paints the net worth without account dates while they load', async () => {
      const { wrapper } = await mountLoaded(coherentNetWorth(), () => new Promise(() => {}))

      expect(wrapper.find('[data-test="net-worth-loading"]').exists()).toBe(false)
      for (const block of ['a', 'b', 'e']) {
        expect(wrapper.find(`[data-test="net-worth-block-${block}"]`).exists()).toBe(true)
      }
      expect(wrapper.get('[data-test="net-worth-block-a"]').get('[data-test="money"]').text()).toBe(
        euros('39.924,05'),
      )
      for (const name of ACCOUNTS) {
        const row = holdingRow(wrapper, name)
        expect(row.find('[data-test="holding-date"]').exists()).toBe(false)
        expect(row.find('[data-test="money"]').exists()).toBe(true)
      }
      expect(wrapper.text()).not.toContain('Date not available')
      // The products keep their own line.
      expect(accountDate(wrapper, 'Global Fund').text()).toBe(`Valued ${formatDate('2026-08-29')}`)
    })

    it('keeps the global date in the sentence and the product dates', async () => {
      const netWorth = coherentNetWorth()
      // A second deposit that has not matured yet, for `Matures …`.
      netWorth.investments.products.push({
        id: 16,
        bank: 'myinvestor',
        name: 'Deposit 6m',
        type: 'deposit',
        value: '0.00',
        principal: '3000.00',
        expectedGain: '41.10',
        maturityDate: '2027-01-20',
        matured: false,
      })
      const { wrapper } = await mountLoaded(netWorth)

      expect(wrapper.get('[data-test="summary-sentence"]').text()).toContain(
        `Data up to ${formatDate('2026-08-31')}, you have`,
      )
      expect(accountDate(wrapper, 'Global Fund').text()).toBe(`Valued ${formatDate('2026-08-29')}`)
      expect(accountDate(wrapper, 'Robo Portfolio').text()).toBe(
        `Valued ${formatDate('2026-08-31')}`,
      )
      expect(accountDate(wrapper, 'Deposit 12m').text()).toBe(`Matured ${formatDate('2026-08-15')}`)
      expect(accountDate(wrapper, 'Deposit 6m').text()).toBe(`Matures ${formatDate('2027-01-20')}`)
      expect(accountDate(wrapper, 'Interest Pot').text()).toBe(`Valued ${formatDate('2026-06-30')}`)
    })
  })
})
