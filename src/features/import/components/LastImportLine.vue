<template>
  <li class="flex flex-col gap-0.5" data-test="last-import-line">
    <p class="text-sm text-ink-strong">
      <span data-test="last-import-name">{{ line.name }}</span>
      <template v-if="line.typeLabel">
        <span class="text-ink-muted" aria-hidden="true"> · </span>
        <span class="text-ink-muted" data-test="last-import-type">{{ line.typeLabel }}</span>
      </template>
    </p>
    <p class="text-xs text-ink-muted" data-test="last-import-dates">
      <template v-for="(part, index) in withDates(line.dates)" :key="index">
        <span v-if="part.isDate" class="font-mono tabular-nums">{{ part.text }}</span>
        <template v-else>{{ part.text }}</template>
      </template>
    </p>
    <p
      v-for="gap in line.gaps"
      :key="gap"
      class="flex items-center gap-1 text-xs text-warning"
      data-test="last-import-gap"
    >
      <TriangleAlert :size="12" class="shrink-0" aria-hidden="true" />
      <span>
        <template v-for="(part, index) in withDates(gap)" :key="index">
          <span v-if="part.isDate" class="font-mono tabular-nums">{{ part.text }}</span>
          <template v-else>{{ part.text }}</template>
        </template>
      </span>
    </p>
  </li>
</template>

<script setup lang="ts">
// One line of the last imports window (feature 42): an account or a product, its dates
// and one amber line per gap. Dates go in the mono font, the words around them do not.
import { TriangleAlert } from '@lucide/vue'

import type { LastImportsLine } from '../lastImports'

defineProps<{ line: LastImportsLine }>()

/** A date as formatDate writes it: `15 Oct 2026`, `1 Sept 2026`. */
const DATE = /(\d{1,2} \p{L}+ \d{4})/u

/** The text cut around its dates; the visible text stays the same. */
const withDates = (text: string) =>
  text
    .split(DATE)
    .map((part, index) => ({ text: part, isDate: index % 2 === 1 }))
    .filter((part) => part.text !== '')
</script>
