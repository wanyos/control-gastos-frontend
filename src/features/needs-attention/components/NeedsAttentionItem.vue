<template>
  <li
    class="flex flex-col gap-3 rounded-lg border border-line-subtle bg-surface-card p-4 shadow-sm sm:flex-row sm:items-start sm:justify-between"
    data-test="needs-attention-item"
    :data-kind="entry.kind"
    :data-key="key"
  >
    <!-- The three lists of movements -->
    <template v-if="movement !== null">
      <div class="flex min-w-0 flex-col gap-1">
        <span class="text-xs text-ink-muted" data-test="item-where">
          {{ movementWhere(movement) }}
        </span>
        <span
          lang="es"
          class="break-words text-sm font-semibold text-ink-strong"
          data-test="item-description"
        >
          {{ movement.description }}
        </span>
        <span v-if="note !== null" class="text-xs text-ink-muted" data-test="item-note">
          {{ note }}
        </span>
        <span v-if="cannotResolve" class="text-xs text-ink-muted" data-test="item-cannot-resolve">
          {{ CANNOT_RESOLVE }}
        </span>
      </div>
      <div class="flex shrink-0 flex-col items-end gap-2">
        <span
          class="font-mono text-base font-semibold tabular-nums"
          :class="movement.type === 'income' ? 'text-positive' : 'text-ink-strong'"
          data-test="item-amount"
        >
          {{ signedAmount(movement) }}
        </span>
        <RouterLink
          v-if="!readOnly && entry.kind === 'ownershipDoubtful'"
          :to="TRANSFERS_LINK"
          class="text-sm"
          data-test="item-open-transfers"
        >
          {{ OPEN_TRANSFERS }}
        </RouterLink>
        <RouterLink
          v-if="!readOnly && entry.kind === 'doubtfulDeposits'"
          :to="movementsLink(movement)"
          class="text-sm"
          data-test="item-see-in-movements"
        >
          {{ SEE_IN_MOVEMENTS }}
        </RouterLink>
      </div>
    </template>

    <!-- A group of transfers to match -->
    <template v-else-if="entry.kind === 'ambiguousTransfers'">
      <div class="flex min-w-0 flex-col gap-1">
        <span
          class="font-mono text-base font-semibold text-ink-strong tabular-nums"
          data-test="item-amount"
        >
          {{ formatMoney(entry.item.amount) }}
        </span>
        <ul class="flex flex-col gap-0.5">
          <li
            v-for="leg in entry.item.movements"
            :key="leg.id"
            lang="es"
            class="break-words text-sm text-ink-body"
            data-test="item-leg"
          >
            {{ ambiguousLine(leg) }}
          </li>
        </ul>
      </div>
      <RouterLink
        v-if="!readOnly"
        :to="TRANSFERS_LINK"
        class="shrink-0 text-sm"
        data-test="item-open-transfers"
      >
        {{ OPEN_TRANSFERS }}
      </RouterLink>
    </template>

    <!-- A balance mismatch -->
    <template v-else-if="entry.kind === 'balanceMismatches'">
      <div class="flex min-w-0 flex-col gap-1">
        <span class="text-xs text-ink-muted" data-test="item-where">
          {{ mismatchWhere(entry.item) }}
        </span>
        <span class="text-sm font-semibold text-ink-strong" data-test="item-check">
          {{ mismatchCheck(entry.item) }}
        </span>
        <span class="font-mono text-sm text-ink-strong tabular-nums" data-test="item-difference">
          {{ differenceLine(entry.item) }}
        </span>
        <span class="text-xs text-ink-muted" data-test="item-file">
          {{ fileLine(entry.item.file) }}
        </span>
        <span v-if="markFailed" class="text-sm text-negative" data-test="item-mark-failed">
          {{ MARK_FAILED }}
        </span>
      </div>
      <BaseButton
        v-if="!readOnly"
        variant="secondary"
        size="sm"
        :loading="marking"
        data-test="item-mark-reviewed"
        @click="emit('mark', entry.kind, entry.item.id)"
      >
        {{ MARK_REVIEWED }}
      </BaseButton>
    </template>

    <!-- A line the parser could not read -->
    <template v-else-if="entry.kind === 'unparsedRows'">
      <div class="flex min-w-0 flex-col gap-1">
        <span class="text-xs text-ink-muted" data-test="item-file">
          {{ fileLine(entry.item.file) }}
        </span>
        <span class="text-sm font-semibold text-ink-strong" data-test="item-line">
          {{ lineNumber(entry.item.row) }}
        </span>
        <span lang="es" class="break-words text-sm text-ink-body" data-test="item-reason">
          {{ entry.item.reason }}
        </span>
        <span v-if="markFailed" class="text-sm text-negative" data-test="item-mark-failed">
          {{ MARK_FAILED }}
        </span>
      </div>
      <BaseButton
        v-if="!readOnly"
        variant="secondary"
        size="sm"
        :loading="marking"
        data-test="item-mark-reviewed"
        @click="emit('mark', entry.kind, entry.item.id)"
      >
        {{ MARK_REVIEWED }}
      </BaseButton>
    </template>

    <!-- A stretch with no data -->
    <template v-else-if="entry.kind === 'gaps'">
      <div class="flex min-w-0 flex-col gap-1">
        <span class="text-sm font-semibold text-ink-strong" data-test="item-name">
          {{ gapName(entry.item) }}
        </span>
        <span class="text-sm text-warning" data-test="item-range">{{ gapRange(entry.item) }}</span>
        <span v-if="!readOnly" class="text-xs text-ink-muted" data-test="item-cannot-resolve">
          {{ CANNOT_RESOLVE }}
        </span>
      </div>
    </template>
  </li>
</template>

<script setup lang="ts">
// One element of what needs your attention (feature 43, design §4.3): what it is, and on
// the screen what can be done with it. With `readOnly` (the import report) no link, no
// button and no «can't be resolved» sentence: the report only shows what there is.
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import BaseButton from '@/shared/components/BaseButton.vue'
import { formatMoney } from '@/shared/money'
import type { Movement } from '@/shared/movements'

import {
  CANNOT_RESOLVE,
  MARK_FAILED,
  MARK_REVIEWED,
  OPEN_TRANSFERS,
  SEE_IN_MOVEMENTS,
  TRANSFERS_LINK,
  UNRESOLVABLE,
  ambiguousLine,
  differenceLine,
  entryKey,
  fileLine,
  gapName,
  gapRange,
  lineNumber,
  mismatchCheck,
  mismatchWhere,
  movementNote,
  movementWhere,
  movementsLink,
  signedAmount,
} from '../texts'
import type { NeedsAttentionEntry, ReviewableKind } from '../types'

const props = withDefaults(
  defineProps<{
    entry: NeedsAttentionEntry
    readOnly?: boolean
    /** Its PATCH is in flight: the button turns and cannot be pressed again. */
    marking?: boolean
    /** Its last PATCH failed (R12). */
    markFailed?: boolean
  }>(),
  { readOnly: false, marking: false, markFailed: false },
)

const emit = defineEmits<{ mark: [kind: ReviewableKind, id: number] }>()

const key = computed(() => entryKey(props.entry))

const movement = computed<Movement | null>(() => {
  const { entry } = props
  return entry.kind === 'ownershipDoubtful' ||
    entry.kind === 'uncertainPurchases' ||
    entry.kind === 'doubtfulDeposits'
    ? entry.item
    : null
})

const note = computed(() =>
  movement.value === null ? null : movementNote(props.entry.kind, movement.value),
)

const cannotResolve = computed(() => !props.readOnly && UNRESOLVABLE.has(props.entry.kind))
</script>
