<template>
  <div class="flex flex-col gap-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div class="flex flex-col gap-2">
        <h1 class="font-display text-lg font-bold tracking-[-0.01em] text-ink-strong">Rules</h1>
        <p class="text-sm text-ink-muted" data-test="rules-intro">{{ RULES_INTRO }}</p>
      </div>

      <BaseButton :disabled="!canApply" data-test="apply-rules" @click="store.openApply()">
        <template #icon><WandSparkles :size="15" aria-hidden="true" /></template>
        Apply rules
      </BaseButton>
    </header>

    <RulesExplanation />

    <!-- What the last pass did stays here after its dialog is closed (feature 30). -->
    <LastApplyReport
      v-if="store.lastApply"
      :report="store.lastApply"
      @dismiss="store.dismissLastApply()"
    />

    <!-- The line of the rule just created, in view however far down the page is
         (feature 33, the same block Review uses since feature 27). -->
    <StickyBelowTopBar v-if="store.lastCreated">
      <RuleCreatedNotice :saved="store.lastCreated" />
    </StickyBelowTopBar>

    <SuggestedRuleList
      :suggestions="store.suggestions"
      :loading="store.suggestionsLoading"
      :error-message="suggestionsFailure"
      :categories="store.categories"
      :busy="store.isSaving"
      :failure="store.suggestionFailure"
      @create="onCreateSuggested"
      @retry="store.loadSuggestions()"
    />

    <h2 class="font-display text-base font-bold text-ink-strong">{{ OWN_RULES_TITLE }}</h2>

    <p v-if="store.deleteMessage" class="text-sm text-negative" data-test="rules-delete-message">
      {{ store.deleteMessage }}
    </p>

    <p v-if="store.isLoading" class="text-sm text-ink-muted" data-test="rules-loading">
      Loading your rules…
    </p>

    <BaseCard v-else-if="store.loadError" data-test="rules-error">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-ink-body" data-test="rules-error-message">{{ failure }}</p>
        <BaseButton variant="secondary" size="sm" data-test="rules-retry" @click="store.load()">
          Try again
        </BaseButton>
      </div>
    </BaseCard>

    <RuleList
      v-else-if="store.rules"
      :rules="store.rules"
      :busy="store.isSaving"
      @edit="onEdit"
      @delete="(rule) => (deleting = rule)"
    />

    <RuleDialog
      v-if="editing"
      :open="true"
      mode="edit"
      :initial-text="editing.matchText"
      :initial-category-id="editing.categoryId"
      :kind="editing.category.kind"
      :categories="store.categories"
      :busy="store.isSaving"
      :message="store.saveMessage"
      :preview="store.preview"
      @save="onSave"
      @cancel="closeEdit"
      @preview="onPreview"
    />

    <DeleteRuleDialog
      v-if="deleting"
      :open="true"
      :match-text="deleting.matchText"
      :busy="store.isSaving"
      @confirm="onDelete"
      @cancel="deleting = null"
    />

    <ApplyRulesDialog
      :flow="store.applyFlow"
      @confirm="store.confirmApply()"
      @close="store.closeApply()"
    />
  </div>
</template>

<script setup lang="ts">
// The rules screen: see them, change them, delete them, and apply them on demand.
// Since feature 33 it also lists the suggested rules, and creates one from a suggestion
// with the category chosen in its row. The screen never writes on a movement itself:
// creating or changing a rule makes the backend move the ones it matches, and what it
// moved is shown in the box and in the line of the created rule. Deleting a rule leaves
// what it already categorized alone (R9), and applying always asks first (R10).
import { computed, onMounted, ref } from 'vue'
import { WandSparkles } from '@lucide/vue'

import BaseButton from '@/shared/components/BaseButton.vue'
import BaseCard from '@/shared/components/BaseCard.vue'
import StickyBelowTopBar from '@/shared/components/StickyBelowTopBar.vue'

import ApplyRulesDialog from '../components/ApplyRulesDialog.vue'
import DeleteRuleDialog from '../components/DeleteRuleDialog.vue'
import LastApplyReport from '../components/LastApplyReport.vue'
import RuleDialog from '../components/RuleDialog.vue'
import RuleCreatedNotice from '../components/RuleCreatedNotice.vue'
import RuleList from '../components/RuleList.vue'
import RulesExplanation from '../components/RulesExplanation.vue'
import SuggestedRuleList from '../components/SuggestedRuleList.vue'
import { OWN_RULES_TITLE, RULES_INTRO, loadErrorMessage, suggestionsErrorMessage } from '../rules'
import { useCategoryRulesStore } from '../store'
import type { CategoryRule, NewRule, SuggestedRule } from '../types'

const store = useCategoryRulesStore()

const editing = ref<CategoryRule | null>(null)
const deleting = ref<CategoryRule | null>(null)

onMounted(() => {
  void store.load()
  void store.loadCategories()
  void store.loadSuggestions()
})

/** The English sentence of a failed load; the backend's own message is never painted. */
const failure = computed(() => (store.loadError ? loadErrorMessage(store.loadError) : ''))

/** The English sentence of a failed load of the suggested rules (R12). */
const suggestionsFailure = computed(() =>
  store.suggestionsError ? suggestionsErrorMessage(store.suggestionsError) : null,
)

/** Applying with no rules would be a mass write that can do nothing (R10). */
const canApply = computed(() => (store.rules?.length ?? 0) > 0 && !store.isLoading)

function onEdit(rule: CategoryRule): void {
  store.saveMessage = null
  editing.value = rule
}

function closeEdit(): void {
  store.saveMessage = null
  store.clearPreview()
  editing.value = null
}

/**
 * The same count as when the rule is created from Review (R11): the dialog is the
 * same one. Read only; an empty text means there is nothing to ask about (R2).
 */
function onPreview(text: string): void {
  const rule = editing.value
  if (!rule) return
  if (text === '') {
    store.clearPreview()
    return
  }
  void store.previewMatches(text, rule.category.kind)
}

async function onSave(next: NewRule): Promise<void> {
  const rule = editing.value
  if (!rule) return
  if (await store.update(rule.id, next)) {
    store.clearPreview()
    editing.value = null
  }
}

function onCreateSuggested(suggestion: SuggestedRule, categoryId: number): void {
  void store.createFromSuggestion(suggestion, categoryId)
}

async function onDelete(): Promise<void> {
  const rule = deleting.value
  if (!rule) return
  deleting.value = null
  await store.remove(rule.id)
}
</script>
