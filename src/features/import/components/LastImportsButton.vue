<template>
  <div ref="root" class="relative" data-test="last-imports">
    <BaseButton
      ref="button"
      variant="ghost"
      :aria-label="LAST_IMPORTS_TITLE"
      :title="LAST_IMPORTS_TITLE"
      aria-haspopup="dialog"
      :aria-expanded="isOpen ? 'true' : 'false'"
      :aria-controls="panelId"
      data-test="last-imports-button"
      @click="toggle"
    >
      <template #icon>
        <CalendarClock :size="16" aria-hidden="true" />
      </template>
    </BaseButton>
    <LastImportsPanel
      v-if="isOpen"
      :id="panelId"
      :data="store.data"
      :is-loading="store.isLoading"
      :error="store.error"
      @retry="load"
    />
  </div>
</template>

<script setup lang="ts">
// Topbar button next to Import (feature 42): opens and closes the last imports window.
// The data is asked each time the window opens, never on mount. It closes on a click
// outside, on the button again and on Escape, which gives the focus back to the button.
import { onBeforeUnmount, ref, useId, useTemplateRef } from 'vue'
import { CalendarClock } from '@lucide/vue'

import BaseButton from '@/shared/components/BaseButton.vue'

import { LAST_IMPORTS_TITLE } from '../lastImports'
import { useLastImportsStore } from '../lastImportsStore'
import LastImportsPanel from './LastImportsPanel.vue'

const store = useLastImportsStore()

const isOpen = ref(false)
const panelId = useId()
const root = useTemplateRef<HTMLElement>('root')
const button = useTemplateRef<{ $el: HTMLButtonElement }>('button')

function load(): void {
  void store.load()
}

function onPointerDown(event: PointerEvent): void {
  const target = event.target
  if (target instanceof Node && root.value?.contains(target)) return
  close()
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Escape') return
  close()
  button.value?.$el.focus()
}

function open(): void {
  isOpen.value = true
  document.addEventListener('pointerdown', onPointerDown, true)
  document.addEventListener('keydown', onKeyDown)
  load()
}

function close(): void {
  isOpen.value = false
  document.removeEventListener('pointerdown', onPointerDown, true)
  document.removeEventListener('keydown', onKeyDown)
}

function toggle(): void {
  if (isOpen.value) close()
  else open()
}

onBeforeUnmount(close)
</script>
