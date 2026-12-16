import { vi } from 'vitest'

import { ApiError, API_HTTP, API_NETWORK } from '@/shared/errors'

import type { TouchedMovement } from '../types'

// Raw API payloads for the question about the movements with the same text (feature 45),
// shaped like gastos-backend/docs/api-contract.md → `GET /api/movements/:id/similar` and
// `PATCH /api/movements`. They stay raw JSON: the tests push them through the service,
// which is what proves the boundary checks. Every value is invented.

/** The example of the contract, as written there (it is invented in the contract too). */
export const CONTRACT_EXAMPLE = {
  movementId: 512,
  matchText: 'papeleria inventada',
  movements: [
    {
      movementId: 530,
      accountId: 3,
      description: 'PAPELERIA INVENTADA TDA 0388',
      bookingDate: '2026-08-21',
      amount: '6.85',
      categoryId: null,
      categoryName: null,
      categorySource: null,
    },
    {
      movementId: 497,
      accountId: 5,
      description: 'Compra Papelería Inventada 2291',
      bookingDate: '2026-07-09',
      amount: '14.30',
      categoryId: 4,
      categoryName: 'Otros gastos',
      categorySource: 'closing',
    },
    {
      movementId: 461,
      accountId: 3,
      description: 'PAPELERIA INVENTADA TDA 0417',
      bookingDate: '2026-06-02',
      amount: '3.95',
      categoryId: 12,
      categoryName: 'Material de oficina',
      categorySource: 'manual',
    },
  ],
}

export const SUPERMARKET_ID = 4
export const LEISURE_ID = 9

/** The touched movement of the 24: an expense just set to Ocio by hand. */
export const TOUCHED: TouchedMovement = {
  movementId: 7120,
  type: 'expense',
  categoryId: LEISURE_ID,
  categoryName: 'Ocio',
}

const AMOUNTS = ['12.47', '8.93', '21.05', '4.60', '17.38', '9.72', '33.16', '6.29']

/** One element of `movements`: the eight fields of the contract, nothing more. */
export const similarItem = (
  movementId: number,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> => ({
  movementId,
  accountId: movementId % 2 === 0 ? 2 : 5,
  description: `FRUTERIA LOS OLIVOS NORTE ${String(1000 + (movementId % 9000)).padStart(4, '0')}`,
  bookingDate: `2026-${String(1 + (movementId % 11)).padStart(2, '0')}-${String(1 + (movementId % 27)).padStart(2, '0')}`,
  amount: AMOUNTS[movementId % AMOUNTS.length] ?? '12.47',
  categoryId: SUPERMARKET_ID,
  categoryName: 'Supermercado',
  categorySource: 'rule',
  ...overrides,
})

/**
 * An answer with the shape of a real one (2026-12-16): one text, 24 others, all with the
 * same category set by a rule, exactly the eight fields per element. Values invented.
 */
export const TWENTY_FOUR = {
  movementId: TOUCHED.movementId,
  matchText: 'fruteria los olivos norte',
  movements: Array.from({ length: 24 }, (_, i) => similarItem(7100 - i * 13)),
}

/** An answer of `count` others, ids from `firstId` going down. */
export const manyLike = (count: number, firstId = 9000): Record<string, unknown> => ({
  movementId: TOUCHED.movementId,
  matchText: 'fruteria los olivos norte',
  movements: Array.from({ length: count }, (_, i) => similarItem(firstId - i)),
})

/** No text comes out of the description (or the movement is neutral). */
export const NO_TEXT = { movementId: TOUCHED.movementId, matchText: null, movements: [] }

/** A text, but no other movement contains it. */
export const NONE_LIKE = {
  movementId: TOUCHED.movementId,
  matchText: 'fruteria los olivos norte',
  movements: [],
}

const ACCOUNT = {
  id: 2,
  iban: 'ES1120950000000000004417',
  bank: 'caixabank',
  alias: 'caixabank ···1332',
  type: 'checking',
}

/** One movement as `PATCH /api/movements` answers it, already with the new category. */
const patchedMovement = (id: number, categoryId: number): Record<string, unknown> => ({
  id,
  type: 'expense',
  bookingDate: '2026-05-14',
  valueDate: '2026-05-14',
  amount: '12.47',
  description: 'FRUTERIA LOS OLIVOS NORTE 4471',
  balanceAfter: null,
  currency: 'EUR',
  note: null,
  accountId: 2,
  account: ACCOUNT,
  categoryId,
  categorySource: 'manual',
  category: { id: categoryId, name: 'Ocio', kind: 'expense', parentId: null },
  paymentMethod: null,
  origin: 'imported',
  status: 'confirmed',
  transferId: null,
  excludedFromTotals: false,
  daySequence: 1,
  createdAt: '2026-05-15T08:12:00.000Z',
  updatedAt: '2026-12-16T10:41:00.000Z',
})

/** What `PATCH /api/movements` answers for these ids. */
export const bulkAnswer = (
  ids: readonly number[],
  categoryId: number,
): Record<string, unknown> => ({
  updated: ids.length,
  movements: ids.map((id) => patchedMovement(id, categoryId)),
})

export const httpError = (status: number, code: string): ApiError =>
  new ApiError(`HTTP ${status}: error inventado`, API_HTTP, { status, apiCode: code })

export const networkError = (): ApiError =>
  new ApiError('Network request failed: /api/movements', API_NETWORK)

export interface Call {
  path: string
  method: string
  body?: unknown
}

export type Answer = (call: Call) => Promise<unknown>

/**
 * A fake HTTP client that records every call; nothing touches `fetch`. The answer is
 * looked up by `METHOD path` and then by `METHOD`; anything else throws.
 */
export function fakeClient(answers: Record<string, Answer | undefined> = {}) {
  const calls: Call[] = []
  const client = vi.fn<(path: string, init?: RequestInit) => Promise<unknown>>(
    async (path, init) => {
      const call: Call = {
        path,
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
      }
      calls.push(call)
      const answer = answers[`${call.method} ${call.path}`] ?? answers[call.method]
      if (!answer) throw new Error(`unexpected ${call.method} ${call.path}`)
      return answer(call)
    },
  )
  return {
    client: client as unknown as <T>(path: string, init?: RequestInit) => Promise<T>,
    calls,
    writes: () => calls.filter((call) => call.method !== 'GET'),
  }
}

export const answer =
  (body: unknown): Answer =>
  () =>
    Promise.resolve(body)

export const rejectWith =
  (error: unknown): Answer =>
  () =>
    Promise.reject(error)

/** A response that only arrives when the test says so. */
export function deferred<T = unknown>() {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>((r) => {
    resolve = r
  })
  return { answer: (() => promise) as Answer, resolve }
}
