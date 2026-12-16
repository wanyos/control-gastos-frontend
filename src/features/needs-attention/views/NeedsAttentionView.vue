<template>
  <div class="flex flex-col gap-5" data-test="needs-attention-view">
    <header class="flex flex-col gap-2">
      <h1 class="font-display text-lg font-bold tracking-[-0.01em] text-ink-strong">
        {{ TITLE }}
      </h1>
      <p
        v-if="store.listChanged"
        role="status"
        class="text-sm text-ink-body"
        data-test="needs-attention-changed"
      >
        {{ LIST_CHANGED }}
      </p>
      <p
        v-if="!store.isLoading && store.error === null && store.data !== null"
        class="text-sm text-ink-muted"
        data-test="needs-attention-total"
      >
        {{ store.data.total > 0 ? totalLine(store.data.total) : NOTHING_PENDING }}
      </p>
    </header>

    <p
      v-if="store.isLoading"
      class="flex items-center gap-2 text-sm text-ink-muted"
      data-test="needs-attention-loading"
    >
      <BaseSpinner />
      {{ LOADING }}
    </p>

    <BaseCard v-else-if="store.error !== null" data-test="needs-attention-failed">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-ink-body" data-test="needs-attention-error">{{ LOAD_FAILED }}</p>
        <BaseButton
          variant="secondary"
          size="sm"
          data-test="needs-attention-retry"
          @click="store.load()"
        >
          {{ TRY_AGAIN }}
        </BaseButton>
      </div>
    </BaseCard>

    <template v-else-if="store.data !== null">
      <NeedsAttentionGroups
        v-if="store.data.total > 0"
        :lists="store.data.lists"
        :marking="store.marking"
        :mark-errors="store.markErrors"
        :looking="store.looking"
        :look-errors="store.lookErrors"
        @mark="(kind, id) => store.markReviewed(kind, id)"
        @look="(entry, note) => store.markLookedAt(entry, note)"
      />
      <LookedAtSection
        v-if="store.data.lookedAt.total > 0"
        :looked-at="store.data.lookedAt"
        :removing="store.removing"
        :remove-errors="store.removeErrors"
        @remove="(markId) => store.removeMark(markId)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
// Needs attention (feature 43): everything still pending to look at, by type. Read each
// time the screen opens; nothing is asked when the app loads, and nothing is marked
// without a click. Under it, what was already looked at (feature 44).
import { onMounted } from 'vue'

import BaseButton from '@/shared/components/BaseButton.vue'
import BaseCard from '@/shared/components/BaseCard.vue'
import BaseSpinner from '@/shared/components/BaseSpinner.vue'

import LookedAtSection from '../components/LookedAtSection.vue'
import NeedsAttentionGroups from '../components/NeedsAttentionGroups.vue'
import { useNeedsAttentionStore } from '../store'
import {
  LIST_CHANGED,
  LOAD_FAILED,
  LOADING,
  NOTHING_PENDING,
  TITLE,
  TRY_AGAIN,
  totalLine,
} from '../texts'

const store = useNeedsAttentionStore()

onMounted(() => {
  void store.load()
})
</script>
