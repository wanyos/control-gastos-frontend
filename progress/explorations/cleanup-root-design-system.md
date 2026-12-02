# Limpieza: raíz del repo, `design-system/` e ignorados por git (2026-11-30)

Solo investigación: no se ha borrado, movido ni editado nada.

## Sobra seguro (ignorados por git, se regeneran)

Comando: `git status --short --ignored` → `!! .vscode/settings.json`, `dist/`,
`node_modules/`, `playwright-report/`, `test-results/`, `tsconfig.tsbuildinfo`.
Tamaños con `du -sh`:

| Ruta | Tamaño | Quién lo vuelve a crear |
|---|---|---|
| `dist/` | 438K | `pnpm build` (`vite build`; `vite.config.ts` no cambia `outDir`) |
| `playwright-report/` | 696K | `pnpm test:e2e` (`playwright.config.ts:39` → `reporter: 'html'`) |
| `test-results/` | 5.0K | `pnpm test:e2e` (carpeta de salida por defecto de Playwright) |
| `tsconfig.tsbuildinfo` | 1.0K | `npx tsc --noEmit --incremental`, que ejecuta `init.sh` (línea ~505) sobre el `tsconfig.json` raíz. Contenido actual: `{"fileNames":[],"fileInfos":[],"root":[],"version":"6.0.3"}` |
| `coverage/` | 0 (carpeta vacía) | La ignora `.gitignore:14`; no sale en `--ignored` porque está vacía (`ls -la coverage` → solo `.` y `..`). Ningún script de `package.json` genera cobertura |

No lo he comprobado regenerándolos (habría que borrarlos y lanzar `pnpm build`,
`pnpm test:e2e` y `./init.sh`); lo de la tabla sale de leer los configs.

`node_modules/` y `.vscode/settings.json` no se proponen (dependencias y ajustes
locales del editor).

## Lo decide el humano

- **`README.md`** (1974 B): es el README por defecto de create-vue, sin tocar
  («This template should help get you started developing with Vue 3 in Vite»).
  Cita `tests/example.spec.ts`, que no existe (los e2e están en `e2e/`).
  **Ojo:** `docs/stack.md:350` lo referencia («la extensión de navegador Vue.js
  devtools (ver `README.md`)»); si se borra o reescribe, esa línea queda colgando.
- **`design-system/`** (320K, 83 archivos versionados: `git ls-files design-system | wc -l`).
  Dato, no recomendación:
  - **Borrarlo rompe la suite.** Lo leen dos tests, que hoy pasan:
    `npx vitest run src/assets/__tests__/styles.spec.ts src/__tests__/index-html.spec.ts`
    → `Test Files 2 passed (2) / Tests 15 passed (15)`.
    - `styles.spec.ts:9` lee `design-system/tokens/colors.css`, `tokens/typography.css`,
      `tokens/spacing.css` y `fonts.css` (comparación byte a byte con `src/assets/styles/`).
    - `index-html.spec.ts:56` lee `design-system/assets/logo-mark.svg`.
  - También lo nombran configs: `.oxlintrc.json:3` (`ignorePatterns`) y
    `.prettierignore`. No lo usa ningún script de `package.json`, `init.sh` ni `init.local.sh`.
  - Por subcarpeta (`du -sh`): `components` 152K, `ui_kits` 69K, `cards` 56K,
    `tokens` 16K, `readme.md` 12K, `assets` 5K, `SKILL.md` 4K.
  - Componentes con equivalente en `src/` (el `.vue` lo dice en un comentario
    «Port of design-system/…»; `grep -rln` en `src`):
    Badge → `BaseBadge.vue`; ProgressBar y CategoryBar → `ShareBar.vue` /
    `BreakdownList.vue` (solo la barra); AccountCard → `features/net-worth/.../AccountCard.vue`;
    StatCard → `StatCard.vue`; TransactionRow → `features/review/.../MovementRow.vue`;
    Button → `BaseButton.vue` (+ `BaseSpinner.vue`); Checkbox → `BaseCheckbox.vue`;
    Input → `BaseInput.vue`; Select → `BaseSelect.vue`; Card → `BaseCard.vue`;
    `ui_kits/web/App.jsx` (AddModal) → `BaseDialog.vue`; `ui_kits/web/Shell.jsx` lo cita
    `src/router/__tests__/router.spec.ts:14`.
  - **Sin equivalente** (ningún archivo de `src` los cita ni hay uno con ese nombre):
    Tag, IconButton, Avatar, Switch. Existe `features/statement/components/NoiseSwitch.vue`,
    pero no cita `Switch.jsx`; no he comprobado si es un port.
  - `cards/*.html`, `ui_kits/mobile/`, `ui_kits/web/Views.jsx`, `charts.jsx`, `data.js`
    e `index*.html`: nada en `src` los cita (`grep -rn "ui_kits\|Views.jsx\|charts.jsx\|Mobile.jsx" src`
    → solo `BaseDialog.vue` sobre `App.jsx`). Son material visual de consulta.

## Se usa

| Archivo | Quién lo usa |
|---|---|
| `.env.development`, `.env.production`, `.env.test` | Vite según el modo (dev, build, Vitest); versionados, cada uno documenta por qué existe |
| `.env.example` | Plantilla documentada para `.env.*.local`; no lo lee nada en ejecución |
| `.editorconfig`, `.prettierrc.json`, `.prettierignore`, `.oxlintrc.json` | Prettier / oxlint (`format`, `lint` de `package.json`) |
| `.vscode/extensions.json` | Recomendaciones de VS Code (lo deja versionado `.gitignore`: `!.vscode/extensions.json`); lista Volar, Vitest, Playwright, EditorConfig, oxc, Prettier, todas en uso |
| `env.d.ts` | Tipos de `import.meta.env.VITE_API_URL`; entra en `format` |
| `index.html` | Entrada de Vite; lo lee `index-html.spec.ts` |
| `tsconfig*.json` | `type-check` (`vue-tsc --build`) e `init.sh` |
| `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts` | `dev`/`build`, `test:unit`, `test:e2e` |
| `init.local.sh` | Lo llama `init.sh` (pasos del proyecto: vue-tsc, e2e smoke) |
| `feature_list.json`, `package.json`, `pnpm-lock.yaml`, `public/` | Harness / dependencias / favicons |
| `.gitattributes`, `.harness-manifest`, `VERSION` | Motor del harness (`.harness-manifest` lista `VERSION`; lo usa `.claude/hooks/protect-motor.sh`): no se proponen |
