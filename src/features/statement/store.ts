import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

import { useCategorizeSimilarStore } from '@/features/categorize-similar/store'
import { useCategoryRulesStore } from '@/features/category-rules/store'
import type { HttpClient } from '@/services/http'
import { getAccounts } from '@/shared/accounts'
import { getCategories } from '@/shared/categories'
import { hiddenWhenHiding, withKnownDeposit } from '@/shared/deposits'
import { toAppError } from '@/shared/errors'
import type { AppError } from '@/shared/errors'
import { MAX_IDS, getMovements, needsReload } from '@/shared/movements'
import { isBetweenOwnAccounts, withKnownOwnership } from '@/shared/ownership'
import { isInvestmentPurchase, withKnownPurchase } from '@/shared/purchases'

import {
  NOTHING_TO_CHANGE,
  UNDONE_SUMMARY,
  actionSummary,
  exclusionSummary,
  findCategoryName,
  hasCategoryFilter,
  matchesCategoryFilter,
  staysOutUnmarked,
  writeErrorMessage,
} from './actions'
import { EMPTY_FILTERS, hiddenCountQuery, monthQuery, searchesAllMonths } from './filters'
import type { HideNoise, StatementFilters } from './filters'
import { currentMonth, groupByDay, shiftMonth } from './months'
import type { MonthKey } from './months'
import { getAmbiguousCount, setMovementCategory, setMovementsExcluded } from './service'
import type { AccountSummary, Category, DayGroup, Movement, MovementPage } from './types'

/** What the last successful write did, and how to put it back (R11, R12). */
export interface StatementAction {
  /** English sentence already built: `Categorized as Groceries`. */
  summary: string
  movementId: number
  previousCategoryId: number | null
}

/**
 * The last batch that was marked (or unmarked), so the Undo puts back EXACTLY those
 * movements with one request (feature 22, R14). Only the ones that really changed are
 * in here: that is why `idsToChange` filters before sending (R2).
 */
export interface StatementExclusion {
  ids: number[]
  /** The value that was written; the undo writes its opposite. */
  excluded: boolean
}

/**
 * The statement: the month on screen and what the API answered for it. Since feature 21
 * it also writes, and exactly two things, each through the single place where its body
 * is built (R1, C1): the category of one movement (`setMovementCategory`) and, since
 * feature 22, the exclusion mark over a selection (`setMovementsExcluded`). The second
 * one is the only gesture of this screen that MOVES the three figures, and it moves
 * them by asking the month again, never by doing arithmetic here (C3). No action
 * throws: a failure lives in `error` / `actionMessage` and the view paints it
 * (net-worth's pattern).
 */
export const useStatementStore = defineStore('statement', () => {
  const month = ref<MonthKey>(currentMonth())
  /**
   * The filters that narrow the month on screen (feature 20, R1), and whether the search
   * looks at every month instead (feature 47); `month` stays, to go back to it.
   */
  const filters = ref<StatementFilters>({ ...EMPTY_FILTERS })
  /**
   * The noise switch (feature 23). It starts OFF and never turns itself on: only the
   * URL can (R1, R5). Hiding happens in the backend, in the very same request as the
   * month, so `pagination.total`, `Load more` and the three figures keep belonging to
   * what is on screen (design §2).
   */
  const hideNoise = ref<HideNoise>(false)
  /**
   * How many movements the month (with its filters) has when nothing is hidden: the
   * `pagination.total` of the read `loadHiddenCount` already makes. Null while the
   * checkbox is off, while that read has not answered, and after it failed.
   */
  const totalWithoutHiding = ref<number | null>(null)
  /** Null while never loaded, or when the last load of a month failed. */
  const result = ref<MovementPage | null>(null)
  /** What `result` answers to, as `askedNow` writes it. */
  const resultAsked = ref<string | null>(null)
  /** The movements of pages 2..n the user brought with `Load more`, in order (R13). */
  const extra = ref<Movement[]>([])
  /** The last page of this month already on screen. */
  const page = ref(0)
  const isLoading = ref(false)
  const isLoadingMore = ref(false)
  const error = ref<AppError | null>(null)
  /** Every account there is, asked once per session; null while unknown (R14). */
  const accounts = ref<AccountSummary[] | null>(null)
  const accountsFailed = ref(false)
  /** The whole category tree, asked once per session; null while unknown (R14). */
  const categories = ref<Category[] | null>(null)
  const categoriesFailed = ref(false)
  /**
   * Groups that look like transfers and could not be paired on their own, asked ONCE
   * per session: it depends neither on the month nor on the filters (feature 23, R15).
   * Null while unknown or after a failure, and then the note keeps only its fixed text.
   */
  const ambiguousGroups = ref<number | null>(null)

  // --- Feature 21: correcting a category from the statement ---
  /** The row whose category editor is open, or null: only one at a time (C2). */
  const editingId = ref<number | null>(null)
  /** One write at a time: a second click while one is in flight does nothing (C2). */
  const isActing = ref(false)
  const actionError = ref<AppError | null>(null)
  /** The English sentence of a failed write, never the backend's own message (R14). */
  const actionMessage = ref<string | null>(null)
  const lastAction = ref<StatementAction | null>(null)
  /**
   * The sentence of the last successful write, shown over the list (R11). It outlives
   * `lastAction` by one step: after an undo the sentence says `Change undone` and there
   * is nothing left to put back, so the button goes and the line stays.
   */
  const actionNotice = ref<string | null>(null)

  // --- Feature 22: marking movements as not counted in the figures ---
  /** The selection mode: off, the statement looks exactly as it did (R4). */
  const isSelecting = ref(false)
  /** The ids ticked with the checkboxes, in the order they were ticked (R2, R7). */
  const selectedIds = ref<number[]>([])
  /** The last batch marked or unmarked, and what to write to put it back (R14). */
  const lastExclusion = ref<StatementExclusion | null>(null)

  // Only the latest request may write the state: the arrows are clicked faster than
  // the network answers, and September must never show July's figures (R15).
  let loadRun = 0
  /**
   * True while `reloadAfterFailedWrite` travels. The list stays on screen then, so
   * `Load more` can be pressed; its page would be added to rows the answer is about to
   * replace, and the pages already brought would be lost (roadmap, loose end 47).
   */
  let isReloadingAfterFailure = false
  /**
   * The pages `refreshQuietly` is reading again, or null: a `Load more` pressed meanwhile
   * waits for them, because they replace the list its page goes after.
   */
  let quietRead: Promise<boolean> | null = null
  /**
   * Every movement read so far, as the last GET sent it: the PATCH answers carry neither
   * `deposit` nor `ownership` nor `investmentPurchase`, and the line of an Undo may no
   * longer be on screen (roadmap, loose ends 54 and 59).
   */
  const lastRead = new Map<number, Movement>()
  let accountsRequested = false
  let categoriesRequested = false
  let ambiguousRequested = false

  /** What is being looked at now: the month, or all of them, the filters and the checkbox. */
  const askedNow = computed(() =>
    JSON.stringify(monthQuery(month.value, filters.value, 1, hideNoise.value)),
  )

  /**
   * The figures may be painted: they belong to what is being looked at. `result` keeps the
   * previous reading while another one loads, and its figures would be read under the name
   * of the new one (roadmap, loose ends 60 and 64).
   */
  const hasOwnFigures = computed(
    () => result.value !== null && resultAsked.value === askedNow.value,
  )

  function adoptResult(answer: MovementPage): void {
    result.value = answer
    resultAsked.value = askedNow.value
  }

  /** Every row loaded: the first page plus whatever `Load more` added. */
  const loadedMovements = computed<Movement[]>(() => [
    ...(result.value?.movements ?? []),
    ...extra.value,
  ])

  /**
   * What the checkbox takes off in the browser, because the backend has no filter for
   * it: the resolved deposit openings and cancellations (feature 31, R11), the money
   * between your accounts (feature 35, R16) and the investment purchases (roadmap, loose
   * end 55). A doubtful one of own money counts, so it stays.
   */
  const hiddenBySwitch = (movement: Movement): boolean =>
    hiddenWhenHiding(movement) || isInvestmentPurchase(movement) || isBetweenOwnAccounts(movement)

  /**
   * The loaded rows the list paints. With the checkbox on, what `hiddenBySwitch` names is
   * taken off HERE. Everything else the checkbox hides, the backend already left out.
   */
  const visibleMovements = computed<Movement[]>(() =>
    hideNoise.value
      ? loadedMovements.value.filter((movement) => !hiddenBySwitch(movement))
      : loadedMovements.value,
  )

  /** How many loaded rows the line above took off; 0 with the checkbox off (R12). */
  const hiddenInBrowser = computed(
    () => loadedMovements.value.length - visibleMovements.value.length,
  )

  /**
   * The month's count as the list shows it: the backend's `pagination.total` minus what
   * was taken off in the browser (R13). Only rows already loaded can be subtracted.
   */
  const visibleTotal = computed(() =>
    Math.max((result.value?.pagination.total ?? 0) - hiddenInBrowser.value, 0),
  )

  /**
   * How many movements the switch is holding back: the count of the month WITHOUT
   * hiding minus the one the backend sent, both of them the backend's (R7), plus the
   * deposit openings and cancellations taken off in the browser (feature 31, R12). Null
   * when the switch is off or when that extra read failed, and then nothing is painted.
   */
  const hiddenCount = computed<number | null>(() => {
    if (!hideNoise.value || totalWithoutHiding.value === null) return null
    const byBackend = Math.max(totalWithoutHiding.value - (result.value?.pagination.total ?? 0), 0)
    return byBackend + hiddenInBrowser.value
  })

  /** The whole month on screen, grouped by day in the order the API sent it (R8). */
  const days = computed<DayGroup[]>(() => groupByDay(visibleMovements.value))

  /** Rows on screen right now: the first page plus whatever `Load more` added. */
  const shown = computed(() => visibleMovements.value.length)

  /** True while this month still has pages nobody asked for. */
  const hasMore = computed(() => {
    const pagination = result.value?.pagination
    return pagination ? page.value < pagination.totalPages : false
  })

  /**
   * Takes over from every read in flight: their answers are dropped. That includes a
   * `Load more`, which has to be let go here or the button never answers again (roadmap,
   * loose end 48).
   */
  function startRead(): number {
    isLoadingMore.value = false
    quietRead = null
    return ++loadRun
  }

  /** The read every list of this screen goes through: what it brings is remembered. */
  async function readMovements(
    query: ReturnType<typeof monthQuery>,
    client?: HttpClient,
  ): Promise<MovementPage> {
    const answer = await getMovements(query, client)
    for (const movement of answer.movements) lastRead.set(movement.id, movement)
    return answer
  }

  /**
   * Loads a month with the filters it is looked at through, from scratch. Whatever
   * `Load more` had brought goes with it: that list belonged to the previous filter (R3).
   */
  function show(
    next: MonthKey,
    nextFilters: StatementFilters = filters.value,
    nextHideNoise: HideNoise = hideNoise.value,
    client?: HttpClient,
  ): Promise<void> {
    return load(next, nextFilters, nextHideNoise, false, client)
  }

  /**
   * The reload after a write that failed and may have been written anyway (R15 of
   * feature 21, R16 of feature 22): it leaves exactly what `show` of the same month
   * leaves, but the list stays painted while the request travels. With `show` the list
   * went away for that moment, the page was left one window tall, the browser took it
   * back to the top and it stayed there when the list came back: the user lost the line
   * they were on (roadmap, loose end 47).
   */
  function reloadAfterFailedWrite(client?: HttpClient): Promise<void> {
    return load(month.value, filters.value, hideNoise.value, true, client)
  }

  async function load(
    next: MonthKey,
    nextFilters: StatementFilters,
    nextHideNoise: HideNoise,
    keepListOnScreen: boolean,
    client?: HttpClient,
  ): Promise<void> {
    const run = startRead()
    month.value = next
    filters.value = nextFilters
    hideNoise.value = nextHideNoise
    error.value = null
    // What `Load more` had brought, and the hidden count, belong to the previous read.
    const forgetPreviousRead = (): void => {
      extra.value = []
      page.value = 0
      // A stale number would say how much of ANOTHER month is hidden (R7).
      totalWithoutHiding.value = null
    }
    // Kept on screen, the list is only swapped when the answer arrives: emptying it now
    // would paint a list without the rows of `Load more` for the length of the request.
    isReloadingAfterFailure = keepListOnScreen
    if (!keepListOnScreen) {
      isLoading.value = true
      forgetPreviousRead()
    }
    // A new month or a new filter is a new context: the open editor and the Undo of
    // the last write go with it (R13), and so does the selection — a ticked id that is
    // no longer on screen would be a trap (feature 22, R7). The selection MODE stays
    // on: the user is still in the middle of the job, only the month changed.
    selectedIds.value = []
    forgetAction()
    let loaded = false
    try {
      const answer = await readMovements(monthQuery(next, nextFilters, 1, nextHideNoise), client)
      if (run !== loadRun) return
      if (keepListOnScreen) forgetPreviousRead()
      adoptResult(answer)
      page.value = answer.pagination.page
      loaded = true
    } catch (rejection) {
      if (run !== loadRun) return
      if (keepListOnScreen) forgetPreviousRead()
      result.value = null
      error.value = toAppError(rejection)
    } finally {
      if (run === loadRun) {
        isLoading.value = false
        isReloadingAfterFailure = false
      }
    }
    // After the month, never instead of it: the list is already on screen when the
    // count travels, and a failure of this one changes nothing (R7, R9).
    if (loaded) await loadHiddenCount(run, client)
  }

  /** The two arrows: one month back or forward, keeping the filters put (R12). */
  function shift(delta: number, client?: HttpClient): Promise<void> {
    return show(shiftMonth(month.value, delta), filters.value, hideNoise.value, client)
  }

  /** A filter changed: same month, first page again (R3). */
  function applyFilters(next: StatementFilters, client?: HttpClient): Promise<void> {
    return show(month.value, next, hideNoise.value, client)
  }

  /**
   * The extra read of the switch: the same month and the same filters WITHOUT hiding
   * anything, one row, and the difference of the two `pagination.total` is the number
   * (R7). Both counts are the backend's; nothing is added up here (C3). It shares the
   * guard of the month, so the answer about a month nobody is looking at is dropped,
   * and a failure only blanks its own number — never the list, the figures nor
   * `error` (R9).
   */
  async function loadHiddenCount(run: number, client?: HttpClient): Promise<void> {
    if (!hideNoise.value) {
      totalWithoutHiding.value = null
      return
    }
    try {
      const all = await getMovements(hiddenCountQuery(month.value, filters.value), client)
      if (run !== loadRun) return
      // Kept as it came: it tells an empty month from one whose rows are all hidden, and
      // `hiddenCount` is computed from it.
      totalWithoutHiding.value = all.pagination.total
    } catch {
      if (run !== loadRun) return
      totalWithoutHiding.value = null
    }
  }

  /**
   * Brings the next page of the SAME month and appends it. `pagination.total` and
   * `totals` stay the first page's: they belong to the month, not to the page (R13).
   */
  async function loadMore(client?: HttpClient): Promise<void> {
    if (isLoading.value || isLoadingMore.value || !hasMore.value) return
    if (isReloadingAfterFailure) return
    const run = loadRun
    isLoadingMore.value = true
    error.value = null
    try {
      if (quietRead) {
        await quietRead
        if (run !== loadRun || !hasMore.value) return
      }
      const next = page.value + 1
      const loaded = await readMovements(
        monthQuery(month.value, filters.value, next, hideNoise.value),
        client,
      )
      if (run !== loadRun) return
      // A row already on screen is never added twice: after a quiet refresh page 1 may
      // carry rows that `Load more` had brought (cabo 37a), and Vue warns on repeated keys.
      const onScreen = new Set(loadedMovements.value.map((row) => row.id))
      extra.value = [...extra.value, ...loaded.movements.filter((row) => !onScreen.has(row.id))]
      page.value = next
    } catch (rejection) {
      if (run !== loadRun) return
      error.value = toAppError(rejection)
    } finally {
      if (run === loadRun) isLoadingMore.value = false
    }
  }

  // ─── Correcting a category (feature 21: R1 … R15) ─────────────────────────

  /** The open editor and the last action, forgotten: nothing here survives a reload. */
  function forgetAction(): void {
    editingId.value = null
    lastAction.value = null
    lastExclusion.value = null
    actionNotice.value = null
    actionError.value = null
    actionMessage.value = null
  }

  /** One row at a time in edit mode: opening one closes the previous (C2). */
  function openEditor(id: number): void {
    editingId.value = id
  }

  function closeEditor(): void {
    editingId.value = null
  }

  /** The row as it is on screen, wherever `Load more` left it. */
  const rowOf = (id: number): Movement | undefined =>
    result.value?.movements.find((movement) => movement.id === id) ??
    extra.value.find((movement) => movement.id === id)

  /**
   * The movement a PATCH answered with, whole. Its answers never carry `deposit`: it keeps
   * the one of the last read, or a maturity would be painted as a whole income until the
   * next load (feature 31, R2). Nor `ownership` (feature 35, R2) nor `investmentPurchase`:
   * the same, or money that does not count would count again on screen.
   */
  function withLastRead(answer: Movement): Movement {
    const known = lastRead.get(answer.id)
    return withKnownPurchase(
      withKnownOwnership(withKnownDeposit(answer, known?.deposit), known?.ownership),
      known?.investmentPurchase,
    )
  }

  /**
   * Puts the movement the API gave back in the place of the old row (R7), and takes it
   * out when it no longer belongs under the active category filter (R8). `totals` and
   * `pagination` are NEVER touched here: they are the backend's (R10).
   */
  function adoptUpdated(answer: Movement): void {
    const updated = withLastRead(answer)
    // Three ways of no longer belonging to what is on screen: the category filter of the
    // F21 and — since the F23 — the switch, when the row is now marked or paired and is
    // not a deposit movement that adds something (the rule of `hideNotCounted=true`,
    // backend feature 68: a maturity that adds its interest stays, cabo 37 b), or (F31)
    // a deposit opening or cancellation. The Undo of the notice line brings it back (R13).
    const addsSomething = updated.deposit != null && updated.deposit.countedAmount !== '0.00'
    const gone =
      (hasCategoryFilter(filters.value) && !matchesCategoryFilter(updated, filters.value)) ||
      (hideNoise.value &&
        (updated.excludedFromTotals || updated.transferId !== null) &&
        !addsSomething) ||
      (hideNoise.value && hiddenBySwitch(updated))
    const rows = result.value?.movements
    const at = rows?.findIndex((row) => row.id === updated.id) ?? -1
    if (rows && at !== -1) {
      if (gone) rows.splice(at, 1)
      else rows[at] = updated
      return
    }
    const also = extra.value.findIndex((row) => row.id === updated.id)
    if (also === -1) return
    if (gone) extra.value = extra.value.filter((row) => row.id !== updated.id)
    else extra.value = extra.value.map((row) => (row.id === updated.id ? updated : row))
  }

  /**
   * Asks for the month again after a write, without the spinner and without blanking
   * what is on screen: `totals` and `pagination.total` are the backend's, never a sum
   * made here (R9, R10). Every page reached is asked for, not only the first: a row that
   * comes back or goes moves the others from one page to the next, and with page 1 alone
   * the one on the edge was lost (roadmap, loose end 61). The page reached is kept: the
   * next `Load more` asks for the one after it, not for page 2 again (cabo 37a).
   *
   * It takes over from a load still in flight, whose answer may be older than the write:
   * it asks for the month and the filters of that load, so it also has to end it. Leaving
   * `isLoading` on kept the list in «Loading…» for good (roadmap, loose end 57).
   */
  async function refreshQuietly(client?: HttpClient): Promise<void> {
    const run = startRead()
    const reading = readPagesAgain(run, client)
    quietRead = reading
    const loaded = await reading
    if (run !== loadRun) return
    quietRead = null
    // What was just marked is now among the hidden ones: the number has to say so (R7).
    if (loaded) await loadHiddenCount(run, client)
  }

  /**
   * The read of `refreshQuietly`; true when its answer is what is on screen now. `page`
   * keeps the page reached even if there are fewer now: an Undo may bring that one back.
   */
  async function readPagesAgain(run: number, client?: HttpClient): Promise<boolean> {
    const reached = Math.max(page.value, 1)
    const read = (one: number): Promise<MovementPage> =>
      readMovements(monthQuery(month.value, filters.value, one, hideNoise.value), client)
    try {
      // The first one says how many are left: the backend refuses a page past the last.
      const first = await read(1)
      if (run !== loadRun) return false
      const last = Math.min(reached, first.pagination.totalPages)
      const others = await Promise.all(
        Array.from({ length: Math.max(last - 1, 0) }, (_, i) => read(i + 2)),
      )
      if (run !== loadRun) return false
      // The month had failed to load: its error goes with the list that has now arrived.
      if (result.value === null) error.value = null
      adoptResult(first)
      page.value = reached
      // By id, so no row shows up twice if something was written between two pages.
      const rest = new Map(others.flatMap((one) => one.movements).map((row) => [row.id, row]))
      for (const row of first.movements) rest.delete(row.id)
      extra.value = [...rest.values()]
      return true
    } catch (rejection) {
      // With a month on screen nothing is said: the write did go through, and the figures
      // will be right at the next movement. But the load it took over from has no other
      // answer coming, and what is kept belongs to another month or filter.
      if (run === loadRun && (isLoading.value || isReloadingAfterFailure)) {
        result.value = null
        extra.value = []
        page.value = 0
        error.value = toAppError(rejection)
      }
      return false
    } finally {
      if (run === loadRun) {
        isLoading.value = false
        isReloadingAfterFailure = false
      }
    }
  }

  /** One lane for every write: a second click while one is in flight does nothing (C2). */
  async function runWrite<T>(work: () => Promise<T>): Promise<T | null> {
    if (isActing.value) return null
    isActing.value = true
    actionError.value = null
    actionMessage.value = null
    try {
      return await work()
    } finally {
      isActing.value = false
    }
  }

  /**
   * The only write of this screen: the category of one row, saved as it is chosen (R1).
   * It works the same on a confirmed movement as on a pending one — the body carries
   * the category and nothing else, so no status can change (R6). It goes by id: the line
   * of an Undo may have left the list with a category filter on (roadmap, loose end 54).
   */
  async function write(
    id: number,
    categoryId: number | null,
    previousCategoryId: number | null,
    summary: (updated: Movement) => string,
    client?: HttpClient,
  ): Promise<Movement | null> {
    return runWrite(async (): Promise<Movement | null> => {
      try {
        const updated = await setMovementCategory(id, categoryId, client)
        adoptUpdated(updated)
        editingId.value = null
        actionNotice.value = summary(updated)
        lastAction.value = {
          summary: actionNotice.value,
          movementId: id,
          previousCategoryId,
        }
        // Only one Undo is offered at a time, and it is the last thing that happened.
        lastExclusion.value = null
        if (hasCategoryFilter(filters.value)) await refreshQuietly(client)
        return updated
      } catch (rejection) {
        const failure = toAppError(rejection)
        // The screen could be lying: reload the month instead of claiming nothing
        // happened (R15). The reload goes FIRST because it forgets the last action
        // (R13) — including any sentence — and then the failure is painted.
        if (needsReload(failure)) await reloadAfterFailedWrite(client)
        actionError.value = failure
        actionMessage.value = writeErrorMessage(
          failure,
          'category',
          searchesAllMonths(filters.value),
        )
        return null
      }
    })
  }

  /**
   * The category of one line. Gives back the movement the PATCH answered with, or null
   * when nothing was written (a failure, or another write in flight): the screen asks
   * about the movements with the same text with it (feature 45).
   */
  async function categorize(
    id: number,
    categoryId: number | null,
    client?: HttpClient,
  ): Promise<Movement | null> {
    const row = rowOf(id)
    if (!row) return null
    return write(
      id,
      categoryId,
      row.categoryId,
      // The name comes from the movement the API gave back, which embeds its category;
      // the tree is only the fallback when the answer carries none.
      (updated) =>
        actionSummary(
          categoryId,
          updated.category?.name ?? findCategoryName(categories.value, categoryId),
        ),
      client,
    )
  }

  /** Puts the last write back with one request, and stops being the last one (R12). */
  async function undoLast(client?: HttpClient): Promise<void> {
    const action = lastAction.value
    if (!action) return
    // The last `null` is the previous category of an action that is dropped right below.
    await write(action.movementId, action.previousCategoryId, null, () => UNDONE_SUMMARY, client)
    // Nothing is redone: a successful undo leaves no action behind, only its sentence.
    if (actionError.value === null && lastAction.value?.summary === UNDONE_SUMMARY) {
      lastAction.value = null
    }
  }

  // ─── Marking movements as not counted (feature 22: R1 … R16) ──────────────

  /** Every movement on screen right now, in the order the month is read. */
  const shownMovements = computed<Movement[]>(() => visibleMovements.value)

  /** How many of the rows on screen are ticked; the bar says it out loud (R5). */
  const selectedCount = computed(() => selectedIds.value.length)

  /** Turns the checkboxes on. The open category editor closes: one click, one meaning (R6). */
  function startSelecting(): void {
    isSelecting.value = true
    editingId.value = null
  }

  /** Turns them off again, and the selection dies with the mode (R7). */
  function stopSelecting(): void {
    isSelecting.value = false
    selectedIds.value = []
  }

  function clearSelection(): void {
    selectedIds.value = []
  }

  /** Ticks or unticks one row. The contract's cap is the last barrier before it (R2). */
  function toggleSelected(id: number): void {
    if (selectedIds.value.includes(id)) {
      selectedIds.value = selectedIds.value.filter((one) => one !== id)
      return
    }
    if (selectedIds.value.length >= MAX_IDS) return
    selectedIds.value = [...selectedIds.value, id]
  }

  /** Every row on screen, up to the 200 the contract accepts in one request (R2). */
  function selectAllShown(): void {
    selectedIds.value = shownMovements.value.slice(0, MAX_IDS).map((movement) => movement.id)
  }

  /**
   * The ids that are really going to change: a selection of ten where seven are already
   * marked sends three (R2). It is also what makes the Undo exact — it puts back only
   * what this action touched (R14) — and what tells R3 that there is nothing to do.
   */
  function idsToChange(excluded: boolean): number[] {
    const ticked = new Set(selectedIds.value)
    return shownMovements.value
      .filter((movement) => ticked.has(movement.id) && movement.excludedFromTotals !== excluded)
      .map((movement) => movement.id)
      .slice(0, MAX_IDS)
  }

  /**
   * The one write of this gesture: always the bulk request, also for a single id
   * (design §2). On success every returned movement replaces its row at once (R11) and
   * the month is asked for again quietly, because this is the one action of the
   * statement that MOVES the figures — and they are always the backend's (R12, C3).
   */
  async function applyExclusion(
    ids: number[],
    excluded: boolean,
    client?: HttpClient,
  ): Promise<void> {
    await runWrite(async () => {
      try {
        const { movements } = await setMovementsExcluded(ids, excluded, client)
        for (const updated of movements) adoptUpdated(updated)
        const stillOut = movements.map(withLastRead).filter(staysOutUnmarked).length
        actionNotice.value = exclusionSummary(ids.length, excluded, stillOut)
        lastAction.value = null
        lastExclusion.value = { ids: [...ids], excluded }
        clearSelection()
        await refreshQuietly(client)
      } catch (rejection) {
        const failure = toAppError(rejection)
        // The screen could be lying: reload the month instead of claiming nothing
        // happened (R16). The reload goes FIRST because it forgets the last action
        // — including any sentence — and then the failure is painted (R15).
        if (needsReload(failure)) await reloadAfterFailedWrite(client)
        actionError.value = failure
        actionMessage.value = writeErrorMessage(
          failure,
          'exclusion',
          searchesAllMonths(filters.value),
        )
      }
    })
  }

  /** The gesture of the action bar: mark the selection, or put it back (R1, R2, R3). */
  async function setExcluded(excluded: boolean, client?: HttpClient): Promise<void> {
    const ids = idsToChange(excluded)
    if (ids.length === 0) {
      // Everything ticked is already the way it was asked to be: nothing travels (R3).
      actionError.value = null
      actionMessage.value = null
      lastAction.value = null
      lastExclusion.value = null
      actionNotice.value = NOTHING_TO_CHANGE
      return
    }
    await applyExclusion(ids, excluded, client)
  }

  /**
   * Puts the last batch back with ONE request over exactly those ids (R14). There is no
   * countdown and nothing is redone: a successful undo leaves no batch behind.
   */
  async function undoExclusion(client?: HttpClient): Promise<void> {
    const last = lastExclusion.value
    if (!last) return
    await applyExclusion(last.ids, !last.excluded, client)
    if (actionError.value === null) lastExclusion.value = null
  }

  /** True while there is something to put back, whichever of the two writes did it. */
  const canUndo = computed(() => lastAction.value !== null || lastExclusion.value !== null)

  /** The single Undo of the notice line: it puts back whatever happened last. */
  function undo(client?: HttpClient): Promise<void> {
    return lastExclusion.value === null ? undoLast(client) : undoExclusion(client)
  }

  /**
   * The lists that fill the two selects, one request each per session. A failure only
   * switches its own select off: the rest of the screen keeps working (R15).
   */
  async function loadAccounts(client?: HttpClient): Promise<void> {
    if (accountsRequested) return
    accountsRequested = true
    try {
      accounts.value = await getAccounts(client)
    } catch {
      accounts.value = null
      accountsFailed.value = true
    }
  }

  /**
   * Asks for the accounts again even if they were already read (2026-10-16): an
   * import can create an account, and the selector has to show it without a reload
   * of the page. Only when they were asked for before: a screen that never needed
   * them does not start needing them.
   */
  async function reloadAccounts(client?: HttpClient): Promise<void> {
    if (!accountsRequested) return
    accountsRequested = false
    await loadAccounts(client)
  }

  async function loadCategories(client?: HttpClient): Promise<void> {
    if (categoriesRequested) return
    categoriesRequested = true
    try {
      categories.value = await getCategories(client)
    } catch {
      categories.value = null
      categoriesFailed.value = true
    }
  }

  /**
   * The only live figure of the permanent note, read ONCE per session: it depends on
   * neither the month nor the filters, so changing either asks for nothing (R15). A
   * failure leaves it null and the note keeps just its fixed text — no error is painted
   * anywhere, because this is the ornament of a sentence, not the month (R15).
   */
  async function loadAmbiguous(client?: HttpClient): Promise<void> {
    if (ambiguousRequested) return
    ambiguousRequested = true
    try {
      ambiguousGroups.value = await getAmbiguousCount(client)
    } catch {
      ambiguousGroups.value = null
    }
  }

  // ─── After a rule is created or changed, or the rules are applied (feature 33) ──
  // The backend moves movements when a rule is saved: the month is asked for again,
  // quietly, if one is on screen. This store watches the rules store, never the other
  // way round, as Review does (design.md §4).
  const rulesStore = useCategoryRulesStore()
  watch(
    () => rulesStore.applyRun,
    () => {
      if (result.value) void refreshQuietly()
    },
  )

  // ─── After the other movements with the same text were changed (feature 45, R8) ──
  // The month is asked for again, quietly; the line of the change and its Undo stay.
  const similarStore = useCategorizeSimilarStore()
  watch(
    () => similarStore.changedRun,
    () => {
      if (result.value) void refreshQuietly()
    },
  )

  return {
    month,
    filters,
    hideNoise,
    hiddenCount,
    totalWithoutHiding,
    ambiguousGroups,
    result,
    hasOwnFigures,
    extra,
    page,
    isLoading,
    isLoadingMore,
    error,
    accounts,
    accountsFailed,
    categories,
    categoriesFailed,
    editingId,
    isSelecting,
    selectedIds,
    lastExclusion,
    isActing,
    actionError,
    actionMessage,
    lastAction,
    actionNotice,
    days,
    shown,
    visibleTotal,
    hiddenInBrowser,
    hasMore,
    shownMovements,
    selectedCount,
    canUndo,
    show,
    shift,
    applyFilters,
    loadMore,
    loadAccounts,
    reloadAccounts,
    loadCategories,
    loadAmbiguous,
    openEditor,
    closeEditor,
    categorize,
    undoLast,
    startSelecting,
    stopSelecting,
    toggleSelected,
    selectAllShown,
    clearSelection,
    idsToChange,
    setExcluded,
    undoExclusion,
    undo,
  }
})
