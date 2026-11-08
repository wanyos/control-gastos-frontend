## Review — 2026-11-08

**Veredicto:** CHANGES_REQUESTED

### Cambios requeridos
1. `docs/architecture.md:182`: dice `TransfersView (ruta /transfers, justo debajo de Rules)`,
   y con esta feature ya no es verdad: en el menú `Transfers` va justo debajo de `Review`,
   y `Rules` es la última del grupo `Manage`, debajo de `My accounts`. Esa línea no la
   cambia el diff (en `HEAD` es la 181 y tiene el mismo texto) y el informe del
   implementer no la nombra entre las que dejó sin tocar a propósito. Hay que corregirla,
   por ejemplo «justo debajo de Review, en el grupo `Manage`». Lo encontré con
   `git grep -n -i "debajo de" -- docs src`.

### Comprobado sin hallazgos
acceptance ↔ tests (los 6 puntos), arquitectura (el menú sigue saliendo solo de
`src/router/index.ts`, ahora con `meta.inManageGroup`), convenciones (solo tokens de tema;
la app es solo oscura, `docs/conventions.md:283`, así que no hay variante clara), ningún dato
real en los fixtures (valores inventados: 7 y 3), vocabulario, lecciones activas 1-4 (no
se repiten), CHECKPOINTS C1-C6. No es SDD, así que C7 no aplica, y C8 no aplica porque no
se aprueba. Ni las rutas ni la pantalla de inicio cambian. Los badges de Review y
Transfers siguen junto a su nombre.

Comandos ejecutados y lo que salió:

- `./init.sh` → `exit=0`. Test Files 134 passed (134); Tests 2167 passed | 1 expected
  fail (2168); vue-tsc OK; E2E smoke verde (chromium).
- `./init.sh --checks 41` → `Checks: 4 de 4 en verde.`, exit 0. Lancé cada filtro `-t`
  a mano: los cuatro dan `Tests 1 passed | 3 skipped (4)`, así que cada uno ejecuta un test.
- `./init.sh --checks 36` → `Checks: 9 de 9 en verde.`, exit 0. El check 8 a mano:
  `Tests 1 passed | 21 skipped (22)`.
- `./init.sh --checks 37` → `Checks: 14 de 14 en verde.`, exit 0.
- e2e del menú: `pnpm exec playwright test e2e/own-accounts-table.spec.ts
  e2e/expenses-by-category.spec.ts e2e/transfer-pairs-review.spec.ts
  e2e/doubtful-own-money.spec.ts e2e/category-rules.spec.ts e2e/app-boot.spec.ts
  --project=chromium` → `27 passed (11.5s)`.
- Pruebas rompiendo el código. Hice copia en la carpeta temporal de la sesión, cambié el
  código, lancé `vitest` sobre `AppSidebar.spec.ts` y `router.spec.ts` y restauré con
  `cp`. El `sha1sum` final es igual al de antes (`index.ts` ec77f38…, `AppSidebar.vue`
  8cc5b4f…, `theme-dark.css` 0033ab6…) y `git status` no cambia.
  - Investments marcada `inManageGroup: true` → 4 failed, entre ellos `lists the five data
    screens first, in order` y `lists Review, Transfers, My accounts and Rules under Manage…`.
  - `/own-accounts` puesta antes de `/transfers` → 4 failed, entre ellos `lists My accounts
    in the menu right below Transfers` (F36) y el test del grupo `Manage`.
  - Título sin `hidden` → falla `keeps the divider and hides the Manage title…`.
  - Línea con `hidden md:block` → falla el mismo test.
  - Sin el número de Review → falla `keeps the Review and Transfers counts…`. Sin el de
    Transfers → falla el mismo test.
  - Sin la `<hr>` → 2 failed. Con el título `Admin` → 2 failed.
  - En `theme-dark.css`, la línea `contrast:` de la línea divisoria cambiada a `/10` →
    `theme-dark.spec.ts` falla con `expected 1.2785… to be greater than or equal to 3`.

La feature 41 no se marca `done` en `feature_list.json`.

## Review 2 — 2026-11-08

**Veredicto:** APPROVED
Comprobado: acceptance ↔ tests, arquitectura, convenciones, verificación, CHECKPOINTS C1-C6
y C8 (no es SDD, C7 no aplica). Checks: 4 de 4 en verde (F41); 9 de 9 (F36) y 14 de 14 (F37)
en la Review 1, con el mismo código.
Sin hallazgos. El hallazgo 1 de la Review 1 está corregido: `docs/architecture.md:182` dice
ahora `justo debajo de Review, en el grupo \`Manage\``.
Resumen de cierre: `progress/summaries/sidebar-groups.md`.

Comandos de esta pasada:
- `git grep -n -i "debajo de" -- docs src`: las líneas que hablan del menú son
  `docs/architecture.md:182` (corregida), `:223` (Expenses by category debajo de Overview),
  `:246` (My accounts debajo de Transfers), `docs/guia-de-uso.md:334` y `:1562` (las mismas
  dos posiciones). Todas son verdad con el orden nuevo. `docs/roadmap.md:331` es la nota de
  cierre de la F24, histórica y con fecha.
- `git grep` de las secuencias del orden anterior (`Net Worth…Review`, `Review…Rules`,
  `Rules…Transfers`, `My accounts…Overview`) fuera de `progress/`, `specs/` y
  `feature_list.json`: solo devuelve código que no habla del orden del menú
  (`e2e/category-rules.spec.ts:642`, y `:preview="rules.preview"` en `ReviewView.vue` y
  `StatementView.vue`).
- `sha1sum` de `src/router/index.ts`, `AppSidebar.vue` y `theme-dark.css`: los mismos que en
  la Review 1 (ec77f38…, 8cc5b4f…, 0033ab6…). Desde entonces el código no ha cambiado.
- `./init.sh` otra vez, tras la corrección → `exit=0`. format:check OK; Test Files 134 passed
  (134); Tests 2167 passed | 1 expected fail (2168); E2E smoke verde (chromium).
