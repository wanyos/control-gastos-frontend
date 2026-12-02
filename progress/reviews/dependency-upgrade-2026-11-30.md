# Review: dependency-upgrade-2026-11-30 (tarea de mantenimiento, sin commit)

## Review: 2026-11-30

**Veredicto:** APPROVED

Sin cambios requeridos. Es una tarea de mantenimiento y no una feature de
`feature_list.json`, así que no escribo `progress/summaries/`, igual que en las
pasadas anteriores. Checks: no hay, porque no es una feature. Solo he revisado lo
que añade esta pasada sobre la del 2026-11-21, que ya estaba aprobada.

### El estado de partida

Las copias que indica el informe están en la carpeta temporal de la sesión
(`C:\Users\roybe\AppData\Local\Temp\claude\a9bf7aebcc54da63\3e53bb0d-1d7c-4452-b6d6-668299f27d25\scratchpad\base\`
y `...\step2\`).

- `git show HEAD:package.json | diff - base/package.json` devuelve exactamente los
  rangos de la pasada del 2026-11-21 que aprobó su review. Así que `base/` es el
  estado previo de verdad.
- `cmp` del `package.json` y del `pnpm-lock.yaml` actuales contra `step2/` sale
  igual en los dos. Lo repetí al terminar y seguía igual.

### Lo que comprobé, con su comando y lo que salió

1. **Rangos de `package.json`.** `diff base/package.json package.json` solo
   muestra siete líneas de versión:
   - `@lucide/vue` `^1.83.0`, `vue` `^3.5.46`, `@types/node` `^26.6.11`,
     `npm-run-all2` `^9.1.0`, `vite` `^8.4.0` y `vitest` `^5.1.2`: todos con `^`, como antes.
   - `oxlint` `~1.95.0`: sigue con `~`.
   - No hay ninguna dependencia añadida ni quitada. `vue-router` sigue en `^5.4.0`,
     `typescript` en `~6.0.3` y `prettier` fijo en `3.10.1`.
2. **Specifiers del lockfile.** Un script de Node compara la sección `importers:`
   con `package.json`: `deps 20 specs 20 mismatches 0`.
3. **`pnpm install --frozen-lockfile --offline`** → `Already up to date`, exit 0.
4. **`pnpm peers check`** → `No peer dependency issues found`, exit 0.
5. **`pnpm outdated`** → exit 1 y solo dos filas: `vue-router 5.4.0 → 5.5.3` y
   `typescript (dev) 6.0.3 → 7.0.2`.
   - `@lucide/vue` 1.84.0 no sale: `pnpm view` la da publicada el
     `2026-11-29T06:12:23Z`, y `date -u` daba `06:03:33 UTC` del 2026-11-30.
     Tiene menos de un día, como dice el informe.
6. **Cambios en el lockfile por debajo.** Comparé las claves de `packages:` entre
   `base/` y el lockfile actual: **256 → 254**. Cada entrada y cada salida coincide
   con la tabla del informe y con la sección nueva de `docs/stack.md`:
   - Cambian `rolldown` 1.3.4, `@oxc-project/types` 0.160.0 y
     `napi-windows-process-start-time`.
   - Salen `@napi-rs/wasm-runtime`, los tres `@emnapi/*`, `@tybys/wasm-util` y `tslib`.
   - Entra `argsclopts` y salen `ansi-styles@7.0.0` y `memorystream`.
   - Entran `postcss@8.5.34`, `source-map-js@1.2.4` y `csstype@3.2.4`.
   - `pnpm why @vue/compiler-dom@3.5.45` da `@vue-macros/common`,
     `@vue/language-core`/`vue-tsc` y `@vue/test-utils`, como dice `docs/stack.md`.
7. **`pnpm build`** → exit 0. `✓ 2452 modules transformed.`,
   `index-DWx9jdsI.css 36.15 kB`, `index-CBOkQtP7.js 396.83 kB │ gzip: 118.18 kB`.
8. **`./init.sh` completo** (antes miré el puerto con `netstat … ":5173\b"`: sin
   salida, exit 1) → **exit 0**.
   - Salen `Type check OK`, `OK: pnpm lint:oxlint:check`, `OK: pnpm format:check`
     y `RUN v5.1.2`.
   - Vitest: `Test Files 138 passed (138)` y `Tests 2202 passed | 1 expected fail (2203)`.
   - Después `OK: pnpm type-check`, `Ejecutando: pnpm test:e2e --project=chromium`,
     `E2E smoke verde (chromium)` y `Entorno listo.`.
   - No sale ningún `[WARN]` (lo busqué con `grep WARN` en la salida).
9. **El e2e se ejecuta de verdad.** Con el puerto libre otra vez, lancé
   `npx playwright test --project=chromium --reporter=line` → exit 0, `95 passed (35.6s)`.
   - No hizo falta parar ningún proceso: el puerto estuvo libre las cuatro veces.
10. **No se ha tocado `src/`, `e2e/` ni la configuración.**
    - `git status --short` solo muestra `docs/conventions.md`, `docs/roadmap.md`,
      `docs/stack.md`, `package.json`, `pnpm-lock.yaml`, `progress/current.md`
      y los tres informes sin seguimiento.
    - `git diff --name-only -- src e2e '*.config.*' tsconfig* .oxlintrc.json .prettierrc.json init.local.sh`
      → 0 archivos. `pnpm-workspace.yaml` no existe.
11. **`vue-router` 5.5.3 sigue rompiendo `e2e/category-rules.spec.ts:793`: lo he
    reproducido.** Lo hice en una copia fuera del repo (`git archive HEAD` más el
    `package.json` y el `pnpm-lock.yaml` actuales, en `scratchpad\vr-copy\`).
    - `pnpm install --frozen-lockfile` y luego `pnpm add "vue-router@^5.5.3"`
      → `- vue-router 5.4.0 / + vue-router 5.5.3`.
    - `grep -rlE "vue-router:scroll|persistScrollPositions" node_modules/vue-router/dist`
      → 7 archivos.
    - Con el puerto libre:
      `npx playwright test --project=chromium e2e/category-rules.spec.ts:793 --repeat-each=5`
      → exit 1, **`5 failed`**. Las cinco fallan en `> 842`, con `"session": 0`
      esperado y `"session": 1` recibido.
    - Como prueba de control, volví la copia a la 5.4.0 (`pnpm install --frozen-lockfile`).
      La misma orden → exit 0, `5 passed (7.1s)`.
12. **Lo que dicen los documentos cuadra con el lockfile.**
    - Las versiones nuevas de `docs/stack.md` (`:34`, `:288`, `:346`, `:408`,
      `:469`) coinciden con `importers:`.
    - `pnpm view` confirma los datos del registro que cita el texto:
      - `vue-tsc` está en `latest 3.3.14`.
      - `typescript` está en `latest 7.0.2`, `beta 7.1.0-beta` y
        `next 7.1.0-dev.20261129.1`, y `grep -c 7.1.0-rc` en sus versiones da `0`.
      - `@vue/content-mapper` está en `alpha 4.0.0-alpha.5` (publicada el
        `2026-11-30T01:30:51Z`; la `alpha.4`, el `2026-11-29T01:29`) y en
        `latest 4.0.0-alpha.0`. `@vue/language-core` está en `alpha 4.0.0-alpha.5`.
      - `vue-router` 5.5.3 se publicó el `2026-11-26T17:05`.
    - Busqué con `git grep` las versiones de antes de esta pasada (`3.5.45`, `1.77.0`,
      `26.6.6`, `5.1.1`, `9.0.4`, `1.94`, `8.3.8`, `1.2.19`, `0.156`), sin mirar en
      `progress/`, `specs/`, el lockfile ni `package.json`. Solo salen
      `docs/stack.md:709-710`, `:718`, `:733`, `:929`, `:933` y `:936`. Todas
      describen pasadas con su fecha o lo que cambió, no la versión actual.
    - `docs/conventions.md` solo cita Prettier `3.10.1`, que es la del lockfile.
    - `docs/roadmap.md`, cabo 49: la frase nueva coincide con lo que he reproducido
      en el punto 11.
13. **Lecciones de `docs/lessons.md` dirigidas a `implementer` o a `todos`:** solo
    la 6 es para `todos` y no hay ninguna para `implementer`. La 6 se cumple: el
    texto nuevo de `docs/stack.md` y del cabo 49 no introduce ninguna palabra nueva
    para nombrar un mecanismo del proyecto.

### No lo he comprobado

- **La prueba de TypeScript 7.0.2 (paso 3 del informe).** No la he repetido. Sí he
  comprobado que se deshizo: `typescript` sigue en `~6.0.3` tanto en
  `package.json` como en `importers:`, `pnpm peers check` sale limpio y
  `pnpm type-check` sale en verde dentro de `./init.sh`.
- **Que los 26 iconos de `@lucide/vue` 1.83.0 se dibujen igual que en la 1.77.0**
  (paso 2a). No he comparado los archivos de los iconos. Lo que sí he visto es que
  `pnpm type-check` y `pnpm build` pasan, así que los nombres siguen exportados.

La copia de `scratchpad\vr-copy\` queda en la carpeta temporal de la sesión, fuera
del repositorio.
