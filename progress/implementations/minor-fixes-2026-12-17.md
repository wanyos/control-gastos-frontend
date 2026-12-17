# minor-fixes-2026-12-17 — implementación

Cabos 60 y 64 de `docs/roadmap.md`: once puntos, todos en el frontend. Sin feature en
`feature_list.json`. Las filas del roadmap siguen abiertas: no las he cerrado.

Rutas relativas a `src/features/`. Los tests de los fallos se lanzaron **antes** de tocar el
código (`npx vitest run` sobre las cinco carpetas afectadas): `21 failed | 1326 passed (1347)`.
Después del arreglo, los mismos en verde.

## Punto por punto

| Punto | Test | Rojo visto | Archivos |
|---|---|---|---|
| Fallo 7: el número de `Review` sube con cada `Undo` | `review/__tests__/store.spec.ts` → `undoing a category does not move it: nothing came back to pending` | `expected 3 to be 2` | `review/store.ts` |
| Fallo 8: el error de `Close everything pending…`, detrás de la ventana | `review/__tests__/ReviewView.spec.ts` → `says inside the dialog why it failed, and not behind it while it is open` | `expected undefined to be 'Couldn't reach the server. Reloading…'` | `review/components/ConfirmAllDialog.vue`, `review/views/ReviewView.vue` |
| Fallo 9: cifras del mes anterior mientras carga | `statement/__tests__/StatementView.spec.ts` → `shows none while … loads, and then its own` (otro mes, otro filtro, `Hide what does not count`) y `back on the month they belong to…` | `expected true to be false`: la tarjeta seguía en pantalla | `statement/store.ts`, `statement/views/StatementView.vue` |
| Menor 1: lo mismo al marcar `Search all months` | El mismo test, caso `all months` | El mismo | Los mismos |
| Fallo 10: la búsqueda vuelve tras `Clear filters` | `Clear filters forgets the search still waiting to be sent` en `StatementFilterBar.spec.ts` y en `ReviewFilterBar.spec.ts`; `the Clear filters of an empty list…` en `StatementView.spec.ts` y en `ReviewView.spec.ts` | Dos `change` en vez de uno, el segundo con `q: "luz"`; en las vistas, la dirección con `q: "luz"` | Las dos barras de filtros y las dos vistas |
| Menor 2: la casilla marcada y apagada | `StatementFilterBar.spec.ts` → `ticked, it can be taken off with a text too long…`; `StatementView.spec.ts` → `goes back to the month when the box is taken off with a text too long` | `expected '' to be undefined` (apagada); la dirección seguía con `all: "true"` | `statement/components/StatementFilterBar.vue` |
| Menor 3: solo faltaba el test | `StatementView.spec.ts` → `says it reloads the list, not a month, when Exclude from totals fails` | Quitando el argumento en `applyExclusion`: `- Reloading the list` / `+ Reloading the month`, `1 failed \| 500 passed`. Repuesto | Ninguno de código |
| Contrato 4: 409 al importar | `import/__tests__/store.spec.ts` → `fails as busy only on a 409 CONFLICT…`; `ImportDialog.spec.ts` → `says another import is running instead of blaming the connection` | `kind: "server"` en vez de `"busy"`; título `Couldn't reach the server` | `import/types.ts`, `service.ts`, `store.ts`, `summary.ts`, `components/ImportDialog.vue` |
| Contrato 5: dos motivos sin explicar | `import/__tests__/fileMessages.spec.ts` → `DUPLICATE_PRODUCT_FILE` y `SAME_OPENING_PRODUCT` | `This file couldn't be imported.` en los dos | `import/fileMessages.ts` |
| Contrato 6: años anteriores al 2000 | `expenses-by-category/__tests__/reading.spec.ts` → `reads the period from the address…`; `ExpensesByCategoryView.spec.ts` → `goes no further back than the year 2000…` | `{mode:"year", year:"1999"}`; `Previous` encendido | `expenses-by-category/reading.ts`, `components/PeriodPicker.vue`, `statement/components/MonthNav.vue` |
| Contrato 7: recuento sin categoría de `Overview` | `overview/__tests__/service.spec.ts` → `counts only the uncategorized movements that add up in the amount, over every page` | Con el `service.ts` de `HEAD`: `count: 7` en vez de `2` | `overview/service.ts` |

Dos tests que ya salían en verde antes del arreglo, para que no se rompa lo que estaba bien:
`a confirmation takes one off and its undo puts it back` (fallo 7) y `a reload of the same
month and filters keeps them in sight` (fallo 9).

## Decisiones del leader (para que el humano las vea)

- **9 y Menor 1:** nunca se enseñan cifras ni recuento de una lectura con el nombre de otra.
  Las recargas del mismo mes y filtro siguen enseñando las suyas, sin parpadeo.
- **8:** el error se lee dentro de la ventana, como en la de reglas, y no se repite detrás
  mientras está abierta.
- **10:** en `Movements` y en `Review`; `Clear filters` cancela la búsqueda pendiente.
- **Menor 2:** la casilla marcada siempre se puede desmarcar, y nunca sale una petición sin
  mes ni texto.
- **Contrato 4:** `Another import is already running` / `Wait for it to finish, then try
  again.`, solo con el 409 y su código.
- **Contrato 5:** los dos códigos en inglés, con qué hacer; el primero avisa de corregir antes
  de reintentar.
- **Contrato 6:** tope en el año 2000, en la dirección y en `Previous`. El backend limita el
  mes y el año, así que el tope está en los dos.
- **Contrato 7:** se conserva la frase de la F25; el número cuenta solo lo que suma.

## Decisiones tomadas al implementar

- **7:** el número solo se mueve cuando la petición cambia el estado del movimiento.
- **8:** al cerrar la ventana con `Cancel`, el motivo queda escrito en la página; al volver a
  abrirla sale limpia. Abrirla borra también el error de una acción anterior.
- **9:** la tarjeta entera se quita, no solo los números. `Hide what does not count` cuenta
  como otro filtro porque cambia el recuento.
- **10:** vacía también el texto del buscador. Vale para todos los botones `Clear filters`:
  el de la barra, el de la lista vacía y el de la tarjeta de error.
- **Menor 2:** al desmarcar con un texto demasiado largo se vuelve al mes con la última
  búsqueda hecha, y lo escrito se queda en el buscador con su aviso.
- **Contrato 6:** `Jump to month` tampoco deja pasar un mes anterior a enero de 2000.
  `Movements` y `Overview` siguen sin tope.
- **Contrato 7:** el contrato no tiene un filtro que deje fuera todo lo que no cuenta, así que
  se leen todas las páginas, de 200 en 200, y se cuentan con `staysOutUnmarked`, que ya estaba
  en `statement/actions.ts`.

## Documentos actualizados

`git grep` de `transfer=none`, `excluded=none`, `pageSize=1`, `FailureKind`, `MonthNav`,
`ConfirmAllDialog`, `Close everything pending`, `Search all months` y `Nothing has been
imported` en `docs/`, `README.md` y `src/`.

- `docs/architecture.md`: las lecturas de `overview` ya no son todas de `pageSize=1`, y
  `overview` usa también `staysOutUnmarked` de `statement`.
- `docs/guia-de-uso.md`: ocho notas «Desde el 2026-12-17» en `Overview`, `Expenses by
  category`, `Movements`, `Review` e `Import`.

## Prueba real

No hecha: nada se ha visto contra el backend real ni con datos reales. Haría falta tenerlo
encendido y hacer solo lecturas. Todos los datos de los tests son inventados. El 409, el
fallo al cerrar lo pendiente y los dos códigos de archivo se han probado con respuestas
simuladas.

## Último ./init.sh

Exit 0:

```
[OK]  feature_list.json válido (47 features)
[OK]  Type check OK (vue-tsc sin errores)
[OK]  OK: pnpm lint:oxlint:check
[OK]  OK: pnpm format:check
 Test Files  148 passed (148)
      Tests  2431 passed | 1 expected fail (2432)
[OK]  Todos los tests pasan
[OK]  E2E smoke verde (chromium)
[OK]  Entorno listo. Puedes empezar a trabajar.
```

Build de Vite en una carpeta temporal: bien. `e2e/overview.spec.ts` cambia solo su respuesta
simulada, que ahora trae las filas sin categoría y no solo su total.

## Otros fallos vistos (NO arreglados)

Los dos comprobados con un test temporal, ya borrado.

1. **`Review` enseña las cifras del filtro anterior mientras carga el nuevo**
   (`review/views/ReviewView.vue`, `ReviewTotals`). Al elegir `Type: Income` con la respuesta
   retenida, sale `Loading the review queue…` y siguen `132 movements` y las cifras de antes.
   Es como el fallo 9, pero aquel era solo de `Movements`.
2. **En `Movements`, elegir una cuenta con un texto de más de 100 letras en el buscador pierde
   la búsqueda**: con `Search all months` puesta, vuelve al mes sin texto y vacía el buscador.
   La petición lleva su mes, así que no pide de más.
