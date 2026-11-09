# Tasks — F42 `last-imports-popover`

Un solo lote: son diez tasks pequeñas y casi todas viven en `src/features/import/`; el
botón, el panel y la línea dependen del service y del store, y partirlo solo añadiría
coordinación. Los nombres de test entre comillas son los que buscan los `checks` de
`feature_list.json`: **se crean con ese nombre exacto**.

## Lote A — la ventana de las últimas importaciones junto a Import
Archivos: `src/features/import/types.ts`, `src/features/import/service.ts`,
`src/features/import/lastImports.ts`, `src/features/import/lastImportsStore.ts`,
`src/features/import/components/LastImportsButton.vue`,
`src/features/import/components/LastImportsPanel.vue`,
`src/features/import/components/LastImportLine.vue`,
`src/shared/components/AppShell.vue`,
`src/features/import/__tests__/lastImportsFixtures.ts`,
`src/features/import/__tests__/service.spec.ts`,
`src/features/import/__tests__/lastImports.spec.ts`,
`src/features/import/__tests__/lastImportsStore.spec.ts`,
`src/features/import/__tests__/LastImportsButton.spec.ts`,
`src/features/import/__tests__/LastImportsPanel.spec.ts`,
`src/shared/components/__tests__/AppShell.spec.ts`,
`e2e/last-imports.spec.ts`,
`docs/architecture.md`, `docs/guia-de-uso.md`
Depende de: —

- [x] T1 — Tipos de `design.md §3` en `types.ts`; `lastImportsFixtures.ts` con
  `lastImports()`, `emptyLastImports()` y `mockLastImports()` (`design.md §7`). Cubre: R7.
- [x] T2 — `service.ts`: `LAST_IMPORTS_PATH`, `parseLastImports`, `getLastImports`
  (`design.md §3` y §6). En `service.spec.ts`, `describe('getLastImports')` con
  `"maps every field of the last imports contract example"`,
  `"asks the last imports path with no method, body or query"` y
  `"rejects a last imports response that does not match the contract"` (un `type`
  desconocido, una fecha mal formada, un `gaps` que no es lista). Cubre: R3, R12.
- [x] T3 — `lastImports.ts` (`design.md §4`). En `lastImports.spec.ts`:
  `"groups the lines by bank, accounts first and then products"`,
  `"writes data until and imported dates as the rest of the app"`,
  `"writes one missing line per gap with its dates"`,
  `"says no monthly file and its maturity date instead of gaps or a date"`,
  `"says no data yet and never imported in words, never a date or a zero"`.
  Cubre: R7, R8, R9, R10, R11.
- [x] T4 — `lastImportsStore.ts` (`design.md §6`). En `lastImportsStore.spec.ts`: carga,
  error sin relanzar, limpieza de datos y error al volver a pedir, y que una respuesta
  vieja no pisa la de una apertura nueva. Cubre: R3, R6, R12, R13.
- [x] T5 — `LastImportLine.vue` y `LastImportsPanel.vue` (`design.md §5` y §6). En
  `LastImportsPanel.spec.ts`:
  `"shows one line per account and per product, grouped by bank, with data until and imported dates"`,
  `"shows each gap with its dates, in amber"`,
  `"says a product has no monthly file instead of showing gaps or an empty date"`,
  `"says in words when there is no data or it was never imported, never a date or a zero"`,
  `"shows Loading while the answer has not arrived"`,
  `"says the last imports could not be loaded and offers Try again"`,
  `"says there are no accounts or products"`.
  Cubre: R6, R7, R8, R9, R10, R11, R12, R14.
- [x] T6 — `LastImportsButton.vue` (`design.md §5` y §6). En `LastImportsButton.spec.ts`
  (montado con `attachTo: document.body`):
  `"opens the last imports window from the small button next to Import"`,
  `"asks the last imports once each time the window opens, never on mount"`,
  `"closes the last imports window on a click outside or on the button again"`,
  `"closes the last imports window on Escape and leaves the focus on the button"`,
  `"asks the last imports again on Try again"`.
  Cubre: R1, R2, R3, R4, R5, R13.
- [x] T7 — `AppShell.vue`: `<LastImportsButton />` detrás de `<ImportButton />`. En
  `AppShell.spec.ts`: `"puts the last imports button right after the Import button in the topbar"`.
  Cubre: R1.
- [x] T8 — `e2e/last-imports.spec.ts` (`design.md §7`):
  `"opens the last imports next to Import and sees each account and product"` y
  `"keeps the last imports window inside a narrow screen"`. Cubre: R2, R5, R7, R9, R10,
  R15.
- [x] T9 — Documentos que la feature vuelve falsos: en `docs/architecture.md`, el árbol de
  `import/` (componentes nuevos, `lastImports.ts`, `lastImportsStore.ts`, la petición
  nueva en `service.ts`); en `docs/guia-de-uso.md`, la fila del botón en el mapa de la
  aplicación, la fila de «Qué verás si el backend no está arrancado» y un apartado
  «Qué probar» en §8 (`Import`) con la ventana nueva, que **solo mira**. Cubre: —.
- [x] T10 — `pnpm type-check`, `pnpm lint:oxlint:check`, `pnpm format:check`,
  `pnpm test:unit`, `pnpm build-only`, `./init.sh` y `./init.sh --checks 42` en verde.
  Cubre: todos.
