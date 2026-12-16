// Frontend types for the question about the movements with the same text (feature 45),
// written from gastos-backend/docs/api-contract.md → `GET /api/movements/:id/similar`.
// Types are not shared between features (docs/architecture.md): only `shared/` is imported.

import type { CategorySource, DateOnly, DecimalString } from '@/shared/movements'

/** One of the other movements that contain the same text, as the contract sends it. */
export interface SimilarMovement {
  movementId: number
  accountId: number
  description: string
  bookingDate: DateOnly
  /** Positive, as the contract sends it; the sign comes from the touched movement. */
  amount: DecimalString
  categoryId: number | null
  categoryName: string | null
  categorySource: CategorySource | null
}

/** What `GET /api/movements/:id/similar` answers. */
export interface SimilarAnswer {
  movementId: number
  /** Null when the movement is neutral or no text comes out of it; then `movements` is []. */
  matchText: string | null
  movements: SimilarMovement[]
}

/** What the screen needs of the touched movement, after its PATCH was accepted. */
export interface TouchedMovement {
  movementId: number
  /** A neutral one never gets here: it takes no category. */
  type: 'expense' | 'income'
  categoryId: number
  categoryName: string
}

/** What the question is showing right now. */
export type SimilarQuestionState =
  | { step: 'asking'; movementId: number }
  | { step: 'failed'; movementId: number }
  | {
      step: 'open'
      touched: TouchedMovement
      matchText: string
      movements: SimilarMovement[]
      ticked: number[]
    }
  | {
      step: 'sending'
      touched: TouchedMovement
      matchText: string
      movements: SimilarMovement[]
      ticked: number[]
    }
  | { step: 'done'; categoryName: string; changed: number }
  | { step: 'partial'; categoryName: string; changed: number; total: number }
