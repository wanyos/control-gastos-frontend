# Tasks — F44 `needs-attention-looked-at`

**Un solo lote**: casi todo vive en `src/features/needs-attention/` y cada pieza usa la
anterior (tipos → service → store → componentes); partirlo no daría paralelismo. Los
nombres de test entre comillas son los que buscan los `checks` de `feature_list.json`:
**se crean con ese nombre exacto**.

## Lote A — dar por mirado y quitar la marca en `Needs attention`
Archivos: `src/features/needs-attention/types.ts`,
`src/features/needs-attention/service.ts`,
`src/features/needs-attention/texts.ts`,
`src/features/needs-attention/store.ts`,
`src/features/needs-attention/components/LookedAtNoteForm.vue`,
`src/features/needs-attention/components/LookedAtSection.vue`,
`src/features/needs-attention/components/NeedsAttentionItem.vue`,
`src/features/needs-attention/components/NeedsAttentionGroups.vue`,
`src/features/needs-attention/views/NeedsAttentionView.vue`,
`src/shared/components/BaseInput.vue`,
`src/features/needs-attention/__tests__/fixtures.ts`,
`src/features/needs-attention/__tests__/service.spec.ts`,
`src/features/needs-attention/__tests__/texts.spec.ts`,
`src/features/needs-attention/__tests__/store.spec.ts`,
`src/features/needs-attention/__tests__/NeedsAttentionView.spec.ts`,
`e2e/needs-attention.spec.ts`,
`e2e/import-dialog.spec.ts`,
`docs/architecture.md`,
`docs/guia-de-uso.md`,
`docs/stack.md`
Depende de: —

- [x] T1 — `types.ts` (`design.md §3`) y `__tests__/fixtures.ts`: `checked` vacío por
  defecto en `rawNeedsAttention`, elementos marcados inventados de los tres tipos (uno con
  nota y otro sin ella), rutas `POST /api/needs-attention/checks` y
  `DELETE /api/needs-attention/checks/:id` en `mockNeedsAttention`. Cubre: R1.
- [x] T2 — `service.ts`: lectura de `checked` (`design.md §3`), `lookedAtBody`,
  `markLookedAt`, `removeLookedAt` (`§6`). En `service.spec.ts`:
  `"reads the looked at block of the contract example"`,
  `"rejects a needs attention response without a well formed looked at block"` (sin
  `checked`, sin una de sus listas, un elemento sin `check`, `checked.total` distinto de la
  suma),
  `"sends the list, what identifies the item and the note, and nothing else"` (movimiento con
  nota, tramo de producto y de cuenta sin nota, nota de solo espacios → sin `note`),
  `"removes a mark with a DELETE on its id"`. Cubre: R1, R5, R9.
- [x] T3 — `texts.ts` (`design.md §4.1`). En `texts.spec.ts`:
  `"says the day of a mark in the calendar of the browser"` (un `checkedAt` cerca de
  medianoche UTC da el día local), y `lookedAtGroupsOf` en el orden de `GROUP_ORDER` sin
  grupos vacíos. Cubre: R7, R8.
- [x] T4 — `store.ts` (`design.md §5`). En `store.spec.ts`:
  `"marking as looked at reads the list again and paints what it says"` (y que mientras
  relee `isLoading` sigue en `false` y `data` no se vacía),
  `"removing a mark reads the list again"`,
  `"a failed mark or removal keeps the item where it was and says so"`,
  `"when the list had changed it says so and reads it again"` (409 y 404 del `POST`, 404 del
  `DELETE`),
  `"reading again after an import marks nothing"` (`refreshIfLoaded` y `load` solo hacen
  `GET`),
  y que dos pulsaciones seguidas de `Save` mandan un solo `POST`. Cubre: R5, R6, R9, R10,
  R12, R13.
- [x] T5 — `BaseInput.vue`: prop opcional `maxlength`. `LookedAtNoteForm.vue`,
  `LookedAtSection.vue`, `NeedsAttentionItem.vue`, `NeedsAttentionGroups.vue` y
  `NeedsAttentionView.vue` (`design.md §4`). Cubre: R2, R3, R4, R7, R8, R9, R13, R14, R15.
- [x] T6 — En `NeedsAttentionView.spec.ts`:
  `"offers Mark as looked at on uncertain purchases, doubtful deposits and missing data"`,
  `"asks for an optional note and sends nothing until Save"` (y `Cancel` no manda nada),
  `"the note field takes 500 characters at most"`,
  `"offers no Mark as looked at on the other four types"`,
  `"shows what was looked at apart, under what is pending"` (también con `total` 0, bajo
  `Nothing needs your attention.`),
  `"shows each looked at item with its note and the day"`,
  `"removes a mark with one click and no question"`,
  `"shows no looked at section when nothing is looked at"`,
  `"opening the screen or trying again sends no mark and removes none"`,
  `"paints only what the last read says"` (un tramo marcado que vuelve acortado como
  pendiente; una compra marcada que en la relectura ya no está en ningún sitio),
  `"says the list had changed above the lists"`.
  Renombrar el test de la F43 `"says uncertain purchases, doubtful deposits and missing data
  cannot be resolved from the app yet, with no button"` a `"says uncertain purchases,
  doubtful deposits and missing data cannot be resolved from the app yet"` con lo de
  `design.md §8`. Cubre: R2, R3, R4, R7, R8, R9, R10, R11, R13.
- [x] T7 — Comprobar que `src/features/import/__tests__/ImportNeedsAttention.spec.ts` sigue
  pasando **sin tocarlo** (sus grupos `readOnly` no enseñan botones). Cubre: R14.
- [x] T8 — `e2e/needs-attention.spec.ts`: `checked` vacío en las respuestas que ya tiene, y
  test nuevo `"marks an uncertain purchase as looked at with a note, sees it apart and
  removes the mark"` (`design.md §8`). `e2e/import-dialog.spec.ts`: solo `checked` vacío en
  la respuesta de `**/api/needs-attention`. Cubre: R5, R6, R7, R9.
- [x] T9 — Documentos de `design.md §9`. Cubre: R15.
- [x] T10 — `pnpm type-check`, `pnpm lint:oxlint:check`, `pnpm format:check`,
  `pnpm test:unit`, `pnpm build-only`, `./init.sh` y `./init.sh --checks 44` en verde.
  Cubre: R15.
