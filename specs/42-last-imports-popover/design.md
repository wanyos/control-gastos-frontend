# Design — F42 `last-imports-popover`

Contrato: `../gastos-backend/docs/api-contract.md` → «`GET /api/last-imports`».
Arquitectura: `docs/architecture.md` (vista → store → service; tipos propios; nada de
`fetch` en un `.vue`). Fechas: `docs/conventions.md` §Formato de cifras y fechas
(`formatDate` de `src/shared/money.ts`). Estilos: alias del tema oscuro, Lucide un icono
por nombre.

## 1. Qué cambia, en una frase

`AppShell` monta, a la derecha de `ImportButton`, un botón nuevo (`LastImportsButton`)
que abre y cierra una ventana emergente (`LastImportsPanel`). Cada apertura pide
`GET /api/last-imports` a través de un store propio y pinta una línea por cuenta y por
producto, agrupadas por banco. Nada de lo que ya hace el botón `Import` cambia.

## 2. Archivos

| Archivo | Qué |
|---|---|
| `src/features/import/types.ts` | **Añade** los tipos de §3. No toca los existentes. |
| `src/features/import/service.ts` | **Añade** `LAST_IMPORTS_PATH`, `parseLastImports`, `getLastImports` (§6). No toca lo existente. |
| `src/features/import/lastImports.ts` | **Nuevo.** Funciones puras: agrupar por banco y textos de cada línea (§4, §5). |
| `src/features/import/lastImportsStore.ts` | **Nuevo.** `useLastImportsStore` (§6). |
| `src/features/import/components/LastImportsButton.vue` | **Nuevo.** El botón, el abrir/cerrar, `Escape`, pulsar fuera; monta el panel. |
| `src/features/import/components/LastImportsPanel.vue` | **Nuevo.** El contenido de la ventana: cargando, fallo, vacío, grupos (props + evento `retry`). |
| `src/features/import/components/LastImportLine.vue` | **Nuevo.** Una línea y sus tramos (props). |
| `src/shared/components/AppShell.vue` | Una línea en el slot `actions`: `<LastImportsButton />` detrás de `<ImportButton />`, y su import. |
| `src/features/import/__tests__/lastImportsFixtures.ts` | **Nuevo.** Respuestas inventadas (§7). Archivo aparte para no tocar `fixtures.ts`, que usan muchos tests. |
| `src/features/import/__tests__/service.spec.ts` | **Añade** un `describe('getLastImports')`. |
| `src/features/import/__tests__/lastImports.spec.ts`, `lastImportsStore.spec.ts`, `LastImportsButton.spec.ts`, `LastImportsPanel.spec.ts` | **Nuevos.** |
| `src/shared/components/__tests__/AppShell.spec.ts` | **Añade** un test: el botón está en la barra, a la derecha de `Import`. |
| `e2e/last-imports.spec.ts` | **Nuevo** (§7). |
| `docs/architecture.md`, `docs/guia-de-uso.md` | Lo que esta feature vuelve falso (tasks, lote único). |

No se tocan `ImportButton.vue`, `ImportDialog.vue`, `src/features/import/store.ts`,
`fixtures.ts`, `src/router/`, `AppSidebar.vue`, `AppTopBar.vue`, `src/assets/` ni el
backend. Sin dependencias nuevas.

## 3. Tipos (añadidos a `types.ts`) y comprobación del contrato

```ts
import type { DateOnly } from '@/shared/movements'

export type LastImportsProductType =
  | 'fund' | 'etf' | 'managed_portfolio' | 'deposit' | 'savings_account'

export interface DataGap { from: DateOnly; to: DateOnly }

export interface LastImportsAccount {
  accountId: number
  bank: string
  alias: string
  dataUntil: DateOnly | null
  importedAt: DateOnly | null
  expectedMonthly: boolean
  gaps: DataGap[]
}

export interface LastImportsProduct {
  productId: number
  bank: string
  name: string
  type: LastImportsProductType
  maturityDate: DateOnly | null
  dataUntil: DateOnly | null
  importedAt: DateOnly | null
  expectedMonthly: boolean
  gaps: DataGap[]
}

export interface LastImports {
  asOf: DateOnly
  accounts: LastImportsAccount[]
  products: LastImportsProduct[]
}
```

`parseLastImports(raw)` usa `createValidators('GET /api/last-imports')`: `asObject`,
`asArray`, `asInteger` (ids), `asText` (`bank`), `asString` (`alias`, `name`: texto libre,
vacío admitido), `asMember` (`type`), `asDateOnly` (`asOf`, `from`, `to`),
`asNullableDateOnly` (`dataUntil`, `importedAt`, `maturityDate`), `asFlag`
(`expectedMonthly`). Cualquier campo que no cumpla lanza `ValidationError` con su ruta
(`products[0].type is not …`). No se comprueba ninguna regla de cálculo del backend
(orden, que `gaps` esté vacío si `expectedMonthly` es `false`): se pinta lo que llega.
`asOf` se valida y no se enseña.

## 4. Textos de pantalla (`lastImports.ts`)

| Dónde | Texto |
|---|---|
| Nombre accesible y `title` del botón; título de la ventana | `Last imports` |
| Cargando | `Loading…` |
| Fallo | `Couldn't load the last imports.` + botón `Try again` (`BaseButton`, `variant="secondary"`, `size="sm"`) |
| Vacío | `No accounts or products yet.` |
| Cabecera de banco | `bankLabel(bank)` de `src/shared/banks.ts` |
| Nombre de una cuenta | `alias` |
| Nombre de un producto | `name` y, al lado en `text-ink-muted`, `holdingTypeLabel(type)` de `src/features/net-worth/issues.ts` (`Fund`, `ETF`, `Managed portfolio`, `Fixed-term deposit`, `Interest account`, los mismos que `Net Worth`) |
| Hasta cuándo hay datos | `Data until <formatDate(dataUntil)>`; si `null`: `No data yet` |
| Sin archivo mensual (`expectedMonthly` `false`) | `No monthly file · Matures on <formatDate(maturityDate)>`; si `maturityDate` es `null`: `No monthly file` |
| Última importación | `Imported <formatDate(importedAt)>`; si `null`: `Never imported` |
| Unión de las dos | `<hasta cuándo> · <última importación>` (separador ` · `) |
| Un tramo | `Missing <formatDate(from)> – <formatDate(to)>` (raya `–` U+2013 con un espacio a cada lado) |

Firmas:

```ts
export const LAST_IMPORTS_TITLE = 'Last imports'
export type LastImportsLine =
  | { kind: 'account'; key: string; name: string; typeLabel: null; dates: string; gaps: string[] }
  | { kind: 'product'; key: string; name: string; typeLabel: string; dates: string; gaps: string[] }
export interface BankGroup { bank: string; label: string; lines: LastImportsLine[] }

export function datesText(entry: LastImportsAccount | LastImportsProduct): string
export function gapTexts(entry: LastImportsAccount | LastImportsProduct): string[] // [] si expectedMonthly es false
export function bankGroups(data: LastImports): BankGroup[]
```

`key` = `account-<accountId>` / `product-<productId>` (para el `v-for`). `bankGroups`
ordena los bancos con `localeCompare` sobre el slug `bank` y, dentro de cada banco, pone
las cuentas y después los productos, cada lista en el orden de la respuesta (R7). La
dependencia `import` → `net-worth` por `holdingTypeLabel` ya existe (`details.ts`, #14).

## 5. Aspecto

- **Botón:** `BaseButton variant="ghost"`, con solo el slot `icon`:
  `<CalendarClock :size="16" aria-hidden="true" />`; `aria-label="Last imports"`,
  `title="Last imports"`, `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls` al id
  de la ventana. `data-test="last-imports-button"`.
- **Ventana** (`data-test="last-imports-panel"`, `role="dialog"`,
  `aria-labelledby` al título): tarjeta `rounded-lg border border-line-subtle
  bg-surface-card shadow-lg`, `p-4`, `z-[var(--z-dropdown)]`, `overflow-y-auto`,
  `max-h-[70vh]`.
  - Desde `md` (768 px): `absolute right-0 top-full mt-2 w-[26rem]`, colgando del
    contenedor `relative` del botón.
  - Por debajo de `md` (R15): `fixed inset-x-3 top-[calc(var(--topbar-h)+0.5rem)]`.
- **Título:** `font-display text-base font-semibold text-ink-strong`.
- **Cabecera de banco:** `text-xs font-semibold uppercase tracking-[0.08em]
  text-ink-muted`, con separación entre grupos.
- **Línea:** nombre en `text-sm text-ink-strong`; tipo en `text-ink-muted`; fechas en
  `text-xs text-ink-muted` con las fechas en `font-mono tabular-nums`.
- **Tramo:** `text-xs text-warning`, con `TriangleAlert :size="12" aria-hidden="true"`
  delante, una línea por tramo (`data-test="last-import-gap"`).
- Contraste: todo va sobre `--surface-card` con alias ya medidos en
  `src/assets/theme-dark.css` (`--warning`, `--ink-strong`, `--ink-body`, `--ink-muted`
  sobre `--surface-card`); no hace falta ninguna línea `contrast:` nueva.

## 6. Comportamiento

**Service** (`service.ts`):

```ts
export const LAST_IMPORTS_PATH = '/api/last-imports'
export function parseLastImports(raw: unknown): LastImports
export async function getLastImports(client: HttpClient = http): Promise<LastImports>
// client(LAST_IMPORTS_PATH) sin init: GET, sin cuerpo ni querystring.
```

**Store** (`lastImportsStore.ts`, `defineStore('lastImports', () => …)`):

```ts
const data = ref<LastImports | null>(null)
const isLoading = ref(false)
const error = ref<AppError | null>(null)
async function load(client?: HttpClient): Promise<void>
```

`load` pone `isLoading = true`, `error = null`, `data = null`; pide; guarda `data` o
`error = toAppError(rejection)`; nunca relanza. Solo la última llamada escribe (contador
`run`, como `checkRun` del store de `import`): una respuesta que llega tras cerrar y volver
a abrir no pisa la nueva.

**Botón** (`LastImportsButton.vue`):

- `isOpen = ref(false)` local (estado de UI, no de dominio). Abrir → `isOpen = true` y
  `void store.load()` (R2, R3). Pulsar el botón con la ventana abierta → cerrar (R4).
- Mientras está abierta, escucha `pointerdown` en `document` (fase de captura): si el
  objetivo no está dentro del contenedor del botón y la ventana, cierra (R4). Y `keydown`
  en `document`: con `Escape`, cierra y hace `focus()` en el botón (R5). Los dos se quitan
  al cerrar y en `onBeforeUnmount`.
- Sin `onMounted` que pida nada (R3).
- `retry` del panel → `void store.load()` (R13).

**Panel** (`LastImportsPanel.vue`): props `data`, `isLoading`, `error`; emite `retry`.
Prioridad: `isLoading` → R6; `error` → R12; listas vacías → R14; si no, `bankGroups(data)`
→ R7-R11. Sin lógica propia más allá de elegir el estado.

## 7. Tests y datos inventados

`lastImportsFixtures.ts`: `lastImports()` con la forma del ejemplo del contrato y, para que
todo se vea a la vez: dos bancos (`myinvestor` y `bankinter`, llegando bankinter primero
como manda el orden del backend), una cuenta con un tramo, una cuenta sin movimientos
(`dataUntil` y `importedAt` `null`), un fondo con dos tramos, un depósito con
`expectedMonthly: false` y `maturityDate`, y una cuenta remunerada (`savings_account`);
`emptyLastImports()` con las dos listas vacías. `mockLastImports(answer)` hace
`vi.spyOn(globalThis, 'fetch')` y responde solo `GET /api/last-imports`.

Los textos esperados de fecha se construyen con `formatDate`, nunca tecleados (`Sept`).

`e2e/last-imports.spec.ts`: igual que `e2e/investments.spec.ts`, intercepta toda `/api`
(la primera ruta aborta y apunta lo no previsto), responde `GET /api/ingestion/pending`
(lo pide `ImportButton` al montar) y `GET /api/last-imports` con datos inventados. Dos
tests: uno a 1280 px que abre la ventana, ve las líneas, los tramos y el depósito y la
cierra con `Escape`; otro a 375 px que comprueba que la caja de la ventana queda dentro
de la pantalla (`boundingBox`: `x >= 0` y `x + width <= 375`).

## 8. Alternativas descartadas

- **Pedir los datos una vez al cargar la aplicación y otra tras cada importación** (como
  el número de archivos nuevos): la ventana abriría sin `Loading…`, pero añade una
  petición a cada carga (todos los e2e existentes la tendrían que prever) y obliga a tocar
  `src/features/import/store.ts`, que el humano no quiere cambiar.
- **El atributo HTML `popover`** (cierre al pulsar fuera y con `Escape` gratis): jsdom no
  lo implementa (en `jsdom@30.1.3` no aparece `showPopover`; comprobado con `grep` el
  2026-11-09), así que R4 y R5 no tendrían test unitario.
- **`BaseDialog` (modal)**: tapa la pantalla y obliga a cerrarlo; el humano pidió una
  ventana junto al botón que se cierra al pulsar fuera.
- **Una tabla con columnas (banco, nombre, hasta, importado)**: no cabe a lo ancho de una
  pantalla estrecha y los tramos no tienen dónde ir.
