# Tasks — F43 `needs-attention`

Dos lotes **en secuencia**: el B (informe de la importación) usa el parser y el
componente de grupos del A. No hay paralelismo que ganar. Los nombres de test entre
comillas son los que buscan los `checks` de `feature_list.json`: **se crean con ese
nombre exacto**.

## Lote A — la pantalla `Needs attention`
Archivos: `src/features/needs-attention/types.ts`,
`src/features/needs-attention/service.ts`,
`src/features/needs-attention/texts.ts`,
`src/features/needs-attention/store.ts`,
`src/features/needs-attention/components/NeedsAttentionGroups.vue`,
`src/features/needs-attention/components/NeedsAttentionItem.vue`,
`src/features/needs-attention/views/NeedsAttentionView.vue`,
`src/features/needs-attention/__tests__/fixtures.ts`,
`src/features/needs-attention/__tests__/service.spec.ts`,
`src/features/needs-attention/__tests__/texts.spec.ts`,
`src/features/needs-attention/__tests__/store.spec.ts`,
`src/features/needs-attention/__tests__/NeedsAttentionView.spec.ts`,
`src/shared/balance-checks.ts`,
`src/features/import/details.ts`,
`src/router/index.ts`,
`src/router/__tests__/router.spec.ts`,
`src/shared/components/__tests__/AppSidebar.spec.ts`,
`e2e/needs-attention.spec.ts`,
`e2e/own-accounts-table.spec.ts`,
`e2e/transfer-pairs-review.spec.ts`
Depende de: —

- [x] T1 — Mover `checkLabel` a `src/shared/balance-checks.ts` y re-exportarla desde
  `details.ts` sin cambiar su comportamiento (`design.md §2`). `details.spec.ts` sigue
  pasando sin tocarlo. Cubre: R9.
- [x] T2 — `types.ts` (`design.md §3`) y `__tests__/fixtures.ts` (`design.md §8`).
  Cubre: R8, R9.
- [x] T3 — `service.ts` (`design.md §3`, §6). En `service.spec.ts`:
  `"maps every list of the needs attention contract example"`,
  `"rejects a needs attention response that does not match the contract"` (sin una
  lista, `gaps` con los dos ids, `total` distinto de la suma),
  `"sends only status reviewed to the balance mismatch and unread line routes"`.
  Cubre: R11, R16.
- [x] T4 — `texts.ts` (`design.md §4`). En `texts.spec.ts`:
  `"orders the groups resolvable first and leaves out the empty ones"`, y las frases de
  §4.1 en singular y plural, el contenido de §4.3 y el mes de `Movements`.
  Cubre: R1, R8, R9, R14.
- [x] T5 — `store.ts` (`design.md §5`). En `store.spec.ts`:
  `"asks needs attention again each time the screen opens"`,
  `"marking a balance mismatch as reviewed sends reviewed and takes it off the list"`,
  `"marking an unread line as reviewed sends reviewed and takes it off the list"`,
  `"a failed mark keeps the item and says so"`,
  `"Try again asks needs attention again"`, y `refreshIfLoaded` (pide solo con datos).
  Cubre: R7, R11, R12, R16.
- [x] T6 — `NeedsAttentionItem.vue`, `NeedsAttentionGroups.vue` (props `readOnly` y
  `limit` para el lote B) y `NeedsAttentionView.vue`. En `NeedsAttentionView.spec.ts`:
  `"shows the total and one group per type with something, in a fixed order"`,
  `"links doubtful movements between your accounts and transfers to match to Transfers"`,
  `"says uncertain purchases, doubtful deposits and missing data cannot be resolved from the app yet, with no button"`,
  `"links a doubtful deposit movement to Movements in its month"`,
  `"says nothing needs your attention when the total is 0"`,
  `"says it could not load what needs your attention and offers Try again"`,
  `"asks only once on opening and never marks anything without a click"`,
  y un test del contenido de cada tipo (§4.3) y del `Couldn't mark it as reviewed.`.
  Cubre: R7, R8, R9, R10, R11, R12, R13, R14, R15, R16.
- [x] T7 — Ruta en `src/router/index.ts` (`design.md §7`). En `router.spec.ts`:
  `"mounts Needs attention on /needs-attention, first in the Manage group"`; el test de
  las nueve rutas pasa a diez. En `AppSidebar.spec.ts`: `MANAGE_LABELS` y los `href` con
  `Needs attention` delante **sin cambiar el nombre del test de la feature 41**, y
  `"shows no number next to Needs attention"`. Cubre: R6.
- [x] T8 — `e2e/needs-attention.spec.ts`, con la red de seguridad de `/api/**`:
  `"opens Needs attention from the menu, marks a balance mismatch as reviewed and it leaves the list"`
  (solo `GET` y ese `PATCH` en la sesión, con el cuerpo `{"status":"reviewed"}`).
  En `own-accounts-table.spec.ts` y `transfer-pairs-review.spec.ts`, subir uno los
  índices de las entradas de `Manage`. Cubre: R6, R8, R11.

## Lote B — el bloque del informe de la importación, y los documentos
Archivos: `src/features/import/types.ts`,
`src/features/import/service.ts`,
`src/features/import/store.ts`,
`src/features/import/summary.ts`,
`src/features/import/components/ImportNeedsAttention.vue`,
`src/features/import/components/ImportDialog.vue`,
`src/features/import/__tests__/fixtures.ts`,
`src/features/import/__tests__/service.spec.ts`,
`src/features/import/__tests__/store.spec.ts`,
`src/features/import/__tests__/summary.spec.ts`,
`src/features/import/__tests__/ImportNeedsAttention.spec.ts`,
`src/features/import/__tests__/ImportDialog.spec.ts`,
`e2e/import-dialog.spec.ts`,
`docs/architecture.md`, `docs/guia-de-uso.md`, `docs/stack.md`
Depende de: Lote A

- [x] T9 — `ReportNeedsAttention` en `types.ts` y `parseReportNeedsAttention` en
  `service.ts` (`design.md §3`); un `needsAttention` en `fixtures.ts`. En
  `service.spec.ts`:
  `"reads a missing or broken needs attention block as not checked and keeps the report"`.
  Quitar `readDoubtfulIds` y sus tests. Cubre: R3.
- [x] T10 — `store.ts`: quitar `newDoubtfulCount` y las dos lecturas; llamar a
  `useNeedsAttentionStore().refreshIfLoaded(client)` en el `finally` de `start`.
  `summary.ts`: quitar `newDoubtfulLine` y sus tests. En `store.spec.ts`:
  `"asks needs attention again after an import when it was loaded"`,
  `"reads no doubtful movements around an import"`. Cubre: R5, R7.
- [x] T11 — `ImportNeedsAttention.vue` (`design.md §4.1`; grupos con
  `NeedsAttentionGroups` en `readOnly` y `limit = 10`). En
  `ImportNeedsAttention.spec.ts`:
  `"says how many new things to look at and how many are pending in total"`,
  `"shows the new things grouped by type, read only, ten at most per type"`,
  `"says nothing new to look at and how many are still pending from before"`,
  `"says there is nothing to look at when nothing is pending"`,
  `"says it could not check what needs attention, never that there is nothing"`,
  `"offers the way to Needs attention unless nothing is pending"`.
  Cubre: R1, R2, R3, R4.
- [x] T12 — `ImportDialog.vue`: el bloque en lugar de la línea de la feature 35; `go`
  cierra y navega. En `ImportDialog.spec.ts`:
  `"goes to Needs attention from the report and closes the import window"`,
  `"no longer shows the separate new doubtful movements line"`,
  `"keeps the rest of the report when needs attention could not be checked"`; quitar los
  tests de `import-new-doubtful`. Cubre: R3, R4, R5.
- [x] T13 — `e2e/import-dialog.spec.ts`: `needsAttention` en el informe de ejemplo, sin
  responder ya las lecturas de dudosos, y
  `"shows what is new to look at after an import and goes to Needs attention"`.
  Cubre: R1, R2, R4.
- [x] T14 — Documentos: `docs/architecture.md` (carpeta `needs-attention/`, sentido
  `import` → `needs-attention`, `checkLabel` en `shared/`, lo que se quita de `import`
  por la feature 35); `docs/guia-de-uso.md` (la pantalla nueva y el bloque del informe);
  `docs/stack.md` (recuento de specs de `e2e/` y el nuevo). Cubre: —.
