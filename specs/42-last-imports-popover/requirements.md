# Requirements — F42 `last-imports-popover`

Fuente de verdad del QUÉ: el bloque `intent` de la feature 42 en `feature_list.json`.
Fuente de verdad de la API: `../gastos-backend/docs/api-contract.md`, sección
«`GET /api/last-imports`» (feature 69 del backend, `done`, migraciones aplicadas a la base
real). Sin parámetros. Devuelve `asOf`, `accounts` (`accountId`, `bank`, `alias`,
`dataUntil`, `importedAt`, `expectedMonthly`, `gaps`) y `products` (`productId`, `bank`,
`name`, `type`, `maturityDate`, `dataUntil`, `importedAt`, `expectedMonthly`, `gaps`).
Tipos de producto: `fund`, `etf`, `managed_portfolio`, `deposit`, `savings_account`.
Cada tramo de `gaps` es `{ from, to }`, fechas `YYYY-MM-DD`. Una base vacía es 200 con
las dos listas vacías; no hay errores propios, solo el 500 genérico.

«El botón» = el botón pequeño nuevo junto a `Import` en la barra de arriba.
«La ventana» = la ventana emergente que abre el botón.
«Una línea» = la de una entrada de `accounts` o de `products`.
Los textos exactos de pantalla están en `design.md §4`; los requirements los citan.
Toda fecha se formatea con `formatDate` de `src/shared/money.ts`.

## R1
El sistema DEBE pintar en la barra de arriba, justo a la derecha del botón `Import`, un
botón con solo el icono `CalendarClock`, con nombre accesible y `title` `Last imports`, y
`aria-expanded` a `true` mientras la ventana está abierta y a `false` mientras está
cerrada.

## R2
CUANDO el usuario pulsa el botón con la ventana cerrada, el sistema DEBE abrir debajo de
él la ventana, con `role="dialog"`, nombre accesible `Last imports` y el título visible
`Last imports`.

## R3
CUANDO se abre la ventana, el sistema DEBE pedir `GET /api/last-imports` exactamente una
vez por apertura, sin cuerpo ni querystring; ni al montar la barra ni al cargar la
aplicación se pide (solo al abrir y con `Try again`, R13).

## R4
CUANDO, con la ventana abierta, el usuario pulsa fuera de la ventana y fuera del botón, o
vuelve a pulsar el botón, el sistema DEBE cerrar la ventana.

## R5
CUANDO, con la ventana abierta, el usuario pulsa `Escape`, el sistema DEBE cerrar la
ventana y dejar el foco en el botón.

## R6
MIENTRAS la respuesta de la apertura en curso no ha llegado, el sistema DEBE enseñar en la
ventana `Loading…` y ninguna línea.

## R7
CUANDO llega la respuesta con alguna cuenta o producto, el sistema DEBE agrupar las líneas
por banco, con el nombre legible del banco (`bankLabel`) como cabecera, los bancos en
orden alfabético de su `bank` y, dentro de cada banco, primero las cuentas y después los
productos, cada lista en el orden en que llega.

## R8
El sistema DEBE pintar en cada línea su nombre (el `alias` de la cuenta; el `name` del
producto seguido de su tipo, `design.md §4`) y debajo el texto
`Data until <dataUntil> · Imported <importedAt>`.

## R9
CUANDO una línea trae `gaps` no vacío, el sistema DEBE pintar debajo de ella una línea
por tramo, en el orden en que llegan, con el texto `Missing <from> – <to>` y el color
ámbar del tema (`text-warning`).

## R10
CUANDO una línea trae `expectedMonthly` a `false`, el sistema DEBE pintar, en lugar de
`Data until …`, el texto `No monthly file · Matures on <maturityDate>` (o
`No monthly file` si `maturityDate` es `null`), sin ningún tramo debajo.

## R11
SI una línea trae `dataUntil` a `null` (con `expectedMonthly` a `true`) o `importedAt` a
`null` ENTONCES el sistema DEBE pintar en su lugar `No data yet` o `Never imported`
respectivamente, nunca una fecha, un `0` ni un `—`.

## R12
SI la petición falla o la respuesta no cumple el contrato (`design.md §3`) ENTONCES el
sistema DEBE enseñar en la ventana `Couldn't load the last imports.` y un botón
`Try again`, sin ninguna línea.

## R13
CUANDO el usuario pulsa `Try again`, el sistema DEBE volver a pedir
`GET /api/last-imports` una vez, con la ventana abierta.

## R14
CUANDO llega la respuesta con `accounts` y `products` vacíos, el sistema DEBE enseñar en
la ventana `No accounts or products yet.`

## R15
MIENTRAS la pantalla mide menos de 768 px de ancho, el sistema DEBE pintar la ventana a lo
ancho de la pantalla, debajo de la barra de arriba y con 12 px de margen a cada lado, sin
que ninguna parte quede fuera de la pantalla, y con desplazamiento vertical propio si su
contenido pasa del 70 % del alto.

## Procedencia

- R1 — (humano) «Junto al botón Import de la barra de arriba hay un botón pequeño».
  El icono, que sea solo icono, su sitio a la derecha de `Import` y el texto `Last imports`
  son (delegado: «el icono y el texto exactos del botón») ← REVISAR EN APROBACIÓN.
- R2 — (humano) «al pulsarlo se abre una ventana emergente con las últimas importaciones».
- R3 — (añadido) El humano no dijo cuándo se piden los datos. Decido pedirlos cada vez que
  se abre: así salen frescos tras una importación sin tocar el store de `import` («no
  cambiar cómo funciona el botón Import») y no se añade ninguna petición al cargar la
  aplicación (los e2e existentes interceptan toda `/api` no prevista) ← REVISAR EN
  APROBACIÓN.
- R4 — (humano) «se cierra al pulsar fuera». Que volver a pulsar el botón también la
  cierre es (añadido), lo normal en un botón que abre y cierra.
- R5 — (humano) «o con Escape». Dejar el foco en el botón es (añadido), para que el
  teclado no se pierda.
- R6 — (añadido) El humano no dijo qué se ve mientras llega la respuesta. Igual que el
  resto de la app.
- R7 — (humano) «agrupadas por banco». El orden de bancos y que las cuentas vayan antes
  que los productos son (delegado: «el texto exacto de cada línea»).
- R8 — (humano) «una línea por cada cuenta y otra por cada producto vivo … con hasta qué
  fecha hay datos y qué día se importó por última vez». Textos: (delegado).
- R9 — (humano) «Si una cuenta o un producto tiene huecos (tramos sin datos), lo veo en
  su línea con las fechas de cada hueco, resaltado en ámbar». Enseñar **todos** los tramos
  (un producto puede traer varios) es (añadido) ← REVISAR EN APROBACIÓN.
- R10 — (humano) «Un producto que no se espera cada mes (un depósito con vencimiento) dice
  que no lleva archivo mensual, en vez de enseñar huecos o una fecha vacía». Añadir la
  fecha de vencimiento es (añadido) ← REVISAR EN APROBACIÓN.
- R11 — (humano) «Si una cuenta o un producto nunca se importó o no tiene datos, la línea
  lo dice con palabras; nunca una fecha inventada ni un cero». Textos: (delegado).
- R12 — (humano) «Si la consulta falla, la ventana dice que no se pudo cargar y deja
  reintentar». Tratar una respuesta que no cumple el contrato como un fallo es (añadido),
  igual que en el resto de servicios (`ValidationError`).
- R13 — (humano) «y deja reintentar».
- R14 — (humano) «si no hay cuentas ni productos, lo dice».
- R15 — (delegado) «Cómo se ve la ventana en una pantalla estrecha». 768 px es el mismo
  corte en el que la barra lateral pasa a solo iconos (`md:` de Tailwind,
  `src/shared/components/AppSidebar.vue`) ← REVISAR EN APROBACIÓN.
- «Textos en inglés, fechas como en el resto de la app, en claro y en oscuro, y pnpm
  type-check, lint, test:unit, build e ./init.sh en verde» (humano, frase «[propuesto por
  el leader]» aprobada): no es un `R<n>` propio. Los textos están fijados en
  `design.md §4` y las fechas pasan por `formatDate` (R8-R11). La app **solo tiene tema
  oscuro** (`docs/conventions.md` §La app es solo oscura): «en claro» no aplica, y los
  colores son alias ya medidos sobre `--surface-card` en `src/assets/theme-dark.css`
  (`--warning`, `--ink-strong`, `--ink-body`, `--ink-muted`). Los comandos son un check.
- «Ninguna pantalla nueva ni entrada nueva en el menú» (`que_no_quiero`): no se toca
  `src/router/` ni `AppSidebar.vue`. Lo vigilan los tests existentes de `AppSidebar` y de
  `AppShell`.
- «Cambiar cómo funciona el botón Import ni su ventana de importación» (`que_no_quiero`):
  no se tocan `ImportButton.vue`, `ImportDialog.vue` ni `store.ts` de `import`. Lo vigilan
  sus tests existentes, que siguen pasando sin cambios.
- «Productos cerrados o vencidos en la lista: el backend no los manda» (`que_no_quiero`):
  el frontend pinta lo que llega y no filtra; la regla es del backend (feature 69).
