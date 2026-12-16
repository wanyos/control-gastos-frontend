# Design — F44 `needs-attention-looked-at`

Contrato (citado, no copiado): `../gastos-backend/docs/api-contract.md` → bloque `checked`
de «`GET /api/needs-attention`», «`POST /api/needs-attention/checks`» (con sus 400/404/409)
y «`DELETE /api/needs-attention/checks/:id`» (204; 400/404). Arquitectura:
`docs/architecture.md` (vista → store → service; tipos propios; nada de `fetch` en un
`.vue`; `import` → `needs-attention` en un solo sentido). Parte de lo que dejó la F43:
`src/features/needs-attention/` y `progress/summaries/needs-attention.md`.

**Nombres.** En código y textos no aparece la palabra `checks` (término del harness) salvo
en la ruta del backend. Lo marcado se llama `lookedAt` / `LookedAt…`; la marca, `mark`.

## 1. Qué cambia, en una frase

La pantalla `Needs attention` gana, en los tres tipos que no se resuelven desde la app, un
botón que abre un campo de nota y guarda una marca; y debajo de lo pendiente, un apartado
`Already looked at` con lo marcado y un botón para quitar cada marca. Tras cada marca o
desmarca se vuelve a leer `GET /api/needs-attention`. El informe de la importación no cambia.

## 2. Archivos

| Archivo | Qué |
|---|---|
| `src/features/needs-attention/types.ts` | Tipos de §3. |
| `src/features/needs-attention/service.ts` | Lee `checked` (§3); `LOOKED_AT_PATH`, `lookedAtBody`, `markLookedAt`, `removeLookedAt` (§6). |
| `src/features/needs-attention/texts.ts` | Textos y funciones puras de §4. |
| `src/features/needs-attention/store.ts` | Estado y acciones de §5. |
| `src/features/needs-attention/components/LookedAtNoteForm.vue` | **Nuevo.** El campo `Note (optional)` con `Save` y `Cancel` (§4.2). |
| `src/features/needs-attention/components/LookedAtSection.vue` | **Nuevo.** El apartado `Already looked at` (§4.3). |
| `src/features/needs-attention/components/NeedsAttentionItem.vue` | Botón `Mark as looked at` y formulario en los tres tipos; modo «ya mirado» con nota, día y `Remove mark` (§4). |
| `src/features/needs-attention/components/NeedsAttentionGroups.vue` | Pasa las props y eventos nuevos al elemento. Con `readOnly` (el informe) no pinta nada nuevo (R14). |
| `src/shared/components/BaseInput.vue` | Prop opcional `maxlength?: number`, pasada al `<input>`. Nada más. |
| `src/features/needs-attention/views/NeedsAttentionView.vue` | Aviso de lista cambiada, apartado bajo lo pendiente también con total 0, lectura sin parpadeo (§5). |
| `src/features/needs-attention/__tests__/fixtures.ts` | `rawNeedsAttention` lleva `checked` (vacío por defecto, con `total` sumado); elementos marcados inventados de los tres tipos; rutas `POST`/`DELETE` en `mockNeedsAttention`. |
| `src/features/needs-attention/__tests__/{service,texts,store,NeedsAttentionView}.spec.ts` | Tests de `tasks.md`. El test de la F43 «… with no button» se cambia (§8). |
| `e2e/needs-attention.spec.ts` | Respuestas con `checked`; test nuevo en navegador (§8). |
| `e2e/import-dialog.spec.ts` | Solo añade `checked` vacío a la respuesta de `**/api/needs-attention` (si no, la pantalla daría fallo de carga por R1). |
| `docs/architecture.md`, `docs/guia-de-uso.md`, `docs/stack.md` | §9. |

No se tocan: `src/features/import/` (su bloque `needsAttention` no lleva `checked` según el
contrato y se sigue leyendo con `parseNeedsAttentionLists`, que no cambia), `Transfers`,
`Movements`, el router, el menú, ninguna cifra.

## 3. Tipos y lectura de `checked`

```ts
// types.ts
export type LookedAtKind = 'uncertainPurchases' | 'doubtfulDeposits' | 'gaps'

export interface LookedAtMark {
  id: number          // check.id: el de DELETE
  note: string | null
  at: string          // checkedAt, ISO tal cual
}

export interface LookedAtLists {
  uncertainPurchases: { item: Movement; mark: LookedAtMark }[]
  doubtfulDeposits: { item: Movement; mark: LookedAtMark }[]
  gaps: { item: MissingDataPeriod; mark: LookedAtMark }[]
}

export interface NeedsAttention {
  lists: NeedsAttentionLists
  total: number
  lookedAt: { lists: LookedAtLists; total: number }   // nuevo
}

/** Un elemento de lo ya mirado, con su lista. */
export type LookedAtEntry = {
  [K in LookedAtKind]: { kind: K; item: LookedAtLists[K][number]['item']; mark: LookedAtMark }
}[LookedAtKind]
```

`parseNeedsAttention` lee además `body.checked` (obligatorio, R1): las tres listas con el
mismo lector que lo pendiente (`parseMovement(..., 'required')` y `parseGap`, que ignoran el
campo `check`) más `check` aparte (`id` con `asInteger`, `note` texto o `null`, `checkedAt`
con `asText`), y `checked.total` con `asInteger`, que tiene que ser la suma de las tres
listas (`v.reject('checked.total', …)` si no). `parseNeedsAttentionLists` no cambia: la usa
el informe de la importación.

## 4. Lo que se ve

### 4.1 Textos (inglés → castellano en la hoja)

| Constante / función | Texto |
|---|---|
| `MARK_LOOKED_AT` | `Mark as looked at` |
| `NOTE_LABEL` | `Note (optional)` |
| `NOTE_MAX` | `500` (atributo `maxlength` del campo) |
| `SAVE` / `CANCEL` | `Save` / `Cancel` |
| `LOOKED_AT_TITLE` | `Already looked at` (con su número en un `BaseBadge` neutro) |
| `lookedAtDay(at)` | `Looked at on 21 Nov 2026`: año, mes y día **locales** de `new Date(at)` → `YYYY-MM-DD` → `formatDate` |
| `REMOVE_MARK` | `Remove mark` |
| `LOOK_FAILED` | `Couldn't save it as looked at.` |
| `REMOVE_FAILED` | `Couldn't remove the mark.` |
| `LIST_CHANGED` | `The list had changed, so it has been read again.` |
| `LOOKABLE` | `ReadonlySet<NeedsAttentionKind>` con los tres tipos (hoy coincide con `UNRESOLVABLE`; se deja con nombre propio porque dice otra cosa) |
| `lookedAtGroupsOf(lists)` | Los grupos del apartado, en el orden y con el título de `GROUP_ORDER`, saltando los vacíos |
| `lookedAtKey(mark)` | `lookedAt:<mark.id>`: clave del elemento marcado para su `DELETE` en curso o fallido |

La nota se pinta con `lang="es"` (la escribe el humano), como los conceptos de los movimientos.

### 4.2 Dar por mirado (elemento pendiente)

En `NeedsAttentionItem`, si `!readOnly && LOOKABLE.has(entry.kind)`: botón secundario
pequeño `Mark as looked at` (`data-test="item-mark-looked-at"`). Al pulsarlo, el elemento
pinta `LookedAtNoteForm` (`data-test="looked-at-form"`): `BaseInput` con etiqueta `Note
(optional)` y `maxlength` 500 (`BaseInput` gana la prop opcional `maxlength`, que pasa tal
cual al `<input>`; sin ella no cambia nada para quien ya lo usa), `Save` (primario,
`:loading` mientras va el `POST`) y `Cancel`. `Cancel` cierra
sin mandar nada. El estado «formulario abierto» es local de cada elemento (pueden abrirse
dos a la vez; no hace falta más). `LookedAtNoteForm` emite `save(note: string)` y `cancel`.

Los tramos sin datos no tenían columna de acción: el botón se pone a la derecha, como en
los descuadres.

### 4.3 Apartado `Already looked at`

`LookedAtSection` (props `lookedAt: { lists, total }`, `removing`, `removeErrors`; evento
`remove(markId)`), `data-test="looked-at-section"`. Se monta en la vista **solo si**
`lookedAt.total > 0` (R7), después de los grupos pendientes, o después de `Nothing needs your
attention.` si `total` es 0. Un `h2` `Already looked at` con su número; dentro, un grupo
(`h3`) por tipo con algo, con `NeedsAttentionItem` en modo ya mirado:

- prop nueva `mark: LookedAtMark | null` (null por defecto). Con `mark`: mismos datos del
  elemento que en lo pendiente, **sin** `Can't be resolved…` y **sin** enlace a `Movements`;
  debajo, la nota (`data-test="item-looked-at-note"`, solo si no es `null`) y
  `lookedAtDay(mark.at)` (`data-test="item-looked-at-day"`); a la derecha, `Remove mark`
  (`data-test="item-remove-mark"`, `:loading` mientras va el `DELETE`), sin confirmación (R9).
- Si su `DELETE` falló: `Couldn't remove the mark.` en `text-negative` debajo (R12).

### 4.4 Aviso de lista cambiada

En la vista, encima del total, `<p role="status" data-test="needs-attention-changed">` con
`LIST_CHANGED` mientras `store.listChanged` sea `true` (R13).

## 5. Store

`useNeedsAttentionStore` gana:

| Estado | Qué |
|---|---|
| `looking` / `lookErrors` | `ReadonlySet<string>` con `entryKey(entry)` del `POST` en curso / fallido. |
| `removing` / `removeErrors` | Ídem con `lookedAtKey(mark)` del `DELETE`. |
| `listChanged` | `true` tras un 404/409; vuelve a `false` al empezar otra marca o desmarca y en cada `load()` (abrir la pantalla, `Try again`). |

| Acción | Qué |
|---|---|
| `markLookedAt(entry, note, client?)` | Si ya hay `POST` en curso para esa clave, no hace nada (un solo `POST`, R5). Manda `markLookedAt` del service. Bien → `reread()` (R6). 404/409 (`ApiError` con `status`) → `listChanged = true` y `reread()` (R13). Otro fallo → clave a `lookErrors` (R12). |
| `removeMark(markId, client?)` | Igual con `removeLookedAt`; 404 → `listChanged` y `reread()`. |
| `reread(client?)` | Interna. Como `load()` pero **sin** poner `isLoading` ni borrar `data` mientras pide (R6: la pantalla no parpadea a `Loading…`); comparte el contador `run`, así la última lectura gana. Si falla, `data = null` y `error` como en `load()`: la pantalla enseña el fallo con `Try again`. |

`load()` y `refreshIfLoaded()` no cambian salvo poner `listChanged = false` en `load()`.
Ninguna de las dos manda nada que no sea `GET` (R10). Nada en el store recuerda qué estaba
marcado: todo sale de `data` (R11).

`takeOff` de la F43 sigue igual para `Mark as reviewed`; no se usa aquí.

## 6. Service

```ts
export const LOOKED_AT_PATH = '/api/needs-attention/checks'   // la ruta del backend, tal cual

/** El cuerpo exacto del POST (R5). Pura, se exporta para testearla. */
export function lookedAtBody(entry: PendingLookable, note: string): Record<string, unknown>
// uncertainPurchases / doubtfulDeposits → { list, movementId: item.id }
// gaps → { list: 'gaps', accountId | productId (el que no es null), from, to }
// + note: note.trim() si no queda vacío; si queda vacío, sin campo `note`

export async function markLookedAt(entry: PendingLookable, note: string, client = http): Promise<void>
// POST con JSON (método y Content-Type como el `POST` de shared/movements.ts). Comprueba la
// respuesta 201: objeto con `id` entero y `list` igual a la mandada; si no, ValidationError.

export async function removeLookedAt(markId: number, client = http): Promise<void>
// DELETE `${LOOKED_AT_PATH}/${markId}`; 204 → undefined.
```

`PendingLookable` = la parte de `NeedsAttentionEntry` de los tres tipos.

Errores: los de `services/http.ts` (`ApiError` con `status` y `apiCode`). No se añade
ninguno. 404/409 se distinguen por `status`.

## 7. Qué no cambia en la F43

`Mark as reviewed` de descuadres y filas sin leer, los enlaces a `Transfers` y `Movements`,
el orden de los grupos, el total `N things to look at` (sigue siendo `total` del backend,
que no cuenta lo marcado), y el informe de la importación (`readOnly`).

## 8. Tests que cambian de la F43

- `NeedsAttentionView.spec.ts` → `"says uncertain purchases, doubtful deposits and missing
  data cannot be resolved from the app yet, with no button"` deja de ser cierto. Se
  **renombra** a `"says uncertain purchases, doubtful deposits and missing data cannot be
  resolved from the app yet"` y comprueba que su único botón es `Mark as looked at` y que no
  tienen enlace salvo `See it in Movements` del depósito. El `check` 22 de la F43 busca el
  nombre viejo: lo reescribe el leader al cerrar (incoherencia dicha en la hoja).
- Las respuestas inventadas de `GET /api/needs-attention` (fixtures, `e2e/needs-attention.spec.ts`,
  `e2e/import-dialog.spec.ts`) ganan `checked` vacío. Ningún otro test de la F43 cambia.

e2e nuevo en `e2e/needs-attention.spec.ts`, con la red de seguridad de la F43 (aborta
cualquier `/api` no prevista y la apunta): la ruta de `GET` responde según un estado del
propio test; `POST` guarda la marca en ese estado y responde 201; `DELETE` la quita y
responde 204. Comprueba la sesión: un `GET` al entrar, `POST` con
`{"list":"uncertainPurchases","movementId":…,"note":"…"}`, `GET`, `DELETE` del id, `GET`.

## 9. Documentos

- `docs/architecture.md`: el bloque de `needs-attention` (componentes nuevos, store,
  `POST`/`DELETE` de las marcas) y la nota «Lo que necesita tu atención…» (escribe además
  las marcas; tras cada una vuelve a leer).
- `docs/guia-de-uso.md`: fila de `Needs attention` en la tabla de pantallas («Escribe: …
  Nada más» pasa a incluir dar por mirado y quitar la marca) y sección 4b con los pasos de
  dar por mirado, ver el apartado y quitar la marca.
- `docs/stack.md`: el párrafo de `e2e/needs-attention.spec.ts` (ahora dos tests; en la sesión
  hay también `POST` y `DELETE` de la ruta de marcas, respondidos por el test).

## 10. Alternativas descartadas

- **Mover el elemento en el navegador tras el `POST`** (como `takeOff` de la F43) en vez de
  volver a leer. Habría que reproducir el orden del backend en cada lista de `checked`, y con
  `DELETE` (que no devuelve el elemento) reconstruirlo. Volver a leer es una petición más y
  la pantalla enseña siempre lo que dice el backend (R11).
- **Una ventana (`BaseDialog`) para la nota.** Más piezas y tapa la lista; un campo dentro del
  elemento basta para una línea opcional.
- **Apartado plegado.** Un botón y un estado más; lo ya mirado va al final y no tapa lo
  pendiente.
- **Leer `checked` como vacío si falta.** Escondería un backend sin la feature 73 detrás de
  una pantalla que parece funcionar pero no deja marcar.
