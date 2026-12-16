import { describe, it, expect } from 'vitest'

import { ApiError, ValidationError } from '@/shared/errors'

import { getSimilar, parseSimilar, similarPath } from '../service'
import {
  CONTRACT_EXAMPLE,
  NO_TEXT,
  TWENTY_FOUR,
  answer,
  fakeClient,
  httpError,
  rejectWith,
  similarItem,
} from './fixtures'

describe('categorize-similar service (feature 45)', () => {
  it('maps the similar answer of the contract example', () => {
    const parsed = parseSimilar(CONTRACT_EXAMPLE)

    expect(parsed.movementId).toBe(512)
    expect(parsed.matchText).toBe('papeleria inventada')
    expect(parsed.movements).toEqual([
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
    ])
  })

  it('maps an answer with the shape of a real one: 24 others set by a rule', () => {
    const parsed = parseSimilar(TWENTY_FOUR)

    expect(parsed.movements).toHaveLength(24)
    expect(parsed.movements.every((m) => m.categorySource === 'rule')).toBe(true)
    expect(parsed.movements.every((m) => m.categoryName === 'Supermercado')).toBe(true)
  })

  it('maps an answer without text and without movements', () => {
    expect(parseSimilar(NO_TEXT)).toEqual({ movementId: 7120, matchText: null, movements: [] })
  })

  it('rejects a similar answer that does not match the contract', () => {
    const broken: unknown[] = [
      null,
      [],
      { ...CONTRACT_EXAMPLE, movementId: '512' },
      { ...CONTRACT_EXAMPLE, matchText: 12 },
      { ...CONTRACT_EXAMPLE, matchText: '' },
      { ...CONTRACT_EXAMPLE, movements: null },
      { ...CONTRACT_EXAMPLE, matchText: null },
      { ...CONTRACT_EXAMPLE, movements: [similarItem(1, { amount: -6.85 })] },
      { ...CONTRACT_EXAMPLE, movements: [similarItem(1, { amount: '-6.85x' })] },
      { ...CONTRACT_EXAMPLE, movements: [similarItem(1, { bookingDate: '21/08/2026' })] },
      { ...CONTRACT_EXAMPLE, movements: [similarItem(1, { categorySource: 'import' })] },
      { ...CONTRACT_EXAMPLE, movements: [similarItem(1, { categoryId: '4' })] },
      { ...CONTRACT_EXAMPLE, movements: [similarItem(1, { categoryName: undefined })] },
      { ...CONTRACT_EXAMPLE, movements: [similarItem(1, { accountId: undefined })] },
      { ...CONTRACT_EXAMPLE, movements: [similarItem(1, { description: undefined })] },
      { ...CONTRACT_EXAMPLE, movements: [similarItem(1, { movementId: 1.5 })] },
    ]

    for (const raw of broken) {
      expect(() => parseSimilar(raw)).toThrow(ValidationError)
    }
  })

  it('asks GET /api/movements/:id/similar with no body and writes nothing', async () => {
    const backend = fakeClient({ 'GET /api/movements/512/similar': answer(CONTRACT_EXAMPLE) })

    const parsed = await getSimilar(512, backend.client)

    expect(similarPath(512)).toBe('/api/movements/512/similar')
    expect(backend.calls).toEqual([{ path: '/api/movements/512/similar', method: 'GET' }])
    expect(parsed.movements).toHaveLength(3)
  })

  it('lets a failure of the request through as it came', async () => {
    const backend = fakeClient({ GET: rejectWith(httpError(404, 'NOT_FOUND')) })

    await expect(getSimilar(999, backend.client)).rejects.toBeInstanceOf(ApiError)
  })
})
