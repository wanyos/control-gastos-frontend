# Resumen — feature 47 `search-all-months`

Fecha de cierre: 2026-12-17
Intención original: `feature_list.json` → feature `search-all-months`, bloque `intent`
Spec: no tiene (`sdd: false`). Borrador aprobado: [search-all-months-borrador.md](../explorations/search-all-months-borrador.md)

## Qué hace ahora la app que antes no

En `Movements`, debajo del buscador, hay una casilla `Search all months`. Con un texto de 2 letras o más se puede marcar, y salen los movimientos de cualquier mes que lo contienen, con las sumas de todos ellos. Sin marcarla, la búsqueda sigue siendo la del mes.

Además, con más de 200 movimientos en la lista:

- un `Undo` ya no quita de la pantalla otro movimiento (cabo 61);
- `Load more` ya no se queda parado si cambias de filtro o escribes mientras espera (cabo 48).

## Por dónde se toca (puntos de entrada)

| Cómo se usa | Código |
| --- | --- |
| La casilla | [StatementFilterBar.vue:19](../../src/features/statement/components/StatementFilterBar.vue#L19) |
| Decide si se busca en todos los meses | [filters.ts:59](../../src/features/statement/filters.ts#L59) |
| La petición, con mes o sin él | [filters.ts:80](../../src/features/statement/filters.ts#L80) |
| Lee la dirección (`all=true`) | [filters.ts:152](../../src/features/statement/filters.ts#L152) |
| Releer la lista tras escribir | [store.ts:470](../../src/features/statement/store.ts#L470) |
| `Load more` | [store.ts:356](../../src/features/statement/store.ts#L356) |

## Dónde está el código

### Buscar en todos los meses

| Qué hace | Dónde |
| --- | --- |
| El dato de la casilla, la petición y la dirección | [filters.ts](../../src/features/statement/filters.ts) → `StatementFilters.allMonths`, `searchesAllMonths`, `monthQuery`, `toRouteQuery`, `fromRouteQuery` |
| La casilla; un texto corto la quita | [StatementFilterBar.vue](../../src/features/statement/components/StatementFilterBar.vue) → `onAllMonths`, `emitChange` |
| Esconde los botones de mes y pasa `null` en vez del mes | [StatementView.vue](../../src/features/statement/views/StatementView.vue) → `allMonths`, `shownMonth` |

### Frases que ya no nombran un mes

| Qué hace | Dónde |
| --- | --- |
| Recuento y listas vacías | [filters.ts](../../src/features/statement/filters.ts) → `ShownMonth`, `placeName`, `filterScopeLine`, `noMatchesLine`, `nothingLeftLine`, `nothingShownLine` |
| Carga y error de la lista | [months.ts](../../src/features/statement/months.ts) → `loadingMonthLine`, `statementErrorMessage` |
| Error al escribir | [actions.ts](../../src/features/statement/actions.ts) → `writeErrorMessage` |
| Lista vacía en pantalla | [StatementList.vue](../../src/features/statement/components/StatementList.vue) → `emptyLine` |
| Aviso al pasar el ratón por una línea que no cuenta | [StatementRow.vue](../../src/features/statement/components/StatementRow.vue) → `figures`, `excludedHint`, `transferHint` |
| Lo mismo, dinero entre tus cuentas y compras | [ownership.ts](../../src/shared/ownership.ts) → `ownMoneyHint`; [purchases.ts](../../src/shared/purchases.ts) → `purchaseHint` |

### Varias páginas cargadas (cabos 48 y 61)

| Qué hace | Dónde |
| --- | --- |
| Suelta `Load more` al empezar otra lectura | [store.ts](../../src/features/statement/store.ts) → `startRead` |
| Vuelve a pedir todas las páginas cargadas | [store.ts](../../src/features/statement/store.ts) → `refreshQuietly`, `readPagesAgain`, `quietRead` |
| `Load more` espera a que acabe esa relectura | [store.ts](../../src/features/statement/store.ts) → `loadMore` |

### Tests

| Qué cubre | Dónde |
| --- | --- |
| La pantalla entera | [StatementView.spec.ts](../../src/features/statement/__tests__/StatementView.spec.ts) → `searching in all months (feature 47)` |
| Filtros, `Load more`, orden de respuestas, cabos 48 y 61 | [store.spec.ts](../../src/features/statement/__tests__/store.spec.ts) → `searching in all months`, `(cabo 61)`, `(cabo 48)` |
| Petición, dirección y frases | [filters.spec.ts](../../src/features/statement/__tests__/filters.spec.ts) → `searching in all months (feature 47)` |
| La casilla | [StatementFilterBar.spec.ts](../../src/features/statement/__tests__/StatementFilterBar.spec.ts) → `the all-months checkbox (feature 47)` |
| Importar sin perder la búsqueda | [import/store.spec.ts](../../src/features/import/__tests__/store.spec.ts) → `keeps the search of all months on Movements after an import` |
| En el navegador | [search-all-months.spec.ts](../../e2e/search-all-months.spec.ts) |
| Backend inventado con estado, para los tests | [fixtures.ts](../../src/features/statement/__tests__/fixtures.ts) → `fakeHistory`, `manyMatches` |

### Documentos

[guia-de-uso.md](../../docs/guia-de-uso.md) (pasos tras el 9 de `Movements`) y [architecture.md](../../docs/architecture.md) (`statement/`).

## Cumplimiento de la intención

Los checks son los de `./init.sh --checks 47` de la ronda 2: 12 de 12 en verde.

| Lo que pediste | Se cumple | Test | Check |
| --- | --- | --- | --- |
| Salen los de cualquier mes, del más reciente al más antiguo, con su año | Sí | `lists the matches of every month with their year` | ✅ |
| Solo con 2 letras o más; al borrar el texto vuelve el mes | Sí | `needs a search text and goes back to the month without it` | ✅ |
| Cifras de todos los encontrados, y `in all months` | Sí | `shows the figures of every match and names no month` | ✅ |
| Cuenta, categoría, `Uncategorized` y `Hide what does not count` | Sí | `keeps the other filters when searching all months` | ✅ |
| Sin flechas ni selector de mes; al desmarcar vuelven | Sí | `hides the month navigation and brings the month back` | ✅ |
| Cambiar la categoría, `Undo`, marcar como que no cuenta | Sí | `writes and undoes on a line of another month` | ✅ |
| `Load more` trae los siguientes | Sí | `loads more matches of all months` | ✅ |
| La búsqueda queda en la dirección | Sí | `restores the search of all months from the address` | ✅ |
| `Clear filters` desmarca la casilla | Sí | `clears the all months box with the filters` | ✅ |
| (añadido) Cabo 61 | Sí | `keeps every loaded row after an undo with several pages` | ✅ |
| (añadido) Cabo 48 | Sí | `load more answers again after a crossed request` | ✅ |
| (añadido) En el navegador | Sí | `e2e/search-all-months.spec.ts` | ✅ |

## Cómo fue la revisión

Rondas: 2. Riesgo: normal.
Importantes: 1 → 1 arreglado (faltaba el test de importar; el código ya funcionaba), 0 refutados, 0 aceptados como `falso`, `intencionado` o `no importa`.
Menores sin arreglar: 3. Preexistentes para el roadmap: 1 (lo apunta el leader).

Los Menores:

1. Al marcar la casilla, hasta que llega la respuesta, se ven las cifras del mes con el texto `in all months`.
2. Con más de 100 letras escritas sobre una búsqueda en todos los meses, la casilla no se puede quitar hasta acortar el texto.
3. Ningún test comprueba el texto `Reloading the list` cuando falla `Exclude from totals`.

El Preexistente: si pulsas `Clear filters` justo después de escribir (menos de 350 ms), la búsqueda que esperaba sale después.

## Qué NO comprueban las pruebas

- **Tus datos reales.** Todo usa movimientos inventados y un backend simulado. Para comprobarlo: busca «Trade Republic» en `Movements` y marca la casilla; deben salir los de febrero y marzo de 2025.
- **Que las cifras de todos los meses sean correctas.** Las calcula el backend; aquí solo se comprueba que se pintan tal como llegan.
- **Cuánto tarda.** No se ha medido una búsqueda con muchos resultados. Tras escribir se vuelven a pedir todas las páginas cargadas, 200 movimientos cada una.
- **Más de 200 resultados en un navegador.** `Load more` y `Undo` con varias páginas solo están probados en tests unitarios.
- **Firefox y WebKit.** La prueba de navegador solo se ha lanzado en Chromium. Para comprobarlo: `pnpm test:e2e e2e/search-all-months.spec.ts`.

## Cómo se deshace

Revirtiendo el commit. No deja nada fuera del repositorio: ni migraciones, ni datos escritos, ni configuración. Una dirección guardada con `all=true` abriría entonces la búsqueda en su mes.

## Decisiones que se tomaron por ti

- (delegado) Los textos en inglés, en la lista de [el informe](../implementations/search-all-months.md). Por ejemplo, `Searching in all months…` y `Not counted in these figures`.
- (añadido) Los cabos 48 y 61: buscando en todos los meses, pasar de 200 resultados deja de ser raro.
- Marcar la casilla no añade un paso al botón de atrás, igual que los demás filtros.
- Si borras el texto, al escribir otro la casilla sigue quitada.

## Qué NO se tocó / quedó fuera

- El backend y la búsqueda dentro de un mes.
- Ver todos los meses seguidos sin buscar nada.
- Tras una escritura que falla, la lista vuelve a la primera página, como antes.
