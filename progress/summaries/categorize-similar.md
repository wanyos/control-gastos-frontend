# Resumen — feature 45 `categorize-similar`

Fecha de cierre: 2026-12-16
Intención original: `feature_list.json` → feature `categorize-similar`, bloque `intent`
Spec (SDD): `specs/45-categorize-similar/`

## Qué hace ahora la app que antes no

Cuando pones la categoría a **un** movimiento en `Movements` o en `Review`, la app pregunta al
backend qué otros movimientos contienen su mismo texto. Si queda alguno con otra categoría,
debajo de la línea del cambio y de su `Undo` sale la pregunta con cuántos son, el texto común
y la lista con una casilla por movimiento. Están marcados todos menos los que pusiste tú a mano.
Con `Change N movements` se cambian solo los marcados y sale cuántos cambiaron. **No se crea
ninguna regla.**

Sustituye a la pregunta de la feature 34, que ofrecía crear una regla; esa pregunta y su
código ya no existen. `Create rule` sigue igual en `Review`, `Movements` y `Rules`.

## Por dónde se toca (puntos de entrada)

| Cómo se usa | Código |
| --- | --- |
| Cambiar la categoría de una fila en `Review` → se pregunta por los demás | [ReviewView.vue:412](../../src/features/review/views/ReviewView.vue#L412) → `onCategorizeOne` |
| Cambiar la categoría de una línea en `Movements` → se pregunta por los demás | [StatementView.vue:319](../../src/features/statement/views/StatementView.vue#L319) → `onCategorize` |
| La consulta `GET /api/movements/:id/similar` y la apertura de la pregunta | [store.ts:40](../../src/features/categorize-similar/store.ts#L40) → `ask` |
| El sí: `PATCH /api/movements` de los marcados, de 200 en 200 | [store.ts:82](../../src/features/categorize-similar/store.ts#L82) → `accept` |
| Dónde se pinta, en las dos pantallas | [ReviewView.vue:80](../../src/features/review/views/ReviewView.vue#L80), [StatementView.vue:60](../../src/features/statement/views/StatementView.vue#L60) → `SimilarQuestion` |

## Dónde está el código

### La pregunta (carpeta nueva `categorize-similar/`)

| Qué hace | Dónde |
| --- | --- |
| Tipos de la respuesta, del movimiento tocado y de los pasos de la pregunta | [types.ts](../../src/features/categorize-similar/types.ts) → `SimilarMovement`, `SimilarAnswer`, `TouchedMovement`, `SimilarQuestionState` |
| Lee y comprueba la respuesta del backend (una que no cumple el contrato cuenta como fallo) | [service.ts](../../src/features/categorize-similar/service.ts) → `similarPath`, `parseSimilar`, `getSimilar` |
| Textos en inglés y funciones puras: marcados de entrada, quitar los que ya tienen la categoría, trocear en 200 | [texts.ts](../../src/features/categorize-similar/texts.ts) → `questionHeadline`, `changeButtonLabel`, `sourceLabel`, `changedLine`, `partialLine`, `CHECK_FAILED`, `NO_CATEGORY`, `ONLY_THIS_ONE`, `initiallyTicked`, `withoutChosenCategory`, `chunksOf` |
| Estado de la pregunta: preguntar, marcar y desmarcar, sí, no; avisa a las pantallas para que vuelvan a leer | [store.ts](../../src/features/categorize-similar/store.ts) → `useCategorizeSimilarStore` (`question`, `isSending`, `changedRun`, `ask`, `toggle`, `accept`, `dismiss`) |
| La pregunta pintada: lista con casillas en un recuadro con desplazamiento, y las líneas de hecho, parcial y fallo | [SimilarQuestion.vue](../../src/features/categorize-similar/components/SimilarQuestion.vue) → `SimilarQuestion` |

### En las pantallas

| Qué hace | Dónde |
| --- | --- |
| `Review`: monta la pregunta; la cierra al hacer otra cosa (otra escritura, `Undo`, `Create rule`, salir); apaga la lista mientras se manda | [ReviewView.vue](../../src/features/review/views/ReviewView.vue) → `onCategorizeOne`, `run`, `onConfirmOne`, `onConfirmAll`, `onCreateRule`, `onUndo`, `hasNotice` |
| `Review`: tras el sí vuelve a leer la página y los recuentos sin quitar el `Undo` | [review/store.ts](../../src/features/review/store.ts) → `refreshAfterSimilar` |
| `Movements`: lo mismo que `Review` | [StatementView.vue](../../src/features/statement/views/StatementView.vue) → `onCategorize`, `beforeWrite`, `onCreateRule`, `onUndo`, `hasNotice` |
| `Movements`: tras el sí vuelve a leer el mes sin ruido | [statement/store.ts](../../src/features/statement/store.ts) → `watch` de `changedRun` (llama a `refreshQuietly`) |

### Lo que se quitó (la pregunta de la feature 34)

| Qué era | Dónde estaba |
| --- | --- |
| El componente de la pregunta y su test | `category-rules/components/OtherMovementsQuestion.vue`, `category-rules/__tests__/OtherMovementsQuestion.spec.ts` (borrados) |
| Estado y acciones de la pregunta | [category-rules/store.ts](../../src/features/category-rules/store.ts) → sin `question`, `offerRule`, `checkQuestionText`, `acceptQuestion`, `dismissQuestion` |
| Lectura de `GET /api/category-rules/preview` | [category-rules/service.ts](../../src/features/category-rules/service.ts) → sin `getRulePreview`, `parseRulePreview` |
| Tipos y textos | [category-rules/types.ts](../../src/features/category-rules/types.ts), [category-rules/rules.ts](../../src/features/category-rules/rules.ts) → sin `RulePreview`, `OtherMovementsQuestionState`, `suggestionTextOf`, `QUESTION_*`; `TOO_SHORT` se queda |
| Su prueba de navegador | `e2e/manual-category-offers-rule.spec.ts` (borrada) |

### Tests

| Qué cubre | Dónde |
| --- | --- |
| Lectura del ejemplo del contrato, de una respuesta con la forma real y rechazo de una que no cumple | [service.spec.ts](../../src/features/categorize-similar/__tests__/service.spec.ts) |
| Marcados de entrada, filtro de la categoría elegida, troceo de 200, textos en singular y plural | [texts.spec.ts](../../src/features/categorize-similar/__tests__/texts.spec.ts) |
| Preguntar, abrir o no, sí (solo marcados, `ids` + `categoryId`), no, ninguna regla, fallos, segundo sí, respuestas tardías | [store.spec.ts](../../src/features/categorize-similar/__tests__/store.spec.ts) |
| Lista pintada, cada fila, casillas y botón, líneas de hecho, parcial y fallo, botones apagados al mandar | [SimilarQuestion.spec.ts](../../src/features/categorize-similar/__tests__/SimilarQuestion.spec.ts) |
| `Review`: pregunta tras una fila, nada con varias a la vez, ninguna regla, `Undo` tras el sí, lista apagada, cierre | [ReviewView.spec.ts](../../src/features/review/__tests__/ReviewView.spec.ts) → `describe('the question about the movements with the same text (feature 45)')` |
| `Movements`: pregunta tras una línea, ninguna regla, cierre, lista apagada; línea de una regla creada desde una línea | [StatementView.spec.ts](../../src/features/statement/__tests__/StatementView.spec.ts) → mismo `describe`, y `Movements shows the line of a rule created from a line…` |
| Nueva lectura tras el sí sin perder el `Undo` | [review/store.spec.ts](../../src/features/review/__tests__/store.spec.ts), [statement/store.spec.ts](../../src/features/statement/__tests__/store.spec.ts) |
| En el navegador: desmarcar uno y sí (dos peticiones), no, fallo de la segunda | [e2e/categorize-similar.spec.ts](../../e2e/categorize-similar.spec.ts) |
| En el navegador: la pregunta bajo la línea y su `Undo`, a la vista desde una fila baja | [e2e/action-notice-in-view.spec.ts](../../e2e/action-notice-in-view.spec.ts) → `the question about the movements with the same text sits under the notice…` |
| Respuesta por defecto de `/similar` en lugar de la de preview | [e2e/statement-fix-category.spec.ts](../../e2e/statement-fix-category.spec.ts), fixtures de `review` y `statement` |

## Cumplimiento de la intención

Resultado real de `./init.sh --checks 45`: 18 de 18 en verde (2026-12-16).

- ✅ "Pongo una categoría… me dice cuántos son y me enseña cuáles, antes de cambiar ninguno"
  → `asks which movements contain the same text…`, `changing the category of one row in
  Review…`, `…one line in Movements…`, `shows how many there are…`. Check 1: ✅
- ✅ "Fecha, descripción, importe, categoría de ahora y de dónde salió" → `shows the date,
  description, signed amount, category and source of each movement`, `maps the similar
  answer of the contract example`. Check 2: ✅
- ✅ "Todos marcados menos los que puse a mano; marcar y desmarcar" → `ticks every movement
  except those set by hand`, `ticks and unticks each movement and the button counts the
  ticked ones`. Check 3: ✅
- ✅ "Los que ya tienen la categoría no salen ni cuentan" → `leaves out the movements that
  already have the chosen category`. Check 4: ✅
- ✅ "Sí: cambian solo los marcados, veo cuántos, los desmarcados como estaban" → `saying yes
  sends only the ticked ids…`, `after yes says how many changed…`, `asks the page again and
  keeps the Undo…`, `asks the month again quietly…`, y en el navegador `in Movements unticking
  one and saying yes…`. Checks 5 y 6: ✅
- ✅ "No: solo ha cambiado el que toqué" → `saying no or another write closes the question and
  sends nothing`, `saying no in Movements sends nothing more…`. Check 7: ✅
- ✅ "No se crea ninguna regla" → `never sends a rule request, saying yes or no`, `after a
  change of category by hand Review/Movements offers no rule and sends no rule request`.
  Check 8: ✅
- ✅ "Sin otros de lo mismo, no pregunta" → `opens no question when there is no text or no
  other movement is left`. Check 9: ✅
- ✅ "Si no se puede consultar, la categoría se queda y me dice que no pudo comprobar" →
  `a failed or unreadable check keeps the change…`, `rejects a similar answer that does not
  match the contract`, `paints the line of how many changed, the partial line and the failed
  check`. Check 10: ✅
- ✅ "Si algo falla, cuántos sí y cuántos no; más de 200 en varias peticiones" → `splits the
  ticked ids in requests of 200 at most`, `a failed request stops the rest…`, `a failed second
  request says how many changed and how many not`. Check 11: ✅
- ✅ "Ninguna suma cambia" → en la parte de la pantalla, solo viajan `ids` y `categoryId`
  (`saying yes sends only the ticked ids…`); que las sumas no cambien lo garantiza el backend.
  Check 12: ✅
- ✅ "Con mis datos de hoy, 24 de lo mismo, todos por regla" → no tiene check: depende de tu
  base de ese día. El reviewer lo miró solo leyendo, con
  `GET /api/movements/<id>/similar` del movimiento del intent: 24 elementos, los 24 `rule`, con
  las ocho claves del contrato. No se abrió la pregunta en la app con tus datos: hace falta
  cambiar de verdad la categoría de ese movimiento.
- ✅ "Textos en inglés, tema oscuro, `./init.sh` y build en verde" → tipos, lint, formato,
  tests, build y `./init.sh`. Check 13: ✅
- ✅ (que_no_quiero) "Que pregunte con varios seleccionados a la vez" → `giving a category to
  several rows at once asks about no other movement`. Check 14: ✅
- ✅ (añadidos) Lista apagada mientras se manda (check 15 ✅), `Undo` tras el sí deshace solo
  el tocado (check 16 ✅), la pregunta se cierra si haces otra cosa (check 17 ✅), y sale bajo
  la línea y su `Undo` aunque cambies una fila del final (check 18 ✅).

## Decisiones que se tomaron por ti

- (delegado) La pregunta va debajo de la línea del cambio y su `Undo`, con la lista ya abierta
  en un recuadro de unas 8 filas con su propia barra. Punto 🔴 1, aprobado.
- (delegado) Los textos en inglés de la hoja.
- (añadido) La pregunta dice también el texto común.
- (añadido) Lo cambiado con el sí no se deshace desde la app; el `Undo` deshace solo el
  movimiento tocado. Punto 🔴 3.
- (añadido) Si falla una petición, no se mandan las que faltan. Punto 🔴 4.
- (añadido) Mientras se mandan los marcados, la lista de la pantalla no deja hacer otros
  cambios. Punto 🔴 5. El implementer apagó también el `Undo` de la línea y, en `Review`,
  `Close everything pending…`.
- (añadido) Hacer otra cosa en la pantalla cierra la pregunta sin cambiar nada. Punto 🔴 6.
- (técnico) Un movimiento `neutral` no pregunta: no admite categoría.

## Qué NO se tocó / quedó fuera

- El backend, `Create rule` (`RuleDialog`, `Rules`, las propuestas) y ninguna suma.
- El `Undo` no devuelve los cambiados con el sí.

## Notas para el futuro

- El cabo 40 de `docs/roadmap.md` (prueba con datos reales de la pregunta de la F34) lo cerró
  el leader en esta feature, porque esa pregunta ya no existe.
- La pregunta nueva no se ha visto todavía con tus datos en la app, porque sacarla obliga a
  cambiar de verdad una categoría. Para verla: en el movimiento del intent, elige una categoría
  distinta de `Supermercado` y pulsa `No, only this one` y luego `Undo` (ver
  `docs/guia-de-uso.md`, paso 15 de `Movements`).
