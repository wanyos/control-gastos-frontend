# dependency-upgrade-2026-11-21 — implementación

Tarea de mantenimiento del 2026-11-21 (no es una feature de `feature_list.json`):
«actualiza todas las librerias sin romper nada». Sin commits. Procedimiento:
`docs/stack.md` → «Mantenimiento de dependencias» → «Cómo se hace una
actualización aquí»; formato copiado de
`progress/implementations/dependency-upgrade-2026-11-01.md`.

Entorno: Node v24.18.0, pnpm 11.22.0, Windows. Hora del sistema al empezar:
`Sat Nov 21 07:46:36 UTC 2026`.

**Resumen.** Suben doce paquetes menores y de parche y `jsdom` 31 (mayor).
**`vue-router` se queda en 5.4.0**: la 5.5.x escribe en `sessionStorage` y el e2e
`category-rules.spec.ts:793` falla siempre con ella (paso 2c). **TypeScript se
queda en `~6.0.3`**: con la 7.0.2, `vue-tsc` 3.3.14 (la última publicada) sigue
sin arrancar (paso 4). Cierre: `pnpm build` exit 0 y `./init.sh` exit 0, con el e2e
de chromium ejecutado y en verde.

**Dos cosas de la máquina, no de la subida, que hay que saber:**

1. **La carpeta de navegadores de Playwright estaba vacía** antes de tocar nada
   (`ls "$LOCALAPPDATA/ms-playwright"` → vacía, fecha 2026-11-20). Con eso,
   `./init.sh` se salta el e2e con un `[WARN]` y sale con 0. Instalé chromium
   (`npx playwright install chromium`) para la 1.64.1 y luego para la 1.65.1; en
   la carpeta quedan las dos (`chromium-1248` y `chromium-1255`, con sus
   `chromium_headless_shell`, `ffmpeg-1013` y `winldd-1007`). Firefox y WebKit no
   se instalaron.
2. **Durante el paso 2 otro proyecto levantó su servidor en el puerto 5173**
   (`node …\calendar-project\vue-calendar\node_modules\vite\bin\vite.js`, PID
   29856, creado el 2026-11-21 a las 8:50 hora local). Como `playwright.config.ts`
   reutiliza un servidor existente fuera de CI, el e2e se ejecutó contra esa
   aplicación: 95 de 95 en rojo, con la página «Vue Calendar» en la captura. No
   lo paré; cuando el puerto quedó libre, repetí.

## Archivos modificados / creados

- `package.json` — rangos subidos (tabla de abajo). Ninguna dependencia añadida ni
  quitada. Se conserva el tipo de rango de cada uno: `^` en todos, `~` en `oxlint`,
  versión fija sin rango en `prettier`.
- `pnpm-lock.yaml` — regenerado por `pnpm add`.
- `docs/stack.md` — versiones, nota «Última pasada», sección nueva «Lo que subió
  por debajo en la pasada del 2026-11-21», prueba de TypeScript 7 del 2026-11-21 y
  su estado, cuatro puntos nuevos en «Otras trampas conocidas» y una ampliación
  de uno existente.
- `docs/conventions.md:68` — Prettier `3.9.10` → `3.10.1`.
- `progress/current.md` — una línea con esta tarea.
- `progress/implementations/dependency-upgrade-2026-11-21.md` — este informe.

**Ningún archivo de código, test ni configuración tocado** (`src/`, `e2e/`,
`tsconfig*`, `vite.config.ts`, `playwright.config.ts`, `.oxlintrc.json`…). Ni
oxlint 1.94 ni Prettier 3.10.1 pidieron cambios: `pnpm lint:oxlint:check` y
`pnpm format:check` en verde sin reformatear nada. No se creó
`pnpm-workspace.yaml` (`ls pnpm-workspace.yaml` → `No such file or directory`,
antes y después). `feature_list.json` sin tocar.

Copias de `package.json` y `pnpm-lock.yaml` de cada paso en la carpeta temporal
de la sesión (`base/`, `step2/`, `step2-final/`, `step3-final/`).

## Versiones que quedaron

| Paquete | Antes | Ahora | Rango en `package.json` | Publicada |
|---|---|---|---|---|
| `vue` | 3.5.44 | **3.5.45** | `^3.5.45` | — (la 3.5.46 es del 2026-11-20T08:21, menos de un día: `pnpm outdated` daba 3.5.45) |
| `@lucide/vue` | 1.66.0 | **1.77.0** | `^1.77.0` | 2026-11-20T06:10 |
| `vue-router` | 5.4.0 | 5.4.0 (sin cambio) | `^5.4.0` | la 5.5.1 probada y descartada (paso 2c) |
| `@tailwindcss/vite`, `tailwindcss` | 4.3.3 | **4.3.5** | `^4.3.5` | 2026-11-06 |
| `@tsconfig/node24` | 24.0.5 | **24.0.6** | `^24.0.6` | 2026-11-11 |
| `@vitejs/plugin-vue` | 6.0.10 | **6.0.11** | `^6.0.11` | 2026-11-12 |
| `vite` | 8.3.5 | **8.3.8** | `^8.3.8` | 2026-11-11 |
| `@playwright/test` | 1.64.1 | **1.65.1** | `^1.65.1` | 2026-11-13 |
| `@vue/test-utils` | 2.5.1 | **2.6.0** | `^2.6.0` | 2026-11-15 |
| `oxlint` | 1.90.0 | **1.94.0** | `~1.94.0` | 2026-11-16 |
| `prettier` | 3.9.10 | **3.10.1** | `3.10.1` (fija) | 2026-11-12 |
| `vitest` | 5.0.5 | **5.1.1** | `^5.1.1` | 2026-11-18 |
| `jsdom` | 30.1.3 | **31.0.1** | `^31.0.1` | 2026-11-13 |
| `typescript` | 6.0.3 | 6.0.3 (sin cambio) | `~6.0.3` | la 7.0.2 probada y descartada (paso 4) |

Fechas de `pnpm view <paquete> time --json`. Todas tienen más de un día, así que
la antigüedad mínima de pnpm no bloqueó ninguna.

## Paso 1 — Línea base, antes de tocar nada

| Comando | Resultado |
|---|---|
| `./init.sh` (1.ª) | **exit 0**, pero con `[WARN] Navegadores de Playwright no encontrados; se omite el e2e.`: el e2e no se ejecutó. Vitest v5.0.5 `Test Files 138 passed (138)`, `Tests 2202 passed \| 1 expected fail (2203)` |
| `npx playwright install chromium` | exit 0 (Chromium para la 1.64.1, `chromium-1248`) |
| `./init.sh` (2.ª) | **exit 0**. `Type check OK (tsc sin errores)`, `OK: pnpm lint:oxlint:check`, `OK: pnpm format:check`, `Test Files 138 passed (138)`, `Tests 2202 passed \| 1 expected fail (2203)`, `OK: pnpm type-check (vue-tsc --build, incluye los .vue)`, `E2E smoke verde (chromium)`, `Entorno listo. Puedes empezar a trabajar.` |
| `pnpm build` | **exit 0**. `✓ 2327 modules transformed.`, `index-CKQQI5qI.css 36.10 kB │ gzip: 8.12 kB`, `index-BkVXnwIR.js 395.75 kB │ gzip: 117.74 kB`, `✓ built in 915ms` |
| `pnpm peers check` | exit 0. `No peer dependency issues found` |
| `pnpm outdated` | exit 1 (su salida cuando lista algo): las 15 filas que dio el leader, iguales |

El `1 expected fail` es un test marcado como fallo esperado; está igual en todas
las ejecuciones de esta pasada.

## Paso 2 — Los menores y de parche, juntos

```
pnpm add "vue@^3.5.45" "@lucide/vue@^1.77.0" "vue-router@^5.5.1"
pnpm add -D "@tailwindcss/vite@^4.3.5" "tailwindcss@^4.3.5" "@tsconfig/node24@^24.0.6" \
  "@vitejs/plugin-vue@^6.0.11" "vite@^8.3.8" "@playwright/test@^1.65.1" \
  "@vue/test-utils@^2.6.0" "oxlint@~1.94.0" "vitest@^5.1.1"
pnpm add -D -E "prettier@3.10.1"
```

Los tres con exit 0 (`Done in 11.3s` / `1.8s` / `1.5s`), `✓ Lockfile passes
supply-chain policies`. `grep -iE "warn|peer|minimumRelease|age"` sobre su salida
no encontró ningún aviso. `pnpm ls --depth 0` dio exactamente las versiones
pedidas. Después, `npx playwright install chromium` (exit 0, `chromium-1255`,
Chrome for Testing 159.0.8154.6) y `npx playwright --version` → `Version 1.65.1`.

| Comando | Resultado |
|---|---|
| `pnpm peers check` | exit 0. `No peer dependency issues found` |
| `./init.sh` (2a) | **exit 1**, solo por el e2e: `95 failed`. Todo lo demás `[OK]`: Vitest **v5.1.1** `138 passed` / `2202 passed \| 1 expected fail`, `OK: pnpm type-check`. Ver 2b |
| `pnpm build` | exit 0. `✓ 2410 modules transformed.`, `index-DWx9jdsI.css 36.15 kB`, `index-2NRgHEBm.js 396.91 kB │ gzip: 118.23 kB` |
| `npx oxlint .` | exit 0, sin ninguna línea de salida |

### 2b — Las 95 pruebas en rojo eran de otra aplicación

Todas fallaban igual (`#app > div` con 0 elementos, `toHaveURL(/\/net-worth$/)`
recibiendo `http://localhost:5173/`). `test-results/…app-boot…/error-context.md`
mostraba en la captura `heading "Vue Calendar"` y una tabla `"Enero"`: no es esta
aplicación. `netstat -ano` → `[::1]:5173 LISTENING 29856`; PID 29856 →
`node "C:\Users\roybe\Escritorio\proyectos\calendar-project\vue-calendar\node_modules\.bin\\..\vite\bin\vite.js"`.
Más tarde el puerto quedó libre (`netstat … | grep :5173` sin salida) y seguí. Borré
la carpeta `test-results/` que dejó esa ejecución (no está en git).

### 2c — Con el puerto libre: `vue-router` 5.5 rompe un e2e

`./init.sh` (ya con `jsdom` 31, ver paso 3): **exit 1**, `1 failed`, `94 passed`:

```
1) [chromium] › e2e\category-rules.spec.ts:793:1 › the result of applying looks the same on Rules and on Review and the next pass replaces it
   -   "session": 0,
   +   "session": 1,
   > 842 |   expect(await storedInBrowser(page)).toEqual({ local: 0, session: 0, search: '', hash: '' })
```

| Prueba | Resultado |
|---|---|
| `npx playwright test --project=chromium e2e/category-rules.spec.ts:793 --repeat-each=5` con `vue-router` 5.5.1 | **5 failed**, las cinco en la línea 842 con `"session": 1` |
| Lo mismo tras `pnpm add "vue-router@5.4.0"` (→ `"vue-router": "^5.4.0"`, `- vue-router 5.5.1` / `+ vue-router 5.4.0`), todo lo demás igual | **5 passed** |

Por qué (leído en el código publicado, no ejecutado aparte): `vue-router` 5.5.0
y 5.5.1 tienen en su `dist/` la constante `SCROLL_KEY = "vue-router:scroll"` y una
función `persistScrollPositions()` que escribe en `sessionStorage`; la llaman
`getSavedScrollPosition()` (en la primera navegación) e
`invalidateScrollPositions()` (en cada `push` y `replace`), sin mirar si el router
tiene `scrollBehavior` (este no lo tiene: `grep scrollBehavior src/router/index.ts`
sin resultados). En la 5.4.0 (`npm pack vue-router@5.4.0`) `sessionStorage` solo
aparece en `dist/experimental/` y en un `.d.ts`. Notas de la versión de la 5.5.0
(GitHub): «Avoid replaceState on pagehide if scrollRestoration is manual» y varias
de restauración del desplazamiento; ninguna dice en claro que ahora se usa
`sessionStorage`.

**Decisión: `vue-router` se queda en 5.4.0.** Subirla exige decidir qué debe
comprobar la línea 842 del test (si «nada guardado» incluye o no la clave del
router), y eso es un cambio de test, fuera de esta tarea. Apuntado en
`docs/stack.md` → «Otras trampas conocidas».

### 2d — Verificación del paso 2 sin `jsdom` 31

Para tener el paso 2 verificado por separado, con `vue-router` ya en 5.4.0 volví
`jsdom` a la 30 (`pnpm add -D "jsdom@^30.1.3"`, `- jsdom 31.0.1` / `+ jsdom 30.1.3`)
y guardé ese estado (`step2-final/`):

| Comando | Resultado |
|---|---|
| `./init.sh` | **exit 0**. `OK: pnpm lint:oxlint:check`, `OK: pnpm format:check`, Vitest v5.1.1 `Test Files 138 passed (138)`, `Tests 2202 passed \| 1 expected fail (2203)`, `OK: pnpm type-check`, `E2E smoke verde (chromium)`, `Entorno listo.` |

### Los iconos de `@lucide/vue` (sube once menores)

- La app importa **26 iconos** más el tipo `LucideIcon` (recorrido de los
  `import { … } from '@lucide/vue'` de `src/`): los 25 de la pasada anterior y
  `CalendarClock` (de la F42).
- `pnpm type-check` y `pnpm build` en verde: los 26 nombres siguen exportados.
- Comparé cada `dist/esm/icons/<icono>.mjs` de la 1.66.0 (`npm pack`, en la carpeta
  temporal) con la 1.77.0 instalada, quitando las dos primeras líneas (licencia
  con número de versión). **24 iguales**; `Icon.mjs` y `createLucideIcon.mjs`
  iguales. Dos distintos:
  - **`CalendarClock` cambia de dibujo**: el reloj pasa de un círculo de radio 6
    en (16,16) a uno de radio 5 en (17,17), y cambian las agujas y el corte del
    calendario. Es el icono del botón de las últimas importaciones
    (`src/features/import/components/LastImportsButton.vue:15`). No lo he mirado
    en pantalla.
  - **`TriangleAlert` pasa a ser un alias** de `triangle-exclamation-point.mjs`:
    el dibujo es el mismo (mismas rutas), pero el `name` interno cambia de
    `triangle-alert` a `triangle-exclamation-point`, y con él la clase CSS que
    Lucide pone al `<svg>`. `git grep -nE "lucide-|triangle-alert" -- src e2e` →
    nada: ningún estilo ni test depende de esa clase.
- El JS del build cambia de hash (`index-BkVXnwIR.js` 395.75 kB →
  `index-DItNmSiy.js` 396.70 kB al cierre); era de esperar con Vue, Lucide y Vite
  nuevos.

## Paso 3 — `jsdom` 31.0.1, solo

`pnpm add -D "jsdom@^31.0.1"`: exit 0, `Packages: +10 -20`, `- jsdom 30.1.3` /
`+ jsdom 31.0.1`, sin avisos. `pnpm view jsdom@31.0.1 engines` →
`"node": "^22.22.2 || ^24.15.0 || >=26.0.0"`, el mismo rango que la 30 y que
`engines` del proyecto: no hay que tocarlo.

| Comando | Resultado |
|---|---|
| `pnpm peers check` | exit 0. `No peer dependency issues found` |
| `pnpm test:unit` (con `vue-router` 5.5.1 aún) | exit 0. `Test Files 138 passed (138)`, `Tests 2202 passed \| 1 expected fail (2203)` |
| `./init.sh` con `vue-router` 5.5.1 | exit 1 solo por el e2e `category-rules.spec.ts:793` (es el 2c, no de `jsdom`) |
| `./init.sh` con `vue-router` 5.4.0 (estado `step3-final/`, restaurado con `pnpm install --frozen-lockfile`) | **exit 0**. Vitest v5.1.1 `138 passed` / `2202 passed \| 1 expected fail`, `OK: pnpm type-check`, `E2E smoke verde (chromium)`, `Entorno listo.` |

Duración de la suite unitaria según Vitest (una vez cada una, no es una
medida fiable): línea base 42.72 s, paso 2 con `jsdom` 30 34.03 s, con `jsdom` 31
29.71 s.

Qué cambia en la 31 (notas de la versión en GitHub): el motor de CSS, selectores y
`getComputedStyle()` pasa a ser propio (los valores calculados pueden diferir), el
soporte opcional de canvas pasa de `canvas` a `@napi-rs/canvas`, y el análisis de
HTML se detiene en los scripts que bloquean. Este proyecto no usa canvas
(`git grep -i canvas -- src e2e package.json vitest.config.ts` → nada) ni
`new JSDOM(...)`; las 2.202 pruebas pasan igual. **`jsdom` 31 se queda.**

### Dependencias indirectas que cambiaron (estado final contra la línea base)

Claves de la sección `packages:` del lockfile: **277 → 256**. Sin contar los
binarios por plataforma (`@oxlint/binding-*` 1.90.0 → 1.94.0, `@rolldown/binding-*`
1.2.15 → 1.2.19, `@tailwindcss/oxide-*` 4.3.3 → 4.3.5, `lightningcss-*`):

| Paquete | Antes | Después | Quién lo trae (`pnpm why`) |
|---|---|---|---|
| `entities` | 8.0.0 | **9.0.0** (mayor) | `parse5` 8.1.1 ← `jsdom` 31 (la 7.0.1 sigue, del compilador de Vue) |
| `@asamuzakjp/css-color`, `@asamuzakjp/dom-selector`, `@bramus/specificity`, seis `@csstools/*`, `css-tree`, `mdn-data`, `bidi-js`, `require-from-string`, `tr46` 6.0.0, `whatwg-url` 17.1.2, `@exodus/bytes` 1.15.1 | varias | salen | el motor CSS de `jsdom` 30 (y copias duplicadas) |
| `bcp-47`, `bcp-47-match`, `is-alphabetical`, `is-alphanumerical`, `is-decimal`, `parse5-parser-stream` | — | nuevos | `jsdom` 31 |
| `parse5` | 8.0.1 | 8.1.1 | `jsdom` 31 |
| `@rolldown/binding-wasm32-wasi` 1.2.19, `@napi-rs/wasm-runtime` 1.2.6, `@emnapi/core` y `@emnapi/runtime` **2.0.0-beta.2**, `@emnapi/wasi-threads` 2.2.0, `@tybys/wasm-util` 0.10.5, `tslib` 2.9.1 | — | nuevos, opcionales | `rolldown` 1.2.19 ← `vite` 8.3.8 y `unplugin` 3.7.0. `cpu: [wasm32]`: no están en `node_modules` en esta máquina (`ls node_modules/.pnpm \| grep emnapi` → nada) |
| `lightningcss` 1.32.0, `source-map-js` 1.2.1 | — | salen | eran copias duplicadas; quedan 1.33.0 y 1.2.2 |
| `@vue/compiler-*`, `@vue/shared` | 3.5.43 + 3.5.44 | 3.5.44 + 3.5.45 | `vue` 3.5.45; la 3.5.44 la sigue pidiendo `vue-tsc` 3.3.14 |
| `@babel/parser`, `@babel/types`, `@babel/helper-string-parser` | 7.29.7/8 y 7.29.11 | 7.29.14 | — |
| `@vitest/mocker`, `@vitest/spy` | 5.0.5 | 5.1.1 | `vitest` |
| `rolldown` 1.2.15 → 1.2.19, `unplugin` 3.6.0 → 3.7.0, `@oxc-project/types` 0.155.0 → 0.156.0, `readdirp` 5.0.0 → 5.1.1, `confbox` 0.3.1 → 0.3.2, `tinybench` 6.2.2 → 6.2.4, `playwright`/`playwright-core` 1.64.1 → 1.65.1, `@tailwindcss/node`/`oxide` 4.3.3 → 4.3.5 | | | — |

Con `vue-router` 5.5.1 entraban además `chokidar` **6.0.0** (mayor), `local-pkg`
2.0.0 y `quansync` 1.0.0; al volver a la 5.4.0 desaparecen.

## Paso 4 — TypeScript 7.0.2 con la `vue-tsc` más reciente: sigue sin arrancar

`pnpm view vue-tsc dist-tags` → `latest 3.3.14` (publicada el 2026-10-29; no ha
salido ninguna después), que es la que ya hay instalada. Con el estado del paso 3:

```
$ pnpm add -D "typescript@~7.0.2"          # exit 0
[WARN] Issues with peer dependencies found. Run "pnpm peers check" to list them.
- typescript 6.0.3
+ typescript 7.0.2

$ pnpm peers check                         # exit 1
✕ unmet peer typescript
  Installed: 7.0.2
  Wanted:
    <7:
      @volar/typescript@2.4.30
      @volar/language-service@2.4.30
```

`pnpm ls typescript vue-tsc` → `typescript@7.0.2`, `vue-tsc@3.3.14`.

`pnpm type-check` → **exit 1**:

```
$ vue-tsc --build
C:\Users\roybe\Escritorio\proyectos\control-gastos\gastos-frontend\node_modules\.pnpm\vue-tsc@3.3.14_typescript@7.0.2\node_modules\vue-tsc\index.js:68
                throw err;
                ^

Error [ERR_PACKAGE_PATH_NOT_EXPORTED]: Package subpath './lib/tsc' is not defined by "exports" in C:\Users\roybe\Escritorio\proyectos\control-gastos\gastos-frontend\node_modules\.pnpm\vue-tsc@3.3.14_typescript@7.0.2\node_modules\typescript\package.json
    at exportsNotFound (node:internal/modules/esm/resolve:314:10)
    at packageExportsResolve (node:internal/modules/esm/resolve:662:9)
    at resolveExports (node:internal/modules/cjs/loader:707:36)
    at Module._findPath (node:internal/modules/cjs/loader:774:31)
    at Module._resolveFilename (node:internal/modules/cjs/loader:1502:27)
    at wrapResolveFilename (node:internal/modules/cjs/loader:1071:27)
    at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1122:12)
    at require.resolve (node:internal/modules/helpers:171:31)
    at resolveTscPath (C:\Users\roybe\Escritorio\proyectos\control-gastos\gastos-frontend\node_modules\.pnpm\vue-tsc@3.3.14_typescript@7.0.2\node_modules\vue-tsc\index.js:73:43)
    at main (C:\Users\roybe\Escritorio\proyectos\control-gastos\gastos-frontend\node_modules\.pnpm\vue-tsc@3.3.14_typescript@7.0.2\node_modules\vue-tsc\index.js:44:45) {
  code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'
}

Node.js v24.18.0
[ELIFECYCLE] Command failed with exit code 1.
```

El mismo error que el 2026-11-01. Esta vez no se lanzaron `pnpm build` ni
`./init.sh` con la 7 instalada.

**Vuelta atrás:** copié `package.json` y `pnpm-lock.yaml` de `step3-final/` y
`pnpm install --frozen-lockfile` (`- typescript 7.0.2` / `+ typescript 6.0.3`).
`cmp` contra la copia: iguales. `grep -c "typescript@7" pnpm-lock.yaml` → `0`.
`grep '"typescript"' package.json` → `"typescript": "~6.0.3",`.
`pnpm peers check` → `No peer dependency issues found`. `pnpm type-check --force`
→ exit 0.

Estado del camino hacia TypeScript 7 (`pnpm view … dist-tags`, 2026-11-21):

- `typescript`: `latest 7.0.2`, `beta 7.1.0-beta` (2026-10-20), `next
  7.1.0-dev.20261120.1`. **No hay RC de la 7.1**; el plan la ponía el 2026-11-10 y
  la estable el 2026-11-24.
- `@vue/content-mapper`: `alpha 4.0.0-alpha.3` (2026-11-01), `latest` aún en
  `4.0.0-alpha.0`. `@vue/language-core`: `alpha 4.0.0-alpha.3`, `latest 3.3.14`.
- `@volar/typescript` tiene ya una 2.4.31, y también declara
  `peerDependencies: { "typescript": "<7" }`; `vue-tsc` 3.3.14 fija la 2.4.30.

Ninguna de las dos condiciones de «Cuándo reintentarlo» de `docs/stack.md` se
cumple. No se probó ninguna alfa.

## Paso 5 — Cierre (estado final)

| Comando | Resultado |
|---|---|
| `cmp` de `package.json` y `pnpm-lock.yaml` contra `step3-final/` | iguales |
| `pnpm type-check --force` | **exit 0** |
| `pnpm build` | **exit 0**. `✓ 2410 modules transformed.`, `index-DWx9jdsI.css 36.15 kB │ gzip: 8.13 kB`, `index-DItNmSiy.js 396.70 kB │ gzip: 118.10 kB`, `✓ built in 826ms` |
| `./init.sh` | **exit 0**. `Type check OK (tsc sin errores)`, `OK: pnpm lint:oxlint:check`, `OK: pnpm format:check`, Vitest v5.1.1 `Test Files 138 passed (138)`, `Tests 2202 passed \| 1 expected fail (2203)`, `OK: pnpm type-check (vue-tsc --build, incluye los .vue)`, `E2E smoke verde (chromium)`, `Entorno listo. Puedes empezar a trabajar.` |
| `pnpm peers check` | exit 0. `No peer dependency issues found` |
| `pnpm outdated` | dos filas: `vue-router │ 5.4.0 │ 5.5.1` y `typescript (dev) │ 6.0.3 │ 7.0.2` |
| `./init.sh --fast` (después de editar los `docs/`) | exit 0 |
| `git status --short` | `docs/conventions.md`, `docs/stack.md`, `package.json`, `pnpm-lock.yaml`, `progress/current.md` (y este informe) |

`pnpm test:e2e` con firefox y webkit no se lanzó (sus navegadores no están
instalados en esta máquina).

## Decisiones tomadas

- `pnpm add <paquete>@<rango>` como en las pasadas anteriores; `-E` para
  `prettier`, que va fijo.
- `vue` a 3.5.45 y no a 3.5.46: la 3.5.46 tenía menos de un día y `pnpm outdated`
  no la ofrecía. No se forzó.
- `vue-router` se queda en 5.4.0 (2c). El rango queda `^5.4.0`, como estaba.
- `jsdom` 31 se queda: con él pasan las 2.202 pruebas y el e2e.
- TypeScript 7 probado en el repo y deshecho, como pedía la tarea.
- Se instalaron navegadores de Playwright (chromium) en la carpeta del usuario
  para que la línea base y el cierre incluyeran el e2e.

## Documentos actualizados

```
git grep -nE "jsdom|3\.5\.44|5\.4\.0|1\.66\.0|1\.64|oxlint|3\.9\.10|5\.0\.5|8\.3\.5|4\.3\.3|6\.0\.10|2\.5\.1|24\.0\.5" -- . ":!progress" ":!specs" ":!pnpm-lock.yaml" ":!package.json" ":!design-system"
```

Corregidas:

- `docs/stack.md:34` Vue `^3.5.44` → `^3.5.45`.
- `docs/stack.md:76-77` Tailwind **4.3.3** / `^4.3.3` → **4.3.5** / `^4.3.5`.
- `docs/stack.md:86` `@vue/test-utils` `^2.5.1` → `^2.6.0`.
- `docs/stack.md:288` `@lucide/vue` **1.66.0** / `^1.66.0` → **1.77.0** / `^1.77.0`.
- `docs/stack.md:346` Vite `^8.3.5` y `@vitejs/plugin-vue` `^6.0.10` → `^8.3.8` y `^6.0.11`.
- `docs/stack.md:374` Prettier `3.9.10` → `3.10.1`.
- `docs/stack.md:408` oxlint `~1.90.0` → `~1.94.0`.
- `docs/stack.md:469` Vitest `^5.0.5` → `^5.1.1`, `jsdom` `^30.1.3` → `^31.0.1`.
- `docs/stack.md:480` Playwright `^1.64.1` → `^1.65.1`.
- `docs/stack.md:645` «lo dicta `jsdom` 30» → dice que la 31 pide el mismo rango.
- `docs/stack.md` → «Mantenimiento de dependencias»: nota «Última pasada» con fecha
  2026-11-21 y este informe (la del 2026-11-01 pasa a «Pasadas anteriores»);
  sección nueva «Lo que subió por debajo en la pasada del 2026-11-21»; en «Por qué
  TypeScript 7 no entra (todavía)», el punto 2 con la fecha y versiones nuevas,
  «Prueba del 2026-11-21», la frase de vuelta a `~6.0.3` y un punto «Estado el
  2026-11-21»; en «Otras trampas conocidas», `vue` 3.5.46 demasiado nueva (dentro
  del punto de antigüedad mínima), y cuatro puntos nuevos: `vue-router` 5.5 y
  `sessionStorage`, `@vue/test-utils` 2.6.0 y las props, el servidor ajeno en el
  5173, y `./init.sh` saltándose el e2e sin navegadores.
- `docs/conventions.md:68` Prettier `3.9.10` → `3.10.1`.

No tocadas (cuentan lo que pasó entonces y siguen siendo verdad):

- `docs/stack.md:488` (WebKit de Playwright 1.64.1, cabo 44), `:741` (`jsdom`
  30.1.3 y `vitest` 5.0.5 en la pasada del 2026-10-28), `:899-900` (`@lucide/vue`
  1.66.0 en la del 2026-11-01).
- `docs/stack.md:53` Vue Router `^5.4.0`: no cambia.
- `docs/conventions.md`, `docs/verification.md`, `README.md`, `init.local.sh`,
  `.env.test`, `e2e/`: nombran `jsdom` u `oxlint` sin versión.
- `feature_list.json`: la tarea dice no tocarlo.

## Prueba real

No aplica: la tarea no lee datos de fuera del código.

## Último ./init.sh

**Exit 0** (tabla del paso 5), con el e2e de chromium ejecutado y en verde.

## Sugerencias fuera de scope (NO aplicadas)

- `category-rules.spec.ts:842` comprueba `sessionStorage.length === 0`; mientras
  sea así, ninguna `vue-router` 5.5 o posterior podrá entrar. Si el humano quiere
  subirla, haría falta decidir si esa línea debe ignorar la clave
  `vue-router:scroll` del router (cambio de test, con su reviewer).
- `CalendarClock` cambia de dibujo con `@lucide/vue` 1.77.0: conviene que el
  humano mire el botón de las últimas importaciones en `pnpm dev`.
- pnpm sigue en 11.22.0; no se miró si hay una versión nueva del gestor.
