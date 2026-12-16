<template>
  <section
    v-if="question.step === 'open' || question.step === 'sending'"
    class="mt-2 flex flex-col gap-3 rounded-md border border-line-subtle bg-surface-card px-3 py-3"
    :aria-label="headline"
    data-test="similar-question"
  >
    <p class="text-sm font-semibold text-ink-strong" data-test="similar-headline">
      {{ headline }}
    </p>

    <ul
      class="flex max-h-72 flex-col gap-1 overflow-y-auto"
      data-test="similar-list"
      :aria-busy="isSending || undefined"
    >
      <li
        v-for="movement in question.movements"
        :key="movement.movementId"
        class="flex items-baseline gap-3 rounded-md bg-surface-sunken px-3 py-1.5 text-sm"
        data-test="similar-item"
      >
        <BaseCheckbox
          :model-value="isTicked(movement.movementId)"
          label=""
          :aria-label="movement.description"
          :disabled="isSending"
          data-test="similar-tick"
          @update:model-value="emit('toggle', movement.movementId)"
        />
        <span
          class="shrink-0 font-mono text-xs tabular-nums text-ink-muted"
          data-test="similar-date"
        >
          {{ formatDate(movement.bookingDate) }}
        </span>
        <span
          lang="es"
          class="min-w-0 flex-1 break-words text-ink-body"
          data-test="similar-description"
        >
          {{ movement.description }}
        </span>
        <span class="shrink-0 font-mono tabular-nums text-ink-strong" data-test="similar-amount">
          {{ amountOf(movement.amount) }}
        </span>
        <span class="flex shrink-0 flex-col items-end text-xs">
          <span class="text-ink-body" data-test="similar-category">
            {{ movement.categoryName ?? NO_CATEGORY }}
          </span>
          <span
            v-if="sourceLabel(movement.categorySource)"
            class="text-ink-muted"
            data-test="similar-source"
          >
            {{ sourceLabel(movement.categorySource) }}
          </span>
        </span>
      </li>
    </ul>

    <div class="flex flex-wrap items-center gap-3">
      <BaseButton
        size="sm"
        :disabled="question.ticked.length === 0"
        :loading="isSending"
        data-test="similar-accept"
        @click="onAccept"
      >
        {{ changeButtonLabel(question.ticked.length) }}
      </BaseButton>
      <BaseButton
        variant="secondary"
        size="sm"
        :disabled="isSending"
        data-test="similar-dismiss"
        @click="emit('dismiss')"
      >
        {{ ONLY_THIS_ONE }}
      </BaseButton>
    </div>
  </section>

  <p
    v-else-if="question.step === 'done'"
    class="mt-2 text-sm text-ink-body"
    role="status"
    data-test="similar-changed"
  >
    {{ changedLine(question.changed, question.categoryName) }}
  </p>

  <p
    v-else-if="question.step === 'partial'"
    class="mt-2 text-sm text-negative"
    role="status"
    data-test="similar-partial"
  >
    {{ partialLine(question.changed, question.total, question.categoryName) }}
  </p>

  <p
    v-else-if="question.step === 'failed'"
    class="mt-2 text-sm text-negative"
    role="status"
    data-test="similar-check-failed"
  >
    {{ CHECK_FAILED }}
  </p>
</template>

<script setup lang="ts">
// The question about the other movements that contain the same text (feature 45): how
// many, which ones with a box each, and the yes or the no. Dumb: it paints the state of
// the store and emits; nothing is asked or sent from here. The `asking` step paints
// nothing (R3: no answer yet, no text).
import { computed } from 'vue'

import BaseButton from '@/shared/components/BaseButton.vue'
import BaseCheckbox from '@/shared/components/BaseCheckbox.vue'
import { formatDate, formatMoney } from '@/shared/money'
import type { DecimalString } from '@/shared/movements'

import {
  CHECK_FAILED,
  NO_CATEGORY,
  ONLY_THIS_ONE,
  changeButtonLabel,
  changedLine,
  partialLine,
  questionHeadline,
  sourceLabel,
} from '../texts'
import type { SimilarQuestionState } from '../types'

const props = defineProps<{ question: SimilarQuestionState }>()

const emit = defineEmits<{ toggle: [number]; accept: []; dismiss: [] }>()

const isSending = computed(() => props.question.step === 'sending')

const headline = computed(() => {
  const question = props.question
  if (question.step !== 'open' && question.step !== 'sending') return ''
  return questionHeadline(
    question.movements.length,
    question.matchText,
    question.touched.categoryName,
  )
})

const isTicked = (movementId: number): boolean => {
  const question = props.question
  return (
    (question.step === 'open' || question.step === 'sending') &&
    question.ticked.includes(movementId)
  )
}

/** The API sends a positive amount; the sign is the touched movement's (R5). */
const amountOf = (amount: DecimalString): string => {
  const question = props.question
  const isExpense =
    (question.step === 'open' || question.step === 'sending') && question.touched.type === 'expense'
  return formatMoney(isExpense ? `-${amount}` : amount)
}

function onAccept(): void {
  if (props.question.step !== 'open' || props.question.ticked.length === 0) return
  emit('accept')
}
</script>
