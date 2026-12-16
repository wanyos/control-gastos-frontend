<template>
  <div class="flex flex-col gap-5" data-test="needs-attention-groups">
    <section
      v-for="group in groups"
      :key="group.kind"
      class="flex flex-col gap-2"
      data-test="needs-attention-group"
      :data-kind="group.kind"
    >
      <h2 class="flex items-center gap-2 text-base font-semibold text-ink-strong">
        <span data-test="group-title">{{ group.title }}</span>
        <BaseBadge tone="warning" size="sm" class="font-mono tabular-nums" data-test="group-count">
          {{ group.count }}
        </BaseBadge>
      </h2>
      <ul class="flex flex-col gap-2">
        <NeedsAttentionItem
          v-for="entry in group.entries"
          :key="entryKey(entry)"
          :entry="entry"
          :read-only="readOnly"
          :marking="marking.has(entryKey(entry))"
          :mark-failed="markErrors.has(entryKey(entry))"
          :looking="looking.has(entryKey(entry))"
          :look-failed="lookErrors.has(entryKey(entry))"
          @mark="(kind, id) => emit('mark', kind, id)"
          @look="(lookable, note) => emit('look', lookable, note)"
        />
      </ul>
      <p v-if="group.more !== null" class="text-sm text-ink-muted" data-test="group-more">
        {{ group.more }}
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
// The groups of what needs your attention (feature 43, design §4.2): one per type with
// something, in a fixed order, each with its title and its number. The screen and the
// import report both paint them; the report passes `readOnly` and a `limit`, and then
// nothing of feature 44 shows (R14).
import { computed } from 'vue'

import BaseBadge from '@/shared/components/BaseBadge.vue'

import { entryKey, groupsOf } from '../texts'
import type { NeedsAttentionLists, PendingLookable, ReviewableKind } from '../types'
import NeedsAttentionItem from './NeedsAttentionItem.vue'

const props = withDefaults(
  defineProps<{
    lists: NeedsAttentionLists
    readOnly?: boolean
    /** At most this many elements per group, followed by `and N more`; null for all. */
    limit?: number | null
    marking?: ReadonlySet<string>
    markErrors?: ReadonlySet<string>
    /** Keys of the elements whose POST of a mark is in flight / failed (feature 44). */
    looking?: ReadonlySet<string>
    lookErrors?: ReadonlySet<string>
  }>(),
  {
    readOnly: false,
    limit: null,
    marking: () => new Set(),
    markErrors: () => new Set(),
    looking: () => new Set(),
    lookErrors: () => new Set(),
  },
)

const emit = defineEmits<{
  mark: [kind: ReviewableKind, id: number]
  look: [entry: PendingLookable, note: string]
}>()

const groups = computed(() => groupsOf(props.lists, props.limit))
</script>
