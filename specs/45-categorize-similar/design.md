# Design — F45 `categorize-similar`

Requirements: `requirements.md` (R1-R15). Contrato: `GET /api/movements/:id/similar` y
`PATCH /api/movements` de `../gastos-backend/docs/api-contract.md`.

## 1. Dónde vive

Carpeta nueva **`src/features/categorize-similar/`** (el nombre de la feature, aprobado por
el humano). No es de reglas (no crea ninguna) ni de una sola pantalla: la usan `review` y
`statement`, que no se importan entre sí (`docs/architecture.md`). Sentido de las
dependencias: `review` → `categorize-similar` y `statement` → `categorize-similar`;
`categorize-similar` solo importa de `shared/`. Mismo patrón que `category-rules` con
`applyRun`.

| Archivo | Qué |
|---|---|
| `categorize-similar/types.ts` | **Nuevo.** `SimilarMovement`, `SimilarAnswer`, `SimilarQuestionState`, `TouchedMovement`. |
| `categorize-similar/service.ts` | **Nuevo.** `getSimilar(id, client?)` y `parseSimilar(raw)`. |
| `categorize-similar/texts.ts` | **Nuevo.** Textos y funciones puras: `questionHeadline`, `changeButtonLabel`, `sourceLabel`, `changedLine`, `partialLine`, `CHECK_FAILED`, `NO_CATEGORY`, `ONLY_THIS_ONE`; `initiallyTicked`, `withoutChosenCategory`, `chunksOf`. |
| `categorize-similar/store.ts` | **Nuevo.** `useCategorizeSimilarStore`. |
| `categorize-similar/components/SimilarQuestion.vue` | **Nuevo.** La pregunta, la lista y sus estados (tonto: recibe estado, emite). |
| `categorize-similar/__tests__/*` | **Nuevos.** `fixtures.ts`, `service.spec.ts`, `texts.spec.ts`, `store.spec.ts`, `SimilarQuestion.spec.ts`. |
| `review/views/ReviewView.vue` | Monta `SimilarQuestion` donde estaba `OtherMovementsQuestion`; `onCategorizeOne` llama a `similar.ask`; cada escritura, `Undo`, `Create rule` y `onBeforeUnmount` llaman a `similar.dismiss`; `busy` de la lista y de `StickyBelowTopBar` incluye `similar.isSending`. |
| `review/store.ts` | Observa `similar.changedRun` → `refreshAfterAction()` + `refreshPendingCount()` (**no** `refreshAfterRules`, que borra el `Undo`). |
| `statement/views/StatementView.vue` | Igual que `ReviewView` (`beforeWrite` llama a `similar.dismiss`). |
| `statement/store.ts` | Observa `similar.changedRun` → `refreshQuietly()` si hay mes cargado. |
| `category-rules/*` | Se retira la pregunta de la F34 (§6). |
| `e2e/categorize-similar.spec.ts` | **Nuevo**, sustituye a `e2e/manual-category-offers-rule.spec.ts` (se borra). |
| `e2e/action-notice-in-view.spec.ts`, `e2e/statement-fix-category.spec.ts` | Responden `/similar` (por defecto, sin elementos) en vez de `/api/category-rules/preview`: son las dos que, con la F45, cambian la categoría de un solo movimiento (búsqueda de rutas `category-rules/preview` en `e2e/`; `review-actions.spec.ts` solo cambia categorías en bloque). |
| `docs/architecture.md`, `docs/guia-de-uso.md`, `docs/stack.md` | §8. |

## 2. Tipos

```ts
// categorize-similar/types.ts
import type { CategorySource, DateOnly, DecimalString } from '@/shared/movements'

export interface SimilarMovement {
  movementId: number
  accountId: number
  description: string
  bookingDate: DateOnly
  amount: DecimalString        // positivo, como lo manda el contrato
  categoryId: number | null
  categoryName: string | null
  categorySource: CategorySource | null
}

export interface SimilarAnswer {
  movementId: number
  matchText: string | null
  movements: SimilarMovement[]
}

/** Lo que la pantalla necesita del movimiento tocado, tras su PATCH aceptado. */
export interface TouchedMovement {
  movementId: number
  type: 'expense' | 'income'   // un neutral no llega aquí: no admite categoría
  categoryId: number
  categoryName: string
}

export type SimilarQuestionState =
  | { step: 'asking'; movementId: number }
  | { step: 'failed'; movementId: number }                      // R13
  | { step: 'open'; touched: TouchedMovement; matchText: string;
      movements: SimilarMovement[]; ticked: number[] }          // R4-R6
  | { step: 'sending'; touched: TouchedMovement; matchText: string;
      movements: SimilarMovement[]; ticked: number[] }          // R15
  | { step: 'done'; categoryName: string; changed: number }     // R9
  | { step: 'partial'; categoryName: string; changed: number; total: number } // R14
```

## 3. Service

```ts
export const similarPath = (id: number): string => `${MOVEMENTS_PATH}/${id}/similar`
export function parseSimilar(raw: unknown): SimilarAnswer   // ValidationError si no cumple
export async function getSimilar(id: number, client: HttpClient = http): Promise<SimilarAnswer>
```

`parseSimilar` con `createValidators` de `shared/validation.ts`, como el resto de
services: los ocho campos de cada elemento; `categorySource` con los tres valores de
`CategorySource` o `null`; `matchText` texto o `null`. Con `matchText: null`, `movements`
tiene que ser `[]` (si no, `ValidationError`).

El cambio en bloque **no** tiene service propio: usa `updateMovements` de
`shared/movements.ts` (ya comprueba 1-200 ids y construye el cuerpo con `changesBody`, que
solo deja pasar los campos que se le dan). Se le pasa `{ ids, categoryId }` y nada más.

## 4. Store `useCategorizeSimilarStore`

Estado: `question: Ref<SimilarQuestionState | null>`, `isSending: ComputedRef<boolean>`
(`question.step === 'sending'`), `changedRun: Ref<number>`. Un `token` interno descarta
respuestas que ya no son la última (mismo patrón que `questionToken` de la F34).

| Acción | Qué hace |
|---|---|
| `ask(touched, client?)` | `dismiss()`; `question = { step: 'asking' }` (no se pinta nada en ese paso); `getSimilar`. Respuesta tardía → se descarta. `matchText === null` o lista vacía tras `withoutChosenCategory` → `question = null` (R3). Si no → `open` con `ticked = initiallyTicked(list)` (R6). Fallo o `ValidationError` → `failed` (R13). |
| `toggle(movementId)` | Solo en `open`. |
| `accept(client?)` | Solo en `open` con al menos un marcado (R6, R15). Pasa a `sending`; `chunksOf(ticked, MAX_IDS)`; manda una a una con `updateMovements({ ids, categoryId })`. Al primer fallo deja de mandar (R14). Suma `updated` de las aceptadas. Si al menos una se aceptó, `changedRun += 1` (R8). Termina en `done` (todas) o `partial`. Nunca lanza. |
| `dismiss()` | Si `sending`, no hace nada (R15). Si no, `token += 1`, `question = null` (R10). |

No guarda nada en el navegador ni en la URL. No llama a ningún endpoint de reglas (R11).

## 5. Pantallas

- `onCategorizeOne` (Review) y `onCategorize` (Movements): tras el `PATCH` aceptado y con
  `categoryId !== null`, `similar.ask({ movementId, type, categoryId, categoryName })`.
  `categoryName` como hoy: `updated.category?.name ?? findCategory…`. Si `updated.type` es
  `neutral` no se llama (R3).
- La barra de selección de Review (`run('category')`) llama a `similar.dismiss()` y no a
  `ask` (R12).
- `SimilarQuestion` va dentro de `StickyBelowTopBar`, debajo de `ActionNotice` /
  `StatementActionNotice`, como estaba `OtherMovementsQuestion`; `hasNotice` cuenta
  `similar.question` cuando su paso no es `asking`.
- `busy` de la lista (`MovementList` / `StatementList`), de la barra de selección y de
  `StickyBelowTopBar`: `store.isActing || similar.isSending` (R15).

## 6. Lo que se retira de la feature 34

Al sustituir la pregunta (decisión del humano del 2026-12-16), queda sin uso y se borra:

| Archivo | Se quita |
|---|---|
| `category-rules/components/OtherMovementsQuestion.vue` | El archivo entero. |
| `category-rules/__tests__/OtherMovementsQuestion.spec.ts` | El archivo entero. |
| `category-rules/store.ts` | `question`, `offerRule`, `checkQuestionText`, `acceptQuestion`, `dismissQuestion`, `questionToken` y sus imports. |
| `category-rules/service.ts` | `getRulePreview`, `parseRulePreview` (la ruta sigue en el contrato; nadie la usa). |
| `category-rules/types.ts` | `PreviewMovement`, `RulePreview`, `QuestionCheck`, `OtherMovementsQuestionState`, `ManualChange`. |
| `category-rules/rules.ts` | `suggestionTextOf`, `questionHeadline`, `otherMovementsLine`, `QUESTION_*`. **Se quedan** `TOO_SHORT`, `isMatchTextTooShort`, `HIDE_MOVEMENTS`, `showMovementsLabel` (los usan `RuleDialog` y `SuggestedRuleRow`). |
| `category-rules/__tests__/{store,service,rules}.spec.ts`, `fixtures.ts` | Los `describe` de la feature 34. |
| `review/__tests__/ReviewView.spec.ts`, `statement/__tests__/StatementView.spec.ts`, sus `fixtures.ts` | Los `describe('the question about the other movements (feature 34)')`; las respuestas a `/api/category-rules/preview` pasan a `/similar`. |
| `e2e/manual-category-offers-rule.spec.ts` | El archivo entero. |
| `e2e/action-notice-in-view.spec.ts` | El test de la F34 «the question about other movements sits under the notice…» se sustituye por el de la F45. |

**No se toca** `RuleDialog`, `onCreateRule`/`onSaveRule` de las dos pantallas,
`RuleCreatedNotice`, `RulesView` ni las propuestas: `Create rule` sigue igual en `Review`,
`Movements` y `Rules` (lo cubren sus pruebas actuales, que tienen que seguir en verde).

### 6.1 Checks de la feature 34 (los aplica el leader al aprobar la hoja)

El implementer no puede tocar `checks`. Con el humano de acuerdo (🔴 2), el leader deja la
feature 34 así **antes** de lanzar el implementer:

- **Se retiran** los checks 1, 2, 3, 4, 5, 6, 7, 8, 10, 11 y 12 (buscan tests que esta
  feature borra o sustituye).
- **Se queda el 9**, con el comando igual y la descripción:
  `(añadido) Respuesta del 2026-10-18: de dónde salió la categoría se enseña solo cuando la
  puso el cierre de la importación. (la pregunta de la F34 la sustituyó la F45 el
  2026-12-16, respuesta A de su borrador; sus comprobaciones viven en los checks de la F45)`

Los checks de otras features que buscan tests de los archivos tocados (F27 1-7, 9-12; F29
9-11; F30 2, 4-7, 9; F31 6, 7, 9; F33 4, 5, 7, 8, 10, 11; F35 10, 12) **no cambian**: sus
tests se conservan con el mismo nombre; si alguno cambia de cuerpo por la ruta `/similar`
de su doble, sigue comprobando lo mismo.

## 7. Textos (inglés)

| Clave | Texto |
|---|---|
| `questionHeadline(n, matchText, category)` | `24 other movements contain "frutas y verduras tres". Change them to Ocio too?` (singular: `1 other movement contains …`) |
| `changeButtonLabel(n)` | `Change 24 movements` · `Change 1 movement` |
| `ONLY_THIS_ONE` | `No, only this one` |
| `sourceLabel` | `Set by you` · `Set by a rule` · `Set when the import was closed` (reutiliza `CLOSING_SOURCE_LABEL` de `shared/movements.ts`) · nada si `null` |
| `NO_CATEGORY` | `No category` |
| `changedLine(n, category)` | `Changed 24 other movements to Ocio.` |
| `partialLine(changed, total, category)` | `Changed 200 of 370 movements to Ocio. Couldn't change the other 170.` |
| `CHECK_FAILED` | `Couldn't check for other movements like this one.` |

Fecha con `formatDate`, importe con `formatMoney` (gasto con `-` delante), ambos de
`shared/money.ts`. Lista: `max-h-72 overflow-y-auto` (unas 8 filas), `BaseCheckbox` por
fila, descripción con `lang="es"`. Tokens del tema oscuro existentes; nada nuevo en el
sistema de diseño.

## 8. Documentos que esta feature vuelve falsos

- `docs/architecture.md`: carpeta `categorize-similar/`, sus dos dependencias entrantes,
  `changedRun`; quitar de `category-rules/` lo de la #34 (componente, acciones del store,
  `getRulePreview`, tipos y textos), diciendo que lo sustituyó la #45.
- `docs/guia-de-uso.md`: las secciones de la pregunta de la F34 en `Movements` (~l. 701) y
  en `Review` (~l. 1073), y las filas de la tabla de escrituras (~l. 794 y ~l. 1140), por
  la pregunta nueva; lo que no se deshace (los demás) y que quedan como puestos a mano.
- `docs/stack.md`: recuento y lista de specs de `e2e/` (sale `manual-category-offers-rule`,
  entra `categorize-similar`).

## 9. Alternativas descartadas

- **Una ventana encima de la pantalla.** Sale tras casi cada cambio de categoría; en
  `Review`, donde se categoriza uno tras otro, obligaría a cerrarla cada vez. Bajo la
  línea se puede ignorar y seguir. (🔴 1 de la hoja.)
- **Guardar la pregunta en el store de `category-rules`.** Ya no tiene nada de reglas; meterla
  ahí ataría el sentido de dependencias a un nombre que miente.
- **Volver a mandar el movimiento tocado en el `PATCH` en bloque** (lo que sugiere el
  «Cómo se usa» del contrato). Ya está guardado con esa categoría y como puesto a mano;
  mandarlo otra vez es una escritura de más sin efecto.
- **Seguir mandando las peticiones que faltan tras un fallo.** Con un fallo por datos (un
  id que ya no existe) fallarían todas igual y la frase sería más difícil de leer. (🔴 4.)
- **Deshacer también los demás con `Undo`.** Volverían a su categoría, pero como puestos a
  mano: no se puede devolver «por regla» ni «del cierre» desde la aplicación. (🔴 3.)
