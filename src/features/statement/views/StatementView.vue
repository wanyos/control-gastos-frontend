<template>
  <div class="flex flex-col gap-5" data-test="statement-view">
    <header class="flex flex-col gap-2">
      <h1 class="font-display text-lg font-bold tracking-[-0.01em] text-ink-strong">Movements</h1>
      <p class="text-sm text-ink-muted">
        {{
          allMonths
            ? 'Your whole history, exactly as the bank reported it.'
            : 'Your whole history, month by month, exactly as the bank reported it.'
        }}
      </p>
    </header>

    <!-- Searching in all months there is no month to move; the address keeps the one to go
         back to (feature 47). -->
    <MonthNav v-if="!allMonths" :month="store.month" @change="onMonth" />

    <StatementFilterBar
      ref="filterBar"
      :filters="store.filters"
      :accounts="store.accounts"
      :accounts-failed="store.accountsFailed"
      :categories="store.categories"
      :categories-failed="store.categoriesFailed"
      @change="onFilters"
    />

    <!-- Between the filters and the figures, on its own line: the tile of figures
         talks about what DOES count and this line about what does not, so turning it on
         does not make the tile grow or jump (design §6). -->
    <NoiseSwitch
      :model-value="store.hideNoise"
      :hidden-count="store.totalWithoutHiding === 0 ? null : store.hiddenCount"
      @change="onToggleNoise"
    />

    <!-- Never the figures of one reading under the name of another: while another month,
         filter or scope loads there are none (roadmap, loose ends 60 and 64). -->
    <MonthTotals
      v-if="store.result && store.hasOwnFigures"
      :pagination="store.result.pagination"
      :totals="store.result.totals"
      :movement-count="store.visibleTotal"
      :scope="scope"
      :ambiguous-groups="store.ambiguousGroups"
    />

    <!-- Between the figures and the list: what the last write did, with its Undo
         (R11, decisions.md 🔴 4). Since feature 27 it stays in view under the top bar on
         a scrolled page; the block has an opaque background, so it must not exist empty. -->
    <StickyBelowTopBar
      v-if="hasNotice"
      :keep-clear-of="touchedRow"
      :busy="store.isActing || rules.isSaving || similar.isSending"
    >
      <!-- Since feature 34 the line of a created rule is painted here too, as in Review. -->
      <RuleCreatedNotice v-if="rules.lastCreated" :saved="rules.lastCreated" />

      <StatementActionNotice
        v-else
        :summary="store.actionNotice"
        :error="store.actionMessage"
        :undoable="store.canUndo"
        :busy="store.isActing || similar.isSending"
        @undo="onUndo"
      />

      <!-- Under the line of the change and its Undo, never over them (feature 45). -->
      <SimilarQuestion
        v-if="similar.question"
        :question="similar.question"
        @toggle="similar.toggle"
        @accept="similar.accept()"
        @dismiss="similar.dismiss()"
      />
    </StickyBelowTopBar>

    <!-- The selection mode of the F22: off, a single button; on, the bar. It sits in
         the same place either way, so turning it on does not push the figures (🔴 1). -->
    <StatementSelectionBar
      v-if="store.isSelecting"
      :selected-count="store.selectedCount"
      :shown-count="store.shown"
      :busy="store.isActing || similar.isSending"
      @exclude="askOrWrite(true)"
      @include="askOrWrite(false)"
      @select-all="store.selectAllShown()"
      @clear="store.clearSelection()"
      @done="store.stopSelecting()"
    />

    <div v-else-if="store.result">
      <BaseButton
        variant="secondary"
        size="sm"
        data-test="statement-start-selecting"
        @click="store.startSelecting()"
      >
        <template #icon><ListChecks :size="14" aria-hidden="true" /></template>
        Select movements
      </BaseButton>
    </div>

    <p v-if="store.isLoading" class="text-sm text-ink-muted" data-test="statement-loading">
      {{ loadingMonthLine(shownMonth) }}
    </p>

    <BaseCard v-if="failure" data-test="statement-error">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-ink-body" data-test="statement-error-message">
          {{ failure.message }}
        </p>
        <BaseButton
          v-if="failure.action === 'clear'"
          variant="secondary"
          size="sm"
          data-test="statement-error-clear"
          @click="onClearFilters"
        >
          Clear filters
        </BaseButton>
        <BaseButton
          v-else
          variant="secondary"
          size="sm"
          data-test="statement-retry"
          @click="store.show(store.month)"
        >
          Try again
        </BaseButton>
      </div>
    </BaseCard>

    <StatementList
      v-if="store.result && !store.isLoading"
      :month="shownMonth"
      :days="store.days"
      :pagination="store.result.pagination"
      :visible-total="store.visibleTotal"
      :shown="store.shown"
      :empty-state="emptyState"
      :filtered="hasActiveFilters(store.filters)"
      :has-more="store.hasMore"
      :loading-more="store.isLoadingMore"
      :categories="store.categories"
      :editing-id="store.editingId"
      :busy="store.isActing || similar.isSending"
      :selectable="store.isSelecting"
      :selected-ids="store.selectedIds"
      @load-more="store.loadMore()"
      @clear="onClearFilters"
      @show-everything="onToggleNoise(false)"
      @edit="store.openEditor"
      @categorize="onCategorize"
      @create-rule="onCreateRule"
      @close-editor="store.closeEditor()"
      @toggle="store.toggleSelected"
    />

    <!-- Only from STATEMENT_BULK_THRESHOLD movements up, and it names how many are
         really going to change, not how many are ticked (R13, R2). -->
    <ExcludeConfirmDialog
      v-if="asking !== null"
      :open="true"
      :count="asking.count"
      :excluded="asking.excluded"
      @confirm="confirmExclusion"
      @cancel="asking = null"
    />

    <!-- The rule dialog of the F17 as it is, with the preview of the F18 (R16). This
         screen writes NOTHING on the movement it was born from (R17); since feature 33
         the backend may move it, if its category was set when the import was closed. -->
    <RuleDialog
      v-if="ruling"
      :open="true"
      mode="create"
      :description="ruling.description"
      :initial-text="proposeMatchText(ruling.description)"
      :initial-category-id="ruling.categoryId"
      :kind="ruling.type === 'income' ? 'income' : 'expense'"
      :categories="store.categories"
      :busy="rules.isSaving"
      :message="rules.saveMessage"
      :preview="rules.preview"
      @save="onSaveRule"
      @cancel="closeRuleDialog"
      @preview="onPreviewRule"
    />
  </div>
</template>

<script setup lang="ts">
// The statement screen. The URL is the single writer of the month AND of the filters:
// the nav and the bar rewrite the query and the watcher below turns that into the
// request, so back, forward, reload and a shared link all behave the same (R3, R4, R8).
// Since feature 21 the screen also writes: the category of one movement, and — since
// feature 22 — the exclusion mark over a selection, both through the store (R1, C1).
// Creating a rule from a line writes nothing on that line (R17). The exclusion is the
// only gesture of this screen that MOVES the three figures, and it moves them by asking
// the backend again, never by doing arithmetic here (C3).
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ListChecks } from '@lucide/vue'

import SimilarQuestion from '@/features/categorize-similar/components/SimilarQuestion.vue'
import { useCategorizeSimilarStore } from '@/features/categorize-similar/store'
import RuleCreatedNotice from '@/features/category-rules/components/RuleCreatedNotice.vue'
import RuleDialog from '@/features/category-rules/components/RuleDialog.vue'
import { proposeMatchText } from '@/features/category-rules/rules'
import { useCategoryRulesStore } from '@/features/category-rules/store'
import type { NewRule } from '@/features/category-rules/types'
import { accountLabel } from '@/shared/accounts'
import BaseButton from '@/shared/components/BaseButton.vue'
import BaseCard from '@/shared/components/BaseCard.vue'
import StickyBelowTopBar from '@/shared/components/StickyBelowTopBar.vue'

import { STATEMENT_BULK_THRESHOLD, findCategoryName } from '../actions'
import ExcludeConfirmDialog from '../components/ExcludeConfirmDialog.vue'
import MonthNav from '../components/MonthNav.vue'
import MonthTotals from '../components/MonthTotals.vue'
import NoiseSwitch from '../components/NoiseSwitch.vue'
import StatementActionNotice from '../components/StatementActionNotice.vue'
import StatementFilterBar from '../components/StatementFilterBar.vue'
import StatementList from '../components/StatementList.vue'
import StatementSelectionBar from '../components/StatementSelectionBar.vue'
import {
  EMPTY_FILTERS,
  filterScopeLine,
  fromRouteQuery,
  hasActiveFilters,
  searchesAllMonths,
  toRouteQuery,
} from '../filters'
import type { StatementFilters } from '../filters'
import { loadingMonthLine, statementErrorMessage } from '../months'
import type { MonthKey } from '../months'
import { useStatementStore } from '../store'
import type { Movement } from '../types'

const route = useRoute()
const router = useRouter()
const store = useStatementStore()
const rules = useCategoryRulesStore()
const similar = useCategorizeSimilarStore()

function syncFromRoute(): void {
  const { month, filters, hideNoise } = fromRouteQuery(route.query)
  void store.show(month, filters, hideNoise)
}

onMounted(() => {
  syncFromRoute()
  // One request each per session; a failure only switches its own select off (R14, R15).
  void store.loadAccounts()
  void store.loadCategories()
  // The only live figure of the permanent note, also once per session (feature 23, R15).
  void store.loadAmbiguous()
})

watch(() => route.query, syncFromRoute)

/** A month change IS a step you want to come back from, so it is pushed (R12). */
function onMonth(next: MonthKey): void {
  void router.push({ query: toRouteQuery(next, store.filters, store.hideNoise) })
}

/** Filters are replaced, not pushed: typing in the search box must not fill the history. */
function onFilters(next: StatementFilters): void {
  void router.replace({ query: toRouteQuery(store.month, next, store.hideNoise) })
}

const filterBar = ref<InstanceType<typeof StatementFilterBar> | null>(null)

/** The `Clear filters` outside the bar: the text waiting in its search box goes too. */
function onClearFilters(): void {
  filterBar.value?.forgetSearch()
  onFilters({ ...EMPTY_FILTERS })
}

/**
 * The switch lives in the address, next to the month and the filters, so it survives a
 * month change, a reload, a back and a shared link without anything being stored in the
 * browser (R4). Replaced, not pushed: it is a way of looking, not a step of the trip.
 * The month and the four filter keys are written again exactly as they were.
 */
function onToggleNoise(next: boolean): void {
  void router.replace({ query: toRouteQuery(store.month, store.filters, next) })
}

/** The search looks at every month (feature 47): no sentence of the screen names one. */
const allMonths = computed(() => searchesAllMonths(store.filters))
const shownMonth = computed(() => (allMonths.value ? null : store.month))

const failure = computed(() =>
  store.error
    ? statementErrorMessage(store.error, hasActiveFilters(store.filters), allMonths.value)
    : null,
)

/** The names of the two chosen ids, so the scope line reads like the selects (R5). */
const scope = computed(() => {
  const pagination = store.result?.pagination
  if (!pagination || !hasActiveFilters(store.filters)) return undefined
  const account = store.accounts?.find((one) => one.id === store.filters.accountId)
  return filterScopeLine(store.filters, pagination.total, shownMonth.value, {
    account: account ? accountLabel(account) : undefined,
    category: findCategoryName(store.categories, store.filters.categoryId),
  })
})

// ─── The notice of the last write (feature 27) ─────────────────────────────

/**
 * The sources the notice, the line of a created rule and the question read; nothing new
 * is stored in the store.
 */
const hasNotice = computed(
  () =>
    Boolean(store.actionNotice) ||
    Boolean(store.actionMessage) ||
    rules.lastCreated !== null ||
    (similar.question !== null && similar.question.step !== 'asking'),
)

/** `[data-movement-id="<id>"]` of the single line just acted on; null after a batch. */
const touchedRow = ref<string | null>(null)

const rowSelector = (id: number): string => `[data-movement-id="${id}"]`

/** Every write of this screen takes away the line of a created rule and the question. */
function beforeWrite(): void {
  rules.dismissCreated()
  similar.dismiss()
}

/**
 * A change by hand of one line. When the PATCH went through with a category, the screen
 * asks which other movements contain the same text (feature 45, R1). A neutral movement
 * takes no category: nothing to ask (R3).
 */
async function onCategorize(id: number, categoryId: number | null): Promise<void> {
  if (similar.isSending) return
  touchedRow.value = rowSelector(id)
  beforeWrite()
  const updated = await store.categorize(id, categoryId)
  if (!updated || categoryId === null || updated.type === 'neutral') return
  await similar.ask({
    movementId: updated.id,
    type: updated.type,
    categoryId,
    categoryName: updated.category?.name ?? findCategoryName(store.categories, categoryId) ?? '',
  })
}

function onUndo(): void {
  if (similar.isSending) return
  beforeWrite()
  void store.undo()
}

/** The question is about a change of this screen: leaving it closes it (feature 45, R10). */
onBeforeUnmount(() => similar.dismiss())

// ─── Rules from a line (feature 21: R16, R17) ──────────────────────────────
// The dialog of the F17 as it is. A rule is born from a line; the screen writes nothing
// on that movement. Since feature 33 the backend moves what the rule matches when it is
// created, and the month is asked for again (the store watches `applyRun`).

/** The movement the rule dialog is open for, or null. */
const ruling = ref<Movement | null>(null)

function onCreateRule(movement: Movement): void {
  similar.dismiss()
  rules.saveMessage = null
  ruling.value = movement
}

function closeRuleDialog(): void {
  rules.saveMessage = null
  rules.clearPreview()
  ruling.value = null
}

/** How many pending movements without a category the text would look at (F18). */
function onPreviewRule(text: string): void {
  const movement = ruling.value
  if (!movement) return
  if (text === '') {
    rules.clearPreview()
    return
  }
  void rules.previewMatches(text, movement.type === 'income' ? 'income' : 'expense')
}

/**
 * The row of the rule is the one to keep clear once the rule is saved, not when the
 * dialog opens nor when a save fails: then the notice has not changed, and the page must
 * not move under the dialog.
 */
async function onSaveRule(rule: NewRule): Promise<void> {
  const movement = ruling.value
  if (await rules.create(rule)) {
    if (movement) touchedRow.value = rowSelector(movement.id)
    rules.clearPreview()
    ruling.value = null
  }
}

/**
 * Nothing on screen with the switch on is only blamed on the switch when the month has
 * something without it: the total of the read without hiding says so. Zero there is an
 * empty month (or filters with no matches) like with the switch off, and while that
 * total is unknown the sentence affirms neither (feature 29, R12, R13, R14).
 */
const emptyState = computed<'month' | 'noMatches' | 'nothingLeft' | 'unknown'>(() => {
  const withoutCheckbox = hasActiveFilters(store.filters) ? 'noMatches' : 'month'
  if (!store.hideNoise) return withoutCheckbox
  if (store.totalWithoutHiding === null) return 'unknown'
  return store.totalWithoutHiding === 0 ? withoutCheckbox : 'nothingLeft'
})

// ─── Marking movements as not counted (feature 22: R5, R13, R14) ───────────

/** The exclusion waiting for an answer, or null while nothing is being asked. */
const asking = ref<{ excluded: boolean; count: number } | null>(null)

/**
 * A small batch is written straight away; a big one asks first, naming the exact
 * number the store is really going to send (R2, R13). An empty batch goes through too:
 * the store answers it with `Nothing to change` and sends nothing (R3).
 */
function askOrWrite(excluded: boolean): void {
  touchedRow.value = null
  const count = store.idsToChange(excluded).length
  if (count >= STATEMENT_BULK_THRESHOLD) {
    asking.value = { excluded, count }
    return
  }
  beforeWrite()
  void store.setExcluded(excluded)
}

function confirmExclusion(): void {
  const pending = asking.value
  asking.value = null
  if (!pending) return
  beforeWrite()
  void store.setExcluded(pending.excluded)
}
</script>
