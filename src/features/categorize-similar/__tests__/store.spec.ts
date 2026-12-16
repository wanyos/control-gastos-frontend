import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useCategorizeSimilarStore } from '../store'
import type { TouchedMovement } from '../types'
import {
  LEISURE_ID,
  NONE_LIKE,
  NO_TEXT,
  SUPERMARKET_ID,
  TOUCHED,
  TWENTY_FOUR,
  answer,
  bulkAnswer,
  deferred,
  fakeClient,
  httpError,
  manyLike,
  networkError,
  rejectWith,
  similarItem,
} from './fixtures'
import type { Answer, Call } from './fixtures'

const SIMILAR = `GET /api/movements/${TOUCHED.movementId}/similar`

/** Answers every bulk PATCH with the ids it got. */
const patchOk = (call: Call): Promise<unknown> => {
  const body = call.body as { ids: number[]; categoryId: number }
  return Promise.resolve(bulkAnswer(body.ids, body.categoryId))
}

const openWith = async (raw: unknown, extra: Record<string, Answer> = {}) => {
  const backend = fakeClient({ [SIMILAR]: answer(raw), PATCH: patchOk, ...extra })
  const store = useCategorizeSimilarStore()
  await store.ask(TOUCHED, backend.client)
  return { store, backend }
}

describe('categorize-similar store (feature 45)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('asks which movements contain the same text after a change of one movement', async () => {
    const reply = deferred()
    const backend = fakeClient({ [SIMILAR]: reply.answer })
    const store = useCategorizeSimilarStore()

    const asking = store.ask(TOUCHED, backend.client)
    expect(store.question).toEqual({ step: 'asking', movementId: TOUCHED.movementId })
    reply.resolve(TWENTY_FOUR)
    await asking

    expect(backend.calls).toEqual([{ path: '/api/movements/7120/similar', method: 'GET' }])
    const question = store.question
    if (question?.step !== 'open') throw new Error('no question')
    expect(question.touched).toEqual(TOUCHED)
    expect(question.matchText).toBe('fruteria los olivos norte')
    expect(question.movements).toHaveLength(24)
    expect(question.ticked).toEqual(question.movements.map((m) => m.movementId))
    expect(backend.writes()).toEqual([])
  })

  it('opens no question when there is no text or no other movement is left', async () => {
    for (const raw of [NO_TEXT, NONE_LIKE]) {
      const { store, backend } = await openWith(raw)
      expect(store.question).toBeNull()
      expect(backend.writes()).toEqual([])
    }

    // The 24 already have Supermercado: choosing it leaves nobody in the list (R2).
    const backend = fakeClient({ [SIMILAR]: answer(TWENTY_FOUR) })
    const store = useCategorizeSimilarStore()
    const supermarket: TouchedMovement = {
      ...TOUCHED,
      categoryId: SUPERMARKET_ID,
      categoryName: 'Supermercado',
    }
    await store.ask(supermarket, backend.client)
    expect(store.question).toBeNull()
    expect(backend.writes()).toEqual([])
  })

  it('leaves out of the list the ones that already have the chosen category', async () => {
    const raw = {
      ...TWENTY_FOUR,
      movements: [
        similarItem(801),
        similarItem(802, { categoryId: LEISURE_ID, categoryName: 'Ocio' }),
        similarItem(803, { categoryId: null, categoryName: null, categorySource: null }),
      ],
    }
    const { store } = await openWith(raw)

    const question = store.question
    if (question?.step !== 'open') throw new Error('no question')
    expect(question.movements.map((m) => m.movementId)).toEqual([801, 803])
  })

  it('saying yes sends only the ticked ids and the category, 200 at most per request', async () => {
    const { store, backend } = await openWith(manyLike(206, 9000))
    store.toggle(8999)

    await store.accept(backend.client)

    const writes = backend.writes()
    expect(writes.map((call) => `${call.method} ${call.path}`)).toEqual([
      'PATCH /api/movements',
      'PATCH /api/movements',
    ])
    const bodies = writes.map((call) => call.body as Record<string, unknown>)
    for (const body of bodies) {
      expect(Object.keys(body).sort()).toEqual(['categoryId', 'ids'])
      expect(body.categoryId).toBe(LEISURE_ID)
    }
    const sent = bodies.flatMap((body) => body.ids as number[])
    expect(bodies.map((body) => (body.ids as number[]).length)).toEqual([200, 5])
    expect(sent).not.toContain(8999)
    expect(sent).not.toContain(TOUCHED.movementId)
    expect(new Set(sent).size).toBe(205)
  })

  it('leaves unticked the ones set by hand and sends nothing with none ticked', async () => {
    const raw = { ...TWENTY_FOUR, movements: [similarItem(801, { categorySource: 'manual' })] }
    const { store, backend } = await openWith(raw)

    const question = store.question
    if (question?.step !== 'open') throw new Error('no question')
    expect(question.ticked).toEqual([])
    await store.accept(backend.client)
    expect(backend.writes()).toEqual([])
    expect(store.question?.step).toBe('open')

    store.toggle(801)
    await store.accept(backend.client)
    expect(backend.writes().map((call) => call.body)).toEqual([
      { ids: [801], categoryId: LEISURE_ID },
    ])
  })

  it('after yes says how many changed and makes Review and Movements ask again', async () => {
    const { store, backend } = await openWith(TWENTY_FOUR)
    expect(store.changedRun).toBe(0)

    await store.accept(backend.client)

    expect(store.question).toEqual({ step: 'done', categoryName: 'Ocio', changed: 24 })
    expect(store.changedRun).toBe(1)
  })

  it('saying no or another write closes the question and sends nothing', async () => {
    const { store, backend } = await openWith(TWENTY_FOUR)

    store.dismiss()
    expect(store.question).toBeNull()
    await store.accept(backend.client)
    expect(backend.writes()).toEqual([])

    // Another change of one movement: the question of the first one is gone.
    await store.ask(TOUCHED, backend.client)
    expect(store.question?.step).toBe('open')
    const other = fakeClient({ GET: answer(NO_TEXT) })
    await store.ask({ ...TOUCHED, movementId: 7121 }, other.client)
    expect(store.question).toBeNull()
    expect(backend.writes()).toEqual([])
    expect(other.writes()).toEqual([])
    expect(store.changedRun).toBe(0)
  })

  it('never sends a rule request, saying yes or no', async () => {
    const yes = await openWith(TWENTY_FOUR)
    await yes.store.accept(yes.backend.client)

    setActivePinia(createPinia())
    const no = await openWith(TWENTY_FOUR)
    no.store.dismiss()

    for (const calls of [yes.backend.calls, no.backend.calls]) {
      expect(calls.some((call) => call.path.startsWith('/api/category-rules'))).toBe(false)
      expect(calls.every((call) => call.path.startsWith('/api/movements'))).toBe(true)
    }
  })

  it('a failed or unreadable check keeps the change and says it could not check', async () => {
    const failures = [
      rejectWith(networkError()),
      rejectWith(httpError(404, 'NOT_FOUND')),
      answer({ ...TWENTY_FOUR, movements: [similarItem(801, { categorySource: 'import' })] }),
      answer({ movementId: 7120, matchText: null, movements: [similarItem(801)] }),
    ]
    for (const reply of failures) {
      setActivePinia(createPinia())
      const backend = fakeClient({ [SIMILAR]: reply })
      const store = useCategorizeSimilarStore()

      await expect(store.ask(TOUCHED, backend.client)).resolves.toBeUndefined()

      expect(store.question).toEqual({ step: 'failed', movementId: TOUCHED.movementId })
      // Nothing undoes the change already saved: no write at all.
      expect(backend.writes()).toEqual([])
    }
  })

  it('a failed request stops the rest and says how many changed and how many not', async () => {
    let patches = 0
    const failSecond = (call: Call): Promise<unknown> => {
      patches += 1
      return patches === 2 ? Promise.reject(httpError(400, 'VALIDATION_ERROR')) : patchOk(call)
    }
    const { store, backend } = await openWith(manyLike(450, 9000), { PATCH: failSecond })

    await expect(store.accept(backend.client)).resolves.toBeUndefined()

    expect(backend.writes()).toHaveLength(2)
    expect(store.question).toEqual({
      step: 'partial',
      categoryName: 'Ocio',
      changed: 200,
      total: 450,
    })
    expect(store.changedRun).toBe(1)
  })

  it('a failure of the first request changes nothing and asks no screen again', async () => {
    const { store, backend } = await openWith(manyLike(205, 9000), {
      PATCH: rejectWith(networkError()),
    })

    await store.accept(backend.client)

    expect(backend.writes()).toHaveLength(1)
    expect(store.question).toEqual({
      step: 'partial',
      categoryName: 'Ocio',
      changed: 0,
      total: 205,
    })
    expect(store.changedRun).toBe(0)
  })

  it('a second yes while sending sends nothing', async () => {
    const reply = deferred()
    const { store, backend } = await openWith(TWENTY_FOUR, { PATCH: reply.answer })

    const first = store.accept(backend.client)
    expect(store.question?.step).toBe('sending')
    expect(store.isSending).toBe(true)
    const second = store.accept(backend.client)
    // Nor may anything else close or change it while it travels.
    store.dismiss()
    store.toggle(7100)
    void store.ask({ ...TOUCHED, movementId: 7121 }, backend.client)
    expect(store.question?.step).toBe('sending')

    reply.resolve(bulkAnswer([7100], LEISURE_ID))
    await Promise.all([first, second])

    expect(backend.writes()).toHaveLength(1)
    expect(backend.calls.filter((call) => call.method === 'GET')).toHaveLength(1)
    const sent = backend.writes()[0]?.body as { ids: number[] } | undefined
    expect(sent?.ids).toHaveLength(24)
    expect(store.isSending).toBe(false)
  })

  it('drops an answer that is no longer the last one', async () => {
    const late = deferred()
    const backend = fakeClient({
      [SIMILAR]: late.answer,
      'GET /api/movements/7121/similar': answer({ ...TWENTY_FOUR, movementId: 7121 }),
    })
    const store = useCategorizeSimilarStore()

    const first = store.ask(TOUCHED, backend.client)
    await store.ask({ ...TOUCHED, movementId: 7121 }, backend.client)
    late.resolve(NONE_LIKE)
    await first

    const question = store.question
    if (question?.step !== 'open') throw new Error('no question')
    expect(question.touched.movementId).toBe(7121)

    // An answer that arrives after a no is dropped too.
    const afterNo = deferred()
    const again = fakeClient({ [SIMILAR]: afterNo.answer })
    const pending = store.ask(TOUCHED, again.client)
    store.dismiss()
    afterNo.resolve(TWENTY_FOUR)
    await pending
    expect(store.question).toBeNull()

    // And a late failure does not paint the line of the failed check.
    const failing = deferred()
    const third = fakeClient({ [SIMILAR]: failing.answer })
    const lost = store.ask(TOUCHED, third.client)
    store.dismiss()
    failing.resolve(Promise.reject(networkError()))
    await lost
    expect(store.question).toBeNull()
  })
})
