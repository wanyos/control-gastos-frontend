import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import { MISMATCHES } from '@/features/needs-attention/__tests__/fixtures'

import ImportNeedsAttention from '../components/ImportNeedsAttention.vue'
import { parseImportReport } from '../service'
import type { ReportNeedsAttention } from '../types'
import {
  CLEAN_REPORT,
  NEEDS_ATTENTION_EVERY_TYPE,
  NEEDS_ATTENTION_FAILED,
  NEEDS_ATTENTION_NEW,
  NEEDS_ATTENTION_NONE,
  NEEDS_ATTENTION_OLD_ONLY,
  reportNeedsAttention,
} from './fixtures'

/** The block as the dialog gets it: read through the report parser. */
const blockOf = (raw: unknown): ReportNeedsAttention =>
  parseImportReport({ ...CLEAN_REPORT, needsAttention: raw }).needsAttention

const mountBlock = (raw: unknown) => mount(ImportNeedsAttention, { props: { block: blockOf(raw) } })

const textOf = (wrapper: ReturnType<typeof mountBlock>, selector: string) =>
  wrapper.find(selector).text().replace(/\s+/g, ' ').trim()

/** 12 new balance mismatches: over the 10 shown per type. */
const TWELVE_MISMATCHES = reportNeedsAttention(
  {
    balanceMismatches: Array.from({ length: 12 }, (_, i) => ({ ...MISMATCHES[0], id: 100 + i })),
  },
  12,
)

describe('ImportNeedsAttention (feature 43)', () => {
  it('says how many new things to look at and how many are pending in total', () => {
    const wrapper = mountBlock(NEEDS_ATTENTION_NEW)

    expect(textOf(wrapper, 'h3')).toBe('Needs attention')
    expect(textOf(wrapper, '[data-test="na-count"]')).toBe(
      '3 new things to look at · 17 pending in total',
    )
    expect(wrapper.find('[data-test="na-not-checked"]').exists()).toBe(false)

    const one = mountBlock(reportNeedsAttention({ balanceMismatches: [MISMATCHES[0]!] }, 1))
    expect(textOf(one, '[data-test="na-count"]')).toBe(
      '1 new thing to look at · 1 pending in total',
    )
  })

  it('shows the new things grouped by type, read only, ten at most per type', () => {
    const wrapper = mountBlock(NEEDS_ATTENTION_EVERY_TYPE)

    const groups = wrapper.findAll('[data-test="needs-attention-group"]')
    expect(groups.map((group) => group.attributes('data-kind'))).toEqual([
      'ownershipDoubtful',
      'ambiguousTransfers',
      'balanceMismatches',
      'unparsedRows',
      'doubtfulDeposits',
      'uncertainPurchases',
      'gaps',
    ])
    expect(groups.map((group) => group.find('[data-test="group-title"]').text())).toEqual([
      'Doubtful: between your accounts?',
      'Transfers to match',
      'Balance mismatches',
      'Unread lines',
      'Doubtful deposit movements',
      'Uncertain MyInvestor purchases',
      'Missing data',
    ])
    expect(groups.map((group) => group.find('[data-test="group-count"]').text())).toEqual(
      Array(7).fill('1'),
    )
    // What each element is, as on the screen (design §4.3).
    expect(
      textOf(wrapper, '[data-kind="balanceMismatches"] [data-test="needs-attention-item"]'),
    ).toContain('Difference')
    expect(
      textOf(wrapper, '[data-kind="unparsedRows"] [data-test="needs-attention-item"]'),
    ).toContain('Line 42')
    expect(textOf(wrapper, '[data-kind="gaps"] [data-test="needs-attention-item"]')).toContain(
      'Missing 1 Feb 2026 – 31 Mar 2026',
    )
    // Read only: no button, no link and no «can't be resolved» inside the groups.
    const inside = wrapper.find('[data-test="needs-attention-groups"]')
    expect(inside.findAll('button')).toHaveLength(0)
    expect(inside.findAll('a')).toHaveLength(0)
    expect(inside.text()).not.toContain("Can't be resolved from the app yet.")

    // Twelve of one type: ten, then `and 2 more`; the number says twelve.
    const many = mountBlock(TWELVE_MISMATCHES)
    expect(many.findAll('[data-test="needs-attention-item"]')).toHaveLength(10)
    expect(textOf(many, '[data-test="group-count"]')).toBe('12')
    expect(textOf(many, '[data-test="group-more"]')).toBe('and 2 more')
    expect(textOf(many, '[data-test="na-count"]')).toBe(
      '12 new things to look at · 12 pending in total',
    )

    // Exactly ten: nothing more to say.
    const ten = mountBlock(
      reportNeedsAttention(
        {
          balanceMismatches: Array.from({ length: 10 }, (_, i) => ({
            ...MISMATCHES[0],
            id: 200 + i,
          })),
        },
        10,
      ),
    )
    expect(ten.findAll('[data-test="needs-attention-item"]')).toHaveLength(10)
    expect(ten.find('[data-test="group-more"]').exists()).toBe(false)
  })

  it('says nothing new to look at and how many are still pending from before', () => {
    const wrapper = mountBlock(NEEDS_ATTENTION_OLD_ONLY)

    expect(textOf(wrapper, '[data-test="na-count"]')).toBe(
      'Nothing new to look at · 14 still pending from before',
    )
    expect(wrapper.find('[data-test="needs-attention-groups"]').exists()).toBe(false)

    const one = mountBlock(reportNeedsAttention({}, 1))
    expect(textOf(one, '[data-test="na-count"]')).toBe(
      'Nothing new to look at · 1 still pending from before',
    )
  })

  it('says there is nothing to look at when nothing is pending', () => {
    const wrapper = mountBlock(NEEDS_ATTENTION_NONE)

    expect(textOf(wrapper, '[data-test="na-count"]')).toBe('Nothing to look at.')
    expect(wrapper.find('[data-test="needs-attention-groups"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="na-not-checked"]').exists()).toBe(false)
  })

  it('says it could not check what needs attention, never that there is nothing', () => {
    const { balanceMismatches: _list, ...withoutList } = NEEDS_ATTENTION_NEW
    // The backend's error, a block that does not match the contract, and no block at all.
    for (const raw of [NEEDS_ATTENTION_FAILED, withoutList, undefined]) {
      const wrapper = mountBlock(raw)

      const line = wrapper.find('[data-test="na-not-checked"]')
      expect(line.text()).toBe("Couldn't check what needs your attention.")
      expect(line.classes()).toContain('text-warning')
      expect(wrapper.find('[data-test="na-count"]').exists()).toBe(false)
      expect(wrapper.find('[data-test="needs-attention-groups"]').exists()).toBe(false)
      expect(wrapper.text()).not.toContain('Nothing')
    }
  })

  it('offers the way to Needs attention unless nothing is pending', async () => {
    for (const raw of [NEEDS_ATTENTION_NEW, NEEDS_ATTENTION_OLD_ONLY, NEEDS_ATTENTION_FAILED]) {
      const wrapper = mountBlock(raw)

      const link = wrapper.find('[data-test="na-go"]')
      expect(link.text()).toBe('See everything that needs attention')
      expect(link.element.tagName).toBe('A')
      expect(link.attributes('href')).toBe('/needs-attention')
      await link.trigger('click')
      expect(wrapper.emitted('go')).toHaveLength(1)
    }

    const nothing = mountBlock(NEEDS_ATTENTION_NONE)
    expect(nothing.find('[data-test="na-go"]').exists()).toBe(false)
    expect(nothing.find('a').exists()).toBe(false)
  })
})
