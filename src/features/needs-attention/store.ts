import { ref } from 'vue'
import { defineStore } from 'pinia'

import type { HttpClient } from '@/services/http'
import { ApiError, toAppError } from '@/shared/errors'
import type { AppError } from '@/shared/errors'

import {
  getNeedsAttention,
  markLookedAt as sendLookedAt,
  markMismatchReviewed,
  markUnreadLineReviewed,
  removeLookedAt,
} from './service'
import { entryKey, lookedAtKey, markKey } from './texts'
import type { NeedsAttention, PendingLookable, ReviewableKind } from './types'

const withKey = (set: ReadonlySet<string>, key: string): ReadonlySet<string> =>
  new Set([...set, key])

const withoutKey = (set: ReadonlySet<string>, key: string): ReadonlySet<string> =>
  new Set([...set].filter((one) => one !== key))

/** The answers that mean the list had changed in between (feature 44, R13). */
const hasStatus = (rejection: unknown, statuses: readonly number[]): boolean =>
  rejection instanceof ApiError &&
  rejection.status !== undefined &&
  statuses.includes(rejection.status)

/**
 * What needs your attention (feature 43, design §5). Asked each time the screen opens,
 * and again after an import only if it was already read: nothing is asked when the app
 * loads. Marking as reviewed takes the element off the list without asking again; the
 * next opening reads the truth anyway. Marking as looked at, or removing that mark
 * (feature 44), reads the whole list again instead: what is marked is never kept here.
 */
export const useNeedsAttentionStore = defineStore('needs-attention', () => {
  const data = ref<NeedsAttention | null>(null)
  const isLoading = ref(false)
  const error = ref<AppError | null>(null)
  /** Keys `kind:id` with a PATCH in flight. */
  const marking = ref<ReadonlySet<string>>(new Set())
  /** Keys `kind:id` whose last PATCH failed. */
  const markErrors = ref<ReadonlySet<string>>(new Set())
  /** Keys of pending elements with a POST of a mark in flight, and those whose POST failed. */
  const looking = ref<ReadonlySet<string>>(new Set())
  const lookErrors = ref<ReadonlySet<string>>(new Set())
  /** Keys `lookedAt:<id>` with a DELETE in flight, and those whose DELETE failed. */
  const removing = ref<ReadonlySet<string>>(new Set())
  const removeErrors = ref<ReadonlySet<string>>(new Set())
  /** The last mark or removal found the list changed, and it was read again (R13). */
  const listChanged = ref(false)

  // Only the latest read may keep its answer: a retry can overtake a slow first read.
  let run = 0

  /** Reads everything that needs attention. Never throws: a failure stays in `error` (R16). */
  async function load(client?: HttpClient): Promise<void> {
    const current = ++run
    isLoading.value = true
    error.value = null
    listChanged.value = false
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

  /**
   * Reads again after a mark or a removal, without `Loading…`: what was on the screen
   * stays until the answer arrives (feature 44, R6). The latest read wins, as in `load`.
   */
  async function reread(client?: HttpClient): Promise<void> {
    const current = ++run
    try {
      const read = await getNeedsAttention(client)
      if (current !== run) return
      data.value = read
      error.value = null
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

  /** `Save` of the note: one POST per element at a time, then the list read again (R5, R6). */
  async function markLookedAt(entry: PendingLookable, note: string, client?: HttpClient) {
    const key = entryKey(entry)
    if (looking.value.has(key)) return
    looking.value = withKey(looking.value, key)
    lookErrors.value = withoutKey(lookErrors.value, key)
    listChanged.value = false
    try {
      try {
        await sendLookedAt(entry, note, client)
      } catch (rejection) {
        if (!hasStatus(rejection, [404, 409])) {
          lookErrors.value = withKey(lookErrors.value, key)
          return
        }
        listChanged.value = true
      }
      await reread(client)
    } finally {
      looking.value = withoutKey(looking.value, key)
    }
  }

  /** `Remove mark`: one DELETE per mark at a time, then the list read again (R9, R6). */
  async function removeMark(markId: number, client?: HttpClient) {
    const key = lookedAtKey({ id: markId })
    if (removing.value.has(key)) return
    removing.value = withKey(removing.value, key)
    removeErrors.value = withoutKey(removeErrors.value, key)
    listChanged.value = false
    try {
      try {
        await removeLookedAt(markId, client)
      } catch (rejection) {
        if (!hasStatus(rejection, [404])) {
          removeErrors.value = withKey(removeErrors.value, key)
          return
        }
        listChanged.value = true
      }
      await reread(client)
    } finally {
      removing.value = withoutKey(removing.value, key)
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
    data.value = { ...current, lists, total: current.total - removed }
  }

  return {
    data,
    isLoading,
    error,
    marking,
    markErrors,
    looking,
    lookErrors,
    removing,
    removeErrors,
    listChanged,
    load,
    refreshIfLoaded,
    markReviewed,
    markLookedAt,
    removeMark,
  }
})
