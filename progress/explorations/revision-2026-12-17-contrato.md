# Revisión del contrato de la API frente al frontend (2026-12-17)

Comparado `../gastos-backend/docs/api-contract.md` (backend en `5b704fc`) con lo que
lee y manda el frontend (`0e43909`). Solo lectura: no se ha cambiado código.

## Resumen

- **Ningún parser se rompe** con lo que el contrato describe hoy, y ningún parámetro
  va mal nombrado.
- **Lo que falla son textos e importes que dicen algo que ya no es verdad**, casi
  siempre porque una regla del backend es posterior a la pantalla. Tres son
  importantes (1, 2 y 3) y cinco menores (4 a 8).

## Cómo se ha comprobado

- El backend estaba **apagado** (`curl http://localhost:3000/api/net-worth` → código
  `000`, conexión rechazada). **No hay nada comprobado con los datos reales**; no se
  ha arrancado porque usaría la base real.
- Un spec temporal (27 casos, ya borrado), lanzado con
  `npx vitest run --silent=false --reporter=verbose src/__tests__/tmp-contract-review.spec.ts`
  → `27 passed`. En esos casos la aserción no es la prueba: lo es lo que imprimen,
  copiado en cada hallazgo. Juntaba los componentes y stores de este proyecto con las
  funciones reales del backend que deciden qué suma (`resolveOwnership`,
  `resolveInvestmentPurchases`, `classifyMyinvestorInvestmentPurchase` y
  `computeTotals`). Todos los movimientos son inventados.
- `docs/roadmap.md` (cabos sueltos) leído antes, y buscado cada hallazgo en `docs/`,
  `specs/` y `progress/`: ninguno de los ocho está apuntado como fallo. Varias de las
  frases (2, 3 y 8) sí están en sus specs, escritas antes de las reglas nuevas del backend.

Rutas: `front:` es `gastos-frontend/src/`, `back:` es `gastos-backend/src/`,
`contrato:` es `gastos-backend/docs/api-contract.md`.

---

## Comprobado — importantes

### 1. `Movements` enseña las compras de inversión de MyInvestor como gasto que cuenta

- **Contrato:** `contrato:1328-1337` (`investmentPurchase`) y `:1636-1638` (no suma
  nada, tenga la marca o el `ownership` que tenga). Código:
  `back:modules/movements/movements.service.ts:763` (`computeTotals`).
- **Frontend:** `front:shared/movements.ts:88` (el tipo `Movement` no tiene el campo)
  y `:369-378` (el parser lo descarta);
  `front:features/statement/components/StatementRow.vue:226` (`isLeftOut` no lo mira);
  `front:features/statement/store.ts:148` (la casilla tampoco).
- **Qué ve el usuario:** la compra en blanco y sin tachar, sin ninguna palabra que
  diga que no cuenta, mientras `Money out` ya la deja fuera. La lista y las cifras no
  cuadran. `Hide what does not count` la deja en la lista, y la frase bajo las cifras
  (`MonthTotals.vue:96`) no habla de ellas.
- **Salida:** con tres compras de 118,65 €, totales del backend
  `{"income":"0.00","expense":"0.00"}`; las tres filas con clase `text-ink-strong`
  (un traspaso sale `text-ink-faint line-through`); con la casilla puesta,
  `shown 3 hidden 0`.
- **Dos frases falsas más por lo mismo:**
  - Si además es **dudosa de cuenta propia**, `Movements` y `Needs attention` dicen
    `Doubtful · names Banco Inventado · counts until you answer in Transfers`
    (`front:shared/ownership.ts:10`), y en `Transfers`, `It counts in your totals until
    you answer.` y, tras `Not mine`, `It counts in your totals.`
    (`front:features/transfers/pairs.ts:37` y `:44`). No cuenta en ningún caso
    (`contrato:1562-1566`): totales `0.00` antes y después de responder.
  - Al quitar la marca `Not counted` a una compra, ver el hallazgo 2.
- **Alcance:** las 26 aportaciones y compras marcadas a mano el 2026-10-16 (cabo 10)
  ya salen tachadas por su marca. Afecta a las no marcadas, o sea, a las que lleguen
  en cada importación.
- La F43 decidió no leer el campo **dentro de `Needs attention`**
  (`specs/43-needs-attention/design.md:92`), donde estar en la lista ya lo dice. Sobre
  `Movements` no hay ninguna decisión escrita.

### 2. `Unlink` e `Include in totals` prometen que el dinero vuelve a contar, y a veces no vuelve

- **Contrato:** `contrato:1552-1566`: lo reconocido como tuyo (`own` o `mine`) y las
  compras de MyInvestor no cuentan aunque no tengan pareja ni marca; `:1638`, quitar la
  marca a una compra no la devuelve; `:2111`, una pierna de depósito suma solo su
  `countedAmount`.
- **Frontend:** `front:features/transfers/pairs.ts:103` y `:115` (solo miran la marca);
  `front:features/statement/actions.ts:71` y
  `front:features/statement/components/ExcludeConfirmDialog.vue:54`.
- **Qué ve el usuario:** al deshacer una pareja cuyos conceptos llevan su nombre, el
  diálogo dice `Both movements will count in your totals again.` y después
  `Pair unlinked. Its two movements count in your totals again.`, pero las cifras no se
  mueven. Al desmarcar, `1 movement back in totals`, y tampoco.
- **Salida:** pareja de 100,00 € con la forma del nombre en los dos conceptos; tras
  deshacerla, `{"income":"0.00","expense":"0.00"}`. Si solo la salida es de MyInvestor
  (pasa a leerse como compra), `{"income":"100.00","expense":"0.00"}`: vuelve una sola.
  Compra o movimiento propio desmarcado: `0.00` antes y después.
- **Para arreglar la mitad de `Transfers`:** `GET /api/transfers` no trae `deposit`,
  `ownership` ni `investmentPurchase` (`contrato:2159-2164`), así que esa pantalla no
  puede saberlo. O el texto deja de prometerlo, o hay que pedir los campos al backend.
  Para `Movements` los datos ya llegan.

### 3. Tras importar dice que los movimientos esperan tu revisión, cuando ya están confirmados

- **Contrato:** `contrato:4254-4272`: desde el 2026-10-16 cada importación acaba
  confirmando **todo** lo pendiente (`closing`). Código:
  `back:modules/movements/movements.service.ts` (`confirmAllMovements`).
- **Frontend:** `front:features/import/summary.ts:54` (`reviewSentence` solo mira
  `importedCount`), pintado en `front:features/import/components/ImportSummary.vue`.
- **Qué ve el usuario:** en cada importación normal con movimientos nuevos,
  `39 new movements are waiting for your review`. Va a `Review` y está vacío. El mismo
  informe dice además lo contrario.
- **Salida**, con el ejemplo literal del contrato:
  `39 new movements are waiting for your review | Closed: 41 movements confirmed, 5 given a category.`
- La frase solo es cierta si `closing` llega `null`. Es de la F13, anterior al cierre.

---

## Comprobado — menores

### 4. Importar con otra importación en marcha dice «Couldn't reach the server»

- **Contrato:** `contrato:3814-3817`, **409 `CONFLICT`**. Código:
  `back:modules/import/import.routes.ts` (`importInProgress`).
- **Frontend:** `front:features/import/store.ts:32` (todo lo que no sea error de Drive
  es `server`) y `front:features/import/summary.ts:67`.
- **Qué ve el usuario:** si recarga la página durante una importación, o la lanza desde
  otra pestaña, y vuelve a importar: `Couldn't reach the server`. El servidor sí
  contestó: hay que esperar. `Try again` vuelve a empezar desde la búsqueda de archivos.
- **Salida:** store con un 409 → `importFailed server Couldn't reach the server`.

### 5. Dos motivos de archivo rechazado no tienen explicación

- **Contrato:** `contrato:4401-4402`, `DUPLICATE_PRODUCT_FILE` y `SAME_OPENING_PRODUCT`.
  Código: `back:errors/app-error.ts`.
- **Frontend:** `front:features/import/fileMessages.ts:7` (no están en `MESSAGES`).
- **Qué ve el usuario:** `This file couldn't be imported.`, sin qué hacer. El motivo y
  el nombre del producto que choca están en español, plegados en `Details`. No se rompe
  nada: el código es texto abierto a propósito.
- **Salida:** los dos códigos dan la frase genérica; `EMPTY_STATEMENT` da la suya.
- Con `DUPLICATE_PRODUCT_FILE` importa más: si reintenta sin corregir, el archivo entra
  y **sustituye** el valor del primero (`contrato:3895-3899`).

### 6. `Expenses by category` deja pedir años que el backend rechaza

- **Contrato:** `contrato:2360-2361`, solo desde el 2000. Código:
  `back:modules/expenses-by-category/expenses-by-category.schema.ts`
  (`^[2-9]\d{3}$`).
- **Frontend:** `front:features/expenses-by-category/reading.ts:60` acepta cualquier año
  de cuatro cifras; `components/PeriodPicker.vue:106`, `Previous` no tiene tope.
- **Qué ve el usuario:** con `?year=1999`, o bajando del 2000:
  `Something went wrong loading your spending.` y un `Try again` que nunca funciona.
- **Salida:** `periodFromRouteQuery({year:'1999'})` → `{"mode":"year","year":"1999"}`;
  el patrón del backend → `false`. Muy poco probable en el uso normal.

### 7. En `Overview`, el número de movimientos sin categoría no es el del importe

- **Contrato:** `contrato:1349-1351` (`total` cuenta todo lo que pasa el filtro) frente
  a `:1369-1376` (`totals` deja fuera lo propio y las compras).
- **Frontend:** `front:features/overview/service.ts:23` manda `transfer=none` y
  `excluded=none` para que cuadren, pero eso no quita lo propio, las compras ni las
  aperturas de depósito.
- **Qué ve el usuario**, con un gasto de 10 €, uno propio y una compra, los tres sin
  categoría: `10,00 € of this month's 10,00 € spending has no category yet (100,0 %, 3
  movements).` Es 1, no 3.
- Solo puede verse si queda algo sin categoría, y el cierre de cada importación se la
  pone. Hoy, sobre todo si quitas una a mano.

### 8. Si se pierde la respuesta al guardar una regla, dice «Nothing was saved»

No es una diferencia con el contrato; sale al comparar los errores.

- **Contrato:** `contrato:713-718`, solo 400, 404 y 409 garantizan que no se escribió.
- **Frontend:** `front:features/category-rules/rules.ts:263` y `:296` (`wroteNothing`)
  dan también un fallo de red por «no escrito», aunque la petición se corta a los 30 s
  (`front:services/http.ts`). Es lo que se corrigió el 2026-10-16 para los movimientos
  (cabo 9, `needsReload`), pero no aquí.
- **Qué ve el usuario:** `Couldn't reach the server. Nothing was saved.`, y la regla
  puede estar creada y haber movido movimientos. Ni las reglas ni las listas se releen.
- **Salida:** con el POST recibido y la respuesta perdida: `saved 1`, `GETs after 0`.
- La frase está pedida así en `specs/17-category-rules/requirements.md:133`, de antes
  del corte a los 30 s y de que guardar una regla moviera movimientos.

---

## Posible, sin comprobar

- **`Net Worth` entero dejaría de verse si un depósito vivo tuviera vacíos `principal`,
  `expectedGain` o `maturityDate`.** El backend los declara anulables
  (`back:modules/investments/investments.types.ts:328-342`) y el frontend los exige
  (`front:features/net-worth/service.ts:88-91`). El contrato dice que el parser del
  backend lo impide (`contrato:2853-2854`); no he probado que no haya otra vía. Haría
  falta mirar si la base tiene algún depósito así.
- **Cuántos movimientos reales afectan los hallazgos 1 y 2.** Haría falta el backend
  encendido y solo lecturas: los de `investmentPurchase` no nulo con
  `excludedFromTotals: false`, y las parejas cuyos conceptos casan con `My accounts`.

---

## El contrato y el código del backend no dicen lo mismo

Ninguno afecta hoy al frontend. Son para la sesión del backend.

| Contrato | Código | Diferencia |
|---|---|---|
| `:3100` (`net-worth`, «hoy (UTC)»), `:2820` (`deposits`, «UTC»), `:2281` (`overview`, mes en curso «UTC») | `net-worth.service.ts:39`, `investments.routes.ts:57`, `overview.service.ts:26` | El código usa el día de **Madrid**. Entre medianoche y la 01:00 o 02:00 no coinciden |
| `:2105-2113` (`DELETE /api/transfers`): las piernas vuelven a sumar salvo marca o depósito | `movements.service.ts:763` | Faltan las excepciones de las features 62 y 71 (lo propio y las compras). Es el origen del hallazgo 2 |

Y tres sitios donde el contrato se contradice o se queda corto:

- `:4347-4353` dice que los descuadres solo existen en la respuesta de la importación;
  `:4187-4192` y `GET /api/import/warnings` dicen que se guardan desde la feature 48.
- `:3808-3810` dice que importar no categoriza, no empareja y no confirma; hace las
  tres cosas (`:4217-4272`).
- La tabla general de códigos (`:99-113`) no lista `EMPTY_STATEMENT`,
  `ALL_ROWS_UNPARSED`, `DUPLICATE_PRODUCT_FILE` ni `SAME_OPENING_PRODUCT`; están en
  `:4391-4404`.

---

## Mirado y sin diferencias

Los 18 ejemplos JSON del contrato que el frontend consume pasan por sus parsers sin
error: cuentas, categorías, movimientos, similares, confirmar todo, regla creada,
aplicar reglas, propuestas, traspasos dudosos, gastos por categoría, cuentas propias,
formas del nombre, ganancias, patrimonio, últimas importaciones, `Needs attention`,
pendientes de Drive e informe de importación. `GET /api/transfers` no se ha podido
pasar (su ejemplo está recortado con «…»); ese y el resto, leídos a mano.

- **Bancos:** los siete tienen nombre, `bbva` incluido; uno nuevo saldría tal cual.
- **Valores cerrados:** tipos, estados, `categorySource`, depósitos y sus motivos,
  `ownership`, motivos de ganancias y de patrimonio, tipos de producto y de cuenta.
- **Límites:** `pageSize` 200 como mucho; `ids` de 200 en 200 (selección, `Review` y
  similares); `q` de 2 a 100; nota de 500; textos de regla y de cuenta propia de 3.
- **Parámetros incompatibles:** nunca viajan juntos `categoryId` y `uncategorized`, ni
  `compare` con `year`.
- **`Undo` de una categoría la deja como puesta a mano:** ya conocido
  (`specs/34-manual-category-offers-rule/decisions.md:67`), no se cuenta.
- **`Review` pinta lo propio como un movimiento normal:** ya conocido
  (`specs/35-doubtful-own-money/decisions.md:69`), no se cuenta.
