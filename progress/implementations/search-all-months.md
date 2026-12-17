# search-all-months — implementación

Feature 47. Incluye los cabos 48 y 61 de `docs/roadmap.md`.

## Archivos modificados / creados

- `src/features/statement/filters.ts`: campo `allMonths` en los filtros, `searchesAllMonths`, `all=true` en la URL, petición sin `from`/`to` y frases con `in all months`.
- `src/features/statement/store.ts`: cabos 48 y 61, y la frase de una escritura que falla.
- `src/features/statement/months.ts`, `actions.ts`: frases de carga y de error sin mes.
- `src/features/statement/components/StatementFilterBar.vue` (casilla), `StatementList.vue` y `StatementRow.vue` (frases), `views/StatementView.vue`.
- `src/shared/ownership.ts`, `src/shared/purchases.ts`: `OWN_MONEY_HINT` y `PURCHASE_HINT` pasan a `ownMoneyHint(figures)` y `purchaseHint(figures)`; solo los usa `StatementRow`.
- Tests: `filters`, `store`, `StatementFilterBar`, `StatementView`, `fixtures.ts`; `src/features/import/__tests__/store.spec.ts` (ronda 1); nuevo `e2e/search-all-months.spec.ts`.
- `docs/guia-de-uso.md`, `docs/architecture.md`, `progress/current.md`.

## Decisiones tomadas

- `allMonths` es un campo de los filtros, no un dato aparte: `Clear filters` lo quita, y la importación, las reglas y `Load more` lo llevan sin cambiar su código.
- Todo pasa por `searchesAllMonths` (casilla puesta **y** `q` válido). Con cualquier otra combinación, la petición lleva su mes.
- La dirección se reemplaza al marcar la casilla, igual que con los demás filtros.
- **Cabo 61:** tras una escritura que sale bien se vuelven a pedir todas las páginas cargadas. Primero la 1: el backend rechaza con un 400 una página mayor que la última (`api-contract.md:1663`). También se perdía una línea en el `Load more` siguiente a una escritura que quita una; arreglado con lo mismo.
- **Cabo 48:** al empezar cualquier lectura se suelta el botón `Load more`. Si estaba esperando, su respuesta se descarta y hay que pulsarlo otra vez. Pulsado mientras se relee tras escribir, espera y luego pide su página.
- La recarga tras una escritura que **falla** sigue dejando solo la página 1 (cabo 47).

## Tests existentes cambiados

- `never shows a row twice after a write and another Load more` (cabo 37a): tras escribir se esperan las páginas 1 y 2, no solo la 1. Lo demás que comprueba sigue igual.
- `StatementFilterBar`: un `input` más. `EMPTY_FILTERS`: un campo más.

## Textos de interfaz nuevos (solo con la casilla puesta, salvo la propia casilla)

- `Search all months`
- `Your whole history, exactly as the bank reported it.`
- `Searching in all months…`
- `N movements match these filters in all months · …`
- `No movements match these filters in all months.`
- `Nothing left to show in all months: what these filters match is hidden.`
- `Nothing to show in all months while "Hide what does not count" is ticked.`
- `Something went wrong searching in all months.`
- `Not counted in these figures`, y `Paired transfer:` / `Money between your accounts:` / `MyInvestor purchase:` seguidos de `not counted in these figures`
- `Reloading the list` en lugar de `Reloading the month` en los errores al escribir

## Documentos actualizados

`git grep -n "Load more\|month by month\|mes a mes\|cuatro filtros\|four filters"` y `git grep -n "OWN_MONEY_HINT\|PURCHASE_HINT\|this month's figures"`: corregidas en la guía la tabla de pantallas, la tabla de errores, cuándo sale `Load more`, qué borra el `Undo` y lo que la casilla no resta; pasos nuevos tras el 9. En arquitectura, el árbol de `statement/` y dos párrafos.

Las filas 48 y 61 de `docs/roadmap.md` siguen abiertas: se cierran tras la revisión.

## Cabos 48 y 61: los tests en rojo antes del arreglo

`npx vitest run src/features/statement/__tests__/store.spec.ts`, con `store.ts` sin tocar:

```
× keeps every loaded row after an undo with several pages           (falta la 1200 de 250)
× keeps them too when the last page had a single row                (falta la 1200 de 201)
× the next Load more skips no row after a write that took one off   (falta la 1400 de 449)
× load more answers again after a crossed request: another filter            expected true to be false
× load more answers again after a crossed request: a write that goes well    expected true to be false
× load more answers again after a crossed request: a write that fails        expected true to be false
Tests  6 failed | 112 passed (118)
```

Después: `Tests 123 passed (123)`. El test de `Load more` pulsado durante la relectura falla si se quita la espera (comprobado quitándola).

## Prueba real

No hecha: no he lanzado la pantalla contra el backend real. Todo está probado con datos inventados, también en Chromium. Firefox y WebKit, sin probar.

## Último ./init.sh

Tras la ronda 1, exit 0: `Tests 2409 passed | 1 expected fail (2410)`, tipos, lint y formato OK, `E2E smoke verde (chromium)`. El build de Vite, en una carpeta fuera del repositorio (`npx vite build --outDir …`), termina bien; es de antes de la ronda 1, que solo añade un test.

## Último ./init.sh --checks

Tras la ronda 1, `./init.sh --checks 47`, exit 0: `Checks: 12 de 12 en verde`.

## Sugerencias fuera de scope (NO aplicadas)

- Mientras carga un filtro nuevo, las cifras de la lista anterior siguen a la vista un instante. Ya pasaba al cambiar de mes o de filtro; también pasa al marcar la casilla.
- `Clear filters` pulsado antes de 350 ms desde la última tecla: por lo leído en el código, la búsqueda que esperaba vuelve a salir, en el mes. Ya estaba así; no lo he reproducido.

## Respuesta a la revisión (ronda 1)

1. arreglado — test nuevo en `src/features/import/__tests__/store.spec.ts`: `keeps the search of all months on Movements after an import (feature 47)`. Monta `Movements` con la búsqueda en todos los meses, importa y comprueba que la lista se vuelve a pedir con `q=gimnasio&page=1&pageSize=200`, que la casilla sigue puesta y que no salen los botones de mes. El código de la aplicación no cambia.

   En rojo, con `statementStore.filters` cambiado por filtros vacíos en `src/features/import/store.ts`:

   ```
   × keeps the search of all months on Movements after an import (feature 47)
   -   "q=gimnasio&page=1&pageSize=200",
   +   "from=2026-03-01&to=2026-03-31&page=1&pageSize=200",
   Tests  1 failed | 42 passed (43)
   ```

   Restaurado el archivo (`git diff` sin cambios en él), pasa dentro de la suite completa.
