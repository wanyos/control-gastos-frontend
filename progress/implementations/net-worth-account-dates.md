# net-worth-account-dates — implementación

- **Fecha:** 2026-12-16 · **Agente:** implementer · **Feature:** F46 (sin spec; contra `intent`, `acceptance` y `checks`)
- **Estado en `feature_list.json`:** `in_progress` (no lo toco; falta el reviewer). `checks` e `intent` sin tocar.
- **Commits:** ninguno. **Backend:** sin tocar. **Escrituras en la base real:** ninguna (solo dos `GET`, ver «Prueba real»).

## Archivos modificados / creados

Código:
- `src/shared/last-imports.ts` (nuevo): `GET /api/last-imports` — tipos (`LastImports`, `LastImportsAccount`, `LastImportsProduct`, `LastImportsProductType`, `DataGap`), `LAST_IMPORTS_PATH`, `parseLastImports`, `getLastImports`. Movido tal cual desde `import/service.ts` e `import/types.ts`, que ya no los tienen.
- `src/features/import/lastImports.ts`, `lastImportsStore.ts`, `components/LastImportsPanel.vue`: importan de `@/shared/last-imports`. Ningún cambio de comportamiento.
- `src/features/net-worth/store.ts`: `load()` lanza a la vez `GET /api/net-worth` y `GET /api/last-imports` (`Promise.all` de dos funciones internas que nunca lanzan). Estado nuevo `lastImports` y `lastImportsError`; `isLoading` y `error` siguen siendo solo del patrimonio, e `isLoading` pasa a `false` en cuanto llega el patrimonio. Al empezar cada carga las fechas vuelven a `null`; solo escribe la última petición lanzada (contador `datesRun`).
- `src/features/net-worth/accountDates.ts` (nuevo, puro): `accountDateLines(ids, lastImports, failed)` → `null` mientras no han llegado (no sale línea); si no, por cada cuenta: `Data up to <fecha>` (reutiliza `dataUpTo`), `No data yet` con `dataUntil: null`, `Date not available` si la consulta falló o la cuenta no viene. Busca por `accountId` = `id` de la cuenta, sin mirar el tipo.
- `src/features/net-worth/components/BankCard.vue`: la prop `lastDataDate` se sustituye por `accountDates` (mapa id → línea, o `null`). Los productos (`Valued …`, `Matures …`, `Matured …`) no cambian.
- `src/features/net-worth/views/NetWorthView.vue`: calcula `accountDates` y lo pasa a cada `BankCard`. La frase de arriba sigue con `netWorth.lastDataDate`.

Tests:
- `src/shared/__tests__/last-imports.spec.ts` (nuevo): los tres tests de `getLastImports`/`parseLastImports` que había en `import/__tests__/service.spec.ts` (de allí se quitan), con su propia muestra inventada.
- `src/features/import/__tests__/{lastImports,LastImportsPanel,lastImportsStore}.spec.ts`: solo cambia de dónde importan `parseLastImports` y `LastImports`.
- `src/features/import/__tests__/fixtures.ts`: `mockApi` acepta `lastImports` y enruta `/api/last-imports` a esa respuesta (antes caía en la de `netWorth`).
- `src/features/import/__tests__/store.spec.ts`: dos tests nuevos (refresco de fechas tras importar con Net Worth cargada; ninguna petición si no estaba cargada).
- `src/features/net-worth/__tests__/fixtures.ts`: `accountLastImports()`, respuesta inventada con una fecha distinta por cuenta y ninguna igual a `lastDataDate`.
- `src/features/net-worth/__tests__/store.spec.ts` y `NetWorthView.spec.ts`: tests nuevos (abajo) y adaptación de los que contaban peticiones (ver «Decisiones»).
- `src/shared/components/__tests__/AppShell.spec.ts`: un test (ver «Decisiones»).
- `e2e/app-boot`, `expenses-by-category`, `import-dialog`, `investments`, `overview`, `statement`, `transfer-pairs-review` `.spec.ts`: constante `LAST_IMPORTS_SAMPLE` inventada (la cuenta 1 de su `NET_WORTH_SAMPLE`) y ruta `**/api/last-imports` (en `expenses-by-category`, solo `GET`, como su ruta de `net-worth`).
- `e2e/last-imports.spec.ts`: recuento de peticiones (ver «Decisiones»).

## Decisiones tomadas

- **Dónde vive la consulta** (delegado al agente): `src/shared/last-imports.ts`, como propuso el leader. Los consumidores importan de ahí directamente, sin dejar re-exportaciones en `import/` (la bajada de `checkLabel` dejó una; aquí no hacía falta porque solo la usaban cuatro archivos de `import`). `net-worth` no importa nada de `import`: `git grep -n "features/import" src/features/net-worth` no devuelve nada.
- **Estado de las fechas en el store de `net-worth`**, no en `useLastImportsStore` (como pedía el encargo): son estados independientes, la ventana no se entera de las peticiones de `Net Worth` ni al revés.
- **Al recargar** (p. ej. tras importar), las fechas viejas se borran al empezar: durante la recarga la vista ya está en `Loading your net worth…` (por `isLoading`), y si el patrimonio llega antes que las fechas, la línea no sale, igual que la primera vez.
- **Aserciones existentes cambiadas**, todas por el comportamiento que pide la feature, ninguna aflojada:
  - `NetWorthView.spec.ts` «requests the net worth exactly once on mount (R1)»: sigue exigiendo una sola `GET /api/net-worth`; además exige una sola `GET /api/last-imports` y dos peticiones en total.
  - `NetWorthView.spec.ts` «shows a card per bank… (R12)» y «shows the last four digits… (feature 28)»: esperaban `Data up to 31 Aug 2026` (la fecha global) en cada cuenta; ahora esperan la fecha propia de cada una (27 Aug, 19 Aug, 30 Jul 2026).
  - `NetWorthView.spec.ts` y `store.spec.ts` «does not show / ask for the deposits»: la lista exacta de rutas pasa de `['/api/net-worth']` a `['/api/net-worth', '/api/last-imports']`, y las claves del estado incluyen `lastImports` y `lastImportsError`. Sigue exigiendo que no se pida `/api/investments/deposits`.
  - `store.spec.ts` «load() fetches the net worth once (R1)» y «is loading… (R2)»: el mock ahora responde por ruta (antes respondía igual a todo; en R2 el `resolve` guardado era el de la segunda petición y el test se colgaba). Las aserciones son las mismas.
  - `AppShell.spec.ts` «puts the last imports button right after the Import button»: comprueba que el botón no pide nada hasta pulsarlo. Desde esta feature `/net-worth` sí pide `GET /api/last-imports` por su cuenta, así que el test se monta en `/investments`, que no lo pide; la aserción `not.toContain('/api/last-imports')` sigue igual.
  - `e2e/last-imports.spec.ts`: antes exigía 0 peticiones a `/api/last-imports` antes de abrir la ventana y 1 en total. Ahora espera a que `Net Worth` pinte la línea de su cuenta (`Date not available`, porque la cuenta 1 no está en la muestra de la ventana, que no he cambiado), exige **1** antes de abrir (la de `Net Worth`) y **2** al cerrar: la ventana sigue pidiendo una sola vez y solo al abrirse. Todas las demás aserciones del archivo, sin tocar.
- **Comprobado que los tests nuevos de la petición vieja fallan sin el arreglo:** quitando el `if (current === datesRun)` del store, los dos tests de respuesta tardía fallan (2 failed | 13 passed); restaurado, 15 passed.

## Trazabilidad (acceptance → test)

- A1 fecha por `accountId`, sea cual sea el tipo → `NetWorthView.spec.ts` «shows each account its own data date», «matches each date by the account id, whatever the type of the account»
- A2 `dataUntil: null` → «shows No data yet for an account without movements»
- A3 consulta fallida (red, HTTP, contrato) o cuenta ausente → «keeps the page and shows Date not available when last imports fails (network down | HTTP 500 | an answer off the contract)» (compara bloques A y B y todas las cifras con los de una carga buena; sin tarjeta de error), «shows Date not available for an account missing from last imports»; store: «keeps a failure of the dates apart from the net worth», «keeps an answer off the contract as a failure of the dates», «never throws when both requests fail»
- A4 el patrimonio no espera a las fechas → «paints the net worth without account dates while they load»; store: «has the net worth ready while the dates have not answered»
- A5 a la vez, estado propio, refresco tras importar, la vieja no pisa a la nueva → store: «asks the net worth and the dates at once, before either answers», «does not let a late answer of an older load overwrite the newer one», «does not let a late failure of an older load overwrite the newer answer», «forgets the dates of before while a new load waits for them»; `import/__tests__/store.spec.ts`: «refreshes the account dates after an import when net worth was loaded», «does not ask the account dates after an import when net worth was never loaded»
- A6 consulta en `shared/`, ventana igual → `src/shared/__tests__/last-imports.spec.ts` (3 tests movidos) + los tests de la ventana sin cambios de aserción + `e2e/last-imports.spec.ts`
- A7 frase con `lastDataDate`, `Valued`/`Matures`/`Matured` → «keeps the global date in the sentence and the product dates»
- A8 e2e sin depender del backend real → los ocho specs que entran por la home responden `**/api/last-imports`; suite e2e chromium 98 passed
- A9 documentos → ver abajo
- A10 → ver «Último ./init.sh» y `pnpm build`

## Documentos actualizados

Búsqueda lanzada (fuera de `progress/` y `specs/`):
`git grep -n "parseLastImports\|getLastImports\|LAST_IMPORTS_PATH\|last-imports\|lastDataDate\|Data up to\|una sola petición\|single request\|una petición" -- . ':!progress' ':!specs' ':!src' ':!e2e' ':!feature_list.json'`, más `git grep -n "import/service\|import/types" -- src e2e docs | grep -i last` y `git grep -n "lastDataDate" -- src`.

- `docs/architecture.md`: la línea de `import/service.ts` dice que la consulta estuvo ahí y bajó a `shared/last-imports.ts`; nueva entrada `last-imports.ts` en la lista de `shared/`; párrafo nuevo de la #46 tras el de la #42 (qué pide `load()`, estado aparte, textos, refresco); «`net-worth` volvió a una sola petición» lleva ahora la nota de la #46.
- `docs/stack.md`: párrafo en «E2E en cada modo» sobre la petición nueva de la home y qué specs la responden.
- `docs/guia-de-uso.md` §1: el paso 2 dice `Data up to` (o `As of today`); nota «Cambiado en la feature 46, sin probar en tu primera revisión» bajo el paso 6 con los tres textos y el hueco mientras carga; el paso 10 de la importación dice que también se actualiza la fecha de cada cuenta. Los comentarios `-- …` del humano, sin tocar.
- `docs/roadmap.md`, fila del cabo 13: añadido lo que hace ahora el detalle de cada cuenta desde la feature 46.
- Sin cambiar, comprobado que siguen siendo verdad: `sentence.ts` (`dataUpTo`, la frase) y el comentario de `lastDataDate` en `net-worth/types.ts`. `../gastos-backend/docs/api-contract.md` solo leído.

## Prueba real (si la feature lee datos de fuera)

Hecha el 2026-12-16 contra el backend que tenía arrancado el humano en `localhost:3000`, **solo dos `GET`** (`/api/last-imports` y `/api/net-worth`), desde un script fuera del repositorio (carpeta temporal de la sesión) que carga con Vite los módulos reales `shared/last-imports.ts`, `net-worth/service.ts` y `net-worth/accountDates.ts`. No se guardó ninguna respuesta en disco ni en git. Resultado (solo recuentos):

- Las dos respuestas, 200. `parseLastImports` las acepta: 6 cuentas, 7 productos, 0 cuentas con `dataUntil: null`.
- `parseNetWorth`: 6 cuentas. Las 6 están en `GET /api/last-imports` (0 ausentes).
- `accountDateLines`: 6 líneas, las 6 `Data up to …`, 0 `No data yet`, 0 `Date not available`; 5 fechas distintas (coincide con la tabla del borrador: Bankinter y BBVA comparten día); 0 líneas iguales a la fecha de la frase de arriba.

**No lo he comprobado en el navegador** (punto 7 del borrador, «Revolut y Openbank enseñan su propia fecha»): no tengo herramientas de navegador en esta sesión. Haría falta abrir `http://localhost:5173/net-worth` y mirar `Details`, solo leyendo.

## Último ./init.sh

`./init.sh` → exit 0. Extracto:

```
[OK]    OK: pnpm lint:oxlint:check
[OK]    OK: pnpm format:check
 Test Files  147 passed (147)
      Tests  2329 passed | 1 expected fail (2330)
[OK]    Todos los tests pasan
[OK]    OK: pnpm type-check (vue-tsc --build, incluye los .vue)
[OK]    E2E smoke verde (chromium)
[OK]    Entorno listo. Puedes empezar a trabajar.
```

Antes de añadir la ruta en los e2e, la suite chromium dio 13 failed | 85 passed (todos por la petición nueva abortada); después, `pnpm exec playwright test --project=chromium` → 98 passed.

`pnpm build` → exit 0 (`vue-tsc --build` + `vite build`, `✓ built in 1.07s`).

(Después de la última pasada de `./init.sh` solo cambié una frase de `docs/stack.md`, para quitar una palabra no aprobada.)

## Último ./init.sh --checks (si la feature tiene checks)

`./init.sh --checks 46` → exit 0, `Checks: 8 de 8 en verde.` Cada `-t` ejecuta de verdad su test (lanzados a mano): checks 1, 2, 4, 5 y 7 → `1 passed | 32 skipped`; check 3 → `3 passed | 30 skipped` (los tres casos de fallo); check 6 → `1 passed | 41 skipped`; check 8 → `2 passed` (`e2e/last-imports.spec.ts`).

## Sugerencias fuera de scope (NO aplicadas)

- La carga del patrimonio (`GET /api/net-worth`) no tiene la misma protección contra una respuesta vieja que llega tarde que ahora tienen las fechas; con dos `load()` seguidos, el patrimonio de la primera podría pisar al de la segunda. Cambio de unas líneas en `net-worth/store.ts` con su test.
- La guía (§1, paso 6) mantiene la frase antigua «Las cuentas dicen `As of`» con el `-- ok` del humano; la nota nueva explica el cambio, pero el humano puede querer que se reescriba el paso.
