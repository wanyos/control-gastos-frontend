import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

import { formatDate, formatMoney } from '@/shared/money'

import SimilarQuestion from '../components/SimilarQuestion.vue'
import { parseSimilar } from '../service'
import type { SimilarQuestionState, TouchedMovement } from '../types'
import { CONTRACT_EXAMPLE, TOUCHED, TWENTY_FOUR } from './fixtures'

const EXAMPLE = parseSimilar(CONTRACT_EXAMPLE)
const MANY = parseSimilar(TWENTY_FOUR)

const openOn = (
  answer = MANY,
  ticked: number[] = answer.movements.map((m) => m.movementId),
  touched: TouchedMovement = TOUCHED,
  step: 'open' | 'sending' = 'open',
): SimilarQuestionState => ({
  step,
  touched,
  matchText: answer.matchText ?? '',
  movements: answer.movements,
  ticked,
})

const mountQuestion = (question: SimilarQuestionState) =>
  mount(SimilarQuestion, { props: { question } })

const ACCEPT = '[data-test="similar-accept"]'
const DISMISS = '[data-test="similar-dismiss"]'
const ITEM = '[data-test="similar-item"]'
const BOX = '[data-test="similar-tick"] input'

describe('SimilarQuestion (feature 45)', () => {
  // The component is dumb: it never asks anything itself. Any request would make the test
  // fail through the no-network setup (src/__tests__/no-network.ts).
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows how many there are and lists them before anything is changed', () => {
    const wrapper = mountQuestion(openOn())

    expect(wrapper.get('[data-test="similar-headline"]').text()).toBe(
      '24 other movements contain "fruteria los olivos norte". Change them to Ocio too?',
    )
    const list = wrapper.get('[data-test="similar-list"]')
    expect(list.classes()).toEqual(expect.arrayContaining(['max-h-72', 'overflow-y-auto']))
    expect(wrapper.findAll(ITEM)).toHaveLength(24)
    expect(wrapper.get(ACCEPT).text()).toBe('Change 24 movements')
    expect(wrapper.get(DISMISS).text()).toBe('No, only this one')
    // Painting it sends nothing: the change waits for the yes.
    expect(wrapper.emitted()).not.toHaveProperty('accept')
    expect(wrapper.emitted()).not.toHaveProperty('toggle')
  })

  it('shows the date, description, signed amount, category and source of each movement', () => {
    const wrapper = mountQuestion(openOn(EXAMPLE, [530, 497]))
    const items = wrapper.findAll(ITEM)
    const field = (index: number, name: string) =>
      items[index]?.find(`[data-test="similar-${name}"]`)

    expect(items).toHaveLength(3)
    expect(field(0, 'date')?.text()).toBe(formatDate('2026-08-21'))
    expect(field(0, 'description')?.text()).toBe('PAPELERIA INVENTADA TDA 0388')
    expect(field(0, 'description')?.attributes('lang')).toBe('es')
    // The touched one is an expense: every amount goes with a minus in front.
    expect(field(0, 'amount')?.text()).toBe(formatMoney('-6.85'))
    expect(field(0, 'category')?.text()).toBe('No category')
    expect(field(0, 'source')?.exists()).toBe(false)

    expect(field(1, 'amount')?.text()).toBe(formatMoney('-14.30'))
    expect(field(1, 'category')?.text()).toBe('Otros gastos')
    expect(field(1, 'source')?.text()).toBe('Set when the import was closed')

    expect(field(2, 'category')?.text()).toBe('Material de oficina')
    expect(field(2, 'source')?.text()).toBe('Set by you')

    const byRule = mountQuestion(openOn()).findAll(ITEM)[0]
    expect(byRule?.get('[data-test="similar-source"]').text()).toBe('Set by a rule')

    const income = mountQuestion(openOn(EXAMPLE, [530], { ...TOUCHED, type: 'income' }))
    expect(income.findAll(ITEM)[0]?.get('[data-test="similar-amount"]').text()).toBe(
      formatMoney('6.85'),
    )
  })

  it('ticks and unticks each movement and the button counts the ticked ones', async () => {
    const wrapper = mountQuestion(openOn(EXAMPLE, [530, 497]))
    const boxes = wrapper.findAll(BOX)

    expect(boxes.map((box) => (box.element as HTMLInputElement).checked)).toEqual([
      true,
      true,
      false,
    ])
    expect(wrapper.get(ACCEPT).text()).toBe('Change 2 movements')

    await boxes[0]?.setValue(false)
    await boxes[2]?.setValue(true)
    expect(wrapper.emitted('toggle')).toEqual([[530], [461]])

    await wrapper.setProps({ question: openOn(EXAMPLE, [497]) })
    expect(wrapper.get(ACCEPT).text()).toBe('Change 1 movement')
    await wrapper.get(ACCEPT).trigger('click')
    expect(wrapper.emitted('accept')).toHaveLength(1)

    await wrapper.setProps({ question: openOn(EXAMPLE, []) })
    expect(wrapper.get(ACCEPT).text()).toBe('Change 0 movements')
    expect(wrapper.get(ACCEPT).attributes('disabled')).toBeDefined()
    await wrapper.get(ACCEPT).trigger('click')
    expect(wrapper.emitted('accept')).toHaveLength(1)

    await wrapper.get(DISMISS).trigger('click')
    expect(wrapper.emitted('dismiss')).toHaveLength(1)
  })

  it('paints the line of how many changed, the partial line and the failed check', () => {
    const done = mountQuestion({ step: 'done', categoryName: 'Ocio', changed: 23 })
    expect(done.text()).toBe('Changed 23 other movements to Ocio.')
    expect(done.find('[data-test="similar-question"]').exists()).toBe(false)

    const one = mountQuestion({ step: 'done', categoryName: 'Ocio', changed: 1 })
    expect(one.text()).toBe('Changed 1 other movement to Ocio.')

    const partial = mountQuestion({
      step: 'partial',
      categoryName: 'Ocio',
      changed: 200,
      total: 370,
    })
    expect(partial.get('[data-test="similar-partial"]').text()).toBe(
      "Changed 200 of 370 movements to Ocio. Couldn't change the other 170.",
    )

    const failed = mountQuestion({ step: 'failed', movementId: TOUCHED.movementId })
    expect(failed.get('[data-test="similar-check-failed"]').text()).toBe(
      "Couldn't check for other movements like this one.",
    )

    // While the answer is on its way nothing is painted (R3).
    const asking = mountQuestion({ step: 'asking', movementId: TOUCHED.movementId })
    expect(asking.text()).toBe('')
  })

  it('keeps its buttons off while sending', async () => {
    const wrapper = mountQuestion(openOn(MANY, undefined, TOUCHED, 'sending'))

    expect(wrapper.get(ACCEPT).attributes('disabled')).toBeDefined()
    expect(wrapper.get(ACCEPT).attributes('aria-busy')).toBe('true')
    expect(wrapper.get(DISMISS).attributes('disabled')).toBeDefined()
    const boxes = wrapper.findAll(BOX)
    expect(boxes).toHaveLength(24)
    expect(boxes.every((box) => box.attributes('disabled') !== undefined)).toBe(true)

    await wrapper.get(ACCEPT).trigger('click')
    await wrapper.get(DISMISS).trigger('click')
    expect(wrapper.emitted()).not.toHaveProperty('accept')
    expect(wrapper.emitted()).not.toHaveProperty('dismiss')
  })
})
