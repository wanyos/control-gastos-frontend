import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'

import LastImportsButton from '../components/LastImportsButton.vue'
import { deferred, json, jsonResponse, networkDown } from './fixtures'
import type { Answer } from './fixtures'
import { GET_LAST_IMPORTS, lastImports, mockLastImports } from './lastImportsFixtures'

/** The button as the topbar holds it, inside a <header>, with something else on the page. */
const Page = defineComponent({
  render: () =>
    h('div', [
      h('header', [h(LastImportsButton)]),
      h('main', { 'data-test': 'outside' }, 'The rest of the page'),
    ]),
})

let wrapper: VueWrapper | undefined

async function mountPage() {
  wrapper = mount(Page, { attachTo: document.body })
  await flushPromises()
  return wrapper
}

/** Each call takes the next answer of the list. */
const inTurn = (...answers: Answer[]): Answer => {
  let index = 0
  return () => answers[index++]!()
}

const buttonOf = (page: VueWrapper) => page.get('[data-test="last-imports-button"]')
const panelOf = (page: VueWrapper) => page.find('[data-test="last-imports-panel"]')

describe('LastImportsButton (feature 42)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('opens the last imports window from the small button next to Import', async () => {
    mockLastImports(json(lastImports()))
    const page = await mountPage()

    const button = buttonOf(page)
    // Only an icon, named Last imports.
    expect(button.text()).toBe('')
    expect(button.find('svg').exists()).toBe(true)
    expect(button.attributes('aria-label')).toBe('Last imports')
    expect(button.attributes('title')).toBe('Last imports')
    expect(button.attributes('aria-haspopup')).toBe('dialog')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(panelOf(page).exists()).toBe(false)

    await button.trigger('click')
    await flushPromises()

    const panel = panelOf(page)
    expect(panel.exists()).toBe(true)
    expect(panel.attributes('role')).toBe('dialog')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(button.attributes('aria-controls')).toBe(panel.attributes('id'))
    const title = page.get(`[id="${panel.attributes('aria-labelledby')}"]`)
    expect(title.text()).toBe('Last imports')
    // Below the button: inside the same box the button hangs from.
    const box = page.get('[data-test="last-imports"]')
    expect(box.classes()).toContain('relative')
    expect(box.element.contains(panel.element)).toBe(true)
    expect(panel.findAll('[data-test="last-import-line"]')).toHaveLength(5)
  })

  it('asks the last imports once each time the window opens, never on mount', async () => {
    const api = mockLastImports(json(lastImports()))
    const page = await mountPage()

    expect(api.calls).toEqual([])

    await buttonOf(page).trigger('click')
    await flushPromises()
    expect(api.calls).toEqual([GET_LAST_IMPORTS])
    // GET, no body and no query.
    expect(api.requests[0]?.init?.method).toBeUndefined()
    expect(api.requests[0]?.init?.body).toBeUndefined()
    expect(api.requests[0]?.url.search).toBe('')

    // Closing does not ask; opening again does, once.
    await buttonOf(page).trigger('click')
    await flushPromises()
    expect(api.calls).toEqual([GET_LAST_IMPORTS])

    await buttonOf(page).trigger('click')
    await flushPromises()
    expect(api.calls).toEqual([GET_LAST_IMPORTS, GET_LAST_IMPORTS])
  })

  it('shows Loading while the answer of this opening has not arrived', async () => {
    const answer = deferred()
    mockLastImports(answer.answer)
    const page = await mountPage()

    await buttonOf(page).trigger('click')

    expect(page.get('[data-test="last-imports-loading"]').text()).toBe('Loading…')
    expect(page.find('[data-test="last-import-line"]').exists()).toBe(false)

    answer.resolve(jsonResponse(lastImports()))
    await flushPromises()
    expect(page.find('[data-test="last-imports-loading"]').exists()).toBe(false)
    expect(page.findAll('[data-test="last-import-line"]')).toHaveLength(5)
  })

  it('closes the last imports window on a click outside or on the button again', async () => {
    mockLastImports(json(lastImports()))
    const page = await mountPage()

    // A click outside.
    await buttonOf(page).trigger('click')
    await flushPromises()
    expect(panelOf(page).exists()).toBe(true)
    // A click inside the window does not close it.
    await page.get('[data-test="last-imports-panel"] h2').trigger('pointerdown')
    expect(panelOf(page).exists()).toBe(true)

    await page.get('[data-test="outside"]').trigger('pointerdown')
    expect(panelOf(page).exists()).toBe(false)
    expect(buttonOf(page).attributes('aria-expanded')).toBe('false')

    // The button again.
    await buttonOf(page).trigger('click')
    await flushPromises()
    expect(panelOf(page).exists()).toBe(true)
    await buttonOf(page).trigger('pointerdown')
    await buttonOf(page).trigger('click')
    expect(panelOf(page).exists()).toBe(false)
    expect(buttonOf(page).attributes('aria-expanded')).toBe('false')

    // Closed, a click outside does nothing.
    await page.get('[data-test="outside"]').trigger('pointerdown')
    expect(panelOf(page).exists()).toBe(false)
  })

  it('closes the last imports window on Escape and leaves the focus on the button', async () => {
    mockLastImports(json(lastImports()))
    const page = await mountPage()

    await buttonOf(page).trigger('click')
    await flushPromises()
    page.get('[data-test="last-imports-panel"] h2').element.setAttribute('tabindex', '-1')
    ;(page.get('[data-test="last-imports-panel"] h2').element as HTMLElement).focus()
    expect(document.activeElement).not.toBe(buttonOf(page).element)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()

    expect(panelOf(page).exists()).toBe(false)
    expect(buttonOf(page).attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(buttonOf(page).element)

    // Another key does not close it.
    await buttonOf(page).trigger('click')
    await flushPromises()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()
    expect(panelOf(page).exists()).toBe(true)
  })

  it('asks the last imports again on Try again', async () => {
    const api = mockLastImports(inTurn(networkDown, json(lastImports())))
    const page = await mountPage()

    await buttonOf(page).trigger('click')
    await flushPromises()
    expect(page.get('[data-test="last-imports-error"]').text()).toContain(
      "Couldn't load the last imports.",
    )
    expect(api.count()).toBe(1)

    await page.get('[data-test="last-imports-retry"]').trigger('click')
    await flushPromises()

    expect(api.count()).toBe(2)
    expect(panelOf(page).exists()).toBe(true)
    expect(page.find('[data-test="last-imports-error"]').exists()).toBe(false)
    expect(page.findAll('[data-test="last-import-line"]')).toHaveLength(5)
  })

  it('stops listening outside once it is gone', async () => {
    mockLastImports(json(lastImports()))
    const page = await mountPage()
    await buttonOf(page).trigger('click')
    await flushPromises()
    const removed = vi.spyOn(document, 'removeEventListener')

    page.unmount()
    wrapper = undefined

    expect(removed).toHaveBeenCalledWith('pointerdown', expect.any(Function), true)
    expect(removed).toHaveBeenCalledWith('keydown', expect.any(Function))
  })
})
