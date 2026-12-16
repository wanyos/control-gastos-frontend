# Resumen — feature 44 `needs-attention-looked-at`

Fecha de cierre: 2026-12-08
Intención original: `feature_list.json` → feature `needs-attention-looked-at`, bloque `intent`
Spec (SDD): `specs/44-needs-attention-looked-at/`

## Qué hace ahora la app que antes no

En `Needs attention`, las compras de MyInvestor sin certeza, los movimientos de depósito
dudosos y los tramos sin datos tienen un botón `Mark as looked at`: lo pulsas, escribes una
nota si quieres y `Save`. El elemento sale de lo pendiente y del total, y aparece al final de
la pantalla, en `Already looked at`, con tu nota y el día; desde ahí, `Remove mark` lo devuelve
a pendientes. Antes esos 14 elementos se quedaban siempre en la lista.

## Por dónde se toca (puntos de entrada)

| Cómo se usa | Código |
| --- | --- |
| La pantalla `/needs-attention` (ruta) | [router/index.ts:96](../../src/router/index.ts#L96) |
| El apartado `Already looked at` dentro de la pantalla | [NeedsAttentionView.vue:58](../../src/features/needs-attention/views/NeedsAttentionView.vue#L58) |
| `Save` de la nota → `POST` y nueva lectura | [store.ts:123](../../src/features/needs-attention/store.ts#L123) → `markLookedAt` |
| `Remove mark` → `DELETE` y nueva lectura | [store.ts:146](../../src/features/needs-attention/store.ts#L146) → `removeMark` |
| `POST /api/needs-attention/checks` | [service.ts:274](../../src/features/needs-attention/service.ts#L274) → `markLookedAt` |
| `DELETE /api/needs-attention/checks/:id` | [service.ts:293](../../src/features/needs-attention/service.ts#L293) → `removeLookedAt` |

## Dónde está el código

### Datos y lectura de la API

| Qué hace | Dónde |
| --- | --- |
| Tipos de la marca, del bloque `checked` y de los elementos que se pueden marcar | [types.ts](../../src/features/needs-attention/types.ts) → `LookedAtKind`, `LookedAtMark`, `LookedAtLists`, `NeedsAttention.lookedAt`, `PendingLookable`, `LookedAtEntry` |
| Lee `checked` como obligatorio, cada marca y que su `total` cuadre | [service.ts](../../src/features/needs-attention/service.ts) → `parseLookedAt`, `parseMark`, `parseNeedsAttention` |
| Cuerpo exacto del `POST` (lista, qué elemento, nota sin espacios a los lados) | [service.ts](../../src/features/needs-attention/service.ts) → `lookedAtBody` |
| Ruta del backend | [service.ts](../../src/features/needs-attention/service.ts) → `LOOKED_AT_PATH` |

### Estado de la pantalla

| Qué hace | Dónde |
| --- | --- |
| Marcas en curso y fallidas, aviso de lista cambiada | [store.ts](../../src/features/needs-attention/store.ts) → `looking`, `lookErrors`, `removing`, `removeErrors`, `listChanged` |
| Nueva lectura sin `Loading…` tras marcar o quitar | [store.ts](../../src/features/needs-attention/store.ts) → `reread` |
| 404/409 como «la lista había cambiado» | [store.ts](../../src/features/needs-attention/store.ts) → `hasStatus` |
| `Mark as reviewed` de la F43 conserva el bloque `checked` | [store.ts](../../src/features/needs-attention/store.ts) → `takeOff` |

### Textos

| Qué hace | Dónde |
| --- | --- |
| Textos nuevos y tope de 500 | [texts.ts](../../src/features/needs-attention/texts.ts) → `MARK_LOOKED_AT`, `NOTE_LABEL`, `NOTE_MAX`, `SAVE`, `CANCEL`, `LOOKED_AT_TITLE`, `REMOVE_MARK`, `LOOK_FAILED`, `REMOVE_FAILED`, `LIST_CHANGED` |
| Qué tipos se pueden marcar | [texts.ts](../../src/features/needs-attention/texts.ts) → `LOOKABLE` |
| `Looked at on …` con el día en el calendario del navegador | [texts.ts](../../src/features/needs-attention/texts.ts) → `lookedAtDay` |
| Grupos de lo ya mirado, en el orden de lo pendiente | [texts.ts](../../src/features/needs-attention/texts.ts) → `lookedAtGroupsOf`, `lookedAtKey` |

### Componentes

| Qué hace | Dónde |
| --- | --- |
| Campo `Note (optional)` con `Save` y `Cancel` (nuevo) | [LookedAtNoteForm.vue](../../src/features/needs-attention/components/LookedAtNoteForm.vue) → `LookedAtNoteForm` |
| Apartado `Already looked at` con su número y sus grupos (nuevo) | [LookedAtSection.vue](../../src/features/needs-attention/components/LookedAtSection.vue) → `LookedAtSection` |
| Botón `Mark as looked at`, formulario, y modo ya mirado (nota, día, `Remove mark`) | [NeedsAttentionItem.vue](../../src/features/needs-attention/components/NeedsAttentionItem.vue) → `lookable`, `isFormOpen`, prop `mark` |
| Pasa las marcas en curso/fallidas y el evento `look` | [NeedsAttentionGroups.vue](../../src/features/needs-attention/components/NeedsAttentionGroups.vue) → props `looking`, `lookErrors` |
| Aviso de lista cambiada y apartado bajo lo pendiente | [NeedsAttentionView.vue](../../src/features/needs-attention/views/NeedsAttentionView.vue) → `NeedsAttentionView` |
| Campo de texto compartido: tope de caracteres opcional | [BaseInput.vue](../../src/shared/components/BaseInput.vue) → prop `maxlength` |

### Documentos

| Qué cambia | Dónde |
| --- | --- |
| Árbol de `needs-attention/` y nota de que la pantalla escribe marcas | [architecture.md](../../docs/architecture.md) |
| Pasos 9 a 12 de `Needs attention`, qué escribe y cómo se deshace | [guia-de-uso.md](../../docs/guia-de-uso.md) → sección 4b |
| Qué hacen los e2e de `Needs attention` y del informe | [stack.md](../../docs/stack.md) |

### Tests

| Qué cubre | Dónde |
| --- | --- |
| Datos inventados: marcas de los tres tipos, rutas `POST`/`DELETE`, respuestas | [fixtures.ts](../../src/features/needs-attention/__tests__/fixtures.ts) → `lookedAt`, `PURCHASE_LOOKED_AT`, `DEPOSIT_LOOKED_AT`, `GAP_LOOKED_AT`, `rawLookedAt`, `savedMark`, `MARK_ROUTE`, `REMOVE_MARK_ROUTE` |
| Lectura de `checked`, respuestas mal formadas, cuerpo del `POST`, `DELETE` | [service.spec.ts](../../src/features/needs-attention/__tests__/service.spec.ts) → `reads the looked at block of the contract example`, `rejects a needs attention response without a well formed looked at block`, `sends the list, what identifies the item and the note, and nothing else`, `removes a mark with a DELETE on its id` |
| Día de la marca en dos husos; orden de los grupos | [texts.spec.ts](../../src/features/needs-attention/__tests__/texts.spec.ts) → `says the day of a mark in the calendar of the browser`, `orders the looked at groups as the pending ones and leaves out the empty ones` |
| Releer tras marcar y quitar, fallos, 404/409, un solo `POST`, nada sin pulsar | [store.spec.ts](../../src/features/needs-attention/__tests__/store.spec.ts) → `marking as looked at reads the list again and paints what it says`, `removing a mark reads the list again`, `a failed mark or removal keeps the item where it was and says so`, `when the list had changed it says so and reads it again`, `reading again after an import marks nothing`, `pressing Save twice in a row sends one POST`, `a failed read after a mark shows the load failure` |
| La pantalla: botón, nota, tope, otros cuatro tipos, apartado, quitar, fallos, aviso | [NeedsAttentionView.spec.ts](../../src/features/needs-attention/__tests__/NeedsAttentionView.spec.ts) → los tests bajo `Feature 44: what was looked at` |
| En navegador: marcar con nota, verlo aparte, quitar la marca | [needs-attention.spec.ts](../../e2e/needs-attention.spec.ts) → `marks an uncertain purchase as looked at with a note, sees it apart and removes the mark` |
| El informe de la importación lee la respuesta con `checked` | [import-dialog.spec.ts](../../e2e/import-dialog.spec.ts) → `shows what is new to look at after an import and goes to Needs attention` |

## Cumplimiento de la intención

Resultados reales de `./init.sh --checks 44` (2026-12-08): 24 de 24 en verde.

- ✅ "En cada compra de MyInvestor sin certeza, cada movimiento de depósito dudoso y cada tramo sin datos … hay una forma de darlo por mirado." → `offers Mark as looked at on uncertain purchases, doubtful deposits and missing data`. Check: ✅
- ✅ "Al darlo por mirado puedo escribir una nota, o no escribir nada." → `asks for an optional note and sends nothing until Save`, `sends the list, what identifies the item and the note, and nothing else`, `the note field takes 500 characters at most`. Checks: ✅ ✅ ✅
- ✅ "Al darlo por mirado, sale de la lista de pendientes, el total baja en uno y aparece en un apartado aparte." → `marking as looked at reads the list again and paints what it says`, `shows what was looked at apart, under what is pending`, e2e `marks an uncertain purchase as looked at…`. Checks: ✅ ✅ ✅
- ✅ "En el apartado de lo ya mirado veo cada elemento con su nota y el día." → `shows each looked at item with its note and the day`, `says the day of a mark in the calendar of the browser`, `reads the looked at block of the contract example`. Checks: ✅ ✅ ✅
- ✅ "Desde el apartado de lo ya mirado puedo quitar la marca, y vuelve a pendientes y al total." → `removes a mark with one click and no question`, `removes a mark with a DELETE on its id`, `removing a mark reads the list again`. Checks: ✅ ✅ ✅
- ✅ "Los otros cuatro tipos se siguen resolviendo como hasta ahora y no tienen forma de darlos por mirados." → `offers no Mark as looked at on the other four types` (y los tests de la F43, en verde). Check: ✅
- ✅ "Nada se da por mirado ni se desmarca sin que yo lo pida." → `opening the screen or trying again sends no mark and removes none`, `reading again after an import marks nothing`. Checks: ✅ ✅
- ✅ "Si un tramo marcado cambia, lo que queda vuelve a salir como pendiente." → `paints only what the last read says`. Check: ✅
- ✅ "Si algo marcado se resuelve solo, deja de salir también en lo ya mirado." → `paints only what the last read says`. Check: ✅
- ✅ "Si no se puede guardar o quitar una marca, lo dice y se queda donde estaba; si la lista había cambiado, lo dice y la vuelve a leer." → `a failed mark or removal keeps the item where it was and says so`, `when the list had changed it says so and reads it again`, `says the list had changed above the lists`. Checks: ✅ ✅ ✅
- ✅ "Si no he dado nada por mirado, el apartado no sale o dice que está vacío." → `shows no looked at section when nothing is looked at` (no sale). Check: ✅
- ✅ "Con mis datos de hoy: 14 pendientes de esos tipos (9 y 5) y nada dado por mirado." → sin check (depende de la base de ese día); revisado por el reviewer el 2026-12-08 solo con `GET`: `14 things to look at`, 9 compras y 5 tramos, cada uno con `Mark as looked at`, sin apartado `Already looked at`, ningún `POST` ni `DELETE`, 0 errores de consola.
- ✅ "Textos en inglés, en el tema oscuro, y ./init.sh y pnpm build en verde." → `pnpm type-check && pnpm lint:oxlint:check && pnpm format:check && pnpm test:unit && pnpm build-only && ./init.sh`. Check: ✅
- ✅ (añadido) "Si la respuesta no trae bien el bloque de lo ya mirado, la pantalla dice que no se pudo cargar." → `rejects a needs attention response without a well formed looked at block`. Check: ✅

## Decisiones que se tomaron por ti

- (delegado) `Already looked at` al final de la misma pantalla, abierto, y no sale si no hay nada marcado → `LookedAtSection.vue`, `NeedsAttentionView.vue`.
- (delegado) La nota se pide dentro del elemento, con `Save` como confirmación; 500 caracteres como mucho → `LookedAtNoteForm.vue`.
- (delegado) `Remove mark` de un clic, sin preguntar; la nota se pierde → `NeedsAttentionItem.vue`, `store.ts` → `removeMark`.
- (delegado) Tras marcar o quitar, se vuelve a pedir la lista en vez de mover el elemento en el navegador → `store.ts` → `reread`.
- (delegado) La nota se manda sin espacios a los lados; vacía, sin nota → `service.ts` → `lookedAtBody`.
- (añadido) `Can't be resolved from the app yet.` se queda junto al botón nuevo.
- (añadido) En lo ya mirado, el depósito dudoso no lleva `See it in Movements`.
- (añadido) `checked` obligatorio: sin él, fallo de carga con `Try again`.

## Qué NO se tocó / quedó fuera

- Los otros cuatro tipos, el informe de la importación, `Transfers`, `Movements` y ninguna cifra.
- Editar la nota de una marca (se quita y se vuelve a poner).
- Ninguna prueba ha escrito en tu base real: dar por mirada una de tus 9 compras y quitarle la marca queda como deber tuyo (bloque 📌 de la hoja). Los depósitos dudosos solo se han probado con datos inventados.

## Notas para el futuro

- El check 22 de la F43 (`feature_list.json:2583`) busca el nombre de test viejo, renombrado en esta feature; lo reescribe el leader al cerrar (lo dice la hoja).
- Sugerencia del implementer, no aplicada: esperar a `document.fonts.ready` en `e2e/category-rules.spec.ts:793` quitaría el fallo intermitente del cabo 51.
