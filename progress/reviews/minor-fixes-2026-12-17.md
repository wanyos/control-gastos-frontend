## Review — ronda 1 — 2026-12-17

**Veredicto:** APPROVED
Foto: 5a5a6b164716814ff376f1a136a48d480eaa6a7d   Revisado: cambio entero

Comprobado: los once puntos ↔ tests, arquitectura, convenciones, verificación, CHECKPOINTS C1-C6 y
C8. Checks: sin checks (no es una feature de `feature_list.json`).
`./init.sh`: exit 0, `Tests 2431 passed | 1 expected fail (2432)`, E2E de Chromium en verde. Build
de Vite en una carpeta temporal: bien.

Sin hallazgos Importantes.
Resumen de cierre: `progress/summaries/minor-fixes-2026-12-17.md`.

### Menores (no bloquean)
1. `src/features/review/views/ReviewView.vue:106` y `src/features/statement/views/StatementView.vue:118`
   — el botón `Clear filters` de la tarjeta de error también olvida ya la búsqueda pendiente, pero
   ningún test lo comprueba. En una copia fuera del repositorio volví a poner
   `onFilters({ ...EMPTY_FILTERS })` en los dos: `npx vitest run src/features/review
   src/features/statement` → `805 passed`.

### Preexistentes (al roadmap)
1. `src/features/review/views/ReviewView.vue:5` — en `Review`, al cambiar de filtro, la lista dice
   `Loading the review queue…` y siguen las cifras del filtro anterior (`132 movements` en mi
   prueba). Es el fallo 9, que solo se pidió para `Movements`. Lo apuntó el implementer; reproducido
   también con el código de `HEAD`.
2. `src/features/statement/components/StatementFilterBar.vue:125` — con más de 100 letras en
   `Search`, tocar otro filtro manda el texto demasiado largo y quita `Search all months`.
   Lo apuntó el implementer; reproducido (sale `allMonths: false` y `q` de 101 letras), igual en `HEAD`.

### Pasada de seguridad
Sin hallazgos. Fue una lectura del leader, no `/security-review`; leído el mismo diff, coincido.

### Comprobado sin hallazgos
- **Los tests ven los fallos:** los tests nuevos sobre el código de `HEAD`, en una copia, dan
  `21 failed`, los mismos 21 que dice el informe. Con el código nuevo, verde.
- **Recuento de `Overview`, con datos reales** (backend encendido, solo `GET`; aquí solo recuentos).
  Hoy no hay ningún gasto sin categoría, así que la frase no se puede ver. Apliqué la misma regla a
  todos los gastos sin traspaso ni marca: 1494 líneas en 36 meses. En los 36, los importes de las
  líneas que la regla cuenta suman exactamente `totals.expense`; en 14 de ellos el recuento antiguo
  habría sido mayor.
- **Cifras de `Movements`:** mes, filtros y casilla solo cambian en `load`, que invalida la lectura
  anterior, así que la lectura guardada se anota siempre con lo que se pidió.
- **Reintento de `Close everything pending…`:** si falla y el segundo intento va bien, la ventana se
  cierra y no queda el error en la página.
- **Contrato:** el 409 `CONFLICT`, los dos motivos de archivo, el tope del 2000 y el máximo de 200
  por página coinciden con `api-contract.md`.
- Documentos, datos inventados en los tests, dependencias. No toca rutas sensibles.
- Sin comprobar: las pantallas en un navegador contra el backend real, y Firefox y WebKit.
