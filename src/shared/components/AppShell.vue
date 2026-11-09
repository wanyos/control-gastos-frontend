<template>
  <div class="flex min-h-screen">
    <AppSidebar />
    <div class="flex min-w-0 flex-1 flex-col">
      <AppTopBar>
        <template #actions>
          <ImportButton />
          <LastImportsButton />
        </template>
      </AppTopBar>
      <main class="mx-auto w-full max-w-[var(--container-max)] flex-1 p-4 md:p-7">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router'

import ImportButton from '@/features/import/components/ImportButton.vue'
import LastImportsButton from '@/features/import/components/LastImportsButton.vue'

import AppSidebar from './AppSidebar.vue'
import AppTopBar from './AppTopBar.vue'
</script>
