<template>
  <form class="flex flex-col gap-2" data-test="looked-at-form" @submit.prevent="save">
    <BaseInput
      v-model="note"
      :label="NOTE_LABEL"
      :maxlength="NOTE_MAX"
      data-test="looked-at-note"
    />
    <div class="flex items-center gap-2">
      <BaseButton size="sm" :loading="saving" data-test="looked-at-save" @click="save">
        {{ SAVE }}
      </BaseButton>
      <BaseButton
        variant="ghost"
        size="sm"
        :disabled="saving"
        data-test="looked-at-cancel"
        @click="emit('cancel')"
      >
        {{ CANCEL }}
      </BaseButton>
    </div>
  </form>
</template>

<script setup lang="ts">
// The optional note of a mark (feature 44, design §4.2): one line, at most the backend's
// cap. Nothing is sent until `Save` (or Enter in the field); `Cancel` closes it and sends
// nothing.
import { ref } from 'vue'

import BaseButton from '@/shared/components/BaseButton.vue'
import BaseInput from '@/shared/components/BaseInput.vue'

import { CANCEL, NOTE_LABEL, NOTE_MAX, SAVE } from '../texts'

withDefaults(
  defineProps<{
    /** Its POST is in flight: `Save` turns and cannot be pressed again. */
    saving?: boolean
  }>(),
  { saving: false },
)

const emit = defineEmits<{ save: [note: string]; cancel: [] }>()

const note = ref('')

function save(): void {
  emit('save', note.value)
}
</script>
