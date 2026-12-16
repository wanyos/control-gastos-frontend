## Review — 2026-12-16

**Veredicto:** APPROVED
Comprobado: acceptance ↔ tests, arquitectura, convenciones, verificación, CHECKPOINTS C1-C6 y C8 (C7 no aplica: sin spec). Checks: 8 de 8 en verde.
Sin hallazgos.
Resumen de cierre: `progress/summaries/net-worth-account-dates.md`.

### Lo que ejecuté y qué salió

- `./init.sh` → exit 0: oxlint y format:check OK, `Test Files 147 passed (147)`, `Tests 2329 passed | 1 expected fail (2330)`, `vue-tsc --build` OK, E2E smoke verde (chromium).
- `./init.sh --checks 46` → `Checks: 8 de 8 en verde.` Lancé a mano cada filtro `-t`: checks 1, 2, 4, 5 y 7 → `1 passed | 32 skipped`; check 3 → `3 passed | 30 skipped`; check 6 → `1 passed | 41 skipped`; check 8 (playwright) → `2 passed`. Ninguno vacío.
- `pnpm build` → exit 0 (`✓ built in 1.09s`).
- Tests nuevos contra el código roto (cada cambio deshecho después; `git diff` + contenido de los archivos nuevos con el mismo hash que antes, 37 entradas en `git status` como al empezar):
  - `accountDates.ts` sin la rama de cuenta ausente → falla «shows Date not available for an account missing from last imports».
  - `accountDates.ts` sin el `return null` mientras cargan → falla «paints the net worth without account dates while they load».
  - `accountDates.ts` sin `No data yet` → falla «shows No data yet for an account without movements».
  - `accountDates.ts` con la misma fecha en todas las cuentas → fallan 4 tests, entre ellos «shows each account its own data date».
  - `store.ts` pidiendo las fechas antes y el patrimonio después, en serie → fallan 6 tests (store y vista).
  - `NetWorthView.vue` ignorando `lastImportsError` → fallan los 3 casos de «keeps the page and shows Date not available when last imports fails».
  - `store.ts` sin pedir las fechas en `load()` → falla «refreshes the account dates after an import when net worth was loaded».
  - `store.ts` sin la comprobación `current === datesRun` → fallan los 2 tests de respuesta tardía.
- Solo GET al backend del humano (`/api/last-imports`, `/api/net-worth`), imprimiendo solo recuentos: 6 cuentas en cada uno; Revolut y Openbank con una cuenta cada uno, las dos con `dataUntil` no nulo y distinto entre sí. No lo he comprobado en el navegador (punto 7 del `intent`): falta que el humano abra `Net Worth` → `Details`, paso 6 de §1 de `docs/guia-de-uso.md`.

### Comprobado sin hallazgos

acceptance 1-10 ↔ tests; `net-worth` no importa de `import` (`git grep -n "features/import" src/features/net-worth` vacío) y `src/shared/last-imports.ts` no importa de ninguna feature; convenciones; datos de tests y e2e inventados; documentos tocados por la feature (`git grep` de `last-imports`, `parseLastImports`, `getLastImports`, `lastDataDate`, `Data up to` fuera de `progress/`, `specs/`, `src/`, `e2e/`): ninguna línea describe lo de antes que no lleve su nota de la #46; vocabulario sin términos nuevos; `docs/lessons.md` (entradas 3 y 6: ningún check compara con un commit, ninguna palabra sin aprobar); C4 bis con recuentos en el informe del implementer.
