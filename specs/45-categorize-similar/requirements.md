# Requirements — F45 `categorize-similar`

Fuente de verdad: el `intent` de la feature 45 en `feature_list.json` (borrador aprobado:
`progress/explorations/categorize-similar-borrador.md`). Contrato:
`../gastos-backend/docs/api-contract.md` → «`GET /api/movements/:id/similar`» y
«`PATCH /api/movements`» (feature 74 del backend; hoja aprobada en
`../gastos-backend/specs/74-categorize-similar/decisions.md`).

Entrada real comprobada por el spec-author el 2026-12-16 (GET de solo lectura):
`GET /api/movements/43306/similar` → `matchText: "frutas y verduras tres"`, 24 elementos,
los 24 con `categoryName: "Supermercado"` y `categorySource: "rule"`, con exactamente los
ocho campos del contrato por elemento (sin `type`). `GET /api/movements/999999999/similar`
→ 404. El movimiento 43306 tiene hoy `Supermercado` puesto por regla.

Decisión del humano del 2026-12-16 (pregunta A del borrador): esta pregunta **sustituye** a
la de la feature 34 (`OtherMovementsQuestion`, la que ofrecía crear una regla al cambiar a
mano una categoría). Las reglas se siguen creando con `Create rule` en `Review`, en
`Movements` y desde `Rules`.

Vocabulario: «los de lo mismo» y «la pregunta» son palabras del humano. `similar` aparece
solo como nombre de la ruta del contrato y en identificadores de código que la nombran.
«El movimiento tocado» = el movimiento cuya categoría acaba de cambiar el humano.
«Los marcados» = los elementos de la lista con su casilla marcada.

## R1
CUANDO el cambio de categoría de **un solo** movimiento en `Movements` o en `Review`
(`PATCH /api/movements/:id`) termina bien con una categoría (no `null`), el sistema DEBE
pedir una sola vez `GET /api/movements/<id del movimiento tocado>/similar`.

## R2
El sistema DEBE dejar fuera de la lista, y del número que la acompaña, los elementos cuyo
`categoryId` sea igual a la categoría que se acaba de poner.

## R3
SI la respuesta trae `matchText: null`, o la lista queda vacía tras R2, ENTONCES el sistema
NO DEBE pintar ninguna pregunta ni ningún texto nuevo.

## R4
CUANDO tras R2 queda al menos un elemento, el sistema DEBE pintar la pregunta debajo de la
línea del cambio y de su `Undo` (dentro del bloque que se queda bajo la barra superior), con
el número de elementos, el texto `matchText` y el nombre de la categoría puesta, y con la
lista entera de elementos visible en un recuadro con barra de desplazamiento propia, sin
haber mandado ninguna escritura más que la del movimiento tocado.

## R5
El sistema DEBE pintar en cada elemento de la lista su casilla, su fecha, su descripción, su
importe con el signo del tipo del movimiento tocado (gasto en negativo), su categoría de
ahora (`No category` si no tiene) y de dónde salió (`Set by you` para `manual`,
`Set by a rule` para `rule`, `Set when the import was closed` para `closing`, nada si no
tiene categoría).

## R6
CUANDO se pinta la pregunta, el sistema DEBE dejar marcados todos los elementos salvo los de
`categorySource: "manual"`, y cada casilla DEBE poder marcarse y desmarcarse; el botón de
aceptar DEBE decir cuántos marcados hay (`Change 23 movements`) y quedar desactivado con 0.

## R7
CUANDO el usuario pulsa el botón de aceptar, el sistema DEBE mandar `PATCH /api/movements`
con un cuerpo de **solo** `ids` (los marcados, sin el movimiento tocado) y `categoryId` (la
categoría puesta), en peticiones de 200 ids como mucho, una detrás de otra.

## R8
CUANDO termina el envío de R7 con al menos una petición aceptada, el sistema DEBE volver a
pedir la lista de la pantalla abierta (`Review`: la página y el número sin categoría;
`Movements`: el mes) sin quitar la línea del cambio ni su `Undo`, que sigue deshaciendo
solo el movimiento tocado.

## R9
CUANDO todas las peticiones de R7 son aceptadas, el sistema DEBE sustituir la pregunta por
la línea `Changed 23 other movements to <categoría>.` (`1 other movement` en singular).

## R10
CUANDO el usuario pulsa `No, only this one`, hace otra escritura en la misma pantalla
(otro cambio de categoría, `Undo`, confirmar, excluir), abre `Create rule` o sale de la
pantalla, el sistema DEBE cerrar la pregunta sin mandar ninguna petición más.

## R11
El sistema NO DEBE mandar `POST /api/category-rules` ni `GET /api/category-rules/preview`
como consecuencia de cambiar la categoría de un movimiento, ni pintar la pregunta de la
feature 34 (`OtherMovementsQuestion`), diga el usuario que sí o que no.

## R12
CUANDO se pone una categoría a varias filas a la vez con la barra de selección de `Review`,
el sistema NO DEBE pedir `GET /api/movements/:id/similar`.

## R13
SI `GET /api/movements/:id/similar` falla o su respuesta no cumple el contrato ENTONCES el
sistema DEBE dejar el movimiento tocado con la categoría ya guardada y pintar, en el sitio de
la pregunta, `Couldn't check for other movements like this one.`

## R14
SI una petición de R7 es rechazada o no llega ENTONCES el sistema DEBE no mandar las que
faltan y sustituir la pregunta por
`Changed 200 of 370 movements to <categoría>. Couldn't change the other 170.`, sin
deshacer las peticiones que ya fueron aceptadas.

## R15
MIENTRAS se mandan las peticiones de R7, el sistema DEBE tener desactivados los botones de
la pregunta y los controles de cambio de la lista de la pantalla, y un segundo clic en
aceptar NO DEBE mandar nada.

## Procedencia

- R1 — (humano) «Pongo una categoría a un movimiento en Movements o en Review y, si hay
  otros de lo mismo…» y que_quiero «Cuando pongo una categoría a un movimiento…». Que sea
  tras el `PATCH` aceptado y no antes es (delegado, «cómo se hace la pregunta»): si el
  cambio falla no hay nada que ofrecer.
- R2 — (humano) «Los que ya tienen la categoría que acabo de poner no salen en la lista ni
  cuentan.»
- R3 — (humano) «Si no hay otros de lo mismo (o el movimiento no admite categoría), no me
  pregunta nada.» y que_quiero «Si no tiene otros de lo mismo, que no me pregunte nada.»
- R4 — (humano) «…la app me dice cuántos son y me enseña cuáles, antes de cambiar ninguno.»
  El sitio (bajo la línea del cambio, como la pregunta de la F34) y la lista abierta en un
  recuadro con desplazamiento son (delegado) «en la propia línea o en una ventana, y cómo
  se ve la lista cuando es larga». Que salga también el texto `matchText` es (añadido):
  dice al humano por qué esos son «de lo mismo». ← REVISAR EN APROBACIÓN (punto 🔴 1).
- R5 — (humano) «En la lista veo de cada uno su fecha, su descripción, su importe, su
  categoría de ahora y de dónde salió». Los textos exactos en inglés son (delegado). No se
  enseña la cuenta: el humano no la nombró.
- R6 — (humano) «De entrada están todos marcados menos los que puse yo a mano, y puedo
  marcar y desmarcar cada uno.» Que el botón diga cuántos y se desactive con 0 es
  (delegado, textos).
- R7 — (humano) «Si digo que sí, cambian solo los marcados» y «Con más de 200 van en varias
  peticiones». Cuerpo de solo `ids` y `categoryId` sostiene «Ninguna suma cambia» (el
  contrato garantiza que `categoryId` no mueve sumas; `excludedFromTotals` sí las movería).
  No volver a mandar el movimiento tocado es (añadido, técnico): ya está guardado con esa
  categoría y como puesto a mano.
- R8 — (humano) «Los desmarcados se quedan como estaban» se ve porque la pantalla vuelve a
  leer lo que dice el backend. Que el `Undo` de la línea siga ahí y deshaga solo el tocado
  es (añadido) ← REVISAR EN APROBACIÓN (punto 🔴 3).
- R9 — (humano) «…y veo cuántos han cambiado.» Texto (delegado).
- R10 — (humano) «Si digo que no, solo ha cambiado el movimiento que toqué.» y que_no_quiero
  «Que se cambie ningún movimiento sin que yo diga que sí.» Cerrarla sin mandar nada al
  hacer otra cosa en la pantalla es (añadido), como hacía la pregunta de la F34
  ← REVISAR EN APROBACIÓN (punto 🔴 6).
- R11 — (humano) «No se crea ninguna regla, diga que sí o que no.», que_no_quiero «Que se
  cree ninguna regla.» y la respuesta del 2026-12-16 (la pregunta sustituye a la de la
  F34). Retirar el código y las comprobaciones de la F34 es la consecuencia
  ← REVISAR EN APROBACIÓN (punto 🔴 2).
- R12 — (humano) que_no_quiero «Que pregunte al poner una categoría a varios movimientos
  seleccionados a la vez: solo al poner la de uno.»
- R13 — (humano) «Si no se puede consultar cuáles son de lo mismo, la categoría del
  movimiento que toqué se queda guardada igual, y la app me dice que no pudo comprobar si
  hay otros.» Tratar una respuesta que no cumple el contrato como fallo es (añadido,
  técnico), como en la F43.
- R14 — (humano) «Si al cambiar los marcados algo falla, la app me dice cuántos se cambiaron
  y cuántos no. … las que ya salieron bien no se deshacen.» Dejar de mandar las que faltan
  tras el primer fallo es (añadido) ← REVISAR EN APROBACIÓN (punto 🔴 4).
- R15 — (añadido) El humano no dijo qué pasa si toca otra fila mientras se mandan los
  marcados. Propongo bloquearlo esos segundos ← REVISAR EN APROBACIÓN (punto 🔴 5).

Frases del `intent` sin requirement propio:

- «Ninguna suma cambia; solo el reparto por categoría.» — la garantiza el backend; la parte
  del frontend es el cuerpo de R7.
- «Con mis datos de hoy: … 24 de lo mismo» — la cubren R1-R4; se comprueba a mano con el
  backend en marcha (GET de solo lectura), eligiendo una categoría **distinta** de
  `Supermercado` (con `Supermercado` los 24 quedan fuera por R2 y no hay pregunta).
- «Textos en inglés, en el tema oscuro, y ./init.sh y pnpm build en verde.» — estándar del
  proyecto; check de tipos, lint, formato, tests, build y `./init.sh`.
