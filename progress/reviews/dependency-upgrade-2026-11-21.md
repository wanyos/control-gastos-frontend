# Review: dependency-upgrade-2026-11-21 (tarea de mantenimiento, sin commit)

## Review: 2026-11-21

**Veredicto:** APPROVED

Sin cambios requeridos. Al ser una tarea de mantenimiento y no una feature de
`feature_list.json`, no escribo `progress/summaries/`, igual que en las pasadas del
2026-10-28 y del 2026-11-01. Checks: no hay (no es una feature).

### Lo que comprobé, con su comando y lo que salió

1. **El puerto 5173 libre antes del e2e.** `netstat -ano | grep LISTENING | grep -E ":5173\b"`
   no devolvió nada (exit 1) antes de cada pasada. En `$LOCALAPPDATA/ms-playwright`
   están `chromium-1255` y `chromium_headless_shell-1255`, que son los de Playwright 1.65.1.
2. **`./init.sh` completo, cuatro veces:**
   - **1.ª: exit 1.** Fallaron 63 pruebas del e2e y pasaron 32. 61 de ellas dan
     `page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:5173/...` a partir
     de la prueba 37 de 95. El servidor de desarrollo dejó de responder a mitad de
     la pasada. Lo demás de esa misma pasada salió en verde (tipos, oxlint, prettier,
     Vitest `2202 passed | 1 expected fail`, `pnpm type-check`).
     **No sé por qué pasó.** Playwright no muestra la salida del servidor, y al
     acabar no había otro `node` escuchando ni en marcha (lo miré con
     `Get-CimInstance Win32_Process`). No lo he vuelto a ver en ninguna de las
     siete pasadas e2e que siguen.
   - **2.ª: exit 0.** `Test Files 138 passed (138)`, `Tests 2202 passed | 1 expected fail (2203)`,
     `OK: pnpm type-check`, `E2E smoke verde (chromium)`, `Entorno listo.`. No aparece ningún `[WARN]`.
   - **4.ª (la última, después de todo lo demás): exit 0.** Las mismas líneas y ningún `[WARN]`.
3. **El e2e se ejecuta de verdad.** Como `./init.sh` no muestra la salida del e2e
   cuando sale bien, lo lancé aparte:
   - `npx playwright test --project=chromium --reporter=line`, tres veces seguidas:
     `95 passed` las tres, con exit 0.
   - Para ver si el servidor se cae, levanté yo `npx vite --port 5173 --strictPort`
     guardando su salida y lancé contra él tres pasadas más: `95 passed` las tres.
     Al terminar, el servidor seguía escuchando y su salida no tenía ningún error.
     Solo salía el aviso `[VUE_ROUTER_R0100] Discarded invalid param(s) "pathMatch"`,
     de `vue-router` 5.4.0, que es la misma versión que antes de la tarea. Después
     paré el servidor y comprobé que el puerto había quedado libre.
4. **`pnpm build`: exit 0.** `✓ 2410 modules transformed.`, `index-DWx9jdsI.css 36.15 kB`,
   `index-DItNmSiy.js 396.70 kB │ gzip: 118.10 kB`. Coincide con lo que dice el informe.
5. **Rangos de `package.json`** (`git diff -- package.json`):
   - Todos conservan su tipo de rango: `^` en todos, `~1.94.0` en `oxlint` y
     `3.10.1` fijo en `prettier`.
   - `typescript` sigue en `"~6.0.3"` y `vue-router` en `"^5.4.0"`.
   - No se ha añadido ni quitado ninguna dependencia.
   - En la sección `importers:` del lockfile, cada `specifier` es igual a su rango
     de `package.json`.
   - `pnpm ls --depth 0` da exactamente las versiones de la tabla del informe.
   - `pnpm install --frozen-lockfile --offline` → `Already up to date`.
   - `pnpm peers check` → `No peer dependency issues found`.
   - `pnpm outdated` solo lista `vue-router 5.4.0 → 5.5.1` y `typescript 6.0.3 → 7.0.2`.
6. **Ningún archivo de `src/`, `e2e/` ni de configuración tocado.** `git status --short`
   solo muestra `docs/conventions.md`, `docs/stack.md`, `package.json`,
   `pnpm-lock.yaml`, `progress/current.md` y el informe, que es nuevo. Sigue igual
   al terminar mi revisión.
7. **Lo que dice `docs/stack.md` cuadra con el lockfile.** Comparé las claves de
   `packages:` de `git show HEAD:pnpm-lock.yaml` con las del lockfile actual:
   - Son **277 → 256**, como dice el documento.
   - Están todas las versiones que cita: `entities@9.0.0` (y sigue la `7.0.1`),
     `parse5@8.1.1`, `parse5-parser-stream@8.1.1`, `bcp-47`, `bcp-47-match`,
     `is-alphabetical`, `is-alphanumerical`, `is-decimal`, `rolldown@1.2.19`,
     `@rolldown/binding-wasm32-wasi@1.2.19`, `@napi-rs/wasm-runtime@1.2.6`,
     `@emnapi/core` y `@emnapi/runtime` `2.0.0-beta.2`, `@emnapi/wasi-threads@2.2.0`,
     `@tybys/wasm-util@0.10.5` y `tslib@2.9.1`.
   - Los paquetes que dice que salen ya no están: `@asamuzakjp/*`, `@bramus/specificity`,
     los seis `@csstools/*`, `css-tree`, `mdn-data`, `bidi-js`, `require-from-string`,
     `lightningcss@1.32.0` y `source-map-js@1.2.1`.
   - El texto nuevo dice que `@vue/test-utils` 2.6.0 ya no hace profundamente
     reactivas las props. Lo comprobé en el código publicado: en la 2.6.0, `mount`
     crea las props con `shallowReactive(...)`
     (`node_modules/@vue/test-utils/dist/vue-test-utils.cjs.js:5836`). En la 2.5.1
     (sacada con `npm pack` a la carpeta temporal) usa `Vue.reactive({})` (línea 8277).
   - `pnpm view vue time` da la 3.5.46 publicada el `2026-11-20T08:21:19Z`, como dice el texto.
   - `pnpm view vue-tsc dist-tags` → `latest 3.3.14`, y `pnpm view typescript dist-tags`
     → `latest 7.0.2`. Las dos cosas coinciden con el texto.
8. **Ningún documento se ha quedado describiendo versiones viejas.** Busqué con
   `git grep` las versiones de antes (`3.5.44`, `1.66.0`, `1.64.1`, `1.90.0`, `3.9.10`,
   `5.0.5`, `8.3.5`, `4.3.3`, `6.0.10`, `2.5.1`, `24.0.5`, `30.1.3`, `jsdom 30`),
   sin mirar en `progress/`, `specs/`, el lockfile ni `package.json`. Solo salen
   `docs/stack.md:488`, `:741` y `:899-900`. Las tres cuentan pasadas anteriores
   con su fecha y siguen siendo ciertas.
9. **`vue-router` 5.5.x rompe `e2e/category-rules.spec.ts:793`: lo he reproducido.**
   Lo hice en una copia (`git archive HEAD` más el `package.json` y el
   `pnpm-lock.yaml` de ahora, en la carpeta temporal), sin tocar el repositorio:
   - `pnpm install --frozen-lockfile` y luego `pnpm add "vue-router@^5.5.1"`
     → `- vue-router 5.4.0 / + vue-router 5.5.1`.
   - Esa prueba sola, con `--repeat-each=3` → **3 failed**, las tres en la línea 842
     con `"session": 0` esperado y `"session": 1` recibido.
   - El e2e completo de chromium → **1 failed, 94 passed**. La única que falla es esa.
   - `pnpm test:unit` → `138 passed`, `2202 passed | 1 expected fail`.
   - Para ver qué hay en `sessionStorage`, monté una prueba de un solo uso en la
     copia, ya borrada: tras abrir `/review`, la única clave es `["vue-router:scroll"]`.
     El `dist/` de la 5.5.1 tiene `SCROLL_KEY = "vue-router:scroll"`.
10. **Las lecciones de `docs/lessons.md` dirigidas a `implementer` o a `todos`:** no
    se repite ninguna. La 6 (no usar palabras que el humano no ha aprobado) también
    se cumple en el texto nuevo de `docs/stack.md`.

### Mi juicio sobre dejar `vue-router` en 5.4.0

Dejarla atrás es correcto para esta tarea, porque el humano pidió «sin romper
nada». Pero **el fallo no lo causa la aplicación: está en la línea 842 del test.**
Según su comentario, la línea comprueba que el resultado de aplicar las reglas no
se guarda donde una recarga lo pueda encontrar. Para eso cuenta *todo* lo que hay
en `sessionStorage`. Con la 5.5 lo único que aparece es la clave del propio router,
que no es un dato de la aplicación. La aplicación sigue sin guardar nada, y las
otras 94 pruebas y la suite unitaria pasan con la 5.5.1.

**Cabo suelto que propongo** para `docs/roadmap.md` (no lo he apuntado yo):
«`e2e/category-rules.spec.ts:842` cuenta todo `sessionStorage` y falla con
`vue-router` ≥ 5.5, que guarda allí `vue-router:scroll`. Hay que decidir si esa
línea debe ignorar las claves del router o comprobar solo las de la aplicación.
Mientras no se decida, `vue-router` se queda en 5.4.0». Ahora mismo esto solo
consta en `docs/stack.md` → «Otras trampas conocidas» y en las sugerencias del
informe. Como cabo suelto en `docs/roadmap.md` no está.

### No lo he comprobado

- **La prueba de TypeScript 7.0.2 (paso 4).** No la he repetido. Sí he comprobado
  que se deshizo: `typescript` sigue en `~6.0.3` en `package.json` y en el lockfile,
  `pnpm peers check` está limpio y `pnpm type-check` sale en verde dentro de `./init.sh`.
- **El cambio de dibujo de `CalendarClock`** con `@lucide/vue` 1.77.0. No lo he mirado
  en pantalla.
- **Por qué se cayó el servidor en la primera pasada de `./init.sh`** (punto 2). Para
  averiguarlo haría falta que vuelva a pasar con la salida del servidor guardada.
  En las seis pasadas en que la guardé o la vigilé, no pasó.
