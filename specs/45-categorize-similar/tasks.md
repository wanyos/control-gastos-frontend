# Tasks — F45 `categorize-similar`

Dos lotes en secuencia: el B monta en las pantallas lo que crea el A y retira la pregunta
de la feature 34. Los nombres de test entre comillas son los que buscan los `checks` de
`feature_list.json`: **se crean con ese nombre exacto**.

**Antes de empezar:** el leader aplica a los checks de la feature 34 lo de `design.md §6.1`
(el implementer no puede tocar `checks`).

## Lote A — la pregunta, su store y su service
Archivos: `src/features/categorize-similar/types.ts`,
`src/features/categorize-similar/service.ts`,
`src/features/categorize-similar/texts.ts`,
`src/features/categorize-similar/store.ts`,
`src/features/categorize-similar/components/SimilarQuestion.vue`,
`src/features/categorize-similar/__tests__/fixtures.ts`,
`src/features/categorize-similar/__tests__/service.spec.ts`,
`src/features/categorize-similar/__tests__/texts.spec.ts`,
`src/features/categorize-similar/__tests__/store.spec.ts`,
`src/features/categorize-similar/__tests__/SimilarQuestion.spec.ts`
Depende de: —

- [x] T1 — `types.ts` y `service.ts` (`design.md §2-3`). `fixtures.ts` con el ejemplo del
  contrato y una respuesta de 24 elementos con la forma real de 43306. En
  `service.spec.ts`: `"maps the similar answer of the contract example"` y
  `"rejects a similar answer that does not match the contract"`. Cubre: R13.
- [x] T2 — `texts.ts` (`design.md §7`). En `texts.spec.ts`:
  `"ticks every movement except those set by hand"`,
  `"leaves out the movements that already have the chosen category"`,
  `"splits the ticked ids in requests of 200 at most"`, y los textos en singular y plural.
  Cubre: R2, R5, R6, R7, R9, R14.
- [x] T3 — `store.ts` (`design.md §4`). En `store.spec.ts`:
  `"asks which movements contain the same text after a change of one movement"`,
  `"opens no question when there is no text or no other movement is left"`,
  `"saying yes sends only the ticked ids and the category, 200 at most per request"`,
  `"after yes says how many changed and makes Review and Movements ask again"`,
  `"saying no or another write closes the question and sends nothing"`,
  `"never sends a rule request, saying yes or no"`,
  `"a failed or unreadable check keeps the change and says it could not check"`,
  `"a failed request stops the rest and says how many changed and how many not"`,
  `"a second yes while sending sends nothing"`,
  `"drops an answer that is no longer the last one"`. Cubre: R1, R2, R3, R7, R8, R9, R10,
  R11, R13, R14, R15.
- [x] T4 — `SimilarQuestion.vue` (`design.md §5, §7`). En `SimilarQuestion.spec.ts`:
  `"shows how many there are and lists them before anything is changed"`,
  `"shows the date, description, signed amount, category and source of each movement"`,
  `"ticks and unticks each movement and the button counts the ticked ones"`,
  `"paints the line of how many changed, the partial line and the failed check"`,
  `"keeps its buttons off while sending"`. Cubre: R4, R5, R6, R9, R13, R14, R15.

## Lote B — en `Review` y `Movements`, y fuera la pregunta de la feature 34
Archivos: `src/features/review/views/ReviewView.vue`,
`src/features/review/store.ts`,
`src/features/review/__tests__/ReviewView.spec.ts`,
`src/features/review/__tests__/store.spec.ts`,
`src/features/review/__tests__/fixtures.ts`,
`src/features/statement/views/StatementView.vue`,
`src/features/statement/store.ts`,
`src/features/statement/__tests__/StatementView.spec.ts`,
`src/features/statement/__tests__/store.spec.ts`,
`src/features/statement/__tests__/fixtures.ts`,
`src/features/category-rules/components/OtherMovementsQuestion.vue`,
`src/features/category-rules/store.ts`,
`src/features/category-rules/service.ts`,
`src/features/category-rules/types.ts`,
`src/features/category-rules/rules.ts`,
`src/features/category-rules/__tests__/OtherMovementsQuestion.spec.ts`,
`src/features/category-rules/__tests__/store.spec.ts`,
`src/features/category-rules/__tests__/service.spec.ts`,
`src/features/category-rules/__tests__/rules.spec.ts`,
`src/features/category-rules/__tests__/fixtures.ts`,
`e2e/categorize-similar.spec.ts`,
`e2e/manual-category-offers-rule.spec.ts`,
`e2e/action-notice-in-view.spec.ts`,
`e2e/statement-fix-category.spec.ts`,
`docs/architecture.md`,
`docs/guia-de-uso.md`,
`docs/stack.md`
Depende de: Lote A

- [x] T5 — Retirar la pregunta de la feature 34 (`design.md §6`): borrar
  `OtherMovementsQuestion.vue` y su spec; quitar de `category-rules/{store,service,types,rules}.ts`
  y de sus tests y `fixtures.ts` lo de la #34, sin tocar `RuleDialog`, `create`,
  las propuestas ni `TOO_SHORT`. Cubre: R11.
- [x] T6 — `review/store.ts` y `statement/store.ts` observan `changedRun`
  (`design.md §1`). En `review/__tests__/store.spec.ts`:
  `"asks the page again and keeps the Undo when other movements were changed"`; en
  `statement/__tests__/store.spec.ts`:
  `"asks the month again quietly when other movements were changed"`. Cubre: R8.
- [x] T7 — `ReviewView.vue` (`design.md §5`). Fixtures respondiendo `/similar`. En
  `ReviewView.spec.ts`:
  `"changing the category of one row in Review asks about the movements with the same text"`,
  `"giving a category to several rows at once asks about no other movement"`,
  `"after a change of category by hand Review offers no rule and sends no rule request"`,
  `"Undo after saying yes in Review puts back only the movement that was touched"`,
  `"the list of Review is off while the other movements are being changed"`. Quitar el
  `describe` de la feature 34. Cubre: R1, R4, R8, R10, R11, R12, R15.
- [x] T8 — `StatementView.vue` (igual). En `StatementView.spec.ts`:
  `"changing the category of one line in Movements asks about the movements with the same text"`,
  `"after a change of category by hand Movements offers no rule and sends no rule request"`,
  `"Undo or another write in Movements closes the question about the same text"`. Quitar el
  `describe` de la feature 34. Cubre: R1, R4, R10, R11.
- [x] T9 — e2e. Borrar `e2e/manual-category-offers-rule.spec.ts`. Nuevo
  `e2e/categorize-similar.spec.ts` (sin backend: rutas con red de seguridad que aborta y
  apunta cualquier otra llamada, como `action-notice-in-view`), con 205 elementos para
  forzar dos peticiones:
  `"in Movements unticking one and saying yes changes only the ticked ones in two requests and says how many"`,
  `"saying no in Movements sends nothing more than the change of the one movement"`,
  `"a failed second request says how many changed and how many not"`.
  En `action-notice-in-view.spec.ts`, `/similar` en vez de `/api/category-rules/preview`
  (por defecto sin elementos) y el test de la F34 sustituido por
  `"the question about the movements with the same text sits under the notice and is in view from a low row"`.
  En `statement-fix-category.spec.ts`, la ruta `/similar` en vez de la de preview.
  Cubre: R4, R6, R7, R9, R10, R14.
- [x] T10 — Documentos (`design.md §8`): `docs/architecture.md`, `docs/guia-de-uso.md`,
  `docs/stack.md`. Cubre: —.
- [x] T11 — Verificación: `pnpm type-check`, `pnpm lint:oxlint:check`, `pnpm format:check`,
  `pnpm test:unit`, `pnpm build-only`, `pnpm test:e2e --project=chromium` y `./init.sh`;
  `./init.sh --checks 45` y `./init.sh --checks` de las features 17, 21, 27, 29, 30, 31,
  33, 34 y 35 (las que buscan tests en archivos tocados) en verde. Cubre: todos.
