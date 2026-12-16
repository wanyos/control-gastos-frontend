# categorize-similar — implementación

## Lote A — implementación

Tasks T1-T4 de `specs/45-categorize-similar/tasks.md`, marcadas `[x]`. Solo se han tocado
los archivos de la cabecera `Archivos:` del Lote A (más `progress/current.md`, este informe
y las casillas de `tasks.md`). Ninguna escritura en la base real: no se ha lanzado ninguna
petición al backend (ni siquiera GET); todos los tests usan un cliente falso o el `fetch`
que rechaza de `src/__tests__/no-network.ts`.

### Archivos modificados / creados

Creados (todos en `src/features/categorize-similar/`):

- `types.ts` — `SimilarMovement`, `SimilarAnswer`, `TouchedMovement`, `SimilarQuestionState`
  (los seis pasos de `design.md §2`).
- `service.ts` — `similarPath`, `parseSimilar`, `getSimilar`. Comprueba los ocho campos de
  cada elemento con `createValidators`; `categorySource` entre los tres valores o `null`;
  `matchText` texto no vacío o `null`; con `matchText: null` y lista no vacía,
  `ValidationError`.
- `texts.ts` — `questionHeadline`, `changeButtonLabel`, `sourceLabel` (reutiliza
  `CLOSING_SOURCE_LABEL`), `changedLine`, `partialLine`, `CHECK_FAILED`, `NO_CATEGORY`,
  `ONLY_THIS_ONE`, `initiallyTicked`, `withoutChosenCategory`, `chunksOf`.
- `store.ts` — `useCategorizeSimilarStore` (id `categorize-similar`): `question`,
  `isSending`, `changedRun`, `ask`, `toggle`, `accept`, `dismiss`. El cambio en bloque usa
  `updateMovements` de `@/shared/movements` con `{ ids, categoryId }` y nada más, en trozos
  de `MAX_IDS` (200).
- `components/SimilarQuestion.vue` — recibe `question` y emite `toggle(id)`, `accept`,
  `dismiss`. Lista en `max-h-72 overflow-y-auto`, un `BaseCheckbox` por fila, descripción
  con `lang="es"`, importe con `formatMoney` (con `-` si el movimiento tocado es gasto),
  fecha con `formatDate`. Pinta la línea de `done`, de `partial` y de `failed`; en `asking`
  no pinta nada.
- `__tests__/fixtures.ts`, `service.spec.ts`, `texts.spec.ts`, `store.spec.ts`,
  `SimilarQuestion.spec.ts`.

Modificados: `specs/45-categorize-similar/tasks.md` (casillas T1-T4),
`progress/current.md` (plan del lote).

### Decisiones tomadas

- **`ask` mientras se mandan los marcados no hace nada.** `design.md §4` dice que `ask`
  empieza con `dismiss()` y que `dismiss` no hace nada en `sending`; si `ask` siguiera,
  pisaría la pregunta que se está mandando. Con R15 las pantallas no dejan hacer otro
  cambio en ese momento, así que no debería llegar; lo cubre `"a second yes while sending
  sends nothing"`.
- **`changedRun` sube si al menos una petición fue aceptada**, contando peticiones y no la
  suma de `updated` (es lo que dice `design.md §4`).
- **Frase en singular de la pregunta:** `design.md §7` deja la segunda mitad con «…». He
  puesto `1 other movement contains "…". Change it to Ocio too?` (`it` en vez de `them`).
- **Frase parcial:** el sustantivo va con el total (`of 1 movement` / `of 370 movements`);
  la cola es siempre `Couldn't change the other N.`
- **El orden de los marcados** es siempre el de la lista (al desmarcar y volver a marcar
  no cambia el orden de los ids que se mandan).
- **Datos de prueba inventados.** El texto real de la entrada comprobada por el
  spec-author no entra en los fixtures: la respuesta de 24 elementos usa
  `fruteria los olivos norte`, ids, cuentas, fechas e importes inventados, con la forma
  real (24 elementos, todos `Supermercado` por regla, ocho campos por elemento). El
  ejemplo del contrato se copia tal cual (ya es inventado en el contrato).

### Trazabilidad (Lote A; las pantallas y el e2e son del Lote B)

- R1 → `asks which movements contain the same text after a change of one movement`
  (store) — la parte de las pantallas la pone el Lote B.
- R2 → `leaves out the movements that already have the chosen category` (texts),
  `leaves out of the list the ones that already have the chosen category` y
  `opens no question when there is no text or no other movement is left` (store).
- R3 → `opens no question when there is no text or no other movement is left` (store);
  en `asking` no se pinta nada: `paints the line of how many changed, the partial line
  and the failed check` (SimilarQuestion).
- R4 → `shows how many there are and lists them before anything is changed`
  (SimilarQuestion). El sitio bajo la línea del cambio es del Lote B.
- R5 → `shows the date, description, signed amount, category and source of each
  movement` (SimilarQuestion), `names where each category came from, and nothing
  without one` (texts).
- R6 → `ticks every movement except those set by hand` (texts),
  `ticks and unticks each movement and the button counts the ticked ones`
  (SimilarQuestion), `leaves unticked the ones set by hand and sends nothing with none
  ticked` (store), `says the button in plural and in singular` (texts).
- R7 → `saying yes sends only the ticked ids and the category, 200 at most per request`
  (store), `splits the ticked ids in requests of 200 at most` (texts).
- R8 → `after yes says how many changed and makes Review and Movements ask again`
  (store: `changedRun` sube). Que las pantallas vuelvan a leer, Lote B.
- R9 → `after yes says how many changed and makes Review and Movements ask again`
  (store), `says how many changed in plural and in singular` (texts),
  `paints the line of how many changed, the partial line and the failed check`
  (SimilarQuestion).
- R10 → `saying no or another write closes the question and sends nothing` (store).
- R11 → `never sends a rule request, saying yes or no` (store). La retirada de la F34 es
  del Lote B.
- R12 → Lote B (no hay nada en el store que lo decida: la barra de selección no llama a
  `ask`).
- R13 → `a failed or unreadable check keeps the change and says it could not check`
  (store), `rejects a similar answer that does not match the contract` (service),
  `paints the line of how many changed, the partial line and the failed check`
  (SimilarQuestion).
- R14 → `a failed request stops the rest and says how many changed and how many not` y
  `a failure of the first request changes nothing and asks no screen again` (store),
  `says how many changed and how many not` (texts), `paints the line …` (SimilarQuestion).
- R15 → `a second yes while sending sends nothing` (store),
  `keeps its buttons off while sending` (SimilarQuestion). Los controles de la lista de
  la pantalla son del Lote B.
- Además: `maps the similar answer of the contract example` y
  `maps an answer with the shape of a real one: 24 others set by a rule` (service),
  `drops an answer that is no longer the last one` (store).

Comprobado que los tests detectan fallos: con `withoutChosenCategory` e `initiallyTicked`
cambiados para no filtrar nada, `pnpm exec vitest run src/features/categorize-similar`
dio 6 tests en rojo; restaurado el archivo, 34 en verde.

### Documentos actualizados

`git grep -n "categorize-similar\|SimilarQuestion\|useCategorizeSimilarStore" -- . ':!progress' ':!specs' ':!feature_list.json'`
→ sin resultados. Este lote solo crea nombres nuevos; no cambia ni retira ninguno que ya
existiera. Los documentos que la feature vuelve falsos (`docs/architecture.md`,
`docs/guia-de-uso.md`, `docs/stack.md`) son la T10, del Lote B.

### Prueba real

No aplica a este lote: no monta nada en las pantallas y no se ha lanzado ninguna petición
al backend. La lectura de `GET /api/movements/:id/similar` con el backend en marcha la
deja el spec para el reviewer, una vez montada la pregunta (Lote B).

### Comandos lanzados y resultado

- `pnpm exec vitest run src/features/categorize-similar` → `Test Files 4 passed (4)`,
  `Tests 34 passed (34)`.
- `pnpm type-check` → exit 0 (antes, un error de tipos en `store.spec.ts`, corregido).
- `pnpm lint:oxlint:check` → exit 0 (antes, `no-unsafe-optional-chaining` y
  `no-standalone-expect` en los tests, corregidos).
- `pnpm format:check` → `All matched files use Prettier code style!`

### Último ./init.sh

`./init.sh` → exit 0. `Test Files 147 passed (147)`, `Tests 2321 passed | 1 expected fail
(2322)`; `[OK] pnpm type-check`; `[OK] E2E smoke verde (chromium)`;
`[OK] Entorno listo. Puedes empezar a trabajar.`

### Último ./init.sh --checks 45

`./init.sh --checks 45` → exit 1, `Checks: 7 de 18 en verde`. Es lo esperado tras el
Lote A: mirados los logs (`/tmp/harness_check_<n>.log`), en cada check en rojo los
tests del Lote A pasan (`Tests 1 passed`) y lo que falla es el `grep -qF` siguiente, que
busca un test de un archivo del Lote B todavía sin escribir:

- 1, 5, 8, 14, 15, 16, 17 → piden tests de `ReviewView.spec.ts`, `review/store.spec.ts`,
  `statement/store.spec.ts` o `StatementView.spec.ts` (exit 1 de `grep`).
- 6, 7, 11 → `grep: e2e/categorize-similar.spec.ts: No such file or directory` (exit 2).
- 18 → busca el test nuevo de `e2e/action-notice-in-view.spec.ts`.

En verde: 2, 3, 4, 9, 10, 12 (solo tests del Lote A) y 13 (`pnpm type-check &&
pnpm lint:oxlint:check && pnpm format:check && pnpm test:unit && pnpm build-only &&
./init.sh`).

### Sugerencias fuera de scope (NO aplicadas)

Ninguna.

## Lote B — implementación

Tasks T5-T11 de `specs/45-categorize-similar/tasks.md`, marcadas `[x]`. Solo se han tocado
archivos de la cabecera `Archivos:` del Lote B (más `progress/current.md`, este informe y
las casillas de `tasks.md`). **Ninguna escritura en la base real.** Contra el backend de
`localhost:3000` solo se lanzó un `GET /api/movements/<id>/similar` (ver «Prueba real»).
Los tests unitarios usan `fetch` simulado y los e2e responden todo con `page.route`, con
una primera ruta que aborta cualquier `/api` no prevista. El puerto 5173 estaba libre: no
hubo que parar nada.

### Archivos modificados / creados

- Borrados: `src/features/category-rules/components/OtherMovementsQuestion.vue`,
  `src/features/category-rules/__tests__/OtherMovementsQuestion.spec.ts`,
  `e2e/manual-category-offers-rule.spec.ts`.
- `category-rules/store.ts`: fuera `question`, `offerRule`, `checkQuestionText`,
  `acceptQuestion`, `dismissQuestion`, `questionToken` y sus imports. `create`, `update`,
  `remove`, las propuestas y la pasada siguen igual.
- `category-rules/service.ts`: fuera `getRulePreview`, `parseRulePreview`,
  `parsePreviewMovement`, `PREVIEW_PATH` y su validador.
- `category-rules/types.ts`: fuera `PreviewMovement`, `RulePreview`, `QuestionCheck`,
  `OtherMovementsQuestionState`, `ManualChange`.
- `category-rules/rules.ts`: fuera `suggestionTextOf`, `MIN_SUGGESTION_TEXT`,
  `questionHeadline`, `otherMovementsLine`, `QUESTION_*`. Se queda `TOO_SHORT` (lo usa
  `RuleDialog`); `isMatchTextTooShort`, `HIDE_MOVEMENTS` y `showMovementsLabel` no se tocaron.
- `category-rules/__tests__/{store,service,rules}.spec.ts`, `fixtures.ts`: fuera los
  `describe` y los fixtures de la feature 34. La comprobación de `TOO_SHORT`, que estaba
  dentro del `describe` de la F34, pasa al de `isMatchTextTooShort`
  (`says under the field how short is too short`).
- `review/store.ts` y `statement/store.ts`: observan `changedRun` de
  `useCategorizeSimilarStore`. Review: `refreshAfterAction()` (si hay página) +
  `refreshPendingCount()`, sin `clearSelection` (no quita el `Undo`). Movements:
  `refreshQuietly()` si hay mes.
- `review/views/ReviewView.vue` y `statement/views/StatementView.vue`: `SimilarQuestion`
  en lugar de `OtherMovementsQuestion`, dentro de `StickyBelowTopBar`; `ask` tras el
  `PATCH` aceptado de un movimiento con categoría y que no sea `neutral`; `dismiss` en cada
  escritura, `Undo`, `Create rule` y `onBeforeUnmount`; `hasNotice` cuenta la pregunta
  salvo en el paso `asking`; `busy` de lista, barra de selección y `StickyBelowTopBar`
  incluye `similar.isSending`.
- `review/__tests__/fixtures.ts` y `statement/__tests__/fixtures.ts`: `mockApi` responde
  `GET /api/movements/:id/similar` (por defecto `matchText: null` y lista vacía), y
  `SIMILAR_CAFETERIA` (3 otros: uno puesto por regla, uno a mano y uno sin categoría).
  Fuera `previewMovement`, `previewAnswer`, `PREVIEW_CAFETERIA`, `CAFETERIA_CREATED`.
- `review/__tests__/{ReviewView,store}.spec.ts`, `statement/__tests__/{StatementView,store}.spec.ts`:
  tests nuevos (ver Trazabilidad); fuera los `describe` de la feature 34.
- `e2e/categorize-similar.spec.ts` (nuevo), `e2e/action-notice-in-view.spec.ts`,
  `e2e/statement-fix-category.spec.ts`.
- `docs/architecture.md`, `docs/guia-de-uso.md`, `docs/stack.md`.

### Decisiones tomadas

- **Mientras se mandan los marcados, también se apagan el `Undo` de la línea y, en
  Review, `Close everything pending…`.** `design.md §5` nombra la lista, la barra de
  selección y `StickyBelowTopBar`; R15 dice «los controles de cambio de la lista de la
  pantalla». Un `Undo` en ese momento devolvería el movimiento tocado mientras los demás
  pasan a la categoría nueva, y `dismiss` no cierra nada mientras se manda. Además
  `onCategorize*`, `onConfirmOne` y `onUndo` no hacen nada si `similar.isSending`, por si
  llega un clic igual. `MonthNav`, los filtros y `Create rule` (abrir el diálogo no
  escribe) no se tocaron.
- **Un movimiento `neutral` no pregunta** (`updated.type === 'neutral'`): `TouchedMovement`
  solo admite `expense`/`income` (`design.md §2`), y R3 dice que sin categoría posible no
  hay pregunta.
- **El test de la F34 que comprobaba en `Movements` la línea de una regla creada dentro
  del bloque de arriba** (y que la siguiente escritura la quita) usaba la pregunta de la
  F34. Para no perder esa comprobación de `Create rule` se rehízo desde el diálogo de una
  línea: `Movements shows the line of a rule created from a line and the next write takes
  it away` (`StatementView.spec.ts`). En Review ya había tests propios.
- **Respuesta por defecto de `/similar` en los fixtures y en los e2e** con
  `matchText: null`, como manda el contrato cuando no hay texto; así ningún test antiguo
  ve una pregunta ni una línea de fallo que no busca.
- **Datos de prueba inventados.** Los e2e y fixtures nuevos usan textos como
  `lavanderia ficticia centro` o `cafeteria central`, ids y fechas inventados. El texto
  real de la entrada comprobada no está en ningún archivo de este lote: lo puse por error
  en un borrador de `docs/guia-de-uso.md` y lo quité antes de entregar.

### Trazabilidad (Lote B; lo del Lote A, arriba)

- R1 → `changing the category of one row in Review asks about the movements with the same text`,
  `changing the category of one line in Movements asks about the movements with the same text`.
- R2 → (Lote A) + las dos de R1: la lista de 3 cuenta los que tienen otra categoría.
- R3 → las dos de R1 (con `No category` no se pide nada); la respuesta por defecto
  `matchText: null` de todos los demás tests de las dos pantallas no pinta nada.
- R4 → las dos de R1 (debajo de la línea y del `Undo`, sin otra escritura),
  `the question about the movements with the same text sits under the notice and is in view from a low row` (e2e, también que la lista se desplaza dentro de su recuadro).
- R5 → `in Movements unticking one and saying yes changes only the ticked ones in two requests and says how many` (e2e: importe con `-`, `No category`, `Set by a rule`).
- R6 → el mismo e2e (desmarcar uno y el botón dice 204) + las dos de R1 (`Change 2 movements`: el puesto a mano sale sin marcar).
- R7 → el mismo e2e (200 + 4, cada cuerpo con solo `ids` y `categoryId`, sin el tocado),
  `Undo after saying yes in Review puts back only the movement that was touched`
  (`{ ids: [31, 43], categoryId: 2 }`), `after a change of category by hand Movements offers no rule and sends no rule request` (`{"ids":[31,43],"categoryId":2}`).
- R8 → `asks the page again and keeps the Undo when other movements were changed`
  (review store), `asks the month again quietly when other movements were changed`
  (statement store), `Undo after saying yes in Review puts back only the movement that was touched`, e2e de R5 (el mes se vuelve a leer, el desmarcado sigue igual).
- R9 → e2e de R5 (`Changed 204 other movements to Ocio.`), `Undo after saying yes in Review…` (`Changed 2 other movements to Groceries.`).
- R10 → `Undo or another write in Movements closes the question about the same text`
  (Undo, excluir, abrir `Create rule`, salir), `Undo, another action, Create rule or leaving Review closes the question about the same text`,
  `saying no in Movements sends nothing more than the change of the one movement` (e2e).
- R11 → `after a change of category by hand Review offers no rule and sends no rule request`,
  `after a change of category by hand Movements offers no rule and sends no rule request`
  (sí y no; ninguna llamada a `/api/category-rules`); código de la F34 borrado.
- R12 → `giving a category to several rows at once asks about no other movement`.
- R13 → (Lote A: store y componente).
- R14 → `a failed second request says how many changed and how many not` (e2e).
- R15 → `the list of Review is off while the other movements are being changed`,
  `the list of Movements is off while the other movements are being changed`.

Comprobado que los tests de pantalla detectan fallos: con la llamada a `similar.ask` de
`ReviewView.vue` anulada y el `watch` de `changedRun` de `statement/store.ts` apuntando a
otra cosa, `pnpm exec vitest run src/features/review/__tests__/ReviewView.spec.ts
src/features/statement/__tests__/store.spec.ts` dio `Tests 6 failed | 148 passed`;
restaurados los dos archivos, en verde.

### Documentos actualizados

`git grep -n "OtherMovementsQuestion\|offerRule\|dismissQuestion\|getRulePreview\|suggestionTextOf\|category-rules/preview\|manual-category-offers-rule\|other-movements" -- . ':!progress' ':!specs' ':!feature_list.json'`
antes de tocar los documentos daba líneas en `docs/architecture.md` (123-158, 391-395),
`docs/guia-de-uso.md` (701-735, 794, 1073-1088, 1140) y los e2e. Corregidas:

- `docs/architecture.md`: carpeta `categorize-similar/` con sus archivos; en
  `category-rules/` lo de la #34 queda como «lo quitó la #45»; `review/store.ts` y
  `statement/store.ts` observan `changedRun`; el párrafo de `StickyBelowTopBar` nombra
  `SimilarQuestion`; párrafo nuevo con el sentido de las dependencias
  (`review` → `categorize-similar`, `statement` → `categorize-similar`).
- `docs/guia-de-uso.md`: paso 15 de `Movements`, paso 10 de `Review` y las dos filas de
  las tablas «Qué escribe y cómo se deshace», con la pregunta nueva, que lo cambiado con
  el sí no se deshace desde la aplicación y queda como puesto a mano.
- `docs/stack.md`: el recuento de specs de `e2e/` (siguen siendo 19: sale
  `manual-category-offers-rule`, entra `categorize-similar`) y un párrafo del e2e nuevo.

Después del cambio, el mismo `git grep` solo da frases que dicen que la #45 lo quitó
(`docs/architecture.md`, `docs/stack.md`) y dos aserciones de que
`other-movements-question` **no** sale (`ReviewView.spec.ts:1314`,
`StatementView.spec.ts:1604`).

**Bloqueo de documento, fuera de mi lote:** `docs/roadmap.md:497` (cabo 40, «Prueba con
sus datos reales de la F34») dice que falta probar «la pregunta y sus tres botones» y
«decir que sí (crea una regla)». Esa pregunta ya no existe; la línea ha dejado de ser
verdad. `docs/roadmap.md` no está en la cabecera del Lote B, así que no la he tocado.
(`docs/roadmap.md:43` habla de la F34 en pasado, como historia; sigue siendo verdad.)

### Prueba real

Un `GET http://localhost:3000/api/movements/<id>/similar` (solo lectura), con el movimiento de la entrada real que cita `requirements.md` → 200. Forma:
claves `matchText`, `movementId`, `movements`; `matchText` texto; 24 elementos, todos con
las mismas ocho claves del contrato; `categorySource` de los 24: `rule`. Pasada la
respuesta por `parseSimilar` (con un test temporal en la carpeta del scratchpad, fuera del
repositorio): se lee entera, 24 elementos; con la misma categoría que ya tienen quedan 0
(no habría pregunta, R2/R3); con otra quedan 24 y salen 24 marcados (ninguno a mano). La
copia de la respuesta se borró al terminar. No se abrió la aplicación contra el backend
real (habría hecho falta un `PATCH` de verdad para que salga la pregunta).

### Comandos de T11

- `pnpm type-check` → exit 0. `pnpm lint:oxlint:check` → exit 0. `pnpm format:check` →
  `All matched files use Prettier code style!`
- `pnpm test:unit` → `Test Files 146 passed (146)`, `Tests 2308 passed | 1 expected fail (2309)`.
- `pnpm build-only` → `✓ built`.
- `pnpm test:e2e --project=chromium` → `98 passed (39.9s)`.
- `./init.sh --checks` de las features relacionadas, todas exit 0: F27 `12 de 12`, F29
  `11 de 11`, F30 `9 de 9`, F31 `10 de 10`, F33 `11 de 11`, F35 `12 de 12`; F17 y F21 no
  tienen checks (`La feature no tiene checks`).

### Último ./init.sh

`./init.sh` → **exit 0**. `[OK] OK: pnpm lint:oxlint:check`, `[OK] OK: pnpm format:check`,
`Test Files 146 passed (146)`, `Tests 2308 passed | 1 expected fail (2309)`,
`[OK] OK: pnpm type-check (vue-tsc --build, incluye los .vue)`,
`[OK] E2E smoke verde (chromium)`, `[OK] Entorno listo. Puedes empezar a trabajar.`

### Último ./init.sh --checks 45

**exit 0**, `[OK] Checks: 18 de 18 en verde.` (el 13 incluye otro `./init.sh` completo,
también verde).

### Último ./init.sh --checks 34

**exit 0**, `[OK] Checks: 1 de 1 en verde.` (el que queda, «de dónde salió la categoría»).

### Sugerencias fuera de scope (NO aplicadas)

- Corregir `docs/roadmap.md:497` (ver el bloqueo de documento de arriba).
