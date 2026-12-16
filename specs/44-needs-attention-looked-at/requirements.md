# Requirements — F44 `needs-attention-looked-at`

Fuente de verdad: el `intent` de la feature 44 en `feature_list.json`. Contrato:
`../gastos-backend/docs/api-contract.md` → bloque `checked` de «`GET /api/needs-attention`»,
«`POST /api/needs-attention/checks`» y «`DELETE /api/needs-attention/checks/:id`»
(feature 73 del backend). Construye sobre la F43 (`specs/43-needs-attention/`).

Vocabulario: «dar por mirado» y «la marca» son las palabras del humano. El término del
harness `checks` no se usa para nada de esta feature; la ruta del backend se cita tal cual.

Los tres tipos que se pueden dar por mirados son `uncertainPurchases` (compras de
MyInvestor sin certeza), `doubtfulDeposits` (movimientos de depósito dudosos) y `gaps`
(tramos sin datos). Los otros cuatro (`ownershipDoubtful`, `ambiguousTransfers`,
`balanceMismatches`, `unparsedRows`) no.

## R1
El sistema DEBE tratar como fallo de carga (el estado de la F43: `Couldn't load what needs
your attention.` con `Try again`) una respuesta de `GET /api/needs-attention` sin bloque
`checked`, con alguna de sus tres listas ausente o mal formada, con un elemento sin `check`
(`id` entero, `note` texto o `null`, `checkedAt` texto), o cuyo `checked.total` no sea la
suma de sus tres listas.

## R2
MIENTRAS la pantalla `Needs attention` enseña una compra de MyInvestor sin certeza, un
movimiento de depósito dudoso o un tramo sin datos pendiente, el sistema DEBE mostrar en
ese elemento un botón `Mark as looked at`, junto a la frase `Can't be resolved from the app
yet.` que ya tenía.

## R3
El sistema NO DEBE mostrar `Mark as looked at` en los elementos de los otros cuatro tipos,
que conservan su enlace o su botón `Mark as reviewed` de la F43.

## R4
CUANDO el usuario pulsa `Mark as looked at`, el sistema DEBE abrir dentro de ese elemento un
campo de una línea `Note (optional)`, de 500 caracteres como mucho, con los botones `Save` y
`Cancel`, sin mandar nada al backend (`Cancel` lo cierra sin mandar nada).

## R5
CUANDO el usuario pulsa `Save`, el sistema DEBE mandar un único `POST /api/needs-attention/checks`
con `list`, los campos que identifican el elemento (`movementId` en los movimientos;
`accountId` o `productId`, `from` y `to` en los tramos) y `note` solo si el texto escrito,
sin espacios a los lados, no está vacío; ningún otro campo.

## R6
CUANDO un `POST` o un `DELETE` de una marca responde bien, el sistema DEBE volver a pedir
`GET /api/needs-attention` y pintar lo que traiga, sin quitar de la pantalla lo que había
mientras llega la respuesta.

## R7
MIENTRAS `checked.total` es mayor que 0, y solo entonces, el sistema DEBE mostrar debajo de
lo pendiente (o debajo de `Nothing needs your attention.` si no queda nada pendiente) un
apartado `Already looked at` con su número y un grupo por cada uno de los tres tipos con algo,
en el mismo orden y con el mismo título que en lo pendiente.

## R8
El sistema DEBE enseñar cada elemento del apartado `Already looked at` con los mismos datos
que tiene en lo pendiente, su nota si la tiene y la línea `Looked at on <día>`, con el día de
`checkedAt` en el calendario del navegador.

## R9
CUANDO el usuario pulsa `Remove mark` en un elemento de `Already looked at`, el sistema DEBE
mandar un único `DELETE /api/needs-attention/checks/:id` con el `check.id` de ese elemento,
sin pedir confirmación.

## R10
El sistema NO DEBE mandar ningún `POST` ni `DELETE` de una marca que no venga de pulsar
`Save` o `Remove mark`: abrir la pantalla, pulsar `Try again` y la nueva lectura tras una
importación solo hacen `GET`.

## R11
El sistema DEBE pintar lo pendiente y lo ya mirado solo con lo que diga la última lectura de
`GET /api/needs-attention`, sin guardar entre lecturas nada propio sobre qué está marcado.

## R12
SI un `POST` o un `DELETE` de una marca falla por algo que no es un 404 ni un 409 ENTONCES el
sistema DEBE dejar el elemento donde estaba y decir debajo de él `Couldn't save it as looked
at.` (al marcar) o `Couldn't remove the mark.` (al quitarla).

## R13
SI el `POST` responde 404 o 409, o el `DELETE` responde 404, ENTONCES el sistema DEBE decir
encima de las listas `The list had changed, so it has been read again.` y volver a pedir
`GET /api/needs-attention`.

## R14
El sistema DEBE dejar el informe de la importación igual que en la F43: sus grupos no
enseñan `Mark as looked at`, ni `Remove mark`, ni el apartado `Already looked at`.

## R15
El sistema DEBE escribir todos los textos nuevos en inglés y pintarlos solo con los alias de
color del tema oscuro, y `./init.sh` y `pnpm build` DEBEN terminar en verde.

## Procedencia

- R1 — (añadido) El humano no habló de respuestas mal formadas. Sigo la regla de la F43
  (una respuesta que no cumple el contrato es un fallo con `Try again`). El contrato dice que
  `checked` sale siempre, y el leader lo comprobó el 2026-12-07; por eso es obligatorio.
  Alternativa descartada: leerlo como vacío si falta (ocultaría un backend antiguo).
- R2 — (humano) «En cada compra de MyInvestor sin certeza, cada movimiento de depósito
  dudoso y cada tramo sin datos … hay una forma de darlo por mirado.» (añadido) Mantener la
  frase `Can't be resolved from the app yet.` al lado del botón: sigue siendo cierto que no
  se resuelve, solo se aparta.
- R3 — (humano) «Los otros cuatro tipos … se siguen resolviendo como hasta ahora y no tienen
  forma de darlos por mirados.»
- R4 — (delegado) «cómo se pide la nota» y «si pide confirmación»: un campo dentro del
  elemento que se abre al pulsar; el `Save` hace de confirmación. El tope de 500 es el del
  contrato (más daría un 400).
- R5 — (humano) «Al darlo por mirado puedo escribir una nota, o no escribir nada.» Qué se
  manda sale del contrato. Quitar espacios a los lados y no mandar `note` vacía es (delegado).
- R6 — (humano) «sale de la lista de pendientes, el total baja en uno y aparece en un
  apartado aparte» y «vuelve a la lista de pendientes y al total». (delegado) Hacerlo
  volviendo a leer en vez de mover el elemento en el navegador.
- R7 — (humano) «aparece en un apartado aparte de lo ya mirado» y «Si no he dado nada por
  mirado, el apartado … no sale o dice que está vacío». (delegado) Al final de la misma
  pantalla, abierto, y que no salga si está vacío.
- R8 — (humano) «veo cada elemento con su nota (si la puse) y el día en que lo marqué.»
- R9 — (humano) «Desde el apartado de lo ya mirado puedo quitar la marca.» (delegado) Sin
  confirmación.
- R10 — (humano) «Nada se da por mirado ni se desmarca sin que yo lo pida: abrir la pantalla
  o importar no marca nada.»
- R11 — (humano) «Si un tramo sin datos que marqué cambia … vuelve a salir como pendiente» y
  «Si algo marcado se resuelve solo … deja de salir también en el apartado». Lo hace el
  backend; la app solo lo enseña tal cual. También cubre «Con mis datos de hoy: 14
  pendientes … y nada dado por mirado», que no tiene test: lo revisa el reviewer con `GET`.
- R12 — (humano) «Si no se puede guardar o quitar una marca, la pantalla lo dice y el
  elemento se queda donde estaba.»
- R13 — (humano) «Si la lista había cambiado mientras tanto (ya estaba marcado o ya no
  existe), lo dice y la vuelve a leer.» Qué códigos son ese caso sale del contrato.
- R14 — (humano) «Tocar el apartado Needs attention del informe de la importación» está en
  lo que no quiere.
- R15 — (humano) «Textos en inglés, en el tema oscuro, y ./init.sh y pnpm build en verde.»
