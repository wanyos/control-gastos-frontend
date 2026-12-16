// The English texts of the question about the movements with the same text, and the
// pure helpers behind it (feature 45, design §7).

import { CLOSING_SOURCE_LABEL } from '@/shared/movements'
import type { CategorySource } from '@/shared/movements'

import type { SimilarMovement } from './types'

export const ONLY_THIS_ONE = 'No, only this one'
export const NO_CATEGORY = 'No category'
export const CHECK_FAILED = "Couldn't check for other movements like this one."

const movementsWord = (count: number): string => (count === 1 ? 'movement' : 'movements')

/** `24 other movements contain "…". Change them to Ocio too?` */
export function questionHeadline(count: number, matchText: string, category: string): string {
  return count === 1
    ? `1 other movement contains "${matchText}". Change it to ${category} too?`
    : `${count} other movements contain "${matchText}". Change them to ${category} too?`
}

/** `Change 24 movements` · `Change 1 movement`. */
export function changeButtonLabel(count: number): string {
  return `Change ${count} ${movementsWord(count)}`
}

/** Where the category came from; null when there is none. */
export function sourceLabel(source: CategorySource | null): string | null {
  switch (source) {
    case 'manual':
      return 'Set by you'
    case 'rule':
      return 'Set by a rule'
    case 'closing':
      return CLOSING_SOURCE_LABEL
    default:
      return null
  }
}

/** `Changed 24 other movements to Ocio.` */
export function changedLine(count: number, category: string): string {
  return `Changed ${count} other ${movementsWord(count)} to ${category}.`
}

/** `Changed 200 of 370 movements to Ocio. Couldn't change the other 170.` */
export function partialLine(changed: number, total: number, category: string): string {
  return (
    `Changed ${changed} of ${total} ${movementsWord(total)} to ${category}. ` +
    `Couldn't change the other ${total - changed}.`
  )
}

/** Every movement ticked except the ones set by hand (R6). */
export function initiallyTicked(movements: readonly SimilarMovement[]): number[] {
  return movements
    .filter((movement) => movement.categorySource !== 'manual')
    .map((movement) => movement.movementId)
}

/** The ones that already have the chosen category are left out, and do not count (R2). */
export function withoutChosenCategory(
  movements: readonly SimilarMovement[],
  categoryId: number,
): SimilarMovement[] {
  return movements.filter((movement) => movement.categoryId !== categoryId)
}

/** Splits the ids in pieces of `size` at most, keeping their order (R7). */
export function chunksOf(ids: readonly number[], size: number): number[][] {
  const chunks: number[][] = []
  for (let start = 0; start < ids.length; start += size) {
    chunks.push(ids.slice(start, start + size))
  }
  return chunks
}
