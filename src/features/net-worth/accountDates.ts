// The date line of each account in block E (feature 46): the `dataUntil` of its own entry
// in `GET /api/last-imports`, never the date of the whole app (`lastDataDate`, which the
// sentence of block A keeps using).

import type { LastImports } from '@/shared/last-imports'

import { dataUpTo } from './sentence'

/** Same text as the last imports window for an account without movements. */
export const NO_DATA_YET = 'No data yet'
export const DATE_NOT_AVAILABLE = 'Date not available'

/**
 * The line of each account by its id. `null` while the dates have not arrived: no
 * account shows a line yet. A failed request or an account the answer does not bring
 * gets `Date not available`.
 */
export function accountDateLines(
  accountIds: readonly number[],
  lastImports: LastImports | null,
  failed: boolean,
): Map<number, string> | null {
  if (!failed && lastImports === null) return null
  const dataUntil = new Map(
    (lastImports?.accounts ?? []).map((entry) => [entry.accountId, entry.dataUntil]),
  )
  return new Map(
    accountIds.map((id): [number, string] => {
      if (failed || !dataUntil.has(id)) return [id, DATE_NOT_AVAILABLE]
      const date = dataUntil.get(id) ?? null
      return [id, date === null ? NO_DATA_YET : dataUpTo(date)]
    }),
  )
}
