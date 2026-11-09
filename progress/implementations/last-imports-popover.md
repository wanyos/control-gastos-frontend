# last-imports-popover — implementación

Feature 42, lote A (único). No se ha escrito nada en la base de datos ni en las carpetas
de datos del humano: los tests responden `fetch` con datos inventados y el e2e intercepta
toda `/api`.

## Archivos modificados / creados

Todos dentro de la cabecera `Archivos:` del lote A.

- `src/features/import/types.ts` — añade `LastImportsProductType`, `DataGap`,
  `LastImportsAccount`, `LastImportsProduct`, `LastImports`. No toca los existentes.
- `src/features/import/service.ts` — añade `LAST_IMPORTS_PATH`, `parseLastImports`,
  `getLastImports`. No toca lo existente.
- `src/features/import/lastImports.ts` (nuevo) — `LAST_IMPORTS_TITLE`, `datesText`,
  `gapTexts`, `bankGroups`.
- `src/features/import/lastImportsStore.ts` (nuevo) — `useLastImportsStore` (`data`,
  `isLoading`, `error`, `load`), con contador `run` para que solo escriba la última carga.
- `src/features/import/components/LastImportsButton.vue` (nuevo) — botón de solo icono
  (`CalendarClock`), abrir y cerrar, `pointerdown` fuera (fase de captura) y `Escape` en
  `document`, devolución del foco al botón; monta el panel.
- `src/features/import/components/LastImportsPanel.vue` (nuevo) — cargando, fallo con
  `Try again`, vacío y grupos por banco.
- `src/features/import/components/LastImportLine.vue` (nuevo) — una línea y sus tramos.
- `src/shared/components/AppShell.vue` — `<LastImportsButton />` detrás de
  `<ImportButton />`, y su import.
- `src/features/import/__tests__/lastImportsFixtures.ts` (nuevo) — `lastImports()`,
  `emptyLastImports()`, `mockLastImports()`, `GET_LAST_IMPORTS`.
- Tests: `service.spec.ts` (añade `describe('getLastImports')`), `lastImports.spec.ts`,
  `lastImportsStore.spec.ts`, `LastImportsButton.spec.ts`, `LastImportsPanel.spec.ts`
  (nuevos), `src/shared/components/__tests__/AppShell.spec.ts` (añade un test).
- `e2e/last-imports.spec.ts` (nuevo).
- `docs/architecture.md`, `docs/guia-de-uso.md`.
- Fuera del código: `specs/42-last-imports-popover/tasks.md` (T1-T10 marcadas) y una línea
  en `progress/current.md`.

## Decisiones tomadas

1. **`DateOnly` de `types.ts`, no de `@/shared/movements`.** `design.md §3` pone
   `import type { DateOnly } from '@/shared/movements'`, pero `types.ts` ya declara su
   propio `DateOnly = string`; importarlo chocaría con esa declaración. Es el mismo tipo.
2. **La lista de tipos de producto para `asMember` vive en `service.ts`**
   (`LAST_IMPORTS_PRODUCT_TYPES`, tipada con `LastImportsProductType`), para que
   `types.ts` siga siendo solo tipos.
3. **Separador entre nombre y tipo de producto:** ` · ` en `text-ink-muted`, con
   `aria-hidden`. El diseño solo dice «al lado»; sin separador se leían pegados
   (`Cuenta Remunerada Interest account`).
4. **Fechas en `font-mono tabular-nums` y las palabras no** (`design.md §5`):
   `LastImportLine.vue` parte el texto que devuelve `lastImports.ts` alrededor de cada
   fecha (expresión `\d{1,2} \p{L}+ \d{4}`) y envuelve solo las fechas. El texto visible es
   idéntico; lo comprueba `LastImportsPanel.spec.ts`.
5. **Ids de la ventana y del título con `useId()`.** El id de la ventana lo pone el botón
   (para `aria-controls`) y llega al panel como atributo; el del título lo genera el panel
   (para `aria-labelledby`). Las props del panel siguen siendo las del diseño.
6. **La referencia al contenedor del botón se llama `root`, no `container`.** Con
   `'container'` entre comillas, el test `src/assets/__tests__/tailwind-sources.spec.ts`
   falló (2 tests): Tailwind leía la palabra como su clase `container` y la metía en el
   CSS. Visto en la primera pasada de `./init.sh`, corregido antes de la segunda.
7. **`sort` sobre una copia y no `toSorted`**, como el resto de `src/`
   (`docs/verification.md` cuenta que `toSorted` no existe con la `lib` del proyecto).

### Pantalla estrecha: lo que mide de verdad (para el reviewer)

`design.md §5` pone la ventana en pantalla estrecha con
`fixed inset-x-3 top-[calc(var(--topbar-h)+0.5rem)]`. La barra de arriba
(`AppTopBar.vue`) lleva `backdrop-blur-sm backdrop-saturate-150`, y un `backdrop-filter`
hace que un hijo `fixed` se coloque respecto a la barra, no a la pantalla. Medido en
chromium a 375 × 667 (prueba temporal, ya retirada):

- `header`: `backdrop-filter: blur(8px) saturate(1.5)`, x = 56, ancho = 319 (empieza tras
  el menú lateral estrecho de 56 px).
- Ventana: x = 68, ancho = 295, y = 68, alto = 462,5.

Es decir: la ventana ocupa **todo el ancho bajo la barra de arriba con 12 px a cada lado**
y queda entera dentro de la pantalla; **no** ocupa el ancho de la pantalla entera.

- La hoja aprobada (`decisions.md` #6) dice «la ventana ocupa todo el ancho bajo la barra,
  con un margen pequeño a cada lado»: **se cumple**.
- El check de la feature (`x >= 0` y `x + width <= 375`) **se cumple**.
- `requirements.md` R15 dice «a lo ancho de la pantalla … con 12 px de margen a cada
  lado»: **literalmente no** (empieza en 68, no en 12).

No he cambiado el diseño (para que fuera la pantalla entera haría falta un `Teleport` o
tocar `AppTopBar.vue`, que no está en mi lote). Como manda `decisions.md`, he dejado lo
que dice la hoja y el e2e lo mide así: 12 px a cada lado **de la barra**, dentro de la
pantalla y por debajo de la barra. Si el leader entiende R15 como la pantalla entera, es
un cambio de spec.

## Trazabilidad

- R1 → `puts the last imports button right after the Import button in the topbar`
  (AppShell.spec), `opens the last imports window from the small button next to Import`
  (solo icono, `aria-label`, `title`, `aria-expanded` false → true),
  `closes the last imports window on a click outside or on the button again`
  (`aria-expanded` vuelve a false); e2e `opens the last imports next to Import and sees each account and product`
  (el botón está a la derecha de `Import`).
- R2 → `opens the last imports window from the small button next to Import`
  (`role="dialog"`, `aria-labelledby` al título `Last imports`, dentro del contenedor
  `relative` del botón); `is a dialog named Last imports, with that title` (Panel); e2e
  `opens the last imports next to Import …` (`getByRole('dialog', { name: 'Last imports' })`).
- R3 → `asks the last imports once each time the window opens, never on mount`
  (Button), `asks the last imports path with no method, body or query` (service),
  `starts empty and asks nothing until load (R3)` (store), y el test de AppShell (montar
  la barra no pide `/api/last-imports`); e2e: no se pide antes de abrir y se pide una vez.
- R4 → `closes the last imports window on a click outside or on the button again`.
- R5 → `closes the last imports window on Escape and leaves the focus on the button`;
  e2e `opens the last imports next to Import …` (`Escape` cierra y `toBeFocused`).
- R6 → `shows Loading while the answer has not arrived` (Panel),
  `shows Loading while the answer of this opening has not arrived` (Button),
  `is loading while the answer has not arrived, then keeps the data (R6)` (store).
- R7 → `groups the lines by bank, accounts first and then products` (lastImports, con la
  respuesta desordenada y un banco desconocido),
  `shows one line per account and per product, grouped by bank, with data until and imported dates`
  (Panel); e2e `opens the last imports next to Import …`.
- R8 → `writes data until and imported dates as the rest of the app` (lastImports),
  `shows one line per account and per product, grouped by bank, with data until and imported dates`
  (Panel, también el tipo de producto); e2e.
- R9 → `writes one missing line per gap with its dates` (lastImports),
  `shows each gap with its dates, in amber` (Panel, `text-warning`); e2e (3 tramos).
- R10 → `says no monthly file and its maturity date instead of gaps or a date`
  (lastImports, también sin `maturityDate`),
  `says a product has no monthly file instead of showing gaps or an empty date` (Panel);
  e2e.
- R11 → `says no data yet and never imported in words, never a date or a zero`
  (lastImports, también cada uno por separado),
  `says in words when there is no data or it was never imported, never a date or a zero`
  (Panel); e2e.
- R12 → `rejects a last imports response that does not match the contract` (service:
  `type` desconocido, fecha mal formada, tramo con fecha mal formada, `gaps` que no es
  lista, `products: null`, y por la petición), `keeps the error without throwing when the request fails (R12)`,
  `keeps a 500 and an answer out of contract as errors (R12)` (store),
  `says the last imports could not be loaded and offers Try again` (Panel).
- R13 → `asks the last imports again on Try again` (Button),
  `clears the data and the error when it asks again (R13)` (store),
  `does not let an old answer overwrite the one of a new opening` (store).
- R14 → `says there are no accounts or products` (Panel),
  `keeps an empty answer as data, not as an error (R14)` (store).
- R15 → e2e `keeps the last imports window inside a narrow screen` (ver «Pantalla
  estrecha» arriba) y `fits a narrow screen and hangs from the button from md up (R15)`
  (Panel, clases).

Comprobación de que dos tests de `LastImportsButton.spec.ts` detectan un fallo: quité a
propósito el `focus()` del botón y la línea que ignora las pulsaciones dentro de la
ventana; fallaron
`closes the last imports window on a click outside or on the button again` y
`closes the last imports window on Escape and leaves the focus on the button`
(2 failed | 5 passed). Archivo restaurado después.

## Documentos actualizados

Lanzado:
`git grep -n -i "last-imports\|last imports\|lastImports\|ImportButton\|botón \`Import\`\|actions.*slot\|slot.*actions" -- . ':!progress' ':!specs' ':!src' ':!e2e'`

- `docs/architecture.md`: árbol de `import/` (cabecera, componentes nuevos,
  `lastImportsStore.ts`, la petición nueva en `service.ts`, `lastImports.ts`) y una nota
  al final del bloque «Dependencias entre features y con `shared/` (features #13-#14)»:
  `AppShell.vue` monta también `LastImportsButton` y `lastImports.ts` usa
  `holdingTypeLabel` (el bloque decía que las dependencias `import` → `net-worth` «son
  dos»).
- `docs/guia-de-uso.md`: tabla «Qué verás si el backend no está arrancado» (fila nueva),
  «La barra de arriba» (el botón nuevo), «Mapa de la aplicación» (fila nueva, «Solo
  mira») y §8, apartado nuevo «Qué probar — la ventana `Last imports` (solo mira)».

**Fuera de mi lote, sin aplicar (para el leader):** `docs/stack.md`, sección *Iconos
(Lucide)*, lleva la lista de iconos que añade cada feature (la última, «Feature #37:
`ChartBar`…»). Le falta «Feature #42: `CalendarClock`, el botón de las últimas
importaciones de la barra de arriba; reutiliza `TriangleAlert` para los tramos». Es una
línea de `docs/`, pero `docs/stack.md` no está en la cabecera `Archivos:` del lote A.

## Prueba real

No se ha podido hacer. La feature lee `GET /api/last-imports` del backend propio.
`curl -s -m 3 http://localhost:3000/api/last-imports` respondió código `000` (el backend no
está arrancado), y el encargo del leader dice que no se use el backend real. Queda como el
deber del humano que ya trae la hoja (bloque 📌): abrir la ventana con el backend en marcha
y sus datos y mirar que las fechas cuadran.

## Último ./init.sh

`./init.sh` → exit 0 (segunda pasada, tras renombrar la referencia `container`):

```
[OK]    feature_list.json válido (42 features)
[OK]    Specs presentes para features sdd con estado no-pending
[OK]    Type check OK (tsc sin errores)
[OK]    OK: pnpm lint:oxlint:check
[OK]    OK: pnpm format:check
 Test Files  138 passed (138)
      Tests  2202 passed | 1 expected fail (2203)
[OK]    Todos los tests pasan
[OK]    Cabeceras Archivos: de 29 tasks.md: ninguna declara dos rutas que solo se distingan en mayúsculas y minúsculas
[OK]    OK: pnpm type-check (vue-tsc --build, incluye los .vue)
[OK]    E2E smoke verde (chromium)
[OK]    Entorno listo. Puedes empezar a trabajar.
```

La primera pasada salió con exit 1: 2 tests de `src/assets/__tests__/tailwind-sources.spec.ts`
en rojo por la palabra `'container'` (decisión 6).

## Último ./init.sh --checks 42

`./init.sh --checks 42` → exit 0:

```
── Checks de la feature ───────────────────────────────
[OK]        exit 0   (×15, checks 1-15)
[INFO]  [16] … pnpm type-check && pnpm lint:oxlint:check && pnpm format:check && pnpm test:unit && pnpm build-only && ./init.sh
          [OK]    Entorno listo. Puedes empezar a trabajar.
[OK]        exit 0
[OK]        exit 0   (×3, checks 17-19)
[OK]    Checks: 19 de 19 en verde.
```

El check 16 incluye `pnpm build-only`, así que el build de producción también ha
compilado.

## Sugerencias fuera de scope (NO aplicadas)

- Si R15 tiene que ser la pantalla entera y no el ancho de la barra de arriba, la vía más
  corta es montar la ventana con `<Teleport to="body">` solo por debajo de 768 px; cambia
  `design.md §5` y §6 (el cierre al pulsar fuera tendría que mirar también la ventana,
  que ya no estaría dentro del contenedor del botón).

## Corrección tras la revisión (2026-11-09)

**Qué pedía el reviewer** (`progress/reviews/last-imports-popover.md`, cambio 1): R7 no
tenía test para la parte «las cuentas de cada banco, en el orden en que llegan», porque
en los datos inventados cada banco tiene una sola cuenta.

**Qué he cambiado:** solo `src/features/import/__tests__/lastImports.spec.ts`, dentro
del test `groups the lines by bank, accounts first and then products`. He añadido un
caso con tres cuentas del mismo banco que llegan en este orden: ids 21, 5, 14, con alias
`Cuenta hogar`, `Ahorro viaje`, `Nómina`. Ese orden no es el alfabético por alias (ni
ascendente ni descendente), ni el de los ids, ni el inverso del de llegada. El test
espera `['account-21', 'account-5', 'account-14']`. No he tocado el código ni los datos
inventados compartidos.

**Comprobación de que el test detecta el fallo:** cambié a mano el bucle de cuentas de
`src/features/import/lastImports.ts` (`for (const account of data.accounts)`) y lancé
`pnpm exec vitest run src/features/import/__tests__/lastImports.spec.ts -t "groups the lines by bank"`:

| Bucle de cuentas | Resultado |
|---|---|
| `data.accounts` (el código actual) | `Tests 1 passed \| 4 skipped (5)` |
| `[...data.accounts].reverse()` | `Tests 1 failed \| 4 skipped (5)` |
| `[...data.accounts].sort((a, b) => b.alias.localeCompare(a.alias))` | `Tests 1 failed \| 4 skipped (5)` |
| `[...data.accounts].sort((a, b) => a.alias.localeCompare(b.alias))` | `Tests 1 failed \| 4 skipped (5)` |
| `[...data.accounts].sort((a, b) => a.accountId - b.accountId)` | `Tests 1 failed \| 4 skipped (5)` |

Después restauré el archivo desde una copia (`git diff --no-index --quiet` sin
diferencias) y lo volví a lanzar: `Tests 1 passed | 4 skipped (5)`.

Trazabilidad de R7 actualizada: el test
`groups the lines by bank, accounts first and then products` cubre ahora también el
orden de llegada de varias cuentas del mismo banco.

### ./init.sh (tras la corrección)

`./init.sh` → exit 0:

```
[OK]    feature_list.json válido (42 features)
[OK]    Specs presentes para features sdd con estado no-pending
[OK]    Type check OK (tsc sin errores)
[OK]    OK: pnpm lint:oxlint:check
[OK]    OK: pnpm format:check
 Test Files  138 passed (138)
      Tests  2202 passed | 1 expected fail (2203)
[OK]    Todos los tests pasan
[OK]    Cabeceras Archivos: de 29 tasks.md: ninguna declara dos rutas que solo se distingan en mayúsculas y minúsculas
[OK]    OK: pnpm type-check (vue-tsc --build, incluye los .vue)
[OK]    E2E smoke verde (chromium)
[OK]    Entorno listo. Puedes empezar a trabajar.
```

(El número de tests no cambia: el caso nuevo va dentro de un test que ya existía.)

### ./init.sh --checks 42 (tras la corrección)

`./init.sh --checks 42` → exit 0, `[OK]    Checks: 19 de 19 en verde.`
