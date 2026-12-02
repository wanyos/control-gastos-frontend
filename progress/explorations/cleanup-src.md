# Limpieza: `src/`, `e2e/` y configuración de la raíz (2026-11-30)

Solo investigación: no se ha borrado, movido ni editado nada. `git status --short`
antes y después de cada herramienta: sin cambios propios (solo aparece
`progress/explorations/cleanup-root-design-system.md`, de otra sesión).

Herramienta: `npx --yes knip@6.45.1` (sin tocar `package.json` ni el lockfile).
`knip@5.62.0` falló con TypeScript 6 (`ts.getDefaultLibFilePath is not a function`).
Dos pasadas: normal (tests cuentan como uso) y `--production` (tests no cuentan).

Comprobaciones de fondo, ejecutadas:

- `pnpm type-check` → exit 0. `pnpm test:unit` → exit 0, `Tests 2202 passed | 1 expected fail (2203)`.
  Ningún test importa algo que ya no exista.
- `knip` normal: **0 archivos sin usar en `src/` ni `e2e/`** (los 42 que da son todos de
  `design-system/`, fuera de esta parte). Sin dependencias sin usar.
- `knip --production`: los únicos archivos de `src/` sin usar son los 11 `__tests__/fixtures.ts`
  y `lastImportsFixtures.ts` (normal: solo los usan tests). **Ningún componente, store ni servicio
  lo importa solo su propio test.**
- `git grep -n -E "import\.meta\.glob|import\(" -- src | grep -v __tests__` → sin salida: no hay
  imports dinámicos ni glob; el router importa las vistas de forma estática.

## Sobra seguro

1. **`src/features/.gitkeep`** — se puso para que la carpeta vacía existiera (`docs/stack.md:659`:
   «con `.gitkeep` para carpetas vacías»); ya no está vacía.
   `git ls-files src | grep -c "^src/features/"` → `273`.

2. **Tipo `ImportStep` en `src/features/import/types.ts:211`** — declarado y nunca usado, ni en su
   archivo.
   `git grep -n -w ImportStep -- src e2e` →
   `src/features/import/types.ts:211:export type ImportStep = ImportFlow['step']` (única línea).

3. **`"cypress.config.*"` en el `include` de `tsconfig.node.json`** — resto del scaffold; no hay
   Cypress. `ls cypress*` → `No such file or directory`; `git grep -n -i cypress` (sin docs) → solo
   `tsconfig.node.json:4` y `.gitignore:29-31` (`# Cypress`, `/cypress/videos/`,
   `/cypress/screenshots/`, que sobran por lo mismo).

4. **Comentarios del scaffold en `playwright.config.ts`** — no son archivos, pero no sirven: el
   bloque `require('dotenv').config()` (no hay dotenv), los proyectos comentados Mobile
   Chrome/Safari, Edge, Google Chrome y `// outputDir: 'test-results/'`. Ver el archivo.

## Dudoso

1. **Exports que solo usa su propio archivo** (knip, pasada normal: 23 exports y 15 tipos). Lo
   comprobé contando apariciones (`git grep -l -w <nombre> -- src e2e`): casi todos se usan
   dentro del archivo, así que lo que sobra es la palabra `export`, no el código. Ejemplos:
   `GENERIC_WORDS` (rules.ts:88, usado en :213), `isEmptyPeriod` (reading.ts:170/:184),
   `parseInvestmentGains`, `ownershipWriteError`, `DOUBTFUL_PAGE_SIZE`, `parseConfirmAllResult`,
   `UNREAD_LINES_VISIBLE`, y en fixtures `MOVEMENT_TOTALS`, `EXPENSES_PATH`, `DEPOSIT_ROWS`,
   `OWN_ROWS`, `AMBIGUOUS_TRANSFERS`, `rawUncategorizedPage`, `rawLatestPage`, `FINE_50_ID`,
   `GOOD_1..3_ID`. Falta decidir: si quitar `export` merece la pena (no borra archivos ni lógica).

2. **Re-exports que nadie importa** (`review/types.ts`, `statement/types.ts`, `transfers/types.ts`,
   `review/service.ts` → `parseMovement`, `parseUpdatedMovement`, `review/filters.ts` →
   `SEARCH_MIN`/`SEARCH_MAX`, `review/store.ts` → `PAGE_SIZE`, `shared/movements.ts` → varios tipos).
   `docs/architecture.md:580-585` dice que las features re-exportan lo de `shared/` a propósito.
   Falta: que el humano diga si el patrón se mantiene aunque nadie use esos nombres.

3. **`e2e/tsconfig.json`** — no lo referencia `tsconfig.json` (`references`: node, app, vitest),
   así que `pnpm type-check` no comprueba `e2e/`. Puede que lo use Playwright o el editor. Falta:
   comprobar si Playwright lo lee (p. ej. borrarlo en una copia y lanzar `pnpm test:e2e`).

4. **`tsconfig.tsbuildinfo` en la raíz** — no está en git (`git check-ignore -v` →
   `.gitignore:27:*.tsbuildinfo`); lo genera el paso 4 de `init.sh` (`npx tsc --noEmit --incremental`,
   línea 505). Borrarlo es inútil: vuelve en el siguiente `./init.sh`. Solo es basura local.

## Revisado y se usa

- **Tests de `/monthly-cost`** (`e2e/expenses-by-category.spec.ts:404-415`,
  `src/router/__tests__/router.spec.ts:109-119`): la feature se retiró en la F37, pero estos tests
  comprueban a propósito que la dirección vieja lleva a Net Worth. No quedan otros restos:
  `git grep -n -i -E "recurring|monthlyCost|monthly-cost|MonthlyCost" -- src e2e ':!src/router'` →
  solo la línea del e2e.
- **`src/__tests__/no-network.ts`**: lo carga `vitest.config.ts` (`setupFiles`).
- **CSS de `src/assets/`**: los seis los importa `main.css` (líneas 8, 25-28, 32); `main.css` lo
  importa `src/main.ts:1`.
- **`public/`** (3 iconos): los tres los enlaza `index.html`; lo comprueba `src/__tests__/index-html.spec.ts`.
- **`.env.test`**: Vitest corre en modo `test` y `src/shared/config.ts:78` lee `import.meta.env`.
- **Restos del scaffold de Vue** (`HelloWorld`, `TheWelcome`, `counter`, `vue.svg`, `logo.svg`):
  `git grep -n -i -E "HelloWorld|TheWelcome|WelcomeItem|counter|vue\.svg|logo\.svg" -- src e2e index.html`
  → solo «counters» de `ImportSummary`, que es otra cosa.
- **Rutas de `e2e/`**: todos los `goto(...)` apuntan a rutas de `src/router/index.ts`, salvo
  `/monthly-cost` (ver arriba).
