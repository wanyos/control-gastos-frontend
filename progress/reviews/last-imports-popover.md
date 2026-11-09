# Revisión — F42 `last-imports-popover`

## Review (2026-11-09)

**Veredicto:** CHANGES_REQUESTED

### Cambios requeridos

1. `R7`, en la parte «cada lista en el orden en que llega», no tiene test para las
   **cuentas**. En los datos inventados de `src/features/import/__tests__/lastImportsFixtures.ts:21-40`
   hay una sola cuenta por banco, y el caso desordenado de
   `src/features/import/__tests__/lastImports.spec.ts:39-50` solo comprueba el orden
   de los productos dentro de un banco. Lo he comprobado modificando
   `src/features/import/lastImports.ts:65` a mano:
   - `for (const account of [...data.accounts].reverse())` → el test `groups the lines by bank, accounts first and then products` **pasa** (`Tests 1 passed | 4 skipped`).
   - `for (const account of [...data.accounts].sort((a, b) => b.alias.localeCompare(a.alias)))` → `lastImports.spec.ts` sale con `Tests 5 passed (5)`, `LastImportsPanel.spec.ts` con `Tests 9 passed (9)` y `e2e/last-imports.spec.ts` con `2 passed`.

   Qué hacer: que haya un banco con **dos cuentas**, en un orden que no sea ni el
   alfabético ni el de los ids (en los datos inventados, o en un caso propio dentro
   de ese test), y comprobar que `bankGroups` las deja en el orden en que llegan.
   Los dos cambios de arriba tienen que hacer fallar el test.

### Comprobado sin hallazgos

`acceptance` y R1-R6 y R8-R15 ↔ tests; arquitectura (vista → store → service, nada de
`fetch` en un `.vue`, tipos propios, dependencia `import` → `net-worth` en el sentido
que ya existía); convenciones (fechas con `formatDate`, alias del tema oscuro, Lucide
importado por nombre); contrato `GET /api/last-imports` de
`../gastos-backend/docs/api-contract.md` (todos los campos y tipos, validados en
`parseLastImports`); los tests usan `fetch` simulado y el e2e intercepta toda `/api`
(ninguna petición llega al backend real); datos de prueba inventados; ningún dato real
en archivos que van a git; documentos al día (`docs/architecture.md`,
`docs/guia-de-uso.md`); vocabulario; CHECKPOINTS C1-C5 y C7 (spec: `decisions.md`
de una página con 6 puntos 🔴, cada uno con su alternativa; 15 requirements; cada
`R<n>` con su procedencia; T1-T10 en `[x]`; los 19 `checks` coinciden con la tabla 🧪).
Archivos tocados: solo los de la cabecera `Archivos:` del lote A, más
`feature_list.json`, `progress/current.md`, `progress/implementations/` y `specs/42-…/`.
Claro y oscuro: la app solo tiene tema oscuro (`docs/conventions.md` §La app es solo
oscura); en los tres `.vue` nuevos no hay ningún `bg-white`, `neutral-50…300`,
`-50`/`-100` ni `dark:`; el ámbar es `text-warning`, que ya tiene su línea `contrast:`
sobre `--surface-card` en `src/assets/theme-dark.css:35`.
Checks: 19 de 19 en verde.

R15: la ventana ocupa el ancho de la **barra de arriba** (con 12 px a cada lado), no el
de la pantalla entera; así lo dice la hoja aprobada (`decisions.md` #6) y así lo mide el
e2e. La frase de `requirements.md` R15 («a lo ancho de la pantalla») no coincide al pie
de la letra con la hoja; el implementer lo explica en su informe. No lo cuento como
hallazgo porque manda la hoja.

### Comandos ejecutados y lo que salió

**`./init.sh`** → exit 0
```
[OK]    feature_list.json válido (42 features)
[OK]    Specs presentes para features sdd con estado no-pending
[OK]    Type check OK (tsc sin errores)
[OK]    OK: pnpm lint:oxlint:check
[OK]    OK: pnpm format:check
 Test Files  138 passed (138)
      Tests  2202 passed | 1 expected fail (2203)
[OK]    Todos los tests pasan
[OK]    Cabeceras Archivos: de 29 tasks.md: ninguna declara dos rutas que solo se distingan en mayúsculas y minúsculas
[OK]    OK: pnpm type-check (vue-tsc --build, incluye los .vue)
[OK]    E2E smoke verde (chromium)
[OK]    Entorno listo. Puedes empezar a trabajar.
```

**`./init.sh --checks 42`** → exit 0, `[OK] Checks: 19 de 19 en verde.`
`./init.sh --checks` solo enseña la cola de lo que imprime cada check y no deja ver
cuántos tests ha ejecutado. Por eso he lanzado yo cada filtro de vitest de los checks
1-6, 8-15, 17 y 18: **todos dicen `Tests 1 passed | N skipped`**, o sea que cada uno
ejecuta exactamente un test. Los dos checks de Playwright (7 y 19) imprimen `1 passed`.

**`pnpm exec playwright test --project=chromium`** (suite e2e entera, porque la barra
de arriba sale en todas las pantallas) → `95 passed (33.3s)`.

**Los tests fallan si se rompe lo que prueban.** Antes de nada copié cada archivo al
scratchpad; después de cada cambio lo restauré desde esa copia (nunca con
`git restore`) y al final comparé los siete archivos con `sha1sum -c`: los siete `OK`.

| Cambio hecho a mano | Test | Resultado |
|---|---|---|
| `LastImportsButton.vue`: quitar `focus()` | Escape … focus | 1 failed |
| `LastImportsButton.vue`: cualquier tecla cierra | Escape … focus | 1 failed |
| `LastImportsButton.vue`: pulsar dentro también cierra | click outside … | 1 failed |
| `LastImportsButton.vue`: no escuchar `pointerdown` | click outside … | 1 failed |
| `LastImportsButton.vue`: pedir al montar | once each time … never on mount | 1 failed |
| `LastImportsButton.vue`: no pedir al abrir | once each time … never on mount | 1 failed |
| `LastImportsButton.vue`: `Try again` no pide | asks … again on Try again | 1 failed |
| `LastImportsButton.vue`: `aria-expanded` siempre `false` | opens … next to Import | 1 failed |
| `AppShell.vue`: el botón nuevo antes de `Import` | puts … right after the Import button | 1 failed |
| `lastImports.ts`: los bancos sin ordenar | groups the lines by bank … | 1 failed |
| `lastImports.ts`: las cuentas al revés | groups the lines by bank … | **1 passed** (cambio requerido 1) |
| `lastImports.ts`: las cuentas ordenadas por alias | toda `lastImports.spec`, `LastImportsPanel.spec` y e2e | **pasan** (cambio requerido 1) |
| `lastImports.ts`: `Never imported` → `—` | says no data yet … | 1 failed |
| `lastImports.ts`: `No data yet` → `0` | Panel: says in words … | 1 failed |
| `lastImports.ts`: tramos aunque no sea mensual | no monthly file … | 1 failed |
| `lastImports.ts`: sin `Matures on` | Panel: no monthly file … | 1 failed |
| `lastImports.ts`: tramos sin `formatDate` | one missing line per gap | 1 failed |
| `lastImports.ts`: `Data until` sin `formatDate` | Panel: one line per account … | 1 failed |
| `LastImportLine.vue`: `text-warning` → `text-ink-muted` | each gap … in amber | 1 failed |
| `LastImportsPanel.vue`: sin el mensaje de lista vacía | no accounts or products | 1 failed |
| `LastImportsPanel.vue`: `Try again` no emite | could not be loaded … Try again | 1 failed |
| `LastImportsPanel.vue`: sin el mensaje de fallo | could not be loaded … Try again | 1 failed |
| `LastImportsPanel.vue`: sin `Loading…` | shows Loading … | 1 failed |
| `LastImportsPanel.vue`: en pantalla estrecha, colgando del botón como en pantalla ancha | e2e narrow screen | 1 failed (`Expected: >= 0, Received: -69`) |
| `lastImportsStore.ts`: sin el contador `run` | old answer … new opening | 1 failed |
| `lastImportsStore.ts`: no vacía `data` al volver a pedir | clears the data … | 1 failed |
| `service.ts`: `type` sin validar | rejects … contract | 1 failed |
| `service.ts`: `dataUntil` sin validar | rejects … contract | 1 failed |

## Review 2 (2026-11-09)

**Veredicto:** APPROVED
Comprobado: acceptance/requirements ↔ tests, arquitectura, convenciones,
verificación, CHECKPOINTS C1-C8. Checks: 19 de 19 en verde.
Sin hallazgos.
Resumen de cierre: `progress/summaries/last-imports-popover.md`.

### Comandos ejecutados y lo que salió

- El cambio requerido 1 de la Review 1 está corregido: `lastImports.spec.ts` añade un banco con tres cuentas
  (ids 21, 5, 14) que no van en orden de alias ni de id. El código de la aplicación no ha
  cambiado desde la Review 1: los siete archivos coinciden con sus checksums (`sha1sum -c`: los siete `OK`).
- Lo mismo que en la Review 1, haciendo el cambio en `src/features/import/lastImports.ts:65` a mano y lanzando
  `pnpm exec vitest run src/features/import/__tests__/lastImports.spec.ts -t "groups the lines by bank, accounts first and then products"`:
  - ordenar por alias descendente → `Tests 1 failed | 4 skipped (5)`
  - ordenar por alias ascendente → `Tests 1 failed | 4 skipped (5)`
  - `[...data.accounts].reverse()` → `Tests 1 failed | 4 skipped (5)`
  - Restaurado desde la copia del scratchpad; `sha1sum -c` → `lastImports.ts: OK`;
    otra vez el mismo test → `Tests 1 passed | 4 skipped (5)`.
- `./init.sh` → exit 0: `Test Files 138 passed (138)`, `Tests 2202 passed | 1 expected fail (2203)`,
  type-check, lint, formato, `vue-tsc --build` y E2E smoke en `[OK]`, `Entorno listo`.
- `./init.sh --checks 42` → exit 0, `[OK] Checks: 19 de 19 en verde.` Los dos de Playwright: `1 passed`.

F42 pasada a `done` en `feature_list.json`.
