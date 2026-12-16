# needs-attention-looked-at — implementación

## Lote A — implementación

Nada se ha escrito en la base de datos real ni en carpetas de datos del humano: contra
`http://localhost:3000` solo se hicieron `GET` (ver «Prueba real»).

## Archivos modificados / creados

Todos dentro de la cabecera `Archivos:` del lote A.

- `src/features/needs-attention/types.ts` — `LookedAtKind`, `LookedAtMark`, `LookedAtLists`,
  `NeedsAttention.lookedAt`, `PendingLookable`, `LookedAtEntry`.
- `src/features/needs-attention/service.ts` — lectura obligatoria de `checked`
  (`parseLookedAt`, `parseMark`); `LOOKED_AT_PATH`, `lookedAtBody`, `markLookedAt`,
  `removeLookedAt`.
- `src/features/needs-attention/texts.ts` — textos de `design.md §4.1`, `LOOKABLE`,
  `lookedAtDay`, `lookedAtGroupsOf`, `lookedAtKey`.
- `src/features/needs-attention/store.ts` — `looking`, `lookErrors`, `removing`,
  `removeErrors`, `listChanged`; `markLookedAt`, `removeMark`, `reread` (interna). `load()`
  pone `listChanged = false`. `takeOff` (F43) conserva ahora `lookedAt` al quitar un elemento.
- `src/features/needs-attention/components/LookedAtNoteForm.vue` — **nuevo**.
- `src/features/needs-attention/components/LookedAtSection.vue` — **nuevo**.
- `src/features/needs-attention/components/NeedsAttentionItem.vue` — botón
  `Mark as looked at` y formulario en los tres tipos; modo ya mirado con prop `mark`.
- `src/features/needs-attention/components/NeedsAttentionGroups.vue` — props `looking`,
  `lookErrors` y evento `look`.
- `src/features/needs-attention/views/NeedsAttentionView.vue` — aviso de lista cambiada
  (`role="status"`) y apartado bajo lo pendiente, también con total 0.
- `src/shared/components/BaseInput.vue` — prop opcional `maxlength`.
- `src/features/needs-attention/__tests__/fixtures.ts` — `checked` en `rawNeedsAttention`
  (segundo parámetro, vacío por defecto), `lookedAt()`, tres elementos marcados inventados
  (`PURCHASE_LOOKED_AT` con nota, `DEPOSIT_LOOKED_AT` sin nota, `GAP_LOOKED_AT` de cuenta con
  nota), `checked` del ejemplo del contrato en `CONTRACT_EXAMPLE`, rutas `MARK_ROUTE` /
  `REMOVE_MARK_ROUTE`, `savedMark`, `noContent`, `notFoundBody`, `conflictBody`.
- `src/features/needs-attention/__tests__/{service,texts,store,NeedsAttentionView}.spec.ts`.
- `e2e/needs-attention.spec.ts`, `e2e/import-dialog.spec.ts`.
- `docs/architecture.md`, `docs/guia-de-uso.md`, `docs/stack.md`.
- `specs/44-needs-attention-looked-at/tasks.md` — T1–T10 marcadas `[x]`.

## Decisiones tomadas

- **`Save` es un botón de clic (`type="button"`), y Enter en el campo también guarda** (el
  formulario escucha `submit`). Con `type="submit"` el clic no enviaba nada en los tests de
  componente (el formulario no está unido a un documento en `mount`), y así no hay dos
  envíos por un mismo clic. El store sigue descartando un segundo `POST` en curso (R5).
- **Mientras el `POST` o el `DELETE` y su relectura van en curso, la clave sigue en
  `looking` / `removing`**: el botón no se puede volver a pulsar hasta que llega la lista
  nueva.
- **`reread` pone `isLoading = false` al acabar** si es la última lectura: si sustituye a un
  `load()` en curso, el `Loading…` de ese `load` no se queda colgado.
- **Tras un fallo que no es 404/409, el formulario de la nota se queda abierto** con lo
  escrito, y debajo `Couldn't save it as looked at.`: se puede volver a pulsar `Save`.
- **`data-key` de un elemento ya mirado es `lookedAt:<id>`** (`lookedAtKey`), para no
  coincidir con la clave de un pendiente.
- **La variable de validadores del `POST` se llama `lookedAtValidators`**, no siguiendo el
  patrón `…Checks` de la F43, para no usar la palabra `checks` (instrucción del leader).
- **Un test de la F43 tuvo que cambiar además del renombrado de `design.md §8`:**
  `"reads an empty answer as nothing pending, not as an error"` (`service.spec.ts`) compara
  el objeto leído entero, que ahora lleva `lookedAt`; se añadió esa línea y nada más.
  `CONTRACT_EXAMPLE` lleva ahora el bloque `checked` del ejemplo del contrato.

## Trazabilidad (solo SDD)

- R1 → `rejects a needs attention response without a well formed looked at block`
  (`service.spec.ts`); `reads the looked at block of the contract example`.
- R2 → `offers Mark as looked at on uncertain purchases, doubtful deposits and missing data`;
  `says uncertain purchases, doubtful deposits and missing data cannot be resolved from the app yet`
  (`NeedsAttentionView.spec.ts`).
- R3 → `offers no Mark as looked at on the other four types`.
- R4 → `asks for an optional note and sends nothing until Save`; `the note field takes 500 characters at most`.
- R5 → `sends the list, what identifies the item and the note, and nothing else`
  (`service.spec.ts`); `pressing Save twice in a row sends one POST` (`store.spec.ts`);
  `asks for an optional note and sends nothing until Save`; e2e `marks an uncertain purchase as looked at with a note, sees it apart and removes the mark`.
- R6 → `marking as looked at reads the list again and paints what it says` (incluye
  `isLoading` en `false` y `data` sin vaciar mientras relee); `removing a mark reads the list again`; e2e.
- R7 → `shows what was looked at apart, under what is pending` (también con total 0);
  `orders the looked at groups as the pending ones and leaves out the empty ones` (`texts.spec.ts`); e2e.
- R8 → `shows each looked at item with its note and the day`;
  `says the day of a mark in the calendar of the browser` (`texts.spec.ts`, con
  `Europe/Madrid` y `America/New_York`).
- R9 → `removes a mark with one click and no question`; `removes a mark with a DELETE on its id` (`service.spec.ts`); e2e.
- R10 → `opening the screen or trying again sends no mark and removes none`;
  `reading again after an import marks nothing` (`store.spec.ts`).
- R11 → `paints only what the last read says`.
- R12 → `a failed mark or removal keeps the item where it was and says so` (`store.spec.ts`);
  `says under the element when a mark could not be saved or removed` (`NeedsAttentionView.spec.ts`).
- R13 → `when the list had changed it says so and reads it again` (409 y 404 del `POST`, 404
  del `DELETE`); `says the list had changed above the lists`.
- R14 → `src/features/import/__tests__/ImportNeedsAttention.spec.ts` sin tocar, en verde
  (T7); `e2e/import-dialog.spec.ts` `shows what is new to look at after an import and goes to Needs attention`
  (comprueba 0 botones y 0 enlaces dentro de los grupos del informe).
- R15 → `pnpm type-check`, `pnpm lint:oxlint:check`, `pnpm format:check`, `pnpm test:unit`,
  `pnpm build-only` y `./init.sh` (check 23 de la feature, en verde). Los colores nuevos son
  solo alias del tema (`text-ink-*`, `text-negative`, `BaseBadge` neutro).

## Documentos actualizados

`git grep -n -i "can't be resolved\|ningún botón\|no button\|resolverlos desde\|cannot be resolved\|UNRESOLVABLE\|api/needs-attention" -- ':!progress' ':!specs' ':!src/features/needs-attention' ':!e2e/needs-attention.spec.ts'`
y lectura de las secciones de `needs-attention` de los tres documentos:

- `docs/architecture.md` — bloque del árbol de `needs-attention/` (componentes nuevos, store,
  service, texts, types) y nueva nota bajo «Lo que necesita tu atención vive en
  `needs-attention`» (escribe también las marcas; tras cada una vuelve a leer; `checked`
  obligatorio; el informe no cambia).
- `docs/guia-de-uso.md` — fila de `Needs attention` de la tabla de pantallas; título de la
  sección 4b; paso 5 (ya no dice «ningún botón»); pasos 9 a 12 nuevos; «Qué escribe y cómo
  se deshace»; «Lo que no hace o hace a medias» (ya no dice que lo pendiente no baja; la
  nota no se edita; tramos que cambian; la relectura tras dar por mirado).
- `docs/stack.md` — párrafo de `e2e/needs-attention.spec.ts` (dos tests, `POST` y `DELETE`
  respondidos por el test) y `checked` vacío en `e2e/import-dialog.spec.ts`.

Línea que ya no es verdad y que **no puedo tocar** (fuera del lote, y es un `check`):
`feature_list.json:2583`, check 22 de la F43, busca el nombre viejo
`"… cannot be resolved from the app yet, with no button"`, que esta feature renombra
(`design.md §8`). Es la incoherencia que ya dice la hoja de decisiones: la reescribe el
leader al cerrar. Sin ese cambio, `./init.sh --checks 43` falla en ese check.

## Prueba real (si la feature lee datos de fuera)

Con el backend real en `http://localhost:3000`, **solo lectura**:

1. `curl` de `GET /api/needs-attention` (solo recuentos): claves de primer nivel = las siete
   listas, `total` y `checked`; `total` 14; `checked` con `uncertainPurchases`,
   `doubtfulDeposits`, `gaps` y `total` 0; 9 en `uncertainPurchases` y 5 en `gaps`, el resto 0.
2. Pantalla en un navegador (script de Playwright en el scratchpad contra un `vite` propio
   en 5173 que hace de proxy al backend, con toda petición `/api` que no fuera `GET`
   abortada y apuntada). Salida:
   `{"total":"14 things to look at","failed":false,"groups":[["uncertainPurchases",9,9],["gaps",5,5]],"lookedAtSection":false,"blocked":[],"readsOfNeedsAttention":1,"consoleErrors":0}`
   — la respuesta real con `checked` se lee sin fallo de carga, 14 elementos con su botón
   `Mark as looked at`, sin apartado `Already looked at`, ningún `POST` ni `DELETE`
   intentado, 0 errores de consola. El `vite` se paró después (`taskkill` del PID 24756 y su
   padre ya no existe) y el puerto 5173 quedó libre (`netstat` sin coincidencias).

No se probó **dar por mirado ni quitar la marca con datos reales**: el leader lo prohibió
(ningún `POST` ni `DELETE` contra la base real). Queda como deber del humano (bloque 📌 de
la hoja).

## Último ./init.sh

Antes de cada pasada, `netstat -ano | grep LISTENING | grep -E ":5173\b"` sin coincidencias
(puerto libre; no hubo que parar nada).

- **Primera pasada: exit 1.** Todo en verde (2286 tests unitarios + 1 fallo esperado,
  `pnpm type-check`, lint, formato) salvo el e2e: 97 pasaron y falló
  `e2e/category-rules.spec.ts:793` (F33, no tocado por esta feature):

  ```
  1) [chromium] › e2e\category-rules.spec.ts:793:1 › the result of applying looks the same on Rules and on Review and the next pass replaces it
      Error: expect(received).toEqual(expected) // deep equality
      "font": "\"JetBrains Mono\", ui-monospace, \"SF Mono\", Menlo, monospace 13px 400 18.5714px",
  -     "width": 314.5,
  +     "width": 343.203125,
  ```

  Es el cabo 51 de `docs/roadmap.md` (carga de Google Fonts): mismos 314,5 frente a 343,2 px.
- **Segunda pasada, sin cambiar nada: exit 0.** `Test Files 143 passed (143)`,
  `Tests 2286 passed | 1 expected fail (2287)`, `[OK] E2E smoke verde (chromium)`,
  `[OK] Entorno listo.`
- La tercera pasada completa va dentro del check 23 de `./init.sh --checks 44`: en verde.

## Último ./init.sh --checks (si la feature tiene checks)

`./init.sh --checks 44` → exit 0, `Checks: 24 de 24 en verde.` (incluye el e2e nuevo y
`pnpm type-check && pnpm lint:oxlint:check && pnpm format:check && pnpm test:unit && pnpm build-only && ./init.sh`).
Al terminar, el puerto 5173 libre.

## Sugerencias fuera de scope (NO aplicadas)

- Cabo 51: el fallo intermitente de `e2e/category-rules.spec.ts:793` ha vuelto a salir en
  esta sesión (1 de 3 pasadas completas). Esperar a `document.fonts.ready` en esa prueba lo
  quitaría.

## Cierre

- Puerto 5173 libre antes de empezar: `netstat -ano | grep LISTENING | grep -E ":5173"` sin salida (exit 1). No hubo que parar nada.
- `./init.sh --checks 44` → exit 0, `Checks: 24 de 24 en verde.` a la primera, sin relanzar (el check 23 lleva dentro un `./init.sh` completo: `[OK] Entorno listo.`). El cabo 51 no salió en esta pasada. Al terminar, el puerto 5173 libre otra vez (mismo `netstat`, sin salida) y ningún proceso mío en marcha.
- `feature_list.json`: feature 44 a `status: "done"`; nada más tocado.
- `docs/roadmap.md`: añadido el cabo 52 (prueba de la F44 con sus datos reales, dueño: el humano). Cabos 50 y 51 sin tocar. **Ninguna etapa actualizada:** ninguna etapa de la tabla «El recorrido en etapas» ni de sus secciones recoge la F43 ni las pantallas del grupo `Manage` (el cierre de la F43 tampoco tocó ninguna), y elegir una sería decidir dónde encaja; lo dejo para el leader o el humano.
- `../docs/ideas-de-mejora.md`: en la celda de estado de la idea 6, añadido que lo que no se puede resolver se puede dar por mirado (backend F73, frontend su feature 44, 2026-12-08). Solo esa celda.
- `progress/history.md`: una línea nueva que apunta a `summaries/needs-attention-looked-at.md`.
- `progress/current.md`: sin tocar.
