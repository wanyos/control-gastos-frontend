# Design — F43 `needs-attention`

Contrato: `../gastos-backend/docs/api-contract.md` → «`GET /api/needs-attention`», el
bloque `needsAttention` de «`POST /api/import`» y los dos
«`PATCH /api/import/warnings/…/:id`». Arquitectura: `docs/architecture.md` (vista →
store → service; tipos propios; nada de `fetch` en un `.vue`; dependencias entre
features en un solo sentido). Fechas e importes: `formatDate`, `formatMoney` de
`src/shared/money.ts`. Cuentas: `accountLabel` de `src/shared/accounts.ts`. Bancos:
`bankLabel` de `src/shared/banks.ts`. Estilos: alias del tema oscuro; Lucide, un icono
por nombre.

## 1. Qué cambia, en una frase

Una feature nueva, `src/features/needs-attention/`, con su pantalla (`/needs-attention`,
primera del grupo `Manage`), su store y su service; y el informe de la importación gana
un bloque que pinta `needsAttention` con el mismo componente de grupos, en modo solo
lectura, en el sitio donde hoy está la línea de la feature 35, que se retira.

Sentido de las dependencias: `import` → `needs-attention` (el informe usa su parser y su
componente de grupos, y el store de `import` llama a `refreshIfLoaded`).
`needs-attention` no importa nada de `import` ni de `transfers`: lo que comparte con ellos
baja a `src/shared/` o se escribe propio.

## 2. Archivos

| Archivo | Qué |
|---|---|
| `src/features/needs-attention/types.ts` | **Nuevo.** Tipos de §3. |
| `src/features/needs-attention/service.ts` | **Nuevo.** `NEEDS_ATTENTION_PATH`, `MISMATCH_REVIEW_PATH`, `UNREAD_LINE_REVIEW_PATH`, `parseNeedsAttentionLists`, `parseNeedsAttention`, `getNeedsAttention`, `markMismatchReviewed`, `markUnreadLineReviewed` (§3, §6). |
| `src/features/needs-attention/texts.ts` | **Nuevo.** Funciones puras y constantes de §4: frases de recuento, títulos y orden de los grupos, contenido de cada elemento, mes de `Movements`. |
| `src/features/needs-attention/store.ts` | **Nuevo.** `useNeedsAttentionStore` (§5). |
| `src/features/needs-attention/components/NeedsAttentionGroups.vue` | **Nuevo.** Pinta los grupos de unas `NeedsAttentionLists` (props `lists`, `readOnly`, `limit`, `marking`, `markErrors`; evento `mark`). Lo usan la pantalla y el informe. |
| `src/features/needs-attention/components/NeedsAttentionItem.vue` | **Nuevo.** Un elemento, según su tipo (§4.3), con su acción si no es `readOnly`. |
| `src/features/needs-attention/views/NeedsAttentionView.vue` | **Nuevo.** La pantalla: título, cargando, fallo con `Try again`, vacío, total y grupos. |
| `src/shared/balance-checks.ts` | **Nuevo.** `checkLabel` sale de `src/features/import/details.ts` sin cambiar nada (la necesitan `import` y `needs-attention`). |
| `src/features/import/details.ts` | Quita `checkLabel` y la **re-exporta** desde `@/shared/balance-checks`, para que sus importadores y `details.spec.ts` no cambien. |
| `src/router/index.ts` | Ruta `needs-attention` (§7) como **primera** de las `inManageGroup`; actualiza el comentario del array. |
| `src/features/import/types.ts` | `ImportReport` gana `needsAttention: ReportNeedsAttention` (§3). |
| `src/features/import/service.ts` | `parseImportReport` lee `needsAttention` con `parseReportNeedsAttention` (§3). **Quita** `readDoubtfulIds` y `DOUBTFUL_READ_SIZE`. |
| `src/features/import/store.ts` | **Quita** `newDoubtfulCount` y las dos lecturas de antes y después (R5). En el `finally` de `start`, `useNeedsAttentionStore().refreshIfLoaded(client)` (R7). |
| `src/features/import/summary.ts` | **Quita** `newDoubtfulLine`. |
| `src/features/import/components/ImportNeedsAttention.vue` | **Nuevo.** El bloque del informe (§4.1, R1-R4). Prop `block: ReportNeedsAttention`; evento `go`. |
| `src/features/import/components/ImportDialog.vue` | En `finished`, cambia el `<p data-test="import-new-doubtful">` por `<ImportNeedsAttention>`; con `go`: `store.close()` y `router.push({ name: 'needs-attention' })`. |
| Tests | §8. |
| `docs/architecture.md`, `docs/guia-de-uso.md`, `docs/stack.md` | Lo que esta feature vuelve falso (tasks, lote B). |

No se tocan `src/features/transfers/`, `src/features/statement/`, `AppSidebar.vue` (la
entrada sale sola de `navEntries`), `src/assets/` ni el backend. Sin dependencias nuevas.

## 3. Tipos y comprobación del contrato

```ts
// needs-attention/types.ts
export interface ReviewableFile { bank: string; year: string; name: string }

export interface PendingMismatch {          // balanceMismatches[] (contrato)
  id: number; file: ReviewableFile
  accountId: number; accountAlias: string; accountBank: string; accountIban: string
  date: DateOnly; computed: DecimalString; fromFile: DecimalString; difference: DecimalString
  check: string                              // texto abierto, como en import
}
export interface PendingUnreadLine {         // unparsedRows[] (contrato)
  id: number; file: ReviewableFile; row: number; reason: string
}
export interface AmbiguousGroupMovement {    // la forma de GET /api/transfers/ambiguous
  id: number; accountId: number; accountAlias: string; accountBank: string
  accountIban: string; type: string; bookingDate: DateOnly; description: string
}
export interface AmbiguousGroup { amount: DecimalString; movements: AmbiguousGroupMovement[] }
export interface MissingDataPeriod {         // gaps[]
  accountId: number | null; productId: number | null
  bank: string; name: string; from: DateOnly; to: DateOnly
}
export interface NeedsAttentionLists {
  ownershipDoubtful: Movement[]; uncertainPurchases: Movement[]; doubtfulDeposits: Movement[]
  balanceMismatches: PendingMismatch[]; unparsedRows: PendingUnreadLine[]
  ambiguousTransfers: AmbiguousGroup[]; gaps: MissingDataPeriod[]
}
export interface NeedsAttention { lists: NeedsAttentionLists; total: number }
export type NeedsAttentionKind = keyof NeedsAttentionLists

// import/types.ts
export type ReportNeedsAttention =
  | { status: 'checked'; lists: NeedsAttentionLists; newCount: number; pendingTotal: number }
  | { status: 'notChecked' }
```

Comprobación (`createValidators`, mismo estilo que `import/service.ts`):

- `parseNeedsAttentionLists(v, body, path)`: las siete claves son obligatorias y son
  arrays. Los movimientos, con `parseMovement(v, raw, path, 'required')` de
  `src/shared/movements.ts` (exige `deposit` y `ownership`; `investmentPurchase` se
  ignora: estar en `uncertainPurchases` ya dice lo que hace falta). Descuadres y filas:
  solo los campos de arriba (`status`, `note`, `detectedAt`, `lastSeenAt`, `reviewedAt`
  se ignoran). `gaps`: exactamente uno de `accountId` / `productId` es `null`, si no →
  rechazo.
- `parseNeedsAttention(raw)`: listas + `total` entero; **rechaza** si `total` no es la
  suma de las siete longitudes (precedente: `gains` de la feature 40). Contexto
  `GET /api/needs-attention`.
- `parseReportNeedsAttention(v, raw)` (en `import/service.ts`): si `raw` es `undefined`,
  trae `error` (distinto de `null`), o `pendingTotal` es `null`, o cualquier
  `ValidationError` al leerlo → `{ status: 'notChecked' }`. **No** propaga el error: el
  resto del informe se lee como hoy (R3). Si no, `checked` con `newCount` y
  `pendingTotal` enteros.

## 4. Textos y contenido

### 4.1 Frases de recuento

| Dónde | Caso | Texto |
|---|---|---|
| Informe | `newCount > 0` | `3 new things to look at · 17 pending in total` (`1 new thing to look at · …`) |
| Informe | `newCount = 0`, `pendingTotal > 0` | `Nothing new to look at · 14 still pending from before` (`1 still pending…`) |
| Informe | los dos `0` | `Nothing to look at.` |
| Informe | `notChecked` | `Couldn't check what needs your attention.` (color `text-warning`) |
| Informe | `pendingTotal ≠ 0` o `notChecked` | enlace `See everything that needs attention` |
| Informe | título del bloque | `Needs attention` |
| Pantalla | `h1` y entrada del menú | `Needs attention` |
| Pantalla | `total > 0` | `14 things to look at` (`1 thing to look at`) |
| Pantalla | `total = 0` | `Nothing needs your attention.` |
| Pantalla | cargando | `Loading…` |
| Pantalla | fallo | `Couldn't load what needs your attention.` + botón `Try again` |

### 4.2 Grupos: orden y título (`GROUP_ORDER` en `texts.ts`)

Primero los que se resuelven, después los que no:

1. `ownershipDoubtful` — `Doubtful: between your accounts?`
2. `ambiguousTransfers` — `Transfers to match`
3. `balanceMismatches` — `Balance mismatches`
4. `unparsedRows` — `Unread lines`
5. `doubtfulDeposits` — `Doubtful deposit movements`
6. `uncertainPurchases` — `Uncertain MyInvestor purchases`
7. `gaps` — `Missing data`

Cada título lleva su número al lado (mismo aspecto que `ReportSection` de la feature 14).
En el informe, con `limit = 10`, `and 1 more` / `and N more` debajo de un grupo recortado.

### 4.3 Contenido de cada elemento

| Tipo | Contenido | Acción (solo en la pantalla) |
|---|---|---|
| Los 3 de movimientos | `formatDate(bookingDate) · accountLabel(account)`; la descripción (`lang="es"`); el importe con signo según `type` (como `DoubtfulOwnershipRow`) | — |
| `ownershipDoubtful` | + `ownershipLine(m)` de `src/shared/ownership.ts` | enlace `Open Transfers` → `/transfers` |
| `doubtfulDeposits` | + `depositLine(m)` de `src/shared/deposits.ts`; + `Can't be resolved from the app yet.` | enlace `See it in Movements` → `{ name: 'movements', query: { month: bookingDate.slice(0, 7) } }` |
| `uncertainPurchases` | + `Can't be resolved from the app yet.` | — |
| `ambiguousTransfers` | `formatMoney(amount)`; una línea por movimiento: `formatDate · accountLabel({bank: accountBank, iban: accountIban}) · In/Out · description` | enlace `Open Transfers` → `/transfers` |
| `balanceMismatches` | `accountLabel · formatDate(date)`; `checkLabel(check).name`; `Difference <formatMoney(difference)>`; archivo `bankLabel(file.bank) · file.year · file.name` | botón `Mark as reviewed` |
| `unparsedRows` | archivo `bankLabel · year · name`; `Line <row>`; `reason` tal cual (llega en castellano, `lang="es"`, como en `UnreadLineList`) | botón `Mark as reviewed` |
| `gaps` | `bankLabel(bank) · name`; `Missing <formatDate(from)> – <formatDate(to)>` en `text-warning`; + `Can't be resolved from the app yet.` | — |

Con `readOnly` (el informe) no se pinta ninguna acción ni la frase `Can't be resolved…`
(el informe solo enseña qué hay; resolver es en la pantalla). `Couldn't mark it as
reviewed.` va debajo del elemento, en `text-negative`.

## 5. Store `useNeedsAttentionStore`

```ts
data: Ref<NeedsAttention | null>; isLoading: Ref<boolean>; error: Ref<AppError | null>
marking: Ref<ReadonlySet<string>>          // claves `${kind}:${id}` con PATCH en vuelo
markErrors: Ref<ReadonlySet<string>>       // claves cuyo último PATCH falló
load(client?): Promise<void>               // R7, R16. Nunca lanza.
refreshIfLoaded(client?): Promise<void>    // solo si data !== null (R7, tras importar)
markReviewed(kind: 'balanceMismatches' | 'unparsedRows', id, client?): Promise<void>
```

- `load`: `isLoading = true`, `error = null`; al llegar, `data`; al fallar, `error` y
  `data = null`. Solo la última llamada escribe (contador, como `checkRun` en `import`).
- `markReviewed`: añade la clave a `marking`, quita de `markErrors`; `PATCH`. Con 200:
  quita el elemento de su lista y `total - 1` (sin volver a pedir el `GET`). Con fallo
  (cualquiera, también red): la clave a `markErrors`. Siempre la quita de `marking`.
  Mientras una clave está en `marking`, su botón va `loading` y deshabilitado.
- La vista llama a `load()` en `onMounted`: cada apertura pide de nuevo (R7). No se pide
  nada al cargar la aplicación.

## 6. Service

- `getNeedsAttention(client = http)` → `parseNeedsAttention(await client(NEEDS_ATTENTION_PATH))`.
- `markMismatchReviewed(id, client)` → `PATCH /api/import/warnings/balance-mismatches/:id`
  con `patch({ status: 'reviewed' })` de `src/shared/movements.ts`; comprueba que la
  respuesta es un objeto con ese `id` entero. Ídem `markUnreadLineReviewed` con
  `/unparsed-rows/:id`. Ningún otro campo en el cuerpo (el contrato da 400 si viaja otro).

## 7. Ruta

```ts
{ path: '/needs-attention', name: 'needs-attention', component: NeedsAttentionView,
  meta: { label: 'Needs attention', icon: CircleAlert, inManageGroup: true } }
```

Va en el array justo antes de `review`. `AppSidebar` no cambia: la entrada sale de
`navEntries`, sin componente de número.

## 8. Tests

| Archivo | Qué |
|---|---|
| `src/features/needs-attention/__tests__/fixtures.ts` | **Nuevo.** `needsAttention()` con un elemento de cada tipo (inventados, con la forma del ejemplo del contrato), `emptyNeedsAttention()`, `mockNeedsAttention()` (espía de `fetch`, como el `mockBackend` de cada feature). |
| `…/service.spec.ts` | Mapeo del ejemplo del contrato; rechazo de una respuesta sin una lista, con un `gaps` con los dos ids o con `total` distinto de la suma; cuerpo y ruta de los dos `PATCH`. |
| `…/texts.spec.ts` | Frases de §4.1 (singular y plural), orden de §4.2, contenido de §4.3, mes de `Movements`. |
| `…/store.spec.ts` | `load`, `refreshIfLoaded`, `markReviewed` con éxito y con fallo, reintento. |
| `…/NeedsAttentionView.spec.ts` | La pantalla montada con su store y el `fetch` espiado. |
| `src/router/__tests__/router.spec.ts` | Ruta nueva y su sitio; el test `declares the nine navigable routes…` pasa a diez (se puede renombrar: no lo usa ningún check). |
| `src/shared/components/__tests__/AppSidebar.spec.ts` | `MANAGE_LABELS` y los `href` ganan `Needs attention` delante. **El nombre del test `lists Review, Transfers, My accounts and Rules under Manage, after a divider` NO se cambia**: lo busca un check de la feature 41. |
| `src/features/import/__tests__/service.spec.ts` | `needsAttention` leído; ausente, con `error` o roto → `notChecked` sin romper el informe. Se quitan los tests de `readDoubtfulIds`. |
| `src/features/import/__tests__/store.spec.ts` | Sin lecturas de dudosos alrededor de la importación; `refreshIfLoaded` tras importar. Se quitan los de `newDoubtfulCount`. |
| `src/features/import/__tests__/ImportNeedsAttention.spec.ts` | **Nuevo.** R1-R4. |
| `src/features/import/__tests__/ImportDialog.spec.ts` | El bloque en `finished`; la línea de la feature 35 ya no sale; `go` cierra y navega. |
| `src/features/import/__tests__/summary.spec.ts` | Se quitan los tests de `newDoubtfulLine`. |
| `src/features/import/__tests__/fixtures.ts` | Un `needsAttention` en el informe de ejemplo. |
| `e2e/needs-attention.spec.ts` | **Nuevo.** Con la red de seguridad de siempre: entra por el menú, ve los grupos, marca un descuadre y desaparece; solo `GET` y ese `PATCH` en la sesión. |
| `e2e/import-dialog.spec.ts` | El informe de ejemplo gana `needsAttention`; un test nuevo: importa, ve lo nuevo y va a la pantalla. Deja de responder las lecturas de dudosos. |
| `e2e/own-accounts-table.spec.ts`, `e2e/transfer-pairs-review.spec.ts` | Los índices `nav a` de `Manage` suben uno (`nth(6)` → `nth(7)`, etc.). |

## 9. Alternativas descartadas

- **Número de pendientes en el menú** (como `Review` y `Transfers`). Descartado: pide
  `GET /api/needs-attention` al cargar cualquier pantalla, y las 18 pruebas en navegador
  cortan toda llamada no prevista: habría que tocarlas todas. Queda como alternativa en
  la hoja.
- **El bloque del informe con solo un número por tipo** («3 balance mismatches»), sin los
  elementos. Más corto y sin repetir lo que ya enseñan las secciones de la feature 14,
  pero no «enseña las nuevas». Alternativa en la hoja.
- **Mantener la línea de la feature 35 junto al bloque.** Dos cálculos para lo mismo,
  con dos peticiones más por importación, que pueden no coincidir.
- **`needs-attention` importando de `import` (`checkLabel`) o de `transfers`
  (`OWNERSHIP_HEADING`).** Haría la dependencia circular con `import` → `needs-attention`.
  `checkLabel` baja a `shared/`; el título se repite (es una frase).
- **Volver a pedir el `GET` tras marcar como revisado.** Una petición más por clic para
  saber lo que el `PATCH` ya dijo; la siguiente apertura lee la verdad igual.
