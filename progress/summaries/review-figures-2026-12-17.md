# Resumen — arreglos `review-figures-2026-12-17` (cabos 65 y 67)

Fecha: 2026-12-17 · Revisado: `APPROVED` en la ronda 1 (`progress/reviews/review-figures-2026-12-17.md`).
Origen: `docs/roadmap.md`, cabos 65 y 67. No es una feature de `feature_list.json`: no tiene
`intent` ni checks.

## Qué hace ahora la app que antes no

En `Review`, mientras carga otro filtro, los cuatro datos de arriba (movimientos, `In`, `Out` y
`Net`) no se ven. Antes seguían los del filtro anterior. Al pasar de página con el mismo filtro
siguen a la vista, porque cuentan todas las páginas.

El cabo 67 no cambia la app: añade los dos tests que faltaban.

## Por dónde se toca (puntos de entrada)

| Cómo se usa | Código |
| --- | --- |
| Si las cifras de `Review` se pueden enseñar | [store.ts:123](../../src/features/review/store.ts#L123) |
| Dónde se pintan | [ReviewView.vue:7](../../src/features/review/views/ReviewView.vue#L7) |

## Dónde está el código

| Qué hace | Dónde |
| --- | --- |
| Anota con qué filtro se leyó lo que hay y lo compara con el actual | [store.ts](../../src/features/review/store.ts) → `resultFilters`, `filtersNow`, `hasOwnFigures`, `adoptPage` |
| Quita las cifras mientras no son las suyas | [ReviewView.vue](../../src/features/review/views/ReviewView.vue) → `ReviewTotals` |
| Tests de las cifras (seis) y del `Clear filters` de la tarjeta de error en `Review` | [ReviewView.spec.ts](../../src/features/review/__tests__/ReviewView.spec.ts) → `the figures while another reading is on its way`, `the Clear filters of a failed list…` |
| Test del `Clear filters` de la tarjeta de error en `Movements` | [StatementView.spec.ts](../../src/features/statement/__tests__/StatementView.spec.ts) → `the Clear filters of a failed list…` |

Documentos: [guia-de-uso.md](../../docs/guia-de-uso.md) (`Review`, paso 7) y
[architecture.md](../../docs/architecture.md) (store de `review`).

## Cumplimiento de lo pedido

- ✅ Cabo 65: tres de sus tests fallan con el código anterior y pasan con el nuevo.
- ✅ Cabo 67: si el botón dejara de olvidar la búsqueda pendiente, fallaría un test en cada pantalla.

## Cómo fue la revisión

Rondas: 1. Riesgo: normal. Importantes: 0. Menores sin arreglar: 0. Preexistentes para el roadmap: 0.

## Qué NO comprueban las pruebas

- **Cómo queda a la vista:** al quitarse las cifras, lo de debajo sube y luego baja. Los tests ven
  que no están, no si el salto molesta. Para comprobarlo: cambiar `Type` varias veces en `Review`.
- **El backend real:** las respuestas son simuladas. Para comprobarlo: lo mismo, con la app en marcha.
- **Firefox y WebKit:** solo se ha pasado Chromium.

## Cómo se deshace

Revirtiendo el commit del arreglo. No deja nada fuera del repositorio.

## Decisiones que se tomaron por ti

- (delegado) Las cifras se quitan enteras mientras carga otro filtro, igual que en `Movements`.
- (delegado) Al pasar de página con el mismo filtro no se quitan.

## Qué NO se tocó / quedó fuera

- Mientras carga, el desplegable `Account` ofrece las cuentas de la página anterior.
- El cabo 66 (búsqueda de más de 100 letras en `Movements`) sigue abierto.
