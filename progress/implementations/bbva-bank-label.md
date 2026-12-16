# bbva-bank-label — implementación

Cambio pequeño que pidió el humano el 2026-12-16. No tiene feature en `feature_list.json` y ese archivo no se ha tocado.

## Archivos modificados / creados
- `src/shared/banks.ts`: se añade `bbva: 'BBVA',` a `BANK_LABELS`, detrás de `revolut`.
- `src/shared/__tests__/banks.spec.ts`: se añade `['bbva', 'BBVA'],` a la tabla `it.each`, con el mismo estilo que los demás bancos.

## Decisiones tomadas
Ninguna. El slug `bbva` viene de `../gastos-backend/docs/api-contract.md` (línea 3834, feature 75 del backend). La API no cambia.

## Documentos actualizados
`git grep -n -i "revolut: 'Revolut'\|bbva" -- ':!progress' ':!specs'`: aparte de los dos archivos de arriba, solo sale en `design-system/` («BBVA Nómina» como dato de ejemplo en los mockups). Esas líneas no dependen de este cambio y no se han tocado. No hay ningún documento que enumere los nombres de banco y se haya quedado desfasado.

## Prueba real
No aplica: no se leen datos de fuera.

## Test dirigido
`pnpm exec vitest run src/shared/__tests__/banks.spec.ts`
```
 Test Files  1 passed (1)
      Tests  8 passed (8)
```

## Último ./init.sh
Código de salida 0.
```
 Test Files  146 passed (146)
      Tests  2309 passed | 1 expected fail (2310)
[OK]    Todos los tests pasan
[OK]    OK: pnpm type-check (vue-tsc --build, incluye los .vue)
[OK]    E2E smoke verde (chromium)
[OK]    Entorno listo. Puedes empezar a trabajar.
```
(También en verde: `pnpm format:check` y la comprobación de las cabeceras `Archivos:`).

## Último ./init.sh --checks
No aplica: no hay feature y, por tanto, no hay checks.

## Sugerencias fuera de scope (NO aplicadas)
Ninguna.

No se ha hecho commit.
