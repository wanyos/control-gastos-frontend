# Requirements — F43 `needs-attention`

Fuente de verdad del QUÉ: el bloque `intent` de la feature 43 en `feature_list.json`
(aprobado por el humano el 2026-12-03; contexto en
`progress/explorations/needs-attention-borrador.md`).

Fuente de verdad de la API (no se copia aquí, se cita):
`../gastos-backend/docs/api-contract.md`

- «`GET /api/needs-attention`» (feature 72 del backend): siete listas
  (`ownershipDoubtful`, `uncertainPurchases`, `doubtfulDeposits`, `balanceMismatches`,
  `unparsedRows`, `ambiguousTransfers`, `gaps`) y `total`. Sin parámetros. Solo un 500
  genérico como error.
- El bloque `needsAttention` del informe de «`POST /api/import`»: las mismas siete listas
  con solo lo nuevo, `newCount`, `pendingTotal` (int o `null`) y `error` (solo si falló).
- «`PATCH /api/import/warnings/balance-mismatches/:id`» y
  «`PATCH /api/import/warnings/unparsed-rows/:id`», con cuerpo `{ "status": "reviewed" }`.

Vocabulario de este documento (descripciones, no términos nuevos):

- «La pantalla» = la pantalla nueva `Needs attention`, ruta `/needs-attention`.
- «El bloque del informe» = la parte nueva del informe de la importación (paso
  `finished` de `ImportDialog`) que pinta `needsAttention`.
- «Un tipo» = una de las siete listas del contrato. «Un elemento» = una entrada de una
  lista (un grupo de `ambiguousTransfers` y un tramo de `gaps` son un elemento cada uno).
- Los textos exactos de pantalla están en `design.md §4`; los requirements los citan.

## R1
CUANDO termina una importación cuyo `needsAttention` llega sin `error`, el sistema DEBE
pintar en el bloque del informe la frase de recuento de `design.md §4.1` que corresponde
a sus `newCount` y `pendingTotal`: lo nuevo y el total si `newCount > 0`; que no hay
nada nuevo y cuántos quedan de antes si `newCount = 0` y `pendingTotal > 0`; que no hay
nada que mirar si los dos son `0`.

## R2
CUANDO termina una importación con `newCount > 0`, el sistema DEBE pintar en el bloque
del informe los elementos nuevos agrupados por tipo, solo los tipos con algún elemento,
en el orden de `design.md §4.2`, cada grupo con su título y su número, cada elemento con
el contenido de `design.md §4.3`, hasta 10 por tipo seguidos de `and N more`, y sin
ningún botón ni enlace dentro de los grupos.

## R3
SI el `needsAttention` del informe trae `error`, falta o no cumple el contrato ENTONCES
el sistema DEBE pintar en el bloque del informe `Couldn't check what needs your
attention.` en lugar de la frase de R1 y de los grupos de R2, y dejar el resto del
informe (titular, contadores, archivos, secciones de la feature 14) igual que sin bloque.

## R4
MIENTRAS el bloque del informe tiene `pendingTotal` distinto de `0` (incluido el caso
de R3), el sistema DEBE pintar el enlace `See everything that needs attention`, que al
pulsarlo cierra la ventana de la importación y abre la pantalla.

## R5
El sistema NO DEBE pintar en el informe la línea propia de la feature 35
(`N new doubtful movements: say in Transfers…`) ni pedir `GET /api/movements?ownership=doubtful`
antes y después de importar para calcularla.

## R6
El sistema DEBE ofrecer la pantalla en la ruta `/needs-attention`, con una entrada
`Needs attention` en el menú lateral, la primera del grupo `Manage` (antes de `Review`),
sin ningún número al lado.

## R7
CUANDO se abre la pantalla, o termina una importación mientras la pantalla ya tiene
datos cargados, el sistema DEBE pedir `GET /api/needs-attention` una vez y, mientras no
llega la respuesta, enseñar `Loading…` y ningún grupo.

## R8
CUANDO llega la respuesta con `total > 0`, el sistema DEBE pintar la frase de total de
`design.md §4.1` y, debajo, un grupo por cada tipo con algún elemento, en el orden de
`design.md §4.2`, con su título y su número, y ningún grupo para un tipo vacío.

## R9
El sistema DEBE pintar cada elemento de la pantalla con el contenido de su tipo que
fija `design.md §4.3`.

## R10
El sistema DEBE pintar en cada elemento de `ownershipDoubtful` y de `ambiguousTransfers`
un enlace `Open Transfers` que lleva a la ruta `/transfers`.

## R11
CUANDO el usuario pulsa `Mark as reviewed` en un elemento de `balanceMismatches` o de
`unparsedRows`, el sistema DEBE mandar el `PATCH` de su tipo con `{ "status": "reviewed" }`
y, si responde 200, quitar ese elemento de la pantalla y restar 1 al total y al número
de su grupo.

## R12
SI el `PATCH` de R11 falla ENTONCES el sistema DEBE dejar el elemento donde estaba, con
su botón de nuevo pulsable, y pintar debajo `Couldn't mark it as reviewed.`

## R13
El sistema DEBE pintar en cada elemento de `uncertainPurchases`, `doubtfulDeposits` y
`gaps` la frase `Can't be resolved from the app yet.` y ningún botón.

## R14
El sistema DEBE pintar en cada elemento de `doubtfulDeposits` un enlace
`See it in Movements` que lleva a `/movements?month=<YYYY-MM>`, con el mes de su
`bookingDate`.

## R15
CUANDO llega la respuesta con `total = 0`, el sistema DEBE enseñar
`Nothing needs your attention.` y ningún grupo.

## R16
SI la petición de R7 falla o la respuesta no cumple el contrato (`design.md §3`)
ENTONCES el sistema DEBE enseñar `Couldn't load what needs your attention.` y un botón
`Try again` que vuelve a pedir `GET /api/needs-attention` una vez.

## Procedencia

- R1 — (humano) «el informe dice cuántas cosas nuevas hay que mirar y cuántas quedan
  pendientes en total» y «Si la importación no trajo nada nuevo, el informe lo dice; si
  quedan cosas pendientes de antes, dice cuántas». La frase cuando no queda nada (los
  dos a `0`) es (añadido): el humano no lo dijo, y sin ella el bloque quedaría vacío.
- R2 — (humano) «enseña las nuevas agrupadas por tipo». (delegado: «Cómo se ve cada
  elemento»): mismo contenido que en la pantalla, sin acciones. El tope de 10 por tipo
  con `and N more` es (añadido), igual que las listas del informe de la feature 14
  (`LIST_ITEMS_VISIBLE`) ← REVISAR EN APROBACIÓN. Que el informe no tenga botones es
  (añadido): el humano pidió resolver «desde la propia lista».
- R3 — (humano) «Si el backend no pudo calcular qué hay que mirar, el informe lo dice con
  palabras («no se pudo comprobar»), nunca «no hay nada que mirar», y la importación se
  ve guardada igual que siempre». Tratar igual un bloque que falta o no cumple el
  contrato es (añadido): así una deriva del contrato no deja ilegible un informe cuya
  importación ya se guardó.
- R4 — (humano) «Desde el informe de la importación se puede ir a ese sitio». Ocultar el
  enlace cuando no queda nada pendiente es (añadido): llevaría a una pantalla vacía.
- R5 — (añadido) El humano no lo dijo. La línea de la feature 35 cuenta los dudosos de
  cuenta propia nuevos con dos lecturas propias; el bloque nuevo trae lo mismo en
  `ownershipDoubtful`. Dejar las dos sería decir lo mismo dos veces con dos cálculos
  que pueden no coincidir ← REVISAR EN APROBACIÓN.
- R6 — (humano) «Hay un sitio de la app donde veo todo lo pendiente». (delegado: «Dónde
  vive el sitio … y si el menú enseña el número de pendientes»): pantalla nueva, primera
  del grupo `Manage`, sin número. Sin número porque pedirlo en cada pantalla obliga a
  hacer una petición más al cargar cualquier pantalla y a tocar las 18 pruebas en
  navegador, que cortan toda llamada no prevista ← REVISAR EN APROBACIÓN.
- R7 — (humano) «Lo que resuelvo deja de salir la siguiente vez que abro la lista».
  Pedirla otra vez tras una importación con la pantalla abierta es (añadido): el botón
  `Import` está en la barra de arriba, y sin eso la pantalla quedaría vieja (mismo patrón
  que `Overview` y `Investments`, `src/features/import/store.ts`).
- R8 — (humano) «separado en los siete tipos que da el backend, con el total. Un tipo sin
  nada no se enseña». El orden de los tipos (primero los que se resuelven, después los
  que no) es (delegado: «Cómo se ve cada elemento») ← REVISAR EN APROBACIÓN.
- R9 — (delegado) «Cómo se ve cada elemento de la lista (qué datos de cada movimiento, de
  cada aviso, de cada tramo sin datos)». Tabla en `design.md §4.3`.
- R10 — (humano) «Un movimiento dudoso de cuenta propia y un traspaso por enlazar llevan a
  la pantalla Transfers». (delegado: «Si el enlace a Transfers lleva al movimiento
  concreto o solo a la pantalla»): solo a la pantalla; ir al movimiento concreto obliga a
  cambiar `Transfers`, y el humano pidió no cambiar cómo se resuelve allí
  ← REVISAR EN APROBACIÓN.
- R11 — (humano) «Un descuadre de saldo y una fila que no se pudo leer se pueden marcar
  como revisados desde la propia lista, y al hacerlo dejan de salir». Sin nota, sin
  pregunta antes y sin deshacer: (añadido) ← REVISAR EN APROBACIÓN.
- R12 — (añadido) El humano no dijo qué pasa si marcar falla. «Nunca se marcan solos»
  (humano) lo cubre R11: solo se manda el `PATCH` al pulsar el botón.
- R13 — (humano) «Las compras de MyInvestor sin certeza, los depósitos dudosos y los
  tramos sin datos se ven en la lista con una frase que dice que hoy no se pueden
  resolver desde la app, sin botón ni enlace que no lleve a nada».
- R14 — (humano) «Un depósito dudoso lleva además a Movements, abierta en el mes de ese
  movimiento». El parámetro `month` es el que ya lee `Movements`
  (`src/features/statement/filters.ts`, `fromRouteQuery`).
- R15 — (humano) «Si no hay nada pendiente, la lista lo dice».
- R16 — (humano) «Si la consulta falla, la lista dice que no se pudo cargar y deja
  reintentar». Tratar una respuesta que no cumple el contrato como un fallo es (añadido),
  igual que en el resto de servicios (`ValidationError`); también que `total` no sea la
  suma de las siete listas (`design.md §3`).
- «Con mis datos de hoy salen 14 pendientes: 9 compras de MyInvestor sin certeza y 5
  tramos sin datos» (humano): no es un `R<n>` propio. Es R8 con los datos reales; lo
  comprueba el reviewer a mano con el backend en marcha (no cabe en un check: depende de
  la base de ese día).
- «Textos en inglés, en el tema oscuro, y ./init.sh y pnpm build en verde» (humano,
  frase «[propuesto por el leader]» aprobada): no es un `R<n>` propio. Los textos están
  fijados en `design.md §4`; la app solo tiene tema oscuro (`docs/conventions.md` §La app
  es solo oscura) y los colores son alias del tema; los comandos son un check.
- «Que la app resuelva nada sola» (`que_no_quiero`): ningún `PATCH` sale sin un clic
  (R11); lo vigila el test de que abrir la pantalla solo hace un `GET`.
- «Cambiar ninguna suma ni ninguna cifra de otras pantallas» (`que_no_quiero`): la
  feature solo lee `GET /api/needs-attention` y escribe los dos `PATCH` de avisos, que
  no entran en ninguna suma (contrato). No se toca ningún store de cifras.
- «Cambiar cómo se resuelve hoy cada cosa en Transfers» (`que_no_quiero`): no se toca
  `src/features/transfers/`.
- «Inventarse una forma de resolver las compras sin certeza, los depósitos dudosos o los
  tramos sin datos» (`que_no_quiero`): R13, ningún botón.
- Tamaño: 16 requirements, uno por encima del tope orientativo de ~15. No se parte:
  informe y pantalla pintan los mismos elementos con el mismo componente, y partirlos
  dejaría el informe sin adónde enlazar (R4). Dicho en `decisions.md`.
