# Resumen — feature 43 `needs-attention`

Fecha de cierre: 2026-12-05
Intención original: `feature_list.json` → feature `needs-attention`, bloque `intent`
Spec (SDD): `specs/43-needs-attention/`

## Qué hace ahora la app que antes no

Hay una pantalla nueva, `Needs attention` (la primera del grupo `Manage` del menú, sin
número al lado), con todo lo que está pendiente de mirar en los siete tipos que da el
backend y el total. Los descuadres de saldo y las líneas que no se pudieron leer se marcan
como revisados desde ahí con un clic; los dudosos de dinero propio y los traspasos por
enlazar llevan a `Transfers`; un depósito dudoso lleva además a `Movements` en su mes; lo
que hoy no tiene arreglo lo dice con una frase y sin botón. Y el informe de cada importación
tiene un apartado `Needs attention` con lo nuevo que ha entrado, cuántos quedan en total y un
enlace a la pantalla. Antes no había ningún sitio con todo junto, y desde el frontend no se
podía marcar ningún aviso como revisado.

## Por dónde se toca (puntos de entrada)

| Cómo se usa | Código |
| --- | --- |
| Ruta `/needs-attention` y su entrada del menú | [router/index.ts:96](../../src/router/index.ts#L96) |
| La pantalla pide la lista cada vez que se abre | [NeedsAttentionView.vue:65](../../src/features/needs-attention/views/NeedsAttentionView.vue#L65) |
| `GET /api/needs-attention` | [needs-attention/service.ts:170](../../src/features/needs-attention/service.ts#L170) |
| Marcar como revisado (un clic, un `PATCH`) | [needs-attention/store.ts:61](../../src/features/needs-attention/store.ts#L61) |
| El apartado en el informe de la importación | [ImportDialog.vue:67](../../src/features/import/components/ImportDialog.vue#L67) |
| Lectura del bloque `needsAttention` del informe | [import/service.ts:297](../../src/features/import/service.ts#L297) |

## Dónde está el código

### La pantalla `Needs attention`

| Qué hace | Dónde |
| --- | --- |
| Tipos propios de las siete listas | [types.ts](../../src/features/needs-attention/types.ts) → `NeedsAttentionLists`, `NeedsAttention`, `ReviewableKind`, `NeedsAttentionEntry` |
| Comprueba la respuesta contra el contrato (también que `total` sea la suma) | [service.ts](../../src/features/needs-attention/service.ts) → `parseNeedsAttentionLists`, `parseNeedsAttention`, `countOf` |
| Los dos `PATCH` con solo `{ status: 'reviewed' }` | [service.ts](../../src/features/needs-attention/service.ts) → `markMismatchReviewed`, `markUnreadLineReviewed` |
| Estado: lectura, cargando, fallo, marcado en curso y fallido | [store.ts](../../src/features/needs-attention/store.ts) → `useNeedsAttentionStore` (`load`, `refreshIfLoaded`, `markReviewed`) |
| Todos los textos, orden y título de los grupos, contenido de cada elemento, mes de `Movements` | [texts.ts](../../src/features/needs-attention/texts.ts) → `GROUP_ORDER`, `groupsOf`, `totalLine`, `reportCountLine`, `movementsLink`, `entryKey` |
| La pantalla: cargando, fallo con `Try again`, vacía, total y grupos | [NeedsAttentionView.vue](../../src/features/needs-attention/views/NeedsAttentionView.vue) → `NeedsAttentionView` |
| Los grupos (los usan la pantalla y el informe) | [NeedsAttentionGroups.vue](../../src/features/needs-attention/components/NeedsAttentionGroups.vue) → `NeedsAttentionGroups` (props `readOnly`, `limit`) |
| Un elemento según su tipo, con su enlace o botón | [NeedsAttentionItem.vue](../../src/features/needs-attention/components/NeedsAttentionItem.vue) → `NeedsAttentionItem` |
| Nombre de cada comprobación de saldo (movida de `import/details.ts`) | [balance-checks.ts](../../src/shared/balance-checks.ts) → `checkLabel` |

### El informe de la importación

| Qué hace | Dónde |
| --- | --- |
| Tipo del bloque (`checked` / `notChecked`) | [import/types.ts](../../src/features/import/types.ts) → `ReportNeedsAttention`, `ImportReport.needsAttention` |
| Lee el bloque; si falta, trae `error` o no cumple el contrato, `notChecked` sin romper el informe | [import/service.ts](../../src/features/import/service.ts) → `parseReportNeedsAttention` |
| El apartado: frase, grupos en solo lectura (10 por tipo) y enlace | [ImportNeedsAttention.vue](../../src/features/import/components/ImportNeedsAttention.vue) → `ImportNeedsAttention` |
| Cierra la ventana y abre la pantalla | [ImportDialog.vue](../../src/features/import/components/ImportDialog.vue) → `goToNeedsAttention` |
| Tras importar, vuelve a pedir la lista si la pantalla ya la tenía; ya no lee dudosos antes y después | [import/store.ts](../../src/features/import/store.ts) → `start` |
| Re-exporta `checkLabel` | [import/details.ts](../../src/features/import/details.ts) → `checkLabel` |
| Quitado: `newDoubtfulLine` (la línea de la F35) | [import/summary.ts](../../src/features/import/summary.ts) |

### Tests

| Qué cubre | Dónde |
| --- | --- |
| Lectura del contrato, rechazos, cuerpo de los `PATCH` | [needs-attention/__tests__/service.spec.ts](../../src/features/needs-attention/__tests__/service.spec.ts) → `maps every list of the needs attention contract example`, `rejects a needs attention response that does not match the contract`, `sends only status reviewed to the balance mismatch and unread line routes` |
| Textos, orden, contenido, mes de `Movements` | [texts.spec.ts](../../src/features/needs-attention/__tests__/texts.spec.ts) → `orders the groups resolvable first and leaves out the empty ones`, `opens Movements in the month of the doubtful deposit movement` |
| Pedir al abrir, marcar, fallo al marcar, reintentar | [needs-attention/__tests__/store.spec.ts](../../src/features/needs-attention/__tests__/store.spec.ts) → `asks needs attention again each time the screen opens`, `marking a balance mismatch as reviewed…`, `marking an unread line as reviewed…`, `a failed mark keeps the item and says so`, `Try again asks needs attention again` |
| La pantalla montada | [NeedsAttentionView.spec.ts](../../src/features/needs-attention/__tests__/NeedsAttentionView.spec.ts) → `shows the total and one group per type with something, in a fixed order`, `links doubtful movements between your accounts and transfers to match to Transfers`, `says uncertain purchases, doubtful deposits and missing data cannot be resolved from the app yet, with no button`, `links a doubtful deposit movement to Movements in its month`, `says nothing needs your attention when the total is 0`, `says it could not load what needs your attention and offers Try again`, `asks only once on opening and never marks anything without a click` |
| Datos inventados de las siete listas | [needs-attention/__tests__/fixtures.ts](../../src/features/needs-attention/__tests__/fixtures.ts) |
| El apartado del informe | [ImportNeedsAttention.spec.ts](../../src/features/import/__tests__/ImportNeedsAttention.spec.ts) → los seis casos (`says how many new things…`, `shows the new things grouped by type, read only, ten at most per type`, `says nothing new…`, `says there is nothing to look at…`, `says it could not check…`, `offers the way to Needs attention unless nothing is pending`) |
| Bloque roto sin romper el informe | [import/__tests__/service.spec.ts](../../src/features/import/__tests__/service.spec.ts) → `reads a missing or broken needs attention block as not checked and keeps the report` |
| Ir a la pantalla, la línea de la F35 ya no sale, resto del informe igual | [ImportDialog.spec.ts](../../src/features/import/__tests__/ImportDialog.spec.ts) → `goes to Needs attention from the report and closes the import window`, `no longer shows the separate new doubtful movements line`, `keeps the rest of the report when needs attention could not be checked` |
| Sin lecturas de dudosos alrededor de importar; pedir de nuevo tras importar | [import/__tests__/store.spec.ts](../../src/features/import/__tests__/store.spec.ts) → `reads no doubtful movements around an import`, `asks needs attention again after an import when it was loaded`, `does not ask needs attention after an import when it was never read` |
| Datos inventados del bloque | [import/__tests__/fixtures.ts](../../src/features/import/__tests__/fixtures.ts) → `reportNeedsAttention`, `NEEDS_ATTENTION_*` |
| Quitados los tests de `newDoubtfulLine` | [summary.spec.ts](../../src/features/import/__tests__/summary.spec.ts) |
| Ruta y menú | [router.spec.ts](../../src/router/__tests__/router.spec.ts) → `mounts Needs attention on /needs-attention, first in the Manage group`; [AppSidebar.spec.ts](../../src/shared/components/__tests__/AppSidebar.spec.ts) → `shows no number next to Needs attention` |
| Navegador: entrar, marcar, desaparece | [e2e/needs-attention.spec.ts](../../e2e/needs-attention.spec.ts) → `opens Needs attention from the menu, marks a balance mismatch as reviewed and it leaves the list` |
| Navegador: importar y llegar a la pantalla | [e2e/import-dialog.spec.ts](../../e2e/import-dialog.spec.ts) → `shows what is new to look at after an import and goes to Needs attention` |
| Índices del menú +1 | [e2e/own-accounts-table.spec.ts](../../e2e/own-accounts-table.spec.ts), [e2e/transfer-pairs-review.spec.ts](../../e2e/transfer-pairs-review.spec.ts) |

### Documentos

`docs/architecture.md` (carpeta `needs-attention/`, sentido `import` → `needs-attention`),
`docs/guia-de-uso.md` (sección 4b y el paso 7 de `Import`), `docs/stack.md` (19 specs de `e2e/`).

## Cumplimiento de la intención

Resultados reales de `./init.sh --checks 43` el 2026-12-05: 33 de 33 en verde.

- ✅ «El informe dice cuántas cosas nuevas y cuántas pendientes en total, y enseña las nuevas agrupadas por tipo» → `says how many new things to look at and how many are pending in total`, `shows the new things grouped by type, read only, ten at most per type`, e2e `shows what is new to look at after an import…`. Checks 1-3: ✅.
- ✅ «Si no trajo nada nuevo, lo dice; si quedan de antes, cuántas» → `says nothing new to look at…`, `says there is nothing to look at when nothing is pending`. Checks 4-5: ✅.
- ✅ «Si el backend no pudo calcularlo, lo dice, nunca "nada que mirar", y la importación se ve igual» → `says it could not check…`, `reads a missing or broken needs attention block…`, `keeps the rest of the report…`. Checks 6-8: ✅.
- ✅ «Un sitio con todo lo pendiente, en siete tipos, con el total; un tipo vacío no sale» → `shows the total and one group per type…`, `orders the groups…`, `maps every list…`, `mounts Needs attention on /needs-attention…`, `shows no number next to Needs attention`. Checks 9-13: ✅.
- ✅ «Desde el informe se puede ir a ese sitio» → `offers the way to Needs attention…`, `goes to Needs attention from the report…`. Checks 14-15: ✅.
- ✅ «Dudoso de cuenta propia y traspaso por enlazar llevan a Transfers» → `links doubtful movements between your accounts and transfers to match to Transfers`. Check 16: ✅.
- ✅ «Descuadre y línea no leída se marcan como revisados y dejan de salir; nunca solos» → `marking a balance mismatch…`, `marking an unread line…`, `sends only status reviewed…`, `asks only once on opening and never marks anything without a click`, e2e. Checks 17-21: ✅.
- ✅ «Compras sin certeza, depósitos dudosos y tramos sin datos: frase y ningún botón» → `says uncertain purchases, doubtful deposits and missing data cannot be resolved…`. Check 22: ✅.
- ✅ «Un depósito dudoso lleva además a Movements en su mes» → `links a doubtful deposit movement to Movements in its month`. Check 23: ✅.
- ✅ «Lo resuelto deja de salir la siguiente vez» → `asks needs attention again each time the screen opens`, `asks needs attention again after an import when it was loaded`. Checks 24-25: ✅.
- ✅ «Si no hay nada pendiente, lo dice» → `says nothing needs your attention when the total is 0`. Check 26: ✅.
- ✅ «Si la consulta falla, lo dice y deja reintentar» → `says it could not load…`, `Try again asks needs attention again`, `rejects a needs attention response…`. Checks 27-29: ✅.
- ✅ «Con mis datos de hoy salen 14: 9 compras de MyInvestor y 5 tramos» → sin check (depende de la base del día). Revisado a mano por el reviewer el 2026-12-05, solo con `GET`: `14 things to look at`, `Uncertain MyInvestor purchases` 9 y `Missing data` 5, cada uno con su frase y sin botones; ninguna petición que no fuera `GET`.
- ✅ «Textos en inglés, tema oscuro, ./init.sh y pnpm build en verde» → check 30 (tipos, lint, formato, tests, `build-only` y `./init.sh`): ✅.
- ✅ (añadidos) Si marcar falla, el aviso se queda y lo dice; la línea de la F35 ya no sale ni se calcula → checks 31-33: ✅.

## Decisiones que se tomaron por ti

- (delegado) Pantalla nueva, primera del grupo `Manage`, sin número en el menú → `src/router/index.ts`.
- (delegado) Orden de los tipos: primero los que se resuelven → `GROUP_ORDER` en `texts.ts`.
- (delegado) Qué enseña cada elemento → `texts.ts` y `NeedsAttentionItem.vue`.
- (delegado) `Open Transfers` lleva a la pantalla, no al movimiento.
- (añadido) Tope de 10 por tipo en el informe con `and N more`, y sin botones en el informe.
- (añadido) Se quita la línea de la F35 del informe y sus dos lecturas de dudosos.
- (añadido) `Mark as reviewed` de un clic, sin preguntar, sin nota y sin deshacer.
- (añadido) Si marcar falla, `Couldn't mark it as reviewed.` debajo del elemento.
- (añadido) Una respuesta que no cumple el contrato es un fallo en la pantalla y `notChecked` en el informe; tras importar se vuelve a pedir la lista si la pantalla estaba cargada.

## Qué NO se tocó / quedó fuera

- `Transfers`, `Movements`, `AppSidebar.vue`, ninguna cifra ni el backend.
- Las compras sin certeza, los depósitos dudosos y los tramos sin datos no se pueden resolver desde la app: la pantalla no bajará de 14 mientras existan.
- El apartado del informe no se ha visto con una importación real: es el cabo 50 de `docs/roadmap.md`.

## Notas para el futuro (opcional)

- El check 5 de la F35 busca dos tests que esta feature quitó por mandato de la hoja; lo resuelve el leader al cerrar.
- Si un archivo no entra, el informe enseña dos títulos `Needs attention` (el de la F13 y el nuevo); cambiar uno lo decide el humano.
- Dentro del informe, los grupos usan `h2` bajo un `h3`; un prop para el nivel del título lo arreglaría.
- `e2e/transfer-pairs-review.spec.ts`, de la F24, lleva en un concepto un nombre y apellidos de persona; no se ha comprobado si es real.
