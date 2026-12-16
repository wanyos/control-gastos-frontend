import { ref } from 'vue'
import { defineStore } from 'pinia'

import type { HttpClient } from '@/services/http'
import { toAppError } from '@/shared/errors'
import type { AppError } from '@/shared/errors'
import { getLastImports } from '@/shared/last-imports'
import type { LastImports } from '@/shared/last-imports'

import { getNetWorth } from './service'
import type { NetWorth } from './types'

/**
 * Holds the raw net worth; views derive groups and texts through pure functions.
 * Since feature 46 it also holds `GET /api/last-imports`, for the date of each account,
 * with its own error: `isLoading` and `error` stay those of the net worth.
 */
export const useNetWorthStore = defineStore('netWorth', () => {
  const netWorth = ref<NetWorth | null>(null)
  const isLoading = ref(false)
  const error = ref<AppError | null>(null)
  /** `null` with no error while the dates have not arrived. */
  const lastImports = ref<LastImports | null>(null)
  const lastImportsError = ref<AppError | null>(null)

  // Only the latest load writes the dates: an answer that arrives late must not overwrite
  // the one of a newer load.
  let datesRun = 0

  async function loadNetWorth(client?: HttpClient): Promise<void> {
    isLoading.value = true
    error.value = null
    try {
      netWorth.value = await getNetWorth(client)
    } catch (rejection) {
      netWorth.value = null
      error.value = toAppError(rejection)
    } finally {
      isLoading.value = false
    }
  }

  async function loadLastImports(client?: HttpClient): Promise<void> {
    const current = ++datesRun
    lastImports.value = null
    lastImportsError.value = null
    try {
      const result = await getLastImports(client)
      if (current === datesRun) lastImports.value = result
    } catch (rejection) {
      if (current === datesRun) lastImportsError.value = toAppError(rejection)
    }
  }

  /**
   * Asks both at once; the net worth is painted as soon as it arrives, without waiting
   * for the dates. Never rethrows: each failure lives in its own error.
   */
  async function load(client?: HttpClient): Promise<void> {
    await Promise.all([loadNetWorth(client), loadLastImports(client)])
  }

  return { netWorth, isLoading, error, lastImports, lastImportsError, load }
})
