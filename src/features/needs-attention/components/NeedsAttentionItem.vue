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
        <template v-if="mark !== null">
          <span
            v-if="mark.note !== null"
            lang="es"
            class="break-words text-sm text-ink-body"
            data-test="item-looked-at-note"
          >
            {{ mark.note }}
          </span>
          <span class="text-xs text-ink-muted" data-test="item-looked-at-day">
            {{ lookedAtDay(mark.at) }}
          </span>
        </template>
        <LookedAtNoteForm
          v-if="isFormOpen"
          class="mt-2"
          :saving="looking"
          @save="look"
          @cancel="isFormOpen = false"
        />
        <span v-if="lookFailed" class="text-sm text-negative" data-test="item-look-failed">
          {{ LOOK_FAILED }}
        </span>
        <span v-if="removeFailed" class="text-sm text-negative" data-test="item-remove-failed">
          {{ REMOVE_FAILED }}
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
          v-if="!readOnly && mark === null && entry.kind === 'doubtfulDeposits'"
          :to="movementsLink(movement)"
          class="text-sm"
          data-test="item-see-in-movements"
        >
          {{ SEE_IN_MOVEMENTS }}
        </RouterLink>
        <BaseButton
          v-if="canLook && !isFormOpen"
          variant="secondary"
          size="sm"
          data-test="item-mark-looked-at"
          @click="isFormOpen = true"
        >
          {{ MARK_LOOKED_AT }}
        </BaseButton>
        <BaseButton
          v-if="canRemove && mark !== null"
          variant="secondary"
          size="sm"
          :loading="removing"
          data-test="item-remove-mark"
          @click="emit('remove', mark.id)"
        >
          {{ REMOVE_MARK }}
        </BaseButton>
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
        <span v-if="cannotResolve" class="text-xs text-ink-muted" data-test="item-cannot-resolve">
          {{ CANNOT_RESOLVE }}
        </span>
        <template v-if="mark !== null">
          <span
            v-if="mark.note !== null"
            lang="es"
            class="break-words text-sm text-ink-body"
            data-test="item-looked-at-note"
          >
            {{ mark.note }}
          </span>
          <span class="text-xs text-ink-muted" data-test="item-looked-at-day">
            {{ lookedAtDay(mark.at) }}
          </span>
        </template>
        <LookedAtNoteForm
          v-if="isFormOpen"
          class="mt-2"
          :saving="looking"
          @save="look"
          @cancel="isFormOpen = false"
        />
        <span v-if="lookFailed" class="text-sm text-negative" data-test="item-look-failed">
          {{ LOOK_FAILED }}
        </span>
        <span v-if="removeFailed" class="text-sm text-negative" data-test="item-remove-failed">
          {{ REMOVE_FAILED }}
        </span>
      </div>
      <BaseButton
        v-if="canLook && !isFormOpen"
        variant="secondary"
        size="sm"
        data-test="item-mark-looked-at"
        @click="isFormOpen = true"
      >
        {{ MARK_LOOKED_AT }}
      </BaseButton>
      <BaseButton
        v-if="canRemove && mark !== null"
        variant="secondary"
        size="sm"
        :loading="removing"
        data-test="item-remove-mark"
        @click="emit('remove', mark.id)"
      >
        {{ REMOVE_MARK }}
      </BaseButton>
    </template>
  </li>
</template>

<script setup lang="ts">
// One element of what needs your attention (feature 43, design §4.3): what it is, and on
// the screen what can be done with it. With `readOnly` (the import report) no link, no
// button and no «can't be resolved» sentence: the report only shows what there is.
// Feature 44: the three kinds that cannot be resolved can be marked as looked at, with an
// optional note; with a `mark` the element is painted as already looked at.
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import BaseButton from '@/shared/components/BaseButton.vue'
import { formatMoney } from '@/shared/money'
import type { Movement } from '@/shared/movements'

import {
  CANNOT_RESOLVE,
  LOOKABLE,
  LOOK_FAILED,
  MARK_FAILED,
  MARK_LOOKED_AT,
  MARK_REVIEWED,
  OPEN_TRANSFERS,
  REMOVE_FAILED,
  REMOVE_MARK,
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
  lookedAtDay,
  lookedAtKey,
  mismatchCheck,
  mismatchWhere,
  movementNote,
  movementWhere,
  movementsLink,
  signedAmount,
} from '../texts'
import type { LookedAtMark, NeedsAttentionEntry, PendingLookable, ReviewableKind } from '../types'
import LookedAtNoteForm from './LookedAtNoteForm.vue'

const props = withDefaults(
  defineProps<{
    entry: NeedsAttentionEntry
    readOnly?: boolean
    /** Its PATCH is in flight: the button turns and cannot be pressed again. */
    marking?: boolean
    /** Its last PATCH failed (R12). */
    markFailed?: boolean
    /** Set when the element is already looked at (feature 44): painted with its mark. */
    mark?: LookedAtMark | null
    /** Its POST of a mark is in flight / failed (feature 44). */
    looking?: boolean
    lookFailed?: boolean
    /** Its DELETE of the mark is in flight / failed (feature 44). */
    removing?: boolean
    removeFailed?: boolean
  }>(),
  {
    readOnly: false,
    marking: false,
    markFailed: false,
    mark: null,
    looking: false,
    lookFailed: false,
    removing: false,
    removeFailed: false,
  },
)

const emit = defineEmits<{
  mark: [kind: ReviewableKind, id: number]
  look: [entry: PendingLookable, note: string]
  remove: [markId: number]
}>()

const key = computed(() => (props.mark === null ? entryKey(props.entry) : lookedAtKey(props.mark)))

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

const cannotResolve = computed(
  () => !props.readOnly && props.mark === null && UNRESOLVABLE.has(props.entry.kind),
)

/** Pending, on the screen, and of the three kinds the backend lets you mark. */
const lookable = computed<PendingLookable | null>(() => {
  const { entry } = props
  if (props.readOnly || props.mark !== null || !LOOKABLE.has(entry.kind)) return null
  return entry.kind === 'uncertainPurchases' ||
    entry.kind === 'doubtfulDeposits' ||
    entry.kind === 'gaps'
    ? entry
    : null
})

const canLook = computed(() => lookable.value !== null)
const canRemove = computed(() => !props.readOnly)

/** The note field is open: local to each element, nothing is sent until `Save`. */
const isFormOpen = ref(false)

function look(text: string): void {
  if (lookable.value !== null) emit('look', lookable.value, text)
}
</script>
