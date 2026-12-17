# Resumen — arreglos `minor-fixes-2026-12-17` (cabos 60 y 64)

Fecha: 2026-12-17 · Revisado: `APPROVED` en la ronda 1 (`progress/reviews/minor-fixes-2026-12-17.md`).
Origen: `docs/roadmap.md`, cabos 60 y 64. No es una feature de `feature_list.json`: no tiene
`intent` ni checks.

## Qué hace ahora la app que antes no

- **Número de `Review` en el menú:** ya no sube con cada `Undo` de una categoría.
- **`Close everything pending…`:** si falla, la ventana dice por qué. Antes salía detrás.
- **`Movements`, mientras carga** otro mes, otro filtro, `Hide what does not count` o
  `Search all months`: la tarjeta de cifras no se ve. Antes enseñaba las anteriores con el nombre nuevo.
- **`Clear filters`**, en `Movements` y `Review`: borra también lo que acabas de escribir en `Search`.
- **`Search all months`:** marcada, siempre se puede quitar, también con más de 100 letras.
- **Importar con otra importación en marcha:** dice `Another import is already running` y
  `Wait for it to finish, then try again.`
- **Dos motivos más de archivo rechazado** explicados: producto repetido en la misma importación, y
  producto que ya existe con otro nombre.
- **`Expenses by category`:** no baja del año 2000, que es lo que admite el backend.
- **`Overview`:** el número de movimientos sin categoría cuenta solo los que suman en el importe.

## Por dónde se toca (puntos de entrada)

| Cómo se usa | Código |
| --- | --- |
| Gasto sin categoría de `Overview` | [service.ts:26](../../src/features/overview/service.ts#L26) |
| Periodo que pide la dirección en `Expenses by category` | [reading.ts:88](../../src/features/expenses-by-category/reading.ts#L88) |
| Si las cifras de `Movements` se pueden enseñar | [store.ts:165](../../src/features/statement/store.ts#L165) |
| Abrir `Close everything pending…` | [ReviewView.vue:350](../../src/features/review/views/ReviewView.vue#L350) |
| Reconocer que hay otra importación en marcha | [service.ts:347](../../src/features/import/service.ts#L347) |

## Dónde está el código

### `Movements`

| Qué hace | Dónde |
| --- | --- |
| Anota a qué pregunta responde lo leído | [store.ts](../../src/features/statement/store.ts) → `resultAsked`, `askedNow`, `hasOwnFigures`, `adoptResult` |
| Quita la tarjeta de cifras mientras no son las suyas; `Clear filters` de la lista vacía y del error | [StatementView.vue](../../src/features/statement/views/StatementView.vue) → `MonthTotals`, `onClearFilters` |
| Olvida la búsqueda pendiente; casilla que siempre se puede quitar | [StatementFilterBar.vue](../../src/features/statement/components/StatementFilterBar.vue) → `forgetSearch`, `onClear`, `onAllMonths` |
| Tope opcional hacia atrás, en `Previous` y `Jump to month` | [MonthNav.vue](../../src/features/statement/components/MonthNav.vue) → `firstMonth`, `onJump` |

### `Review`

| Qué hace | Dónde |
| --- | --- |
| El número del menú solo se mueve si cambia el estado | [store.ts](../../src/features/review/store.ts) → `applyUpdated` |
| El error, dentro de la ventana | [ConfirmAllDialog.vue](../../src/features/review/components/ConfirmAllDialog.vue) → `message` |
| No lo repite detrás; abre limpia; `Clear filters` de fuera de la barra | [ReviewView.vue](../../src/features/review/views/ReviewView.vue) → `pageError`, `openConfirmAll`, `onClearFilters` |
| Olvida la búsqueda pendiente | [ReviewFilterBar.vue](../../src/features/review/components/ReviewFilterBar.vue) → `forgetSearch`, `onClear` |

### `Import`

| Qué hace | Dónde |
| --- | --- |
| Reconoce el 409 y lo guarda como motivo propio | [service.ts](../../src/features/import/service.ts) → `isImportRunning`; [store.ts](../../src/features/import/store.ts) → `start`; [types.ts](../../src/features/import/types.ts) → `FailureKind` |
| Título y detalle de cada fallo | [summary.ts](../../src/features/import/summary.ts) → `failureTitle`, `failureDetail`; [ImportDialog.vue](../../src/features/import/components/ImportDialog.vue) |
| Los dos motivos nuevos | [fileMessages.ts](../../src/features/import/fileMessages.ts) → `MESSAGES` |

### `Expenses by category` y `Overview`

| Qué hace | Dónde |
| --- | --- |
| Tope en el año 2000 | [reading.ts](../../src/features/expenses-by-category/reading.ts) → `FIRST_YEAR`, `FIRST_MONTH`, `periodFromRouteQuery`; [PeriodPicker.vue](../../src/features/expenses-by-category/components/PeriodPicker.vue) |
| Lee todas las páginas y cuenta solo lo que suma | [service.ts](../../src/features/overview/service.ts) → `getUncategorizedSpending` |

### Tests

| Qué cubre | Dónde |
| --- | --- |
| Cifras mientras carga, `Clear filters`, casilla, `Reloading the list` | [StatementView.spec.ts](../../src/features/statement/__tests__/StatementView.spec.ts), [StatementFilterBar.spec.ts](../../src/features/statement/__tests__/StatementFilterBar.spec.ts) |
| Número del menú, error en la ventana, `Clear filters` | [store.spec.ts](../../src/features/review/__tests__/store.spec.ts), [ReviewView.spec.ts](../../src/features/review/__tests__/ReviewView.spec.ts), [ReviewFilterBar.spec.ts](../../src/features/review/__tests__/ReviewFilterBar.spec.ts) |
| 409 y motivos de archivo | [store.spec.ts](../../src/features/import/__tests__/store.spec.ts), [ImportDialog.spec.ts](../../src/features/import/__tests__/ImportDialog.spec.ts), [fileMessages.spec.ts](../../src/features/import/__tests__/fileMessages.spec.ts), [fixtures.ts](../../src/features/import/__tests__/fixtures.ts) |
| Año 2000 | [reading.spec.ts](../../src/features/expenses-by-category/__tests__/reading.spec.ts), [ExpensesByCategoryView.spec.ts](../../src/features/expenses-by-category/__tests__/ExpensesByCategoryView.spec.ts) |
| Recuento de `Overview` | [service.spec.ts](../../src/features/overview/__tests__/service.spec.ts), [fixtures.ts](../../src/features/overview/__tests__/fixtures.ts), [overview.spec.ts](../../e2e/overview.spec.ts) (solo su respuesta simulada) |

Documentos: [guia-de-uso.md](../../docs/guia-de-uso.md) (notas «Desde el 2026-12-17») y
[architecture.md](../../docs/architecture.md) (lecturas de `overview`).

## Cumplimiento de lo pedido

Los once puntos están hechos, cada uno con su test. Diez fallaban con el código anterior y pasan
con el nuevo; el undécimo era solo un test que faltaba (`Reloading the list`). La tabla punto por
punto está en `progress/implementations/minor-fixes-2026-12-17.md`.

## Cómo fue la revisión

Rondas: 1. Riesgo: normal. Importantes: 0.
Menores sin arreglar: 1. Preexistentes para el roadmap: 2.

## Qué NO comprueban las pruebas

- **El `Clear filters` de la tarjeta de error:** si volviera a dejar la búsqueda pendiente, nada se
  pondría en rojo. Para comprobarlo: un test como el de la lista vacía, en las dos vistas.
- **El 409 y los dos motivos de archivo con el backend real:** las respuestas son simuladas, según el
  contrato. Para comprobarlo: en tu próxima importación, pulsar `Import` en otra pestaña mientras
  la primera sigue en marcha.
- **La frase de `Overview` con un caso real:** hoy no tienes ningún gasto sin categoría. La regla sí
  cuadra con los importes del backend en tus 36 meses de gastos. Para verla: quitar la categoría a un
  gasto y mirar `Overview`.
- **Si el salto de la tarjeta de cifras al cambiar de mes molesta a la vista:** los tests ven que no
  está, no cómo queda. Para comprobarlo: pulsar `Previous` varias veces en `Movements`.
- **Firefox y WebKit:** solo se ha pasado Chromium.

## Cómo se deshace

Revirtiendo el commit del arreglo. No deja nada fuera del repositorio: ni datos, ni migraciones, ni
configuración.

## Decisiones que se tomaron por ti

- (delegado) La tarjeta de cifras se quita entera mientras carga otra cosa; al recargar el mismo mes
  y filtro se queda.
- (delegado) Si cierras la ventana de `Close everything pending…` tras un fallo, el motivo queda en
  la página; al volver a abrirla sale limpia.
- (delegado) Al quitar `Search all months` con un texto demasiado largo, vuelves al mes con la última
  búsqueda hecha.
- (delegado) Una dirección anterior al 2000 en `Expenses by category` abre el mes en curso.
- (delegado) Los textos en inglés del 409 y de los dos motivos de archivo.

## Qué NO se tocó / quedó fuera

- `Review` sigue enseñando las cifras del filtro anterior mientras carga el nuevo.
- En `Movements`, con más de 100 letras en `Search`, tocar otro filtro pierde la búsqueda.
- `Movements` y `Overview` siguen sin tope hacia atrás.
