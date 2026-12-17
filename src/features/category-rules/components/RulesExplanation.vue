<template>
  <details class="text-sm text-ink-muted" data-test="rules-explanation">
    <summary
      class="w-fit cursor-pointer rounded-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {{ EXPLANATION_SUMMARY }}
    </summary>
    <ul class="mt-2 flex list-disc flex-col gap-1 pl-4">
      <li v-for="term in EXPLANATION_TERMS" :key="term.title">
        <strong class="font-semibold text-ink-body">{{ term.title }}</strong> {{ term.text }}
      </li>
      <li>
        <strong class="font-semibold text-ink-body">{{ EXPLANATION_TOGETHER_TITLE }}</strong>
        <ul class="mt-1 flex list-disc flex-col gap-1 pl-4">
          <li v-for="line in EXPLANATION_TOGETHER_LINES" :key="line">{{ line }}</li>
        </ul>
      </li>
    </ul>
  </details>
</template>

<script setup lang="ts">
// What a category and a rule are, and how they work together (feature 48). A native
// <details>, closed on every visit: nothing is stored, and it depends on no request.
import {
  EXPLANATION_SUMMARY,
  EXPLANATION_TERMS,
  EXPLANATION_TOGETHER_LINES,
  EXPLANATION_TOGETHER_TITLE,
} from '../rules'
</script>
