## Review — ronda 1 — 2026-12-17

**Veredicto:** APPROVED
Foto: 2cad948c594a8edc81feb741c52a7eac97e6abc7   Revisado: cambio entero

Comprobado: cabos 65 y 67 ↔ tests, arquitectura, convenciones, verificación, CHECKPOINTS C1-C6 y C8.
Checks: sin checks (no es una feature de `feature_list.json`).
`./init.sh`: exit 0, `Tests 2439 passed | 1 expected fail (2440)`, E2E de Chromium en verde.
`vite build` en una carpeta temporal: exit 0.
Sin hallazgos.
Resumen de cierre: `progress/summaries/review-figures-2026-12-17.md`.

### Comprobado sin hallazgos
- **Los tests ven los fallos.** En tres copias fuera del repositorio, con
  `npx vitest run src/features/review src/features/statement` (810 tests):
  - `store.ts` y `ReviewView.vue` de `HEAD`: `3 failed`, los tres del cabo 65 que dice el informe.
  - `onFilters({ ...EMPTY_FILTERS })` en los dos `Clear filters` de la tarjeta de error: `2 failed`,
    los dos tests del cabo 67. En la revisión anterior ese mismo cambio daba todo en verde.
  - Comparando también la página: `1 failed`, el de pasar de página con el mismo filtro.
- **De qué filtro son las cifras** (leído en el código): solo `syncFromRoute` y `apply` cambian los
  filtros, y los dos llaman a `load` acto seguido, que descarta la respuesta anterior. Lo leído se
  anota siempre con el filtro que se pidió.
- **Contrato:** `pagination.total` y `totals` son de todas las coincidencias del filtro, no de la
  página (`api-contract.md:1349-1353`). Dejar las cifras a la vista al pasar de página es correcto.
- **Documentos:** `git grep` de `ReviewTotals`, `review-totals`, `totals-matches` y `filtro anterior`:
  ninguna línea describe lo de antes, salvo la fila 65 del roadmap, que se cierra con este arreglo.
- Datos inventados en los tests, sin dependencias nuevas. No toca rutas sensibles.
- Sin comprobar: la pantalla en un navegador con el backend real, y Firefox y WebKit.
