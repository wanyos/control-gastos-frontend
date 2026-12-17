// The three reads of the month at a glance (feature 25) and the read of a run of
// months (feature 26). All of them are `GET /api/movements` through the shared reader:
// no function here takes a method or a body, so there is no way to write from this
// feature (C1).

import { staysOutUnmarked } from '@/features/statement/actions'
import { STATEMENT_PAGE_SIZE, monthRange } from '@/features/statement/months'
import type { HttpClient } from '@/services/http'
import { getMovements } from '@/shared/movements'
import type { MovementPage } from '@/shared/movements'

import type { DateOnly, MonthFigures, MonthKey, PeriodTotals, Uncategorized } from './types'

/** The statement's own question, with no filters: that is why the figures match it (R5). */
export async function getMonthFigures(month: MonthKey, client?: HttpClient): Promise<MonthFigures> {
  const page = await getMovements({ ...monthRange(month), pageSize: 1 }, client)
  return { month, totals: page.totals, movementCount: page.pagination.total }
}

/**
 * The month's spending with no category (R12): the backend's amount, and how many
 * movements add up in it. No filter of the contract leaves out every movement that does
 * not count (money between your accounts, investment purchases, deposit openings), so
 * they are all read and counted with the statement's own rule (roadmap, loose end 60).
 */
export async function getUncategorizedSpending(
  month: MonthKey,
  client?: HttpClient,
): Promise<Uncategorized> {
  const read = (page: number): Promise<MovementPage> =>
    getMovements(
      {
        ...monthRange(month),
        type: 'expense',
        uncategorized: true,
        transfer: 'none',
        excluded: 'none',
        page,
        pageSize: STATEMENT_PAGE_SIZE,
      },
      client,
    )
  // The first one says how many are left: the backend refuses a page past the last.
  const first = await read(1)
  const others = await Promise.all(
    Array.from({ length: Math.max(first.pagination.totalPages - 1, 0) }, (_, i) => read(i + 2)),
  )
  // By id: a movement written between two reads may come in both pages.
  const counted = new Set(
    [first, ...others]
      .flatMap((page) => page.movements)
      .filter((movement) => !staysOutUnmarked(movement))
      .map((movement) => movement.id),
  )
  return { amount: first.totals.expense, count: counted.size }
}

/** The list comes `bookingDate DESC`: its first movement is the newest of the base (R8). */
export async function getLatestBookingDate(client?: HttpClient): Promise<DateOnly | null> {
  const page = await getMovements({ pageSize: 1 }, client)
  return page.movements[0]?.bookingDate ?? null
}

/**
 * The totals of every month from `from` to `to`, both included, in ONE request: the
 * backend adds up over the whole range, so nothing is summed here (feature 26, R11).
 */
export async function getPeriodTotals(
  from: MonthKey,
  to: MonthKey,
  client?: HttpClient,
): Promise<PeriodTotals> {
  const page = await getMovements(
    { from: monthRange(from).from, to: monthRange(to).to, pageSize: 1 },
    client,
  )
  return { from, to, totals: page.totals, movementCount: page.pagination.total }
}
