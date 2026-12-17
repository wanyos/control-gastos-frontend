## Review — ronda 1 — 2026-12-17

**Veredicto:** CHANGES_REQUESTED
Foto: f0ee7184be2807648c203c8ec8a57d89f32f6dd8   Revisado: cambio entero

`./init.sh`: exit 0, `Tests 2408 passed | 1 expected fail (2409)`, E2E de Chromium en verde.
`./init.sh --checks 47`: 12 de 12 en verde. Build de Vite en una carpeta temporal: bien.

### Importantes (bloquean)
1. `src/features/import/store.ts:103-108` — parte de un criterio de `acceptance` sin test: «la
   recarga tras aplicar reglas **o importar** funciona sobre la lista de todos los meses». El
   código funciona hoy; falta el test que lo compruebe: con la búsqueda en todos los meses en
   pantalla, importar y ver que la lista se vuelve a pedir con `q` y sin `from` ni `to`, y que la
   casilla sigue puesta.
   Prueba: en una copia fuera del repositorio cambié `statementStore.filters` por filtros vacíos
   en esa llamada (importar quitaría la búsqueda) y lancé `npx vitest run` → `148 passed`,
   `2408 passed | 1 expected fail`: ningún test lo nota. `git grep -ln "useStatementStore" -- src e2e`
   → ningún archivo de test de `import`. El comportamiento real lo comprobé con un test mío:
   tras importar pide `q=gimnasio&page=1&pageSize=200`, 3 filas, casilla puesta.

### Menores (no bloquean)
1. `src/features/statement/views/StatementView.vue:292` — al marcar la casilla, mientras viaja la
   respuesta, la tarjeta enseña las cifras del mes con el texto nuevo. Con la respuesta retrasada
   sale `1 movement matches these filters in all months`, y al llegar, `3 movements…`. Al cambiar
   de mes ya pasaba lo mismo.
2. `src/features/statement/components/StatementFilterBar.vue:20` — con más de 100 letras escritas
   encima de una búsqueda en todos los meses, la casilla queda marcada y apagada: no se puede
   quitar hasta acortar el texto. La lista y la dirección siguen con la búsqueda anterior.
3. `src/features/statement/store.ts:703-707` — ningún test comprueba que el fallo de
   `Exclude from totals` diga `Reloading the list`. Quitando ese argumento, los tests de
   `statement` siguen en verde (488).

### Preexistentes (al roadmap)
1. `src/features/statement/components/StatementFilterBar.vue:59` — `Clear filters` pulsado antes de
   350 ms desde la última tecla no limpia: la búsqueda que esperaba sale después. Reproducido con
   la versión de `HEAD` (emite `q: 'norte'` tras limpiar). Con la casilla puesta, vuelve al mes pero
   con ese texto (`?month=2026-03&q=norte`). Nunca pide sin mes ni texto.

### Pasada de seguridad
Sin hallazgos.

### Comprobado sin hallazgos
- **Nunca sin mes ni texto.** 60 secuencias al azar de 25 gestos sobre la pantalla (escribir,
  borrar, casilla, cuenta, `Uncategorized`, `Hide what does not count`, `Clear filters`, mes
  anterior, atrás, `Try again`) con respuestas desordenadas, y direcciones escritas a mano: 1197
  peticiones, 128 en todos los meses, ninguna sin `from`/`to` y sin `q` válido. Al final, lista,
  casilla y selector de mes coinciden siempre con la dirección.
- **Varias páginas, `Undo` y `Load more`.** 150 secuencias al azar de 14 gestos con 199 a 620
  movimientos inventados: ninguna línea perdida ni repetida, ninguna carga parada. La misma
  prueba con el `store.ts` de `HEAD` falla.
- **Cabo 37a:** el cambio del test es legítimo. El cabo 61 obliga a releer todas las páginas
  cargadas; lo que protegía (sin filas repetidas, y la siguiente petición es la página 3) sigue igual.
- Página mayor que la última: el backend la rechaza, y el contrato sí lo dice
  (`api-contract.md:1663`), al revés de lo que pone el informe del implementer. El código lo respeta.
- Resto de acceptance ↔ tests, textos sin mes, sin la casilla todo igual, documentos,
  arquitectura, convenciones, datos inventados, CHECKPOINTS C1-C6. No toca rutas sensibles.
- Sin comprobar: la pantalla contra el backend real, y Firefox y WebKit.

### Comprobación del refuter (ronda 1)
1. confirmado — el criterio existe (`feature_list.json:2994`, «la recarga tras aplicar reglas o
   importar») y ningún test lo comprueba para importar. En una copia fuera del repositorio cambié
   `statementStore.filters` por filtros vacíos en `src/features/import/store.ts:106`:
   - `npx vitest run` → `2408 passed | 1 expected fail (2409)`: ningún test unitario lo nota.
   - `playwright test e2e/import-dialog.spec.ts e2e/search-all-months.spec.ts --project=chromium`
     sobre el build con el cambio → `5 passed`. Los demás e2e no los lancé: según `grep` en `e2e/`,
     solo `import-dialog.spec.ts` lanza `POST /api/import`.
   - El cambio sí rompe el comportamiento: con un test temporal en la copia, tras importar la lista
     pide `from=2026-03-01&to=2026-03-31&page=1&pageSize=200`; sin el cambio pide
     `q=gimnasio&page=1&pageSize=200` y la casilla sigue puesta. El código de hoy es correcto:
     falta solo el test.

## Review — ronda 2 — 2026-12-17

**Veredicto:** APPROVED
Foto: 61e55513952b2fd3ce656dd9fa614cfa8268cafb   Revisado: diff desde la ronda 1 (4 archivos, de ellos uno solo en `src/`) + el hallazgo abierto

Comprobado: acceptance ↔ tests, arquitectura, convenciones, verificación, CHECKPOINTS C1-C8.
`./init.sh`: exit 0, `Tests 2409 passed | 1 expected fail (2410)`. Checks: 12 de 12 en verde.
- Ronda 1, #1: cerrado (`arreglado`). Con `statementStore.filters` cambiado por filtros vacíos, en
  una copia, el test nuevo falla (`from=2026-03-01&to=2026-03-31…` en vez de `q=gimnasio…`;
  `1 failed | 42 passed`). Sin el cambio, 43 en verde.
- `git diff` entre las dos fotos: en `src/` solo cambia `src/features/import/__tests__/store.spec.ts`.
  El código de la aplicación es el de la ronda 1.

Sin hallazgos nuevos. Siguen sin arreglar los 3 Menores y el Preexistente de la ronda 1.
Resumen de cierre: `progress/summaries/search-all-months.md`.
