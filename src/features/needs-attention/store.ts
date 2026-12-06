import { ref } from 'vue'
import { defineStore } from 'pinia'

import type { HttpClient } from '@/services/http'
import { toAppError } from '@/shared/errors'
import type { AppError } from '@/shared/errors'

import { getNeedsAttention, markMismatchReviewed, markUnreadLineReviewed } from './service'
import { markKey } from './texts'
import type { NeedsAttention, ReviewableKind } from './types'

const withKey = (set: ReadonlySet<string>, key: string): ReadonlySet<string> =>
  new Set([...set, key])

const withoutKey = (set: ReadonlySet<string>, key: string): ReadonlySet<string> =>
  new Set([...set].filter((one) => one !== key))

/**
 * What needs your attention (feature 43, design §5). Asked each time the screen opens,
 * and again after an import only if it was already read: nothing is asked when the app
 * loads. Marking as reviewed takes the element off the list without asking again; the
 * next opening reads the truth anyway.
 */
export const useNeedsAttentionStore = defineStore('needs-attention', () => {
  const data = ref<NeedsAttention | null>(null)
  const isLoading = ref(false)
  const error = ref<AppError | null>(null)
  /** Keys `kind:id` with a PATCH in flight. */
  const marking = ref<ReadonlySet<string>>(new Set())
  /** Keys `kind:id` whose last PATCH failed. */
  const markErrors = ref<ReadonlySet<string>>(new Set())

  // Only the latest read may keep its answer: a retry can overtake a slow first read.
  let run = 0

  /** Reads everything that needs attention. Never throws: a failure stays in `error` (R16). */
  async function load(client?: HttpClient): Promise<void> {
    const current = ++run
    isLoading.value = true
    error.value = null
    try {
      const read = await getNeedsAttention(client)
      if (current !== run) return
      data.value = read
    } catch (rejection) {
      if (current !== run) return
      data.value = null
      error.value = toAppError(rejection)
    } finally {
      if (current === run) isLoading.value = false
    }
  }

  /** After an import: asks again only when the screen already has something read (R7). */
  async function refreshIfLoaded(client?: HttpClient): Promise<void> {
    if (data.value === null) return
    await load(client)
  }

  /** One click, one PATCH: never sent on its own (R11, R12). */
  async function markReviewed(kind: ReviewableKind, id: number, client?: HttpClient) {
    const key = markKey(kind, id)
    if (marking.value.has(key)) return
    marking.value = withKey(marking.value, key)
    markErrors.value = withoutKey(markErrors.value, key)
    try {
      if (kind === 'balanceMismatches') {
        await markMismatchReviewed(id, client)
      } else {
        await markUnreadLineReviewed(id, client)
      }
      takeOff(kind, id)
    } catch {
      markErrors.value = withKey(markErrors.value, key)
    } finally {
      marking.value = withoutKey(marking.value, key)
    }
  }

  function takeOff(kind: ReviewableKind, id: number): void {
    const current = data.value
    if (current === null) return
    const lists = { ...current.lists }
    let removed = 0
    if (kind === 'balanceMismatches') {
      const kept = lists.balanceMismatches.filter((one) => one.id !== id)
      removed = lists.balanceMismatches.length - kept.length
      lists.balanceMismatches = kept
    } else {
      const kept = lists.unparsedRows.filter((one) => one.id !== id)
      removed = lists.unparsedRows.length - kept.length
      lists.unparsedRows = kept
    }
    data.value = { lists, total: current.total - removed }
  }

  return { data, isLoading, error, marking, markErrors, load, refreshIfLoaded, markReviewed }
})
