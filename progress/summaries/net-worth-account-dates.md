# Resumen — feature 46 `net-worth-account-dates`

Fecha de cierre: 2026-12-16
Intención original: `feature_list.json` → feature `net-worth-account-dates`, bloque `intent`
Spec: no tiene (`sdd: false`).

## Qué hace ahora la app que antes no

En `Net Worth` → `Details`, cada cuenta dice `Data up to` con la fecha de **su** último movimiento, no la de toda la aplicación. Antes todas repetían la misma fecha, y una cuenta parada desde hace meses parecía al día. Sin movimientos dice `No data yet`; si esas fechas no se pueden leer, o no traen la cuenta, `Date not available`, y el resto de la pantalla se ve igual. La frase de arriba sigue con la fecha más reciente de toda la aplicación.

## Por dónde se toca (puntos de entrada)

| Cómo se usa | Código |
| --- | --- |
| `load()` del store de Net Worth: pide a la vez el patrimonio y `GET /api/last-imports` | [store.ts:59](../../src/features/net-worth/store.ts#L59) |
| Qué línea lleva cada cuenta (fecha, `No data yet`, `Date not available` o ninguna) | [accountDates.ts:18](../../src/features/net-worth/accountDates.ts#L18) |
| La vista calcula las líneas y se las pasa a cada ficha de banco | [NetWorthView.vue:133](../../src/features/net-worth/views/NetWorthView.vue#L133) |
| La consulta `GET /api/last-imports`, ahora compartida | [last-imports.ts:116](../../src/shared/last-imports.ts#L116) |

## Dónde está el código

### La consulta de las fechas, compartida

| Qué hace | Dónde |
| --- | --- |
| Tipos de la respuesta, ruta, comprobación del contrato y petición (antes en `import/service.ts` e `import/types.ts`) | [last-imports.ts](../../src/shared/last-imports.ts) → `LastImports`, `LastImportsAccount`, `LastImportsProduct`, `DataGap`, `LAST_IMPORTS_PATH`, `parseLastImports`, `getLastImports` |
| Ya no tienen la consulta | [service.ts](../../src/features/import/service.ts), [types.ts](../../src/features/import/types.ts) |
| La ventana `Last imports` la toma de `shared/`, sin cambio de comportamiento | [lastImports.ts](../../src/features/import/lastImports.ts) → `bankGroups`; [lastImportsStore.ts](../../src/features/import/lastImportsStore.ts) → `useLastImportsStore`; [LastImportsPanel.vue](../../src/features/import/components/LastImportsPanel.vue) |

### Net Worth

| Qué hace | Dónde |
| --- | --- |
| Estado propio de las fechas; solo escribe la última petición lanzada | [store.ts](../../src/features/net-worth/store.ts) → `useNetWorthStore`, `loadLastImports`, `lastImports`, `lastImportsError` |
| Textos y regla de cada línea | [accountDates.ts](../../src/features/net-worth/accountDates.ts) → `accountDateLines`, `NO_DATA_YET`, `DATE_NOT_AVAILABLE` |
| La ficha de banco pinta la línea de cada cuenta (prop `accountDates` en lugar de `lastDataDate`) | [BankCard.vue](../../src/features/net-worth/components/BankCard.vue) → `rows` |
| Cálculo de las líneas en la pantalla | [NetWorthView.vue](../../src/features/net-worth/views/NetWorthView.vue) → `accountDates` |

### Tests

| Qué cubre | Dónde |
| --- | --- |
| Fecha propia por cuenta, por `accountId`, `No data yet`, tres formas de fallo, cuenta ausente, pantalla sin esperar a las fechas, frase y productos sin cambios | [NetWorthView.spec.ts](../../src/features/net-worth/__tests__/NetWorthView.spec.ts) → `describe('the date of each account (feature 46)')` |
| Las dos peticiones a la vez, errores separados, respuesta vieja que llega tarde | [store.spec.ts](../../src/features/net-worth/__tests__/store.spec.ts) → `asks the net worth and the dates at once…`, `does not let a late answer of an older load overwrite the newer one`, y los demás de la #46 |
| Respuesta inventada con una fecha distinta por cuenta | [fixtures.ts](../../src/features/net-worth/__tests__/fixtures.ts) → `accountLastImports` |
| Refresco de las fechas tras importar | [store.spec.ts](../../src/features/import/__tests__/store.spec.ts) → `refreshes the account dates after an import when net worth was loaded`, `does not ask the account dates after an import when net worth was never loaded`; [fixtures.ts](../../src/features/import/__tests__/fixtures.ts) → `mockApi` (`lastImports`) |
| La consulta compartida (tests movidos desde `import`) | [last-imports.spec.ts](../../src/shared/__tests__/last-imports.spec.ts) |
| Tests de la ventana que solo cambian de dónde importan | [lastImports.spec.ts](../../src/features/import/__tests__/lastImports.spec.ts), [LastImportsPanel.spec.ts](../../src/features/import/__tests__/LastImportsPanel.spec.ts), [lastImportsStore.spec.ts](../../src/features/import/__tests__/lastImportsStore.spec.ts), [service.spec.ts](../../src/features/import/__tests__/service.spec.ts) |
| El botón `Last imports` no pide nada hasta pulsarlo (ahora montado en `/investments`) | [AppShell.spec.ts](../../src/shared/components/__tests__/AppShell.spec.ts) → `puts the last imports button right after the Import button in the topbar` |
| E2E que entran por la home responden la petición nueva con una muestra inventada | [app-boot](../../e2e/app-boot.spec.ts), [expenses-by-category](../../e2e/expenses-by-category.spec.ts), [import-dialog](../../e2e/import-dialog.spec.ts), [investments](../../e2e/investments.spec.ts), [overview](../../e2e/overview.spec.ts), [statement](../../e2e/statement.spec.ts), [transfer-pairs-review](../../e2e/transfer-pairs-review.spec.ts) → `LAST_IMPORTS_SAMPLE` |
| La ventana sigue pidiendo una sola vez, al abrirse | [last-imports.spec.ts](../../e2e/last-imports.spec.ts) → `opens the last imports next to Import and sees each account and product` |

### Documentos

`docs/architecture.md` (párrafo de la #46 y `shared/last-imports.ts`), `docs/stack.md` (e2e de la home), `docs/guia-de-uso.md` §1 pasos 2, 6 y 10 de la importación, `docs/roadmap.md` (fila del cabo 13).

## Cumplimiento de la intención

- ✅ "Dos cuentas con fechas distintas enseñan cada una la suya." → `shows each account its own data date`. Check: ✅
- ✅ "Una cuenta sin ningún movimiento pone `No data yet`." → `shows No data yet for an account without movements`. Check: ✅
- ✅ "Si la consulta de las fechas falla, o no trae esa cuenta, la cuenta pone `Date not available` y el total, los saldos y el resto de la pantalla se ven igual." → `keeps the page and shows Date not available when last imports fails` (red, HTTP 500, respuesta fuera de contrato) y `shows Date not available for an account missing from last imports`. Checks: ✅ ✅
- ✅ "Mientras las fechas llegan, la pantalla no espera: se ve todo y el hueco de la fecha está vacío." → `paints the net worth without account dates while they load`. Check: ✅
- ✅ "Después de importar, si Net Worth ya estaba cargada, las fechas se actualizan igual que los saldos." → `refreshes the account dates after an import when net worth was loaded`. Check: ✅
- ✅ "La frase de arriba sigue con la fecha más reciente de toda la aplicación, y las inversiones siguen con `Valued …` y `Matures …`." → `keeps the global date in the sentence and the product dates`. Check: ✅
- ⏳ "En la aplicación, Revolut y Openbank enseñan su propia fecha." → sin check. **No lo he comprobado en el navegador.** Comprobado solo con GET a tu backend (recuentos): Revolut y Openbank tienen una cuenta cada uno, con fecha y distinta entre ellas. Te toca mirarlo en `Net Worth` → `Details` (paso 6 de §1 de `docs/guia-de-uso.md`).
- ✅ (añadido) "La ventana Last imports se comporta igual que antes." → `e2e/last-imports.spec.ts`. Check: ✅

Resultado real de `./init.sh --checks 46`: 8 de 8 en verde.

## Decisiones que se tomaron por ti

- (delegado) La consulta `GET /api/last-imports` vive en `src/shared/last-imports.ts`, sin dejar reexportaciones en `import/`.
- Las fechas de Net Worth tienen su propio estado en el store de `net-worth`; la ventana `Last imports` sigue con el suyo y no se enteran una de otra.
- Al recargar (por ejemplo, tras importar) las fechas anteriores se borran al empezar, así que la línea no sale hasta que llegan las nuevas.

## Qué NO se tocó / quedó fuera

- Backend, cifras, la frase de arriba y la ventana `Last imports`.

## Notas para el futuro

- El implementer señaló que la carga del patrimonio no tiene la misma protección contra una respuesta vieja que llega tarde que ahora tienen las fechas.
- El paso 6 de §1 de la guía conserva la frase antigua «Las cuentas dicen `As of`» con tu `-- ok`; la nota de la #46 debajo explica lo de ahora.
