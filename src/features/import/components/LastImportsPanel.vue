<template>
  <div
    role="dialog"
    :aria-labelledby="titleId"
    class="fixed inset-x-3 top-[calc(var(--topbar-h)+0.5rem)] z-[var(--z-dropdown)] max-h-[70vh] overflow-y-auto rounded-lg border border-line-subtle bg-surface-card p-4 shadow-lg md:absolute md:inset-x-auto md:top-full md:right-0 md:mt-2 md:w-[26rem]"
    data-test="last-imports-panel"
  >
    <h2 :id="titleId" class="font-display text-base font-semibold text-ink-strong">
      {{ LAST_IMPORTS_TITLE }}
    </h2>

    <p v-if="isLoading" class="mt-3 text-sm text-ink-muted" data-test="last-imports-loading">
      Loading…
    </p>

    <div
      v-else-if="error"
      class="mt-3 flex flex-wrap items-center justify-between gap-3"
      data-test="last-imports-error"
    >
      <p class="text-sm text-ink-body">Couldn't load the last imports.</p>
      <BaseButton
        variant="secondary"
        size="sm"
        data-test="last-imports-retry"
        @click="emit('retry')"
      >
        Try again
      </BaseButton>
    </div>

    <template v-else-if="data">
      <p
        v-if="groups.length === 0"
        class="mt-3 text-sm text-ink-muted"
        data-test="last-imports-empty"
      >
        No accounts or products yet.
      </p>

      <section
        v-for="group in groups"
        :key="group.bank"
        class="mt-4 flex flex-col gap-2"
        data-test="last-imports-bank"
      >
        <h3
          class="text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase"
          data-test="last-imports-bank-label"
        >
          {{ group.label }}
        </h3>
        <ul class="flex flex-col gap-3">
          <LastImportLine v-for="line in group.lines" :key="line.key" :line="line" />
        </ul>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
// The content of the last imports window (feature 42): loading, failure, empty or the
// lines by bank. It only picks the state; texts and order come from lastImports.ts.
import { computed, useId } from 'vue'

import BaseButton from '@/shared/components/BaseButton.vue'
import type { AppError } from '@/shared/errors'
import type { LastImports } from '@/shared/last-imports'

import { LAST_IMPORTS_TITLE, bankGroups } from '../lastImports'
import LastImportLine from './LastImportLine.vue'

const props = defineProps<{
  data: LastImports | null
  isLoading: boolean
  error: AppError | null
}>()

const emit = defineEmits<{ retry: [] }>()

const titleId = useId()

const groups = computed(() => (props.data === null ? [] : bankGroups(props.data)))
</script>
