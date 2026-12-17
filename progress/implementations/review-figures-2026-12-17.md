# review-figures-2026-12-17 — implementación

Cabos 65 y 67 de `docs/roadmap.md`. Sin feature en `feature_list.json`. Las dos filas del
roadmap siguen abiertas: no las he cerrado.

## Punto por punto

Los tests se escribieron antes del arreglo y se lanzaron con
`npx vitest run src/features/review/__tests__/ReviewView.spec.ts src/features/statement/__tests__/StatementView.spec.ts`:
`5 failed | 169 passed (174)`. Esa pasada llevaba el código de `Review` sin arreglar (cabo 65)
y los dos `Clear filters` de la tarjeta de error cambiados a propósito (cabo 67).

| Cabo | Test | Rojo visto | Archivos |
|---|---|---|---|
| 65 | `ReviewView.spec.ts` → `shows none while another filter loads, and then its own`; `back on the filter they belong to, they are shown before it answers`; `a quiet reload that takes over from the load of a new filter brings its own` | Los tres: `expected true to be false`, las cifras seguían en pantalla | `src/features/review/store.ts`, `src/features/review/views/ReviewView.vue` |
| 67, `Review` | `ReviewView.spec.ts` → `the Clear filters of a failed list forgets the search still waiting to be sent` | Con `onFilters({ ...EMPTY_FILTERS })`: `expected { q: 'luz' } to deeply equal {}` | Solo el test |
| 67, `Movements` | `StatementView.spec.ts` → el mismo nombre | Con `onFilters({ ...EMPTY_FILTERS })`: `expected { month: '2026-03', q: 'luz' } to deeply equal { month: '2026-03' }` | Solo el test |

El código cambiado a propósito para el cabo 67 está repuesto: `StatementView.vue` no tiene
diferencias con `HEAD`, y `ReviewView.vue` solo las del cabo 65.

Otros tres tests del cabo 65 ya salían en verde antes del arreglo. Están para que no se rompa
lo que iba bien: `shows none when the new filter fails to load`, `another page of the same
filter keeps them: they cover every page` y `a reload of the same filter keeps them in sight`.

## Decisiones tomadas

- El store guarda con qué filtros se leyó lo que tiene. `hasOwnFigures`, con el mismo nombre
  que en `Movements`, dice si son los que se están mirando; si no, la cabecera no enseña las
  cuatro cifras.
- La página no cuenta en la comparación. Según `api-contract.md`, el total y las sumas son de
  todas las coincidencias del filtro, así que al cambiar solo de página siguen a la vista.

## El resto de la pantalla (leído en el código; nada más que cambiar)

- **Recuento sin categoría, número del menú y `Close everything pending…`:** son de toda la
  cola, no del filtro.
- **Barra de acciones en bloque, `Undo` y avisos de la acción:** cada carga nueva los vacía.
- **Lista, paginador y texto de lista vacía:** no se pintan mientras carga.
- **Desplegable `Account`:** mientras carga ofrece las cuentas de la página anterior. No es una
  cifra y vaciarlo quitaría el nombre de la cuenta elegida durante la carga. Se queda igual.

## Documentos actualizados

`git grep` de `ReviewTotals`, `review-totals`, `totals-matches` y `las cifras del filtro
anterior` fuera de `progress/` y `specs/`.

- `docs/guia-de-uso.md`: nota «Desde el 2026-12-17» en el paso 7 de `Review`.
- `docs/architecture.md`: `hasOwnFigures` en la descripción del store de `review`.

## Prueba real

No hecha: no se ha visto contra el backend real. Todo se ha probado con respuestas simuladas y
datos inventados, y no he lanzado a mano ninguna petición a `localhost:3000`.

## Último ./init.sh

Completo, después del último cambio de código. Exit 0:

```
[OK]    feature_list.json válido (47 features)
[OK]    Specs presentes para features sdd con estado no-pending
[OK]    Type check OK (vue-tsc sin errores)
[OK]    OK: pnpm lint:oxlint:check
[OK]    OK: pnpm format:check
 Test Files  148 passed (148)
      Tests  2439 passed | 1 expected fail (2440)
[OK]    Todos los tests pasan
[OK]    Cabeceras Archivos: de 32 tasks.md: ninguna declara dos rutas que solo se distingan en mayúsculas y minúsculas
[OK]    E2E smoke verde (chromium)
[OK]    Entorno listo. Puedes empezar a trabajar.
```

`pnpm build` no se ha lanzado.

## Sugerencias fuera de scope (NO aplicadas)

Ninguna.
