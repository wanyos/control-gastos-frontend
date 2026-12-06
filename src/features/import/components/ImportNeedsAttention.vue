<template>
  <section class="flex flex-col gap-3" data-test="import-needs-attention">
    <h3 class="text-base font-semibold text-ink-strong">{{ TITLE }}</h3>

    <p v-if="block.status === 'notChecked'" class="text-sm text-warning" data-test="na-not-checked">
      {{ NOT_CHECKED }}
    </p>
    <template v-else>
      <p class="text-sm text-ink-body" data-test="na-count">
        {{ reportCountLine(block.newCount, block.pendingTotal) }}
      </p>
      <NeedsAttentionGroups
        v-if="block.newCount > 0"
        :lists="block.lists"
        read-only
        :limit="LIST_ITEMS_VISIBLE"
      />
    </template>

    <!-- A link to the screen; the dialog closes it and goes there (R4). -->
    <p v-if="offersTheWay">
      <a :href="NEEDS_ATTENTION_HREF" class="text-sm" data-test="na-go" @click.prevent="emit('go')">
        {{ SEE_EVERYTHING }}
      </a>
    </p>
  </section>
</template>

<script setup lang="ts">
// The needs attention block of the import report (feature 43, design §4.1, R1-R4): how
// many new things to look at and how many are pending in total, the new ones grouped by
// type (read only, ten at most per type), and the way to the screen. It never talks to
// the API: the block comes in the report.
import { computed } from 'vue'

import NeedsAttentionGroups from '@/features/needs-attention/components/NeedsAttentionGroups.vue'
import {
  NOT_CHECKED,
  SEE_EVERYTHING,
  TITLE,
  reportCountLine,
} from '@/features/needs-attention/texts'

// At most ten elements per type, as the lists of the report detail (feature 14).
import { LIST_ITEMS_VISIBLE } from '../details'
import type { ReportNeedsAttention } from '../types'

/** The path of the screen, for the link's href; the click is handled by the dialog. */
const NEEDS_ATTENTION_HREF = '/needs-attention'

const props = defineProps<{ block: ReportNeedsAttention }>()
const emit = defineEmits<{ go: [] }>()

// Hidden only when nothing is pending at all; shown too when it could not be checked.
const offersTheWay = computed(
  () => props.block.status === 'notChecked' || props.block.pendingTotal !== 0,
)
</script>
