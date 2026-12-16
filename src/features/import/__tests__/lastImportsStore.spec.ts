import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'

import { ApiError, ValidationError } from '@/shared/errors'
import { parseLastImports } from '@/shared/last-imports'

import { useLastImportsStore } from '../lastImportsStore'
import { deferred, json, jsonResponse, networkDown } from './fixtures'
import type { Answer } from './fixtures'
import { emptyLastImports, lastImports, mockLastImports } from './lastImportsFixtures'

/** Each call takes the next answer of the list. */
const inTurn = (...answers: Answer[]): Answer => {
  let index = 0
  return () => answers[index++]!()
}

describe('useLastImportsStore (feature 42)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('starts empty and asks nothing until load (R3)', () => {
    const api = mockLastImports(json(lastImports()))
    const store = useLastImportsStore()

    expect(store.data).toBeNull()
    expect(store.isLoading).toBe(false)
    expect(store.error).toBeNull()
    expect(api.count()).toBe(0)
  })

  it('is loading while the answer has not arrived, then keeps the data (R6)', async () => {
    const answer = deferred()
    const api = mockLastImports(answer.answer)
    const store = useLastImportsStore()

    const loading = store.load()

    expect(store.isLoading).toBe(true)
    expect(store.data).toBeNull()
    expect(api.count()).toBe(1)

    answer.resolve(jsonResponse(lastImports()))
    await loading

    expect(store.isLoading).toBe(false)
    expect(store.error).toBeNull()
    expect(store.data).toEqual(parseLastImports(lastImports()))
  })

  it('keeps an empty answer as data, not as an error (R14)', async () => {
    mockLastImports(json(emptyLastImports()))
    const store = useLastImportsStore()

    await store.load()

    expect(store.data).toEqual(emptyLastImports())
    expect(store.error).toBeNull()
  })

  it('keeps the error without throwing when the request fails (R12)', async () => {
    mockLastImports(networkDown)
    const store = useLastImportsStore()

    await expect(store.load()).resolves.toBeUndefined()

    expect(store.error).toBeInstanceOf(ApiError)
    expect(store.data).toBeNull()
    expect(store.isLoading).toBe(false)
  })

  it('keeps a 500 and an answer out of contract as errors (R12)', async () => {
    mockLastImports(json({ statusCode: 500, code: 'INTERNAL', message: 'Error interno' }, 500))
    const store = useLastImportsStore()
    await store.load()
    expect(store.error).toBeInstanceOf(ApiError)

    vi.restoreAllMocks()
    mockLastImports(json({ ...lastImports(), accounts: 'none' }))
    await store.load()
    expect(store.error).toBeInstanceOf(ValidationError)
    expect(store.data).toBeNull()
  })

  it('clears the data and the error when it asks again (R13)', async () => {
    const second = deferred()
    mockLastImports(inTurn(networkDown, second.answer))
    const store = useLastImportsStore()
    await store.load()
    expect(store.error).not.toBeNull()

    const again = store.load()

    expect(store.error).toBeNull()
    expect(store.data).toBeNull()
    expect(store.isLoading).toBe(true)

    second.resolve(jsonResponse(lastImports()))
    await again
    expect(store.data).not.toBeNull()

    // And a new load drops the data of the last one while it waits.
    const third = deferred()
    vi.restoreAllMocks()
    mockLastImports(third.answer)
    void store.load()
    expect(store.data).toBeNull()
    expect(store.isLoading).toBe(true)
  })

  it('does not let an old answer overwrite the one of a new opening', async () => {
    const first = deferred()
    const second = deferred()
    mockLastImports(inTurn(first.answer, second.answer))
    const store = useLastImportsStore()

    const old = store.load()
    const fresh = store.load()

    second.resolve(jsonResponse(emptyLastImports()))
    await fresh
    expect(store.data).toEqual(emptyLastImports())

    first.resolve(jsonResponse(lastImports()))
    await old
    await flushPromises()

    expect(store.data).toEqual(emptyLastImports())
    expect(store.isLoading).toBe(false)

    // An old failure does not overwrite it either.
    const late = deferred()
    const latest = deferred()
    vi.restoreAllMocks()
    mockLastImports(inTurn(late.answer, latest.answer))
    const stale = store.load()
    const current = store.load()
    late.resolve(jsonResponse({ statusCode: 500, message: 'Error interno' }, { status: 500 }))
    await stale
    expect(store.error).toBeNull()
    expect(store.isLoading).toBe(true)
    latest.resolve(jsonResponse(lastImports()))
    await current
    expect(store.error).toBeNull()
    expect(store.data).toEqual(parseLastImports(lastImports()))
  })
})
