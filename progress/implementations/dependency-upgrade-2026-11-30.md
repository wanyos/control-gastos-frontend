# dependency-upgrade-2026-11-30 — implementación

Tarea de mantenimiento del 2026-11-30 (no es una feature de `feature_list.json`):
«actualiza todas las librerias sin romper nada». **Hecha encima de la pasada del
2026-11-21**, que estaba aprobada por el reviewer y sin commit; el humano decidió
seguir encima. No se deshizo nada de aquella y no se hizo ningún commit.
Procedimiento: `docs/stack.md` → «Mantenimiento de dependencias» → «Cómo se hace
una actualización aquí»; formato copiado de
`progress/implementations/dependency-upgrade-2026-11-21.md`.

Entorno: Node v24.18.0, pnpm 11.22.0, Windows. Hora del sistema al empezar:
`Mon Nov 30 05:49:08 UTC 2026`.

**Resumen.** Suben siete paquetes menores y de parche (`vue`, `@lucide/vue`,
`vite`, `vitest`, `oxlint`, `npm-run-all2`, `@types/node`). **`vue-router` se
queda en 5.4.0**: con la 5.5.3 el e2e `category-rules.spec.ts:793` falla 5 de 5 en
la línea 842, igual que con la 5.5.1 (paso 2b). **TypeScript se queda en
`~6.0.3`**: con la 7.0.2, `vue-tsc` 3.3.14 (la última publicada) sigue sin
arrancar (paso 3). No hay otras versiones mayores. Cierre: `pnpm build` exit 0 y
`./init.sh` exit 0, con el e2e de chromium ejecutado y en verde.

**La máquina:** el puerto 5173 estuvo libre antes de cada pasada de e2e y de
`./init.sh` (`netstat -ano | grep LISTENING | grep -E ":5173\b"` → sin salida,
exit 1, las cinco veces). No hubo que parar ningún proceso. La carpeta de
navegadores de Playwright (`$LOCALAPPDATA/ms-playwright`) tiene `chromium-1255` y
`chromium_headless_shell-1255`, los de la 1.65.1 instalada (`npx playwright
--version` → `Version 1.65.1`); ningún `./init.sh` de esta pasada sacó el
`[WARN] Navegadores de Playwright no encontrados` y los tres dijeron
`E2E smoke verde (chromium)`.

## Archivos modificados / creados

Solo lo que cambia esta pasada sobre lo que ya dejó la del 2026-11-21:

- `package.json` — siete rangos subidos (tabla de abajo). Ninguna dependencia
  añadida ni quitada. Se conserva el tipo de rango: `^` en todos, `~` en `oxlint`
  (`~1.94.0` → `~1.95.0`); `prettier` sigue fijo en `3.10.1` (no tenía versión
  nueva).
- `pnpm-lock.yaml` — regenerado por `pnpm add`.
- `docs/stack.md` — versiones (Vue, `@lucide/vue`, Vite, oxlint, Vitest), nota
  «Última pasada», sección nueva «Lo que subió por debajo en la pasada del
  2026-11-30», prueba de TypeScript 7 del 2026-11-30 y estado de ese día, y dos
  ampliaciones en «Otras trampas conocidas».
- `docs/roadmap.md` — cabo 49 (`vue-router` en 5.4.0): una frase con la prueba de
  la 5.5.3.
- `progress/implementations/dependency-upgrade-2026-11-30.md` — este informe.

`progress/current.md` ya tenía la línea de esta tarea (la escribió el leader); no
la toqué.

**Ningún archivo de código, test ni configuración tocado** (`src/`, `e2e/`,
`tsconfig*`, `vite.config.ts`, `playwright.config.ts`, `.oxlintrc.json`…). oxlint
1.95.0 no pidió cambios (`npx oxlint .` → exit 0, sin ninguna línea de salida;
`pnpm lint:oxlint:check` y `pnpm format:check` `[OK]` en `./init.sh`). No se creó
`pnpm-workspace.yaml` (`ls pnpm-workspace.yaml` → `No such file or directory`).
`feature_list.json` sin tocar.

Copias de `package.json` y `pnpm-lock.yaml` en la carpeta temporal de la sesión:
`base/` (estado de la pasada del 2026-11-21, antes de tocar nada) y `step2/`
(estado final).

## Versiones que quedaron

| Paquete | Antes | Ahora | Rango en `package.json` | Publicada |
|---|---|---|---|---|
| `vue` | 3.5.45 | **3.5.46** | `^3.5.46` | 2026-11-20T08:21 |
| `@lucide/vue` | 1.77.0 | **1.83.0** | `^1.83.0` | 2026-11-28T06:09 (la 1.84.0 es del 2026-11-29T06:12, menos de un día: `pnpm outdated` daba 1.83.0) |
| `vue-router` | 5.4.0 | 5.4.0 (sin cambio) | `^5.4.0` | la 5.5.3 (2026-11-26T17:05) probada y descartada (paso 2b) |
| `@types/node` | 26.6.6 | **26.6.11** | `^26.6.11` | 2026-11-26T00:49 |
| `npm-run-all2` | 9.0.4 | **9.1.0** | `^9.1.0` | 2026-11-21T00:49 |
| `oxlint` | 1.94.0 | **1.95.0** | `~1.95.0` | 2026-11-23T16:09 |
| `vite` | 8.3.8 | **8.4.0** | `^8.4.0` | 2026-11-26T10:59 |
| `vitest` | 5.1.1 | **5.1.2** | `^5.1.2` | 2026-11-25T11:52 |
| `typescript` | 6.0.3 | 6.0.3 (sin cambio) | `~6.0.3` | la 7.0.2 probada y descartada (paso 3) |

Fechas de `pnpm view <paquete> time --json`. Las siete que entran tienen más de un
día, así que la antigüedad mínima de pnpm no bloqueó ninguna. `engines` de las
nuevas: `npm-run-all2` 9.1.0 `"node": "^22.22.2 || ^24.15.0 || >=26.0.0"` (el
mismo rango del proyecto), `vite` 8.4.0 `"^20.19.0 || >=22.12.0"`, `vitest` 5.1.2
`"^22.12.0 || ^24.0.0 || >=26.0.0"`: el rango de `engines` del proyecto no cambia.

## Paso 1 — Línea base, antes de tocar nada

| Comando | Resultado |
|---|---|
| `netstat -ano \| grep LISTENING \| grep -E ":5173\b"` | sin salida (exit 1): puerto libre |
| `./init.sh` | **exit 0**. `Type check OK (tsc sin errores)`, `OK: pnpm lint:oxlint:check`, `OK: pnpm format:check`, Vitest `RUN v5.1.1`, `Test Files 138 passed (138)`, `Tests 2202 passed \| 1 expected fail (2203)`, `OK: pnpm type-check (vue-tsc --build, incluye los .vue)`, `E2E smoke verde (chromium)`, `Entorno listo. Puedes empezar a trabajar.` |
| `pnpm build` | **exit 0**. `✓ 2410 modules transformed.`, `index-DWx9jdsI.css 36.15 kB │ gzip: 8.13 kB`, `index-DItNmSiy.js 396.70 kB │ gzip: 118.10 kB`, `✓ built in 1.07s` (el mismo bundle que el cierre del 2026-11-21) |
| `pnpm peers check` | exit 0. `No peer dependency issues found` |
| `pnpm outdated` | exit 1 (su salida cuando lista algo): las nueve filas que dio el leader, iguales |

El `1 expected fail` es un test marcado como fallo esperado; está igual en todas
las ejecuciones de esta pasada.

## Paso 2 — Los menores y de parche, juntos (sin `vue-router`)

`vue-router` 5.5.3 también es menor, pero la tarea pedía probarla por separado
(paso 2b), así que no entró en este grupo.

```
pnpm add "vue@^3.5.46" "@lucide/vue@^1.83.0"
pnpm add -D "@types/node@^26.6.11" "vitest@^5.1.2" "npm-run-all2@^9.1.0" "oxlint@~1.95.0" "vite@^8.4.0"
```

Los dos con exit 0 (`Done in 6.1s` / `2.4s`), `✓ Lockfile passes supply-chain
policies`, sin ningún `WARN`. Salida: `- @lucide/vue 1.77.0 / + @lucide/vue
1.83.0`, `- vue 3.5.45 / + vue 3.5.46`, `- @types/node 26.6.6 / + @types/node
26.6.11`, `- npm-run-all2 9.0.4 / + npm-run-all2 9.1.0`, `- oxlint 1.94.0 / +
oxlint 1.95.0`, `- vite 8.3.8 / + vite 8.4.0`, `- vitest 5.1.1 / + vitest 5.1.2`.

| Comando | Resultado |
|---|---|
| `pnpm peers check` | exit 0. `No peer dependency issues found` |
| puerto 5173 | libre (sin salida) |
| `./init.sh` | **exit 0**. `OK: pnpm lint:oxlint:check`, `OK: pnpm format:check`, Vitest **`RUN v5.1.2`**, `Test Files 138 passed (138)`, `Tests 2202 passed \| 1 expected fail (2203)`, `OK: pnpm type-check`, `E2E smoke verde (chromium)`, `Entorno listo.` |
| `pnpm build` | **exit 0**. `✓ 2452 modules transformed.`, `index-DWx9jdsI.css 36.15 kB │ gzip: 8.13 kB`, `index-CBOkQtP7.js 396.83 kB │ gzip: 118.18 kB`, `✓ built in 897ms` |
| `npx oxlint .` | exit 0, sin ninguna línea de salida |

Ningún paquete de este grupo rompió nada, así que no hubo que separar ninguno.

### 2a — Los iconos de `@lucide/vue` (sube seis menores)

- La app importa **26 iconos** más el tipo `LucideIcon` (script de Node que
  recorre los `import { … } from '@lucide/vue'` de `src/`, también los de varias
  líneas): los mismos 26 que el 2026-11-21.
- `pnpm type-check` y `pnpm build` en verde: los 26 nombres siguen exportados.
- Comparé el archivo de cada icono (`dist/esm/icons/<icono>.mjs`, el que exporta
  cada nombre según `dist/esm/lucide-vue.mjs`) de la 1.77.0 (`npm pack`, en la
  carpeta temporal) con la 1.83.0 instalada, quitando las dos primeras líneas
  (licencia con número de versión): **26 de 26 iguales**, y cada nombre apunta al
  mismo archivo en las dos versiones. `Icon.mjs`, `createLucideIcon.mjs` y
  `context.mjs`, también iguales. Esta vez no cambia ningún dibujo.

### 2b — `vue-router` 5.5.3, sola: sigue rompiendo el mismo e2e

```
$ pnpm add "vue-router@^5.5.3"             # exit 0
- vue-router 5.4.0
+ vue-router 5.5.3
$ pnpm peers check                         # exit 0, No peer dependency issues found
```

`grep -rlE "vue-router:scroll|persistScrollPositions" node_modules/vue-router/dist`
encuentra siete archivos (`vue-router.cjs`, `vue-router.prod.cjs`,
`vue-router.esm-browser.js`, …): el código que guarda la posición de
desplazamiento en `sessionStorage` sigue en la 5.5.3.

Con el puerto libre:
`npx playwright test --project=chromium e2e/category-rules.spec.ts:793 --repeat-each=5 --reporter=line`
→ **exit 1, `5 failed`**, las cinco igual:

```
  1) [chromium] › e2e\category-rules.spec.ts:793:1 › the result of applying looks the same on Rules and on Review and the next pass replaces it

    Error: expect(received).toEqual(expected) // deep equality

    - Expected  - 1
    + Received  + 1

      Object {
        "hash": "",
        "local": 0,
        "search": "",
    -   "session": 0,
    +   "session": 1,
      }

      840 |
      841 |   // Nothing of it was put where a reload could find it, so a reload forgets it.
    > 842 |   expect(await storedInBrowser(page)).toEqual({ local: 0, session: 0, search: '', hash: '' })
```

**Vuelta atrás:** copié `package.json` y `pnpm-lock.yaml` de `step2/` y
`pnpm install --frozen-lockfile` (exit 0, `- vue-router 5.5.3 / + vue-router
5.4.0`). `cmp` contra la copia: iguales. `pnpm ls vue-router` → `vue-router@5.4.0`.
La misma prueba con la 5.4.0 (puerto libre): **exit 0, `5 passed (7.1s)`**.

**Decisión: `vue-router` se queda en 5.4.0**, como pedía la tarea si la prueba
seguía fallando. No se tocó el test ni el código. El resto del e2e y la suite
unitaria no se lanzaron con la 5.5.3 (con la 5.5.1 los lanzó el reviewer el
2026-11-21: pasaban todos menos este).

## Paso 3 — TypeScript 7.0.2 con la `vue-tsc` más reciente: sigue sin arrancar

`pnpm view vue-tsc dist-tags` → `{"v3.0":"3.0.11","latest":"3.3.14"}`: no ha
salido ninguna después de la 3.3.14 (2026-10-29), que es la instalada. No hay
otras versiones mayores en `pnpm outdated`. Con el estado del paso 2:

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

`pnpm ls typescript vue-tsc --depth 0` → `typescript@7.0.2`, `vue-tsc@3.3.14`.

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
    ...
    at main (C:\Users\roybe\Escritorio\proyectos\control-gastos\gastos-frontend\node_modules\.pnpm\vue-tsc@3.3.14_typescript@7.0.2\node_modules\vue-tsc\index.js:44:45) {
  code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'
}

Node.js v24.18.0
[ELIFECYCLE] Command failed with exit code 1.
```

`pnpm build` → **exit 1**, con `ERROR: "type-check" exited with 1.`.
`./init.sh` no se lanzó con la 7 instalada.

Nota sobre cómo lo medí: la primera vez lancé `pnpm type-check 2>&1 | head -12` y
`${PIPESTATUS[0]}` dio 0 aunque la salida era el error de arriba (al cortar
`head` la tubería, el código no es fiable). Lo repetí redirigiendo a un archivo:
`pnpm type-check > log 2>&1; echo $?` → `1`. El exit 1 es el de esa segunda vez.

**Vuelta atrás:** copié `package.json` y `pnpm-lock.yaml` de `step2/` y
`pnpm install --frozen-lockfile` (exit 0, `- typescript 7.0.2 / + typescript
6.0.3`). `cmp` contra la copia: iguales. `grep -c "typescript@7" pnpm-lock.yaml`
→ `0`. `grep '"typescript"' package.json` → `"typescript": "~6.0.3",`.
`pnpm peers check` → `No peer dependency issues found`. `pnpm type-check --force`
→ exit 0.

Estado del camino hacia TypeScript 7 (`pnpm view … dist-tags` y `time`,
2026-11-30):

- `typescript`: `latest 7.0.2`, `beta 7.1.0-beta` (2026-10-20), `next
  7.1.0-dev.20261129.1`. **No hay 7.1.0 estable** (el plan la ponía el
  2026-11-24) **ni ninguna `7.1.0-rc`** en `pnpm view typescript versions`.
- `@vue/content-mapper`: `alpha 4.0.0-alpha.5` (2026-11-30T01:30), antes
  `4.0.0-alpha.4` (2026-11-29T01:29); `latest` sigue en `4.0.0-alpha.0`.
  `@vue/language-core`: `alpha 4.0.0-alpha.5`, `latest 3.3.14`.

Ninguna de las dos condiciones de «Cuándo reintentarlo» de `docs/stack.md` se
cumple. No se probó ninguna alfa.

### Dependencias indirectas que cambiaron (estado final contra la línea base)

Claves de la sección `packages:` del lockfile: **256 → 254**. Sin contar los
binarios por plataforma (`@oxlint/binding-*` 1.94.0 → 1.95.0, `@rolldown/binding-*`
1.2.19 → 1.3.4). Ninguna versión mayor:

| Paquete | Antes | Después | Quién lo trae (`pnpm why`) |
|---|---|---|---|
| `rolldown` | 1.2.19 | 1.3.4 | `vite` 8.4.0 |
| `@oxc-project/types` | 0.156.0 | 0.160.0 | `rolldown` |
| `napi-windows-process-start-time` | — | 0.1.0 (nuevo) | `vite` 8.4.0 |
| `@napi-rs/wasm-runtime` 1.2.6, `@emnapi/core` y `@emnapi/runtime` 2.0.0-beta.2, `@emnapi/wasi-threads` 2.2.0, `@tybys/wasm-util` 0.10.5, `tslib` 2.9.1 | — | salen | eran del binario opcional `@rolldown/binding-wasm32-wasi` 1.2.19; la 1.3.4 de ese binario sigue en el lockfile sin ellos |
| `argsclopts` | — | 1.1.1 (nuevo) | `npm-run-all2` 9.1.0 |
| `ansi-styles` 7.0.0, `memorystream` 0.3.1 | — | salen | `npm-run-all2` 9.0.4 |
| `@vue/compiler-*`, `@vue/shared` | 3.5.44 + 3.5.45 | 3.5.45 + 3.5.46 | `vue` 3.5.46; la 3.5.45 la siguen pidiendo `@vue-macros/common` (de `vue-router` 5.4.0), `@vue/language-core` (de `vue-tsc`) y `@vue/test-utils` |
| `@vue/reactivity`, `runtime-core`, `runtime-dom`, `server-renderer` | 3.5.45 | 3.5.46 | `vue` |
| `postcss` | 8.5.32 | 8.5.32 + **8.5.34** | la 8.5.34, `@vue/compiler-sfc` 3.5.46 |
| `source-map-js` | 1.2.2 | 1.2.2 + **1.2.4** | la 1.2.4, `@vue/compiler-core` |
| `csstype` | 3.2.3 | 3.2.4 | — |
| `@vitest/mocker`, `@vitest/spy` | 5.1.1 | 5.1.2 | `vitest` |

## Paso 4 — Cierre (estado final)

| Comando | Resultado |
|---|---|
| `cmp` de `package.json` y `pnpm-lock.yaml` contra `step2/` | iguales (tras la vuelta atrás del paso 3) |
| `pnpm type-check --force` | **exit 0** |
| `pnpm build` | **exit 0**. `✓ 2452 modules transformed.`, `index-DWx9jdsI.css 36.15 kB │ gzip: 8.13 kB`, `index-CBOkQtP7.js 396.83 kB │ gzip: 118.18 kB`, `✓ built in 1.05s` |
| puerto 5173 | libre (sin salida) |
| `./init.sh` | **exit 0**. `Type check OK (tsc sin errores)`, `OK: pnpm lint:oxlint:check`, `OK: pnpm format:check`, Vitest `RUN v5.1.2`, `Test Files 138 passed (138)`, `Tests 2202 passed \| 1 expected fail (2203)`, `OK: pnpm type-check (vue-tsc --build, incluye los .vue)`, `E2E smoke verde (chromium)`, `Entorno listo. Puedes empezar a trabajar.` Sin `[WARN]` de navegadores |
| `pnpm peers check` | exit 0. `No peer dependency issues found` |
| `pnpm outdated` | dos filas: `vue-router │ 5.4.0 │ 5.5.3` y `typescript (dev) │ 6.0.3 │ 7.0.2` |
| `./init.sh --fast` (después de editar los `docs/`) | exit 0 |
| `git status --short` | `docs/conventions.md`, `docs/roadmap.md`, `docs/stack.md`, `package.json`, `pnpm-lock.yaml`, `progress/current.md` y los dos informes del 2026-11-21 (de la pasada anterior), más este informe |

`pnpm test:e2e` con firefox y webkit no se lanzó (sus navegadores no están
instalados en esta máquina).

## Decisiones tomadas

- `pnpm add <paquete>@<rango>` como en las pasadas anteriores, conservando el tipo
  de rango.
- `vue-router` 5.5.3 probada aparte del grupo de menores, como pedía la tarea; se
  queda en 5.4.0 (paso 2b). El rango queda `^5.4.0`, como estaba.
- `@lucide/vue` a 1.83.0 y no a 1.84.0: la 1.84.0 tenía menos de un día y
  `pnpm outdated` no la ofrecía. No se forzó.
- TypeScript 7 probado en el repo y deshecho, como pedía la tarea.
- No se instaló ni se paró nada en la máquina: los navegadores ya estaban y el
  puerto estuvo libre.

## Documentos actualizados

```
git grep -nE "3\.5\.45|1\.77\.0|26\.6\.6|5\.1\.1|9\.0\.4|1\.94|8\.3\.8|npm-run-all2|@types/node" -- . ":!progress" ":!specs" ":!pnpm-lock.yaml" ":!package.json" ":!design-system"
```

Corregidas:

- `docs/stack.md:34` Vue `^3.5.45` → `^3.5.46`.
- `docs/stack.md:288` `@lucide/vue` **1.77.0** / `^1.77.0` → **1.83.0** / `^1.83.0`.
- `docs/stack.md:346` Vite `^8.3.8` → `^8.4.0`.
- `docs/stack.md:408` oxlint `~1.94.0` → `~1.95.0`.
- `docs/stack.md:469` Vitest `^5.1.1` → `^5.1.2`.
- `docs/stack.md` → «Mantenimiento de dependencias»: nota «Última pasada» con
  fecha 2026-11-30 y este informe (la del 2026-11-21 pasa a «Pasadas
  anteriores»); sección nueva «Lo que subió por debajo en la pasada del
  2026-11-30»; en «Por qué TypeScript 7 no entra (todavía)», el punto 2 con la
  fecha nueva, «Prueba del 2026-11-30», la frase de vuelta a `~6.0.3` y un punto
  «Estado el 2026-11-30»; en «Otras trampas conocidas», `@lucide/vue` 1.84.0
  demasiado nueva (dentro del punto de antigüedad mínima) y la prueba de
  `vue-router` 5.5.3 (dentro del punto de `vue-router` 5.5 y `sessionStorage`).
- `docs/roadmap.md` cabo 49: una frase con la prueba de la 5.5.3 y este informe.

No tocadas (cuentan lo que pasó entonces y siguen siendo verdad):

- `docs/stack.md:733` (`rolldown` 1.2.19 y Vite 8.3.8 en la pasada del
  2026-11-21), `:929` y `:933` (`@types/node` 26.6.6 en las pasadas del 2026-10-28
  y del 2026-11-01), `:936` (`vue` 3.5.45 el 2026-11-21).
- `docs/stack.md:53` Vue Router `^5.4.0` y `docs/stack.md:12` TypeScript `~6.0.3`:
  no cambian.
- `docs/conventions.md`: solo cita la versión de Prettier, que no cambia.
  `docs/verification.md`, `README.md`, `docs/architecture.md`: ninguna versión de
  los paquetes que cambian.
- `feature_list.json:453` y `:467` nombran `npm-run-all2` sin versión (y la tarea
  dice no tocarlo).

## Prueba real

No aplica: la tarea no lee datos de fuera del código.

## Último ./init.sh

**Exit 0** (tabla del paso 4), con el e2e de chromium ejecutado y en verde.

## Sugerencias fuera de scope (NO aplicadas)

- La que dejaba la pasada del 2026-11-21 sobre `vue-router` sigue en
  pie: mientras `e2e/category-rules.spec.ts:842` cuente todo `sessionStorage`,
  ninguna `vue-router` 5.5 o posterior podrá entrar (cabo 49 de
  `docs/roadmap.md`; decisión del humano).
- pnpm sigue en 11.22.0; no se miró si hay una versión nueva del gestor.
