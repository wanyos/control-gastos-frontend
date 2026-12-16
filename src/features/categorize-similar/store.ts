import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import type { HttpClient } from '@/services/http'
import { MAX_IDS, updateMovements } from '@/shared/movements'

import { getSimilar } from './service'
import { chunksOf, initiallyTicked, withoutChosenCategory } from './texts'
import type { SimilarQuestionState, TouchedMovement } from './types'

/**
 * The question after a change of category of one movement (feature 45): which other
 * movements contain the same text, and the change of the ticked ones. It never creates
 * a rule. Review and Movements watch `changedRun` to read their list again, so the
 * dependency stays one way (design §1). Actions never throw.
 */
export const useCategorizeSimilarStore = defineStore('categorize-similar', () => {
  /** The question in view, or null. One at a time. */
  const question = ref<SimilarQuestionState | null>(null)
  /** The ticked ones are being sent: nothing else may change them (R15). */
  const isSending = computed(() => question.value?.step === 'sending')
  /** Goes up after a yes with at least one request accepted (R8). */
  const changedRun = ref(0)
  /** Goes up with every question asked and every close: a late answer is dropped. */
  let token = 0

  /** Closes the question without sending anything (R10); not while sending (R15). */
  function dismiss(): void {
    if (isSending.value) return
    token += 1
    question.value = null
  }

  /**
   * After the PATCH of one movement was accepted with a category: asks which other
   * movements contain its text and opens the question only when one with another
   * category is left (R1-R3). A failure, or an answer outside the contract, keeps the
   * change and says it could not check (R13).
   */
  async function ask(touched: TouchedMovement, client?: HttpClient): Promise<void> {
    if (isSending.value) return
    dismiss()
    const asked = token
    question.value = { step: 'asking', movementId: touched.movementId }
    try {
      const answer = await getSimilar(touched.movementId, client)
      if (asked !== token) return
      const movements = withoutChosenCategory(answer.movements, touched.categoryId)
      if (answer.matchText === null || movements.length === 0) {
        question.value = null
        return
      }
      question.value = {
        step: 'open',
        touched,
        matchText: answer.matchText,
        movements,
        ticked: initiallyTicked(movements),
      }
    } catch {
      if (asked !== token) return
      question.value = { step: 'failed', movementId: touched.movementId }
    }
  }

  /** Ticks or unticks one movement of the list, keeping the order of the list. */
  function toggle(movementId: number): void {
    const current = question.value
    if (current?.step !== 'open') return
    const ticked = new Set(current.ticked)
    if (ticked.has(movementId)) ticked.delete(movementId)
    else ticked.add(movementId)
    current.ticked = current.movements
      .map((movement) => movement.movementId)
      .filter((id) => ticked.has(id))
  }

  /**
   * The yes: sends the ticked ones with the chosen category and nothing else, 200 at most
   * per request, one after the other. The first failure stops the rest (R7, R9, R14).
   */
  async function accept(client?: HttpClient): Promise<void> {
    const current = question.value
    if (current?.step !== 'open' || current.ticked.length === 0) return
    const { touched, ticked } = current
    question.value = { ...current, step: 'sending' }
    let changed = 0
    let accepted = 0
    let failed = false
    for (const ids of chunksOf(ticked, MAX_IDS)) {
      try {
        const result = await updateMovements({ ids, categoryId: touched.categoryId }, client)
        changed += result.updated
        accepted += 1
      } catch {
        failed = true
        break
      }
    }
    if (accepted > 0) changedRun.value += 1
    question.value = failed
      ? { step: 'partial', categoryName: touched.categoryName, changed, total: ticked.length }
      : { step: 'done', categoryName: touched.categoryName, changed }
  }

  return { question, isSending, changedRun, ask, toggle, accept, dismiss }
})
