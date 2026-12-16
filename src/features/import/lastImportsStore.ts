import { ref } from 'vue'
import { defineStore } from 'pinia'

import type { HttpClient } from '@/services/http'
import { toAppError } from '@/shared/errors'
import type { AppError } from '@/shared/errors'
import { getLastImports } from '@/shared/last-imports'
import type { LastImports } from '@/shared/last-imports'

/**
 * The last imports window (feature 42): asked each time it opens, never on its own.
 * `load` never throws: a failure lives in `error`.
 */
export const useLastImportsStore = defineStore('lastImports', () => {
  const data = ref<LastImports | null>(null)
  const isLoading = ref(false)
  const error = ref<AppError | null>(null)

  // Only the latest load writes: an answer that arrives after closing and opening again
  // must not overwrite the new one.
  let run = 0

  async function load(client?: HttpClient): Promise<void> {
    const current = ++run
    isLoading.value = true
    error.value = null
    data.value = null
    try {
      const result = await getLastImports(client)
      if (current !== run) return
      data.value = result
    } catch (rejection) {
      if (current !== run) return
      error.value = toAppError(rejection)
    } finally {
      if (current === run) isLoading.value = false
    }
  }

  return { data, isLoading, error, load }
})
