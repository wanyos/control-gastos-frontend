<template>
  <section class="flex flex-col gap-4" data-test="looked-at-section">
    <h2 class="flex items-center gap-2 text-base font-semibold text-ink-strong">
      <span data-test="looked-at-title">{{ LOOKED_AT_TITLE }}</span>
      <BaseBadge size="sm" class="font-mono tabular-nums" data-test="looked-at-count">
        {{ lookedAt.total }}
      </BaseBadge>
    </h2>
    <section
      v-for="group in groups"
      :key="group.kind"
      class="flex flex-col gap-2"
      data-test="looked-at-group"
      :data-kind="group.kind"
    >
      <h3 class="text-sm font-semibold text-ink-muted" data-test="looked-at-group-title">
        {{ group.title }}
      </h3>
      <ul class="flex flex-col gap-2">
        <NeedsAttentionItem
          v-for="one in group.entries"
          :key="lookedAtKey(one.mark)"
          :entry="pendingShape(one)"
          :mark="one.mark"
          :removing="removing.has(lookedAtKey(one.mark))"
          :remove-failed="removeErrors.has(lookedAtKey(one.mark))"
          @remove="(markId) => emit('remove', markId)"
        />
      </ul>
    </section>
  </section>
</template>

<script setup lang="ts">
// What was already looked at (feature 44, design §4.3): under what is pending, one group
// per kind with something, in the order and with the titles of the pending ones. Each
// element keeps its data and adds its note, its day and `Remove mark`.
import { computed } from 'vue'

import BaseBadge from '@/shared/components/BaseBadge.vue'

import { LOOKED_AT_TITLE, lookedAtGroupsOf, lookedAtKey } from '../texts'
import type { LookedAtEntry, LookedAtLists, NeedsAttentionEntry } from '../types'
import NeedsAttentionItem from './NeedsAttentionItem.vue'

const props = withDefaults(
  defineProps<{
    lookedAt: { lists: LookedAtLists; total: number }
    /** Keys `lookedAt:<id>` whose DELETE is in flight / failed. */
    removing?: ReadonlySet<string>
    removeErrors?: ReadonlySet<string>
  }>(),
  { removing: () => new Set(), removeErrors: () => new Set() },
)

const emit = defineEmits<{ remove: [markId: number] }>()

const groups = computed(() => lookedAtGroupsOf(props.lookedAt.lists))

/** The element as the pending list would have it: same data, same painting. */
function pendingShape(one: LookedAtEntry): NeedsAttentionEntry {
  switch (one.kind) {
    case 'uncertainPurchases':
      return { kind: one.kind, item: one.item }
    case 'doubtfulDeposits':
      return { kind: one.kind, item: one.item }
    case 'gaps':
      return { kind: one.kind, item: one.item }
  }
}
</script>
