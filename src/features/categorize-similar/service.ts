// `GET /api/movements/:id/similar` (feature 45). Read only. The change of the ticked ones
// has no service of its own: it is `updateMovements` of `@/shared/movements`.

import { http } from '@/services/http'
import type { HttpClient } from '@/services/http'
import { MOVEMENTS_PATH } from '@/shared/movements'
import type { CategorySource } from '@/shared/movements'
import { createValidators } from '@/shared/validation'
import type { Validators } from '@/shared/validation'

import type { SimilarAnswer, SimilarMovement } from './types'

export const similarPath = (id: number): string => `${MOVEMENTS_PATH}/${id}/similar`

const CATEGORY_SOURCES: readonly CategorySource[] = ['manual', 'rule', 'closing']

const similarChecks = createValidators(`GET ${MOVEMENTS_PATH}/:id/similar`)

function parseItem(v: Validators, raw: unknown, path: string): SimilarMovement {
  const item = v.asObject(raw, path)
  return {
    movementId: v.asInteger(item.movementId, `${path}.movementId`),
    accountId: v.asInteger(item.accountId, `${path}.accountId`),
    description: v.asString(item.description, `${path}.description`),
    bookingDate: v.asDateOnly(item.bookingDate, `${path}.bookingDate`),
    amount: v.asDecimal(item.amount, `${path}.amount`),
    categoryId:
      item.categoryId === null ? null : v.asInteger(item.categoryId, `${path}.categoryId`),
    categoryName:
      item.categoryName === null ? null : v.asString(item.categoryName, `${path}.categoryName`),
    categorySource:
      item.categorySource === null
        ? null
        : v.asMember(item.categorySource, CATEGORY_SOURCES, `${path}.categorySource`),
  }
}

/** Maps `GET /api/movements/:id/similar`, or throws ValidationError. */
export function parseSimilar(raw: unknown): SimilarAnswer {
  const v = similarChecks
  const body = v.asObject(raw, 'response')
  const matchText = body.matchText === null ? null : v.asText(body.matchText, 'matchText')
  const movements = v
    .asArray(body.movements, 'movements')
    .map((item, i) => parseItem(v, item, `movements[${i}]`))
  // Without a text there is nothing to contain it: a list then is a drift.
  if (matchText === null && movements.length > 0) {
    v.reject('movements', 'an empty array when matchText is null')
  }
  return {
    movementId: v.asInteger(body.movementId, 'movementId'),
    matchText,
    movements,
  }
}

/** Which other movements contain the same text as this one. Writes nothing. */
export async function getSimilar(id: number, client: HttpClient = http): Promise<SimilarAnswer> {
  return parseSimilar(await client<unknown>(similarPath(id)))
}
