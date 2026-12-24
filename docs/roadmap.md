# Roadmap — por dónde va el frontend

> **Para qué sirve este archivo:** para saber en dos minutos **dónde estás**,
> **qué viene después** y **por qué en ese orden**. Es el mapa del recorrido
> completo, no el detalle de ninguna parada.
>
> **Última revisión:** 2026-10-16.

## Este documento frente a los otros

| Documento | Responde a | Alcance temporal |
|---|---|---|
| `../docs/ideas.md` (workspace) | ¿Qué quiero que haga la app? | Producto, sin fecha |
| **`docs/roadmap.md`** (este) | **¿Por dónde voy y qué falta?** | **Todo el recorrido** |
| [`feature_list.json`](../feature_list.json) | ¿Qué hace exactamente la feature N? | Una feature |
| [`progress/current.md`](../progress/current.md) | ¿En qué quedó la última sesión? | Una sesión |
| [`progress/history.md`](../progress/history.md) | ¿Qué pasó y cuándo? | Bitácora, append-only |

**Regla de convivencia:** este archivo **no repite** el contenido de los otros,
enlaza a ellos. Si una etapa necesita más de cinco líneas aquí, es que su sitio
es el `intent` de una feature.

---

## Dónde estás ahora mismo 📍

**Ya hay aplicación, y ya escribe.** 31 features cerradas (la última, la F31, el
2026-10-16). Las pantallas que existen: **Patrimonio** (F9), **Review** con su cola,
filtros y búsqueda (F15) y sus acciones de categorizar y confirmar (F16), **Rules** con
las reglas de categorización y su previsualización (F17, F18) y el resultado de
aplicarlas (F30), el **botón de importar** con su informe (F13, F14), el **extracto mes
a mes** en `/movements` con sus filtros, su búsqueda, la corrección de categoría desde
la propia línea, el marcado en bloque de lo que no cuenta en las sumas y el interruptor
que esconde ese ruido (F19, F20, F21, F22, F23, F29), **Transfers** en `/transfers`,
para revisar las parejas de traspaso, deshacer las falsas y emparejar las dudosas (F24)
y **Overview** en `/overview`, el mes de un vistazo (F25) con los veinticuatro meses
anteriores debajo (F26). El aviso de lo último hecho y su `Undo` se ven desde donde
estés (F27), los textos repetidos están resueltos (F28) y cada movimiento de depósito
dice cuánto cuenta (F31). Etapas E0 a E7 cerradas; **la E8 está a medias**.

**Al día el 2026-12-17: 48 features cerradas** (la última, la F48, el 2026-12-17). Desde
la F31 se añadieron: las reglas propuestas en `Rules` (F33) y ofrecer una regla al
cambiar una categoría a mano (F34); los dudosos de dinero propio en `Transfers` (F35);
`My accounts`, la tabla de tus cuentas (F36); `Expenses by category`, que sustituyó a
`Monthly cost` de la F32 (F37); `Investments`, con lo que gana o pierde cada inversión y
cada depósito (F38 a F40); el menú lateral en dos grupos (F41); la ventana de las
últimas importaciones junto a `Import` (F42); y `Needs attention`, lo pendiente de
mirar tras cada importación, con la opción de dar por mirado lo que no se puede
resolver desde la app (F43, F44); ofrecer la misma categoría a los demás movimientos de
lo mismo (F45); la fecha de cada cuenta en `Net Worth` (F46); buscar en todos los meses
desde `Movements` (F47); y la explicación de qué es una categoría y una regla, en `Rules` (F48). El detalle de cada una, en `progress/history.md`.

**Sin feature, el 2026-10-16**, en una revisión del humano con Claude: importar
vuelve a pedir la lista que tienes delante (`Review`, `Movements`, `Transfers` y
las cuentas del desplegable); un fallo de red al escribir recarga en vez de dar
por hecho que no se escribió (cabo 9, segunda mitad); las peticiones tienen un
tiempo límite de 30 s salvo la importación; una dirección desconocida va a
`Net Worth`; la barra lateral se queda con los iconos en pantallas pequeñas; y
`Review` tiene el botón `Close everything pending…`, que da una categoría a todo
lo que no la tiene y confirma todo lo pendiente de una vez
(`POST /api/movements/confirm-all` del backend, mismo día). Está en la guía,
sección `Review`, pasos 20 a 22.

**Lo siguiente en la E8**: los recurrentes (traspaso `../docs/handoff-recurrentes.md`,
backend primero). Detalle en la sección de la E8. *(Nota del 2026-10-17: el backend los
sirve desde su feature 58 y el frontend los enseña en la pantalla `Monthly cost`, feature 32.)* *(Nota del 2026-10-25: la F37 quitó `Monthly cost` y la sustituyó por `Expenses by category`, el gasto por categoría en un mes o un año, fijo y variable.)*

**El ruido de las sumas está resuelto en el extracto.** La **F22** (cerrada el
2026-09-29) permite marcar movimientos como que no cuentan, de uno en uno o en bloque, y
**los 29 apuntes de depósito ya están marcados**: el histórico pasa de 446.014 / 439.372 € *(Nota del 2026-10-16: ya no llevan la marca; desde la feature 57 del backend cuentan solo por sus intereses.)*
a **170.512 / 154.522 €**, y julio de 2026 de 57.948 / 59.096 € a **2.785,90 /
4.096,05 €**. Lo que se le pidió al backend para esto (el traspaso `handoff-sumas-honestas.md`, cerrado
y borrado el 2026-10-05) lo sirve la **feature 49 del backend** (respuestas con `excludedFromTotals`, filtros
`transfer=only|none` y `excluded=only|none`, y escritura de la marca). Y desde la **F23**
(cerrada el 2026-09-30) ese ruido además se **esconde**: la lista y las cifras por fin
cuentan lo mismo. **La E8, los dashboards, hereda estas cifras**, que ya son las buenas:
**ya no está bloqueada por las sumas**, se resolvió con las F22 y F23.

**Lo que queda abierto:**

- ⚠️ **La comparación «mes habitual» de `Overview` tiene un límite conocido.** Enero de
  2026 sale «53,5 % menos de lo habitual» porque siete de los doce meses anteriores están
  inflados por traspasos a cuentas propias de inversión sin marcar. Se corrige marcándolos
  desde el extracto, no con código (detalle en la E8).

- `GET /api/investments/gains` (feature 67 del backend) lo usa la **F40** (2026-11-04) en
  `Investments`: lo que gana o pierde cada fondo, ETF, cartera y depósito, y el total de lo
  vivo. Sustituye a la tarjeta Deposits de la F38 (llevada a `Investments` por la F39), que
  leía `GET /api/investments/deposits`; desde la F40 el frontend no usa ese endpoint. Aviso
  del backend (2026-11-01): el interés de cada vencimiento ya entra en los ingresos de
  `GET /api/overview` y `GET /api/movements` (feature 57 del backend). Contrato: sección
  «GET /api/investments/gains».

---

## El recorrido en etapas

Leyenda: ✅ hecho · 🟡 a medias · ⬜ sin empezar · ⚠️ hecho con deuda

| # | Etapa | Estado | Features |
|---|---|---|---|
| E0 | **Cimientos** — arranque, errores, config, cliente HTTP | ✅ | F1, F2 |
| E1 | **El aspecto** — Tailwind, tokens del diseño, smoke e2e, tema oscuro | ✅ | F3, F4, F5, F6, F10 |
| E2 | **Tipos y cliente tipado** — tipos propios a partir del contrato + proxy | ✅ | F7 |
| E3 | **Shell de la aplicación** — sidebar, topbar, rutas base | ✅ | F8 |
| E4 | **Vista de Patrimonio** — la primera pantalla, contra GET /api/net-worth | ✅ | F9 |
| E5 | **La pantalla que dispara la ingesta** — aviso de «N nuevos» + botón importar | ✅ | F13, F14 |
| E6 | **Revisar antes de confirmar** — la pantalla de lo importado pendiente | ✅ | F15, F16, F17, F18 |
| E7 | **El extracto** — tabla con filtros y búsqueda: el histórico completo | ✅ | F19, F20, F21, F22, F23, F24 |
| E8 | **Los dashboards** — ingresos vs gastos, saldo por cuenta, patrimonio | 🟡 | F25, F26, F37 |
| E9 | **Que esto se vea desde algún sitio** — despliegue y acceso | ⬜ | *sin etapa hasta hoy* |

### E0 — Cimientos ✅

Vue 3 + TypeScript, router, manejo de errores
([`src/shared/errors.ts`](../src/shared/errors.ts)), configuración por entorno
([`src/shared/config.ts`](../src/shared/config.ts)) y el cliente HTTP
([`src/services/http.ts`](../src/services/http.ts)) que consumirán todas las
features. `src/features/` está creada y **vacía**.

### E1 — El aspecto ✅

Tailwind configurado, los tokens del diseño cargados como CSS
([`src/assets/styles/tokens/`](../src/assets/styles/tokens/)), el
[`design-system/`](../design-system/) con sus fichas, la lista blanca de fuentes
que Tailwind escanea, y un e2e que comprueba que la app monta de verdad.
Desde el 2026-09-13 (F10) la app es **solo oscura**: el tema redefine los tokens
semánticos en `src/assets/theme-dark.css`, así que todo componente que use alias
semánticos sale oscuro (regla en `docs/conventions.md`).

### E2 — Tipos y cliente tipado ✅

Leer el contrato del backend (`../gastos-backend/docs/api-contract.md`),
definir **los tipos propios** de este proyecto a partir de él (no se comparten
con el backend, ver [`docs/related-projects.md`](./related-projects.md)),
dejar el cliente HTTP tipado contra ellos y configurar el proxy de Vite para
desarrollo. Cerrada el 2026-09-12 por la F7: tipos de `GET /api/net-worth`
en `src/features/net-worth/`, servicio sobre `src/services/http.ts`, proxy de
`/api` en `vite.config.ts` y `VITE_API_URL=/` (base relativa admitida en
`loadConfig`, trade-off en [`docs/stack.md`](./stack.md)). Cierra el cabo
suelto 1 y, de paso, el 2.

### E3 — Shell de la aplicación ✅

Sidebar + topbar + `RouterView` portados del design system a Vue3, textos en
inglés. Cerrada el 2026-09-12 por la F8: shell en `src/shared/components/`,
rutas en `src/router/index.ts` (`/` → `/net-worth`; placeholders `/overview`,
`/movements`, `/investments`, `/import`), Lucide vía `@lucide/vue`, `index.html`
con `lang="en"`. Sin página 404 todavía.

### E4 — Vista de Patrimonio ✅

La primera pantalla contra `GET /api/net-worth`. Bloque A (cifra total y
frase interpretada), bloque B (reparto por naturaleza y por banco) y bloque
E (detalle por banco y producto). Avisos de `investments.issues`. Portar
`StatCard`, `AccountCard`, `Card` y `Badge` del design system. Barras
horizontales, no donut. Cerrada el 2026-09-12 por la F9: cifras y porcentajes
en es-ES (`1.234,56 €`, `38,3 %`), fechas en-GB (`12 Sept 2026`), 4 grupos por
tipo, total leído de la API. Spec en `specs/09-net-worth-view/`. «Desde cuándo hay
dato» queda fuera: la API no lo trae (cabo 4).

> Los bloques C (cascada) y D (evolución) esperan a que el backend exponga
> patrimonio a una fecha o como serie histórica.

### E5 — La pantalla que dispara la ingesta ✅

Es la razón de ser de la idea nº 1 y **el backend ya tiene los dos endpoints**:
`GET /api/ingestion/pending` (el aviso de «N nuevos» al abrir) y
`POST /api/import` (el botón). Separadas a propósito: detectar es barato y
automático; importar es explícito y revisado.

> Corregido el 2026-09-15: el botón **no** es `POST /api/ingestion/process`, que
> desde la feature «import» del backend solo descarga y copia. `POST /api/import`
> es síncrono (sin progreso por archivo) y devuelve el informe completo.
> Decisiones del humano: progreso por fases, botón en la barra superior (se
> retira `/import` de la sidebar) y aviso incluido. Features **F13**
> `import-dialog` y **F14** `import-report-details`, ambas SDD.
>
> **F13 cerrada el 2026-09-15:** botón y aviso en la barra, modal por fases y
> resumen; probada contra el backend real (un archivo ya importado → 35
> duplicados). **F14 cerrada el mismo día:** detalle plegable de lo que conviene
> revisar (fallos de pasadas finales, descuadres, líneas no leídas, traspasos por
> emparejar, conflictos de reglas, archivos importados); solo lectura. Resolver
> traspasos y conflictos desde la web queda para etapas posteriores.

### E6 — Revisar antes de confirmar ✅

Todo lo que importe el backend nace en estado `pending_review`. Esta pantalla es
la que lo confirma o lo corrige. El endpoint `PATCH /api/movements/:id` ya
existe (feature 37 del backend).

> ✅ **Desbloqueada el 2026-09-18** por la feature 47 del backend
> (`movements-review-bulk`): `GET /api/movements` filtra además por `categoryId`,
> `uncategorized=true` y `q` (trozo de la descripción, sin mayúsculas ni tildes),
> y `PATCH /api/movements` aplica `status` y/o `categoryId` a una lista de hasta
> 200 ids, todo o nada, devolviendo los movimientos ya cambiados. La variante «por
> filtro» se descartó, y para crear reglas se usa `POST /api/category-rules`.
>
> Parte 2 del traspaso hecha: **F15** `review-queue` (la cola con filtros,
> búsqueda y totales, solo lectura) y **F16** `review-actions` (categorizar y
> confirmar, uno a uno y en bloque). Emparejar traspasos ambiguos y resolver
> conflictos de reglas queda para una feature posterior.
>
> **F15 cerrada el 2026-09-20:** `/review` con la cola, filtros en la URL,
> búsqueda por descripción, 100 por página y contador en la sidebar. Probada
> contra el backend real: 1.607 pendientes, 1.379 sin categoría y la búsqueda
> encontrando con y sin tildes, todo igual que la API. **F16 cerrada el
> 2026-09-22:** categorizar y confirmar uno a uno y en bloque (hasta la página
> entera), con deshacer y la cola y el contador al día sin recargar. Probada
> contra el backend real sobre un solo movimiento: categorizar, confirmar y
> deshacer, la cola bajando de 1.607 a 1.606 y volviendo.
>
> **F17 cerrada el 2026-09-22:** crear reglas desde un movimiento, la pantalla `Rules`
> (`/rules`) para verlas, cambiarlas y borrarlas, y aplicarlas sobre lo pendiente con
> `POST /api/category-rules/apply` bajo confirmación, viendo todos los conflictos sin
> resolverlos. Es lo que hace que categorizar sirva para las próximas importaciones.
> Probada contra el backend real: la regla `tulotero` → Ocio, creada desde Review y
> aplicada, dio «5 movements categorized · 1372 still without a matching rule ·
> 1 conflict» y la API confirmó esos mismos cinco movimientos. Spec en
> `specs/17-category-rules/`.
>
> **F18 cerrada el 2026-09-24:** al escribir el texto de una regla, el propio diálogo
> dice a cuántos movimientos pendientes sin categoría afectaría y enseña hasta cinco,
> avisando si casan demasiados o ninguno sin impedir guardar; además mejora el texto
> que propone por defecto. Solo lectura: la única petición es `GET /api/movements`.
> Comprobada con el humano delante sobre 14 conceptos reales, coincidiendo con la API
> en todos. Spec en `specs/18-rule-match-preview/`. Queda una deuda anotada: la
> propuesta arrastra papeleo («ANUL. /VivaGym») y sigue floja con nombres de canal
> («TRANS INM/ N26», «TPV VIRTUAL»).
>
> Con la F17 la E6 quedó cerrada y la F18 la remata. Emparejar traspasos ambiguos y
> resolver los conflictos de reglas desde la web siguen fuera: son features posteriores.

### E7 — El extracto ✅

La tabla tipo extracto con búsqueda y filtros por fecha, cuenta, categoría y
texto: la vista del histórico completo, confirmados incluidos.

> ✅ **Servida por el backend, comprobado el 2026-09-22.** `GET /api/movements`
> filtra por `accountId`, `from`, `to`, `type` y `status` (feature 36 del backend) y,
> desde su feature 47, también por `categoryId`, `uncategorized` y `q` (trozo del
> concepto, sin mayúsculas ni tildes). La F15 ya usa los seis contra el backend real,
> así que esta etapa no está bloqueada por nada.
>
> **Filtro por forma de pago: no existe ni va a existir.** `Movement.paymentMethod`
> se quedó sin fuente y el histórico del Excel está descartado (decisión del humano,
> 2026-09-22: no se va a hacer nada con él). Esta etapa no debe prometerlo.
>
> **F19 cerrada el 2026-09-26** — primera rodaja: `/movements` deja de ser placeholder y
> es el extracto mes a mes. Entras y ves el mes en curso entero (pendiente y confirmado,
> sin filtrar), con `Money in`, `Money out` y `Difference` tal como los calcula el
> backend, la lista agrupada por días con marca `Transfer`, flechas y selector de mes, y
> el mes vivo solo en la URL (`/movements?month=2026-03`). Solo lectura: una petición
> `GET /api/movements` por mes. Comprobada con el humano delante contra el backend real:
> seis meses (2026-09, 2026-07, 2026-03, 2025-12, 2024-01 y 2023-05, vacío) coincidiendo
> al céntimo con la API, y las 11 marcas `Transfer` de diciembre de 2025 iguales a sus 11
> `transferId`. Spec en `specs/19-statement-by-month/`.
>
> ⚠️ ~~**Las sumas que hoy enseña la pantalla están infladas por los depósitos**~~ —
> **resuelto el 2026-09-29 por la F22**: los 29 apuntes de depósito de myinvestor *(Nota del 2026-10-16: ya no llevan la marca; desde la feature 57 del backend cuentan solo por sus intereses.)*
> (285.000 €, el 58 % de la base) ya están marcados y no cuentan. Lo que se le pidió
> al backend (traspaso `handoff-sumas-honestas.md`, cerrado y borrado el 2026-10-05) lo
> sirvió su feature 49
> (`excludedFromTotals`, filtros `transfer=only|none` y `excluded=only|none`, y la marca
> escribible) y la F22 es la feature del frontend que la usa. La nota fija de la pantalla,
> que decía que las cifras estaban infladas, **la reescribió la F23** y ya no lleva
> ninguna cifra clavada.
>
> **F20 cerrada el 2026-09-27** — segunda rodaja: dentro del mes hay una barra con cuatro
> controles (buscador por un trozo del concepto, cuenta, categoría y una casilla
> `Uncategorized`) que afinan el mes sin sacarte de él. Las tres cifras pasan a ser las de
> lo filtrado, siempre calculadas por el backend, y debajo aparece una línea que dice qué
> has filtrado y cuántos movimientos son. Los cuatro filtros y el mes viven solo en la URL
> (`/movements?month=2026-03&account=2&uncategorized=true&q=luz`), con las mismas claves que
> la cola de revisión; hay `Clear filters` que no reinicia el mes, y una URL con categoría y
> «sin categoría» a la vez se corrige antes de pedir nada. Sigue siendo solo lectura, con
> una llamada nueva, `GET /api/accounts`, para llenar el desplegable. La lógica compartida
> se mudó a `src/shared/movement-filters.ts` y la cola la re-exporta, sin cambiar de
> comportamiento. Comprobada con el humano delante contra el backend real: ocho
> combinaciones de filtros, cifras y recuento cuadrando en las ocho, y la URL imposible
> corregida antes de salir la petición. Spec en `specs/20-statement-filters/`.
>
> 💡 **Lo que enseñó esa prueba:** julio de 2026 filtrado por la cuenta **n26** son 221,45 €
> de entrada y 1.038,07 € de salida, cuando el mes entero lee 57.948 € y 59.096 €; por
> **myinvestor** salen 55.169 € y 55.357 €, que es el depósito rodando. Hasta que el frontend use la
> marca del backend, **filtrar por cuenta es la única forma de ver el gasto real**.
>
> **F21 cerrada el 2026-09-27** — tercera rodaja, y la primera vez que el extracto
> **escribe**: la etiqueta de categoría de cada línea es un botón que se convierte, en su
> mismo sitio, en un desplegable con las categorías del tipo de ese movimiento (más
> `No category`); eliges y se guarda solo, esté pendiente o confirmado, con un único
> `PATCH /api/movements/:id` cuyo cuerpo es **solo `categoryId`** — el estado no puede viajar.
> Del mismo editor cuelga `Create rule`, el diálogo de la F17 con la previsualización de la
> F18. Bajo las cifras hay una línea fija que dice qué hizo la última corrección, con
> `Undo` sin cuenta atrás. Si hay filtro de categoría puesto, la línea corregida desaparece
> al momento y las cifras se vuelven a pedir al backend; sin filtro no se pide nada porque no
> cambian. La mitad de escritura (`updateMovement`, `needsReload`) bajó a
> `src/shared/movements.ts` y la cola la re-exporta, sin cambiar de comportamiento.
> Comprobada contra el backend real con el humano delante: movimiento 32428, cambio a
> Vivienda y deshacer, dos `PATCH` con solo `categoryId`, el antes y el después idénticos
> salvo `updatedAt` y cero errores. Spec en `specs/21-statement-fix-category/`.
>
> **F22 cerrada el 2026-09-29** — cuarta rodaja, y la primera vez que el extracto **mueve
> las cifras**: en `/movements` hay un botón `Select movements` que saca una casilla en
> cada línea y una barra arriba; marcas las que quieras y `Exclude from totals` las aparta
> de las sumas (`Include in totals` las devuelve). Lo marcado **sigue en la lista**, con
> una etiqueta gris `Not counted` y el importe apagado, y las tres cifras del mes se
> vuelven a pedir al backend, así que bajan de verdad. Una sola petición
> `PATCH /api/movements` con el cuerpo **solo `{ ids, excludedFromTotals }`**, pregunta de
> confirmación a partir de 20 movimientos y `Undo` sin cuenta atrás sobre exactamente los
> que cambiaron. Nada marca nada por su cuenta: la marca la escribe siempre el humano.
> Comprobada contra el backend real con el humano delante: movimiento 42373, la entrada de
> agosto bajando de 2.590,26 € a 2.240,26 € al marcarlo y volviendo al deshacer, con dos
> `PATCH` en bloque de cuerpo limpio. Spec en `specs/22-statement-exclude-from-totals/`.
>
> 💡 **Los 29 apuntes de depósito ya están marcados** (los marcó la sesión del backend al *(Nota del 2026-10-16: ya no llevan la marca; desde la feature 57 del backend cuentan solo por sus intereses.)*
> probar su feature 49 contra datos reales): el histórico pasa de 446.014 / 439.372 € a
> **170.512 / 154.522 €**, y julio de 2026 de 57.948 / 59.096 € a **2.785,90 /
> 4.096,05 €**. Filtrar por cuenta ya no es la única forma de ver el gasto real.
>
> **F23 cerrada el 2026-09-30** — quinta rodaja, y la que hace que la lista y las cifras
> cuenten lo mismo: encima de las tres cifras hay una casilla `Hide what does not count`
> que esconde a la vez lo marcado en la F22 y las dos piernas de cada traspaso, pidiéndolo
> al backend con `excluded=none&transfer=none` (los filtros del contrato que seguían sin
> usar). A su lado, `Hiding N movements`, un número del backend —la resta de dos
> recuentos suyos, con una sola lectura extra de una fila—; el **importe no se dice**,
> porque cuando a la API se le pide solo lo apartado devuelve las sumas a cero y
> calcularlo aquí sería aritmética inventada. **Las tres cifras no se mueven** al ponerla:
> el backend nunca contó ni los traspasos ni lo marcado, lo que estaba roto era la lista.
> El interruptor vive en la URL (`/movements?month=2026-07&hide=true`), empieza siempre
> apagado, sobrevive al cambio de mes y a la recarga, y `Clear filters` no lo apaga.
> Solo lectura: no escribe ni un campo. Además **reescribe entera la nota permanente de la
> F19**, que ya no dice que las sumas estén infladas y **no lleva ninguna cifra clavada**:
> la única cifra viva es el recuento de grupos que parecen traspasos y no se pudieron
> emparejar solos, que se pide una vez por sesión y, si falla o vale cero, no se dice.
> Comprobada contra el backend real con el humano delante: cinco vistas cuadrando, julio
> pasando de **93 a 79 filas sin que cambien las sumas**, la nota sin un solo dígito y sin
> botón de cerrar, y una sola petición de dudosos por sesión.
> Spec en `specs/23-statement-noise-toggle/`.
>
> **F24 cerrada el 2026-10-02** — sexta rodaja, la que cierra la etapa, y la primera
> pantalla que **corrige la detección de traspasos**: `Transfers` (`/transfers`, en la
> barra lateral justo debajo de `Rules`) lista todas las parejas enlazadas con sus dos
> patas (fecha, cuenta, concepto e importe) y una etiqueta `Bizum` en las que llevan uno,
> sin reordenar ni esconder nada. `Unlink` pregunta antes y manda
> `DELETE /api/transfers/:transferId`; encima van los grupos dudosos en dos columnas,
> `Money out` y `Money in`, y `Link these two` manda `POST /api/transfers` con **solo
> `movementIds`**. Las dos acciones dejan un `Undo`. Al abrir solo lee:
> `GET /api/transfers` y `GET /api/transfers/ambiguous`, cuyas rutas viven ahora en
> `src/shared/transfers.ts`, compartidas con el extracto. No toca importes, fechas,
> categorías, estado ni la marca de no contar.
> Comprobada contra el backend real con el visto bueno del humano, **con una variante
> distinta de la del spec** (no se volvió a enlazar la multa de 100 €): se deshizo y se
> rehízo una pareja buena, la 42369/42519 (1.000 € de bankinter a n26, 9 de septiembre de
> 2026). Al deshacer, septiembre pasó de 161,82 / 966,84 € a **1.161,82 / 1.966,84 €**
> —exactamente 1.000 por lado— y de 38 parejas a 37; con `Undo` volvió a 161,82 /
> 966,84 € y a 38. Solo cambiaron `transferId` y `updatedAt`; dos escrituras, cero errores.
> Spec en `specs/24-transfer-pairs-review/`.
>
> ⚠️ **Lo que esa prueba no cubre:** **emparejar dudosos solo está probado con datos
> fabricados**, porque en los datos reales hay 0 grupos dudosos. Y las dos multas que
> motivaron la feature **ya estaban deshechas antes** (las deshizo la sesión del backend
> el 2026-09-28): la pantalla queda para la próxima vez que la detección se equivoque.
>
> **Con la F24 la E7 queda cerrada.** No falta nada en esta etapa.
>
> **El traspaso `handoff-sumas-honestas.md` está cerrado entero y se borró el 2026-10-05**:
> la parte del backend son sus features 49 y 50 (commits `7711063` y `a6195be`), y la del
> frontend, las F22, F23 y F24. De ahí quedaba sin usar en el
> frontend la feature 50: `GET /api/investments/deposits`, lo que ganó cada depósito,
> que no encajaba aquí sino en la **E8**; la usó la F38 (2026-11-02) hasta que la F40
> (2026-11-04) pasó a leer `GET /api/investments/gains`.
>
> **La paginación del backend, que escondía movimientos en la cola de revisión, está
> arreglada** (commit `f10fe8c` del backend) y comprobada contra los datos reales el
> 2026-10-04: cabo 7, cerrado.

### E8 — Los dashboards 🟡

Ingresos vs gastos del mes, saldo por cuenta, patrimonio total y su evolución,
reparto por categoría, comparativa entre meses. El backend ya expone los
agregados: `GET /api/overview`, `GET /api/investments/overview`,
`GET /api/net-worth`.

> **Esta etapa ya no está bloqueada por las sumas**: el ruido de depósitos y traspasos se
> resolvió con las F22 y F23, así que las cifras que hereda son las buenas.
>
> **Plan de la etapa, aprobado por el humano el 2026-10-02:**
>
> 1. ✅ **El mes de un vistazo** — F25, cerrada.
> 2. ✅ **Los meses anteriores, debajo del mes**, en esta misma pantalla `Overview` (el mes
>    y el año son una sola pantalla) — F26, cerrada.
> 3. ✅ **Lo que ganó cada depósito**: F38 (2026-11-02, en Patrimonio), F39 (2026-11-03, la
>    lleva a `Investments`) y **F40** (2026-11-04): `Investments` enseña lo que gana o pierde
>    cada inversión y el total de lo vivo, con `GET /api/investments/gains` (feature 67 del
>    backend).
> 4. ✅ **Recurrentes**: hecho el 2026-10-17. Backend, feature 58
>    (`GET /api/recurring-expenses`); frontend, feature 32 (pantalla `Monthly cost`).
>    No se calcula en el navegador. **Sustituida el 2026-10-25 por la F37**: `Monthly cost`
>    ya no existe.
> 5. ✅ **El reparto por categoría**: hecho el 2026-10-25. Backend, feature 63
>    (`GET /api/expenses-by-category`); frontend, F37 (pantalla `Expenses by category`: mes
>    o año, fijo y variable, comparado con el periodo anterior). ~~Aplazado hasta que haya más
>    categorizado.~~ A 2026-10-22, 1.590 de 1.667 movimientos tenían categoría.
>
> **F25 cerrada el 2026-10-02** — primera rodaja: `/overview` deja de ser placeholder y
> enseña un mes. Lo primero es una frase ya interpretada; debajo, lo que entró, lo que
> salió, el ahorro y la tasa de ahorro, tal como los calcula el backend; una etiqueta que
> dice si la entrada y la salida fueron lo habitual, comparando con la **mediana** de los
> doce meses anteriores (margen del 25 %, decidido sobre el porcentaje a la décima); y qué
> parte del gasto no tiene categoría. La mediana es **lo único que calcula el cliente**. Un
> mes incompleto lo dice y no enseña tasa ni comparación. El mes vive solo en la URL
> (`/overview?month=2026-08`), con las flechas y el selector del extracto. Solo lectura:
> tres lecturas `GET /api/movements`, ninguna escritura. Patrimonio sigue siendo la
> pantalla de inicio. Comprobada con el humano delante contra el backend real: siete meses
> con las cifras, la mediana y el gasto sin categoría coincidiendo en los siete; agosto de
> 2026 lee «In August 2026, 2.590 € came in and 4.004 € went out: you spent 1.414 € more
> than came in», con la salida `More than usual` (34,9 % sobre 2.967,58 €); septiembre sale
> como incompleto; y las tres cifras de agosto son las mismas que enseña el extracto.
> Spec en `specs/25-month-at-a-glance/`.
>
> ⚠️ **El límite conocido de la comparación:** con la mediana, enero de 2026 sigue
> saliendo «53,5 % menos de lo habitual», porque entre octubre de 2024 y septiembre de 2025
> **siete de doce meses pasan de 5.000 € de gasto** por traspasos a cuentas propias de
> inversión sin marcar. La mediana resiste excepciones, no limpia datos. Se corrige cuando
> el humano los marque como que no cuentan desde el extracto (F22), **no con código**.
>
> **F26 cerrada el 2026-10-04** — debajo del mes, en `/overview`, los veinticuatro meses que
> acaban en el mes del último dato (hoy, de octubre de 2024 a septiembre de 2026): una fila
> por mes con dos barras horizontales a una sola escala y sus tres cifras. Los meses no se
> mueven al pulsar uno; pulsarlo lo pone arriba, por la URL. El mes incompleto se marca, va
> sin barras y queda fuera de la suma; un mes sin movimientos se enseña como vacío. Lo
> ahorrado en los meses completos **se pide al backend en una sola petición con el rango
> entero**: la pantalla no suma nada. Con esta feature la pantalla hace **cuatro** clases de
> lectura a `GET /api/movements` (antes tres) y entrar a un mes cuesta 27 peticiones (antes
> 15). Solo lectura. Comprobada con el humano contra el backend real el 2026-10-04, solo con
> `GET`: las tres cifras de las 24 filas coinciden al céntimo; el periodo de 23 meses da
> 1.081 movimientos y −41.886,92 €, igual que la suma aparte de los 23 meses; la barra más
> ancha es la salida de julio de 2025 (11.527,15 €). Spec en
> [`specs/26-overview-previous-months/`](../specs/26-overview-previous-months/); resumen en
> [`progress/summaries/overview-previous-months.md`](../progress/summaries/overview-previous-months.md).
>
> ⚠️ **Lo que esa cifra dice hoy:** «gastaste 41.887 € más de lo que entró» en esos 23 meses.
> Es lo que devuelve el backend con los datos como están: los traspasos a cuentas propias
> de inversión que no tienen pareja ni marca siguen contando como salida (cabo 10).

### E9 — Que esto se vea desde algún sitio ⬜

**Ninguna etapa lo cubría hasta hoy.** La app es web y se usa desde varios
ordenadores; en algún momento deja de ser `localhost`. Dónde se sirve el build,
contra qué URL de API, y cómo se controla el acceso a una aplicación que enseña
datos bancarios reales. No es urgente; es que no estaba.

---

## Cabos sueltos con dueño

| # | Cabo suelto | Lo resuelve |
|---|---|---|
| ~~1~~ | ~~Los tipos de este proyecto todavía no existen; el contrato del backend cambió y nadie lo consume~~ | ✅ **cerrado por la F7** |
| ~~2~~ | ~~`src/features/` está vacía: la convención de una carpeta por feature no se ha estrenado~~ | ✅ **cerrado por la F7**: la estrenó `src/features/net-worth/`, no la F8 como se previó |
| 3 | Cascada y evolución de Patrimonio necesitan histórico del backend (`GET /api/net-worth?asOf=` o serie)  **Cerrado el 2026-11-07 por decisión del humano:** `Net Worth` se queda como está; lo de ganancias y pérdidas de inversiones va en `Investments`, no aquí. No se pide nada al backend | cerrado |
| 4 | La ficha de Patrimonio no puede decir «desde cuándo hay dato»: `GET /api/net-worth` no trae la fecha del primer dato por producto  **Cerrado el 2026-11-07 por decisión del humano:** `Net Worth` se queda como está, no se pide nada al backend | cerrado |
| 5 | El ejemplo JSON de `GET /api/net-worth` en el contrato del backend no cuadra (`investments.total`) — defecto de documentación, no de datos **Cerrado el 2026-11-06:** comprobado sumando el ejemplo actual del contrato: `investments.total` 12810.75 + 10000.00 + 5208.40 = 28019.15 y `total` 5500.00 + 28019.15 = 33519.15, los dos cuadran | cerrado |
| ~~6~~ | ~~`GET /api/ingestion/pending` cuenta también los archivos sin parser, así que el aviso «N new files» no bajaría a 0~~ | ✅ **retirado el 2026-09-15**: el humano confirma que todos los bancos tienen parser (Revolut incluido) y en Drive no hay PDFs, así que todo lo pendiente es importable |
| ~~7~~ | ~~`GET /api/movements` con `pageSize=100` devuelve 1.605 movimientos distintos de 1.607: la cola de revisión esconde dos~~ | ✅ **arreglado en el backend** (commit `f10fe8c`: el orden acaba en `id` descendente) y **comprobado el 2026-10-04** contra los datos reales: la cola recorre sus 17 páginas con 1.607 ids distintos. El detalle de la medición está en el commit `d75f044` de este repositorio; el traspaso `handoff-paginacion-estable.md` se borró al cerrarse |
| ~~8~~ | La propuesta de texto de una regla arrastra una palabra de trámite y puntuación («ANUL. /VivaGym» propone `anul. /vivagym`) y se queda corta con nombres de canal (`trans inm`, `tpv virtual`). Anotado al cerrar la F18 | ✅ **cerrado el 2026-10-16**: `anul`, `trans`, `inm` y `concepto` pasan a la lista de palabras de trámite de `src/features/category-rules/rules.ts` (`recibo`, `transf`, `tpv`, `virtual`, `compra`, `pago`, `tarj`, `bizum`, `favor`… ya estaban); «ANUL. /VivaGym» propone `vivagym` y «TRANS INM /PEPE GARCIA», `pepe garcia`. Si todas las palabras son de trámite, sigue proponiendo la descripción entera |
| 9 | Los tests unitarios no tienen nada que haga fallar por defecto una llamada a `fetch` sin responder: el origen de jsdom coincide con el del backend real (`localhost:3000`), así que un test que olvide `mockBackend` hablaría con él. ~~Y un fallo de red al escribir se cuenta como «no cambió nada» en las F16, F21, F22 y F24.~~ Anotado por el reviewer. **La segunda mitad se cerró el 2026-10-16**: `needsReload` (`src/shared/movements.ts`) recarga también tras un fallo de red, porque la escritura pudo llegar y perderse solo la respuesta; la frase pasa a «Couldn't reach the server. Reloading, to be sure of what was written.» **La primera mitad se cerró el 2026-11-04:** `vitest.config.ts` carga `src/__tests__/no-network.ts`, que hace fallar cualquier petición de un test unitario que no haya contestado un mock, con método y ruta en el mensaje, también después de `vi.restoreAllMocks()`. Ningún test existente hablaba con la red (`progress/reviews/unit-tests-no-network.md`) | cerrado |
| 37 | **Restos de la revisión del 2026-10-16.** ~~(a) `refreshQuietly` de `features/statement/store.ts` vuelve a `page = 1` pero deja en `extra` las filas de las páginas 2..n; el siguiente `Load more` pide la página 2 otra vez y pueden salir filas repetidas. Solo pasa en un mes con más de 200 movimientos; el más cargado real tiene unos 93.~~ ✅ (a) cerrado el 2026-10-16: `refreshQuietly` conserva la página a la que se había llegado y `loadMore` no añade una fila cuyo id ya está en pantalla; test en `store.spec.ts`. (b) La casilla `Hide what does not count` manda `excluded=none` y `transfer=none`, y un vencimiento de depósito marcado o con `transferId` desaparecería de la lista aunque siga sumando su interés; hoy no hay ninguno así. (c) En pantallas pequeñas la barra lateral se queda solo con los iconos (hecho ese día); el resto de la pantalla no se ha probado en móvil **El 2026-11-04 el humano decidió:** arreglar (b); (c) descartado. **El 2026-11-05:** (b) comprobado en el contrato, el fallo puede pasar y además quitaría ese interés de las cifras del mes; el backend no tiene filtro para resolverlo. El humano eligió pedírselo al backend: encargo hecho al backend (el archivo del encargo se retiró el 2026-12-01, ya cumplido). Después, el frontend solo cambia los parámetros de la casilla. ✅ **(b) cerrado el 2026-11-06:** el backend publicó `hideNotCounted=true` (su feature 68) y la casilla lo manda en vez de `excluded=none&transfer=none`; al marcar desde la pantalla un vencimiento que suma, ya no se quita de la lista (`store.ts`, test en `store.spec.ts`). Revisión en `progress/reviews/hide-not-counted-param.md` | cerrado |
| ~~10~~ | Traspasos a cuentas propias sin pareja ni marca siguen contando en las sumas; hacen que la comparación del mes (F25) y lo ahorrado en el periodo (F26) salgan peor de lo que son | ✅ **cerrado el 2026-10-16**: el humano decidió el 2026-10-16 no construir la tabla de cuentas propias (idea 5 de `../docs/ideas-de-mejora.md`, descartada). Ese día se marcaron a mano como «no cuentan» las 27 transferencias de una sola pierna hacia cuentas suyas (45.500 € de salida y 25.700 € de entrada) y las 26 aportaciones a cartera y compras de ETF y fondos dentro de MyInvestor; noviembre de 2024 pasó de 15.000 € a 1.617,32 € de gasto. Las que lleguen en el futuro se marcan desde `Movements`. Palabras del humano: «solo que los movimientos de dinero sean rigurosos, fiables y estables» *(Nota del 2026-10-20: la tabla de cuentas propias sí se hizo después, en la feature 62 del backend; ver `../docs/handoff-cuentas-propias.md`.)* |
| ~~11~~ | En `Movements`, un mes sin ningún movimiento abierto con la casilla `Hide what does not count` puesta dice «Nothing left to show in …: everything in this month is hidden», junto a «Hiding 0 movements»: atribuye a la casilla un vacío que no es suyo. Ocurre en el mes en curso mientras no tiene datos (comprobado el 2026-10-05 con octubre de 2026). El reviewer de la F23 lo señaló y el leader lo dio por no reproducido tras probarlo con un parámetro de URL equivocado | ✅ **arreglado por la F29** (2026-10-12). Sin ver todavía con sus datos reales en el navegador |
| ~~12~~ | No era un cabo suelto sino una idea de mejora. Pasada el 2026-10-10 a `../docs/ideas-de-mejora.md`, idea 1 | — |
| ~~13~~ | **Revisión, `Net Worth` (2026-10-06).** Las fechas `As of` de la frase y de cada cuenta no le dicen nada: el backend devuelve en `asOf` el día de hoy (`GET /api/net-worth` respondió `asOf: 2026-10-06`), no la fecha del último dato, y la pantalla la repite | ✅ **cerrado el 2026-10-16**: `GET /api/net-worth` manda `lastDataDate` (la fecha más reciente entre movimientos, valoraciones y fotos de la cuenta remunerada; `asOf` sigue siendo hoy), y la frase de arriba y el detalle de cada cuenta dicen `Data up to <fecha>` con esa fecha; con `lastDataDate` a `null`, `As of today`. `src/features/net-worth/sentence.ts` (`dataUpTo`) y `components/BankCard.vue`. **Desde la feature 46 (2026-12-16)** solo la frase de arriba usa `lastDataDate`: cada cuenta dice `Data up to` con la fecha de su propio último movimiento (`dataUntil` de `GET /api/last-imports`), `No data yet` si no tiene ninguno y `Date not available` si esas fechas no se pueden leer o no traen la cuenta (`src/features/net-worth/accountDates.ts`) |
| ~~14~~ | **Revisión, `Overview` (2026-10-06).** Muchos meses enseñan un gasto que no es real. Medido contra la API: 19 salidas sin pareja ni marca hacia cuentas propias (MyInvestor, Trade Republic, Criptan, ING y una a su nombre) suman 45.500 € en siete meses (nov 2024 – abr 2025 y jul 2025). Quitándolas, noviembre y diciembre de 2024 quedan en 1.617,32 € y 1.894,69 €, frente a 1.579,13 € y 1.862,57 € de su Excel (tarjeta + banco). Es el cabo 10 con cifras. Marcarlas a mano ya se puede (F22); lo que no existe es que las futuras se reconozcan solas. En la revisión de `Transfers` (2026-10-10) dejó escrita la distinción que quiere: una transferencia puede ir a una cuenta suya o a una que no lo es; un Bizum nunca va a una cuenta suya. Comprobado ese día en la API: 90 movimientos con «bizum», ninguno en pareja ni marcado; 38 parejas, ninguna con «bizum»; 0 grupos dudosos (por eso no pudo probar esa mitad de la pantalla). **Regla que él quiere (2026-10-10):** todas sus cuentas están en la aplicación, así que una transferencia a una cuenta que no está en la aplicación es a una cuenta que no es suya. **Los datos de hoy no cumplen esa premisa**, comprobado en la API: la cuenta de MyInvestor solo tiene movimientos desde el 2025-08-25 (los envíos de nov 2024 a jul 2025 no tienen con qué emparejarse); Trade Republic existe solo como producto de inversión, sin movimientos; ING y Criptan no existen. **Lo que propone él (2026-10-10):** no va a crear el histórico que falta. Criptan es una cuenta suya activa que le queda por añadir; ING era suya y está cerrada. Idea: una tabla solo de cuentas propias (nombre, número, fecha de apertura, fecha de cierre y algún dato más), y que una transferencia desde una cuenta que sí tiene datos hacia una de esas cuentas, dentro de sus fechas, cuente como transferencia propia aunque no haya pareja. **Dato a tener en cuenta, comprobado en la API:** un movimiento no trae el número de la cuenta de destino, solo el concepto (`TRANSF OTRAS ENTID /ING`, `TRANSF OTRAS E /Trade Republic`); no está comprobado si los archivos del banco lo traen. Sin él, el reconocimiento tendría que ir por texto del concepto y fechas. Es trabajo del backend primero (dueño de los datos y del contrato) y del frontend después. **Cómo lo quiere, decidido por él el 2026-10-10:** (1) lo primero es comprobar si los datos del banco traen el número de la cuenta de destino, o al menos sus últimos dígitos; si lo traen, se decide solo por el número, que es lo único que no falla. (2) Solo si ese dato no llega, se usa el texto del concepto y las fechas, y en ese caso la transferencia **no se da por propia sola**: queda como dudosa y la valida él a mano para confirmar que es interna. Rechazó que las fechas decidan por sí solas, porque no es determinista. **Resultado de la comprobación (1), leyendo los comentarios de los parsers del backend el 2026-10-10** (los archivos se leen en el backend, `gastos-backend/src/modules/<banco>/`; el frontend no tiene ningún parser): el archivo de **Bankinter** tiene seis columnas (`Fecha contable`, `Fecha valor`, `Descripción`, `Importe`, `Saldo`, `Divisa`) y ninguna es la cuenta de destino; el de **Openbank** tiene cinco y tampoco; el de **N26** sí trae el IBAN de la otra parte, y el parser lo deja fuera a propósito. MyInvestor y Revolut, sin mirar. No se ha abierto ningún archivo real: es lo que declaran los parsers. Como los 19 envíos salen de Bankinter, para ellos no hay número y toca el camino (2), el de dudosas que valida él. La tabla de cuentas propias que propone es la idea de mejora 5 de `../docs/ideas-de-mejora.md` | ✅ **cerrado el 2026-10-16**: el humano decidió el 2026-10-16 no construir la tabla de cuentas propias (idea 5 de `../docs/ideas-de-mejora.md`, descartada). Ese día se marcaron a mano como «no cuentan» las 27 transferencias de una sola pierna hacia cuentas suyas (45.500 € de salida y 25.700 € de entrada) y las 26 aportaciones a cartera y compras de ETF y fondos dentro de MyInvestor; noviembre de 2024 pasó de 15.000 € a 1.617,32 € de gasto. Las que lleguen en el futuro se marcan desde `Movements`. Palabras del humano: «solo que los movimientos de dinero sean rigurosos, fiables y estables» *(Nota del 2026-10-20: la tabla de cuentas propias sí se hizo después, en la feature 62 del backend; ver `../docs/handoff-cuentas-propias.md`.)* |
| ~~15~~ | **Revisión, `Overview` (2026-10-06).** Desde abril de 2026, las aportaciones a la cartera y las compras de ETF dentro de MyInvestor (300 € al mes y compras sueltas) cuentan como gasto. Visto al listar las salidas mayores de esos meses; sin sumar | ✅ **cerrado el 2026-10-16**: el humano decidió el 2026-10-16 no construir la tabla de cuentas propias (idea 5 de `../docs/ideas-de-mejora.md`, descartada). Ese día se marcaron a mano como «no cuentan» las 27 transferencias de una sola pierna hacia cuentas suyas (45.500 € de salida y 25.700 € de entrada) y las 26 aportaciones a cartera y compras de ETF y fondos dentro de MyInvestor; noviembre de 2024 pasó de 15.000 € a 1.617,32 € de gasto. Las que lleguen en el futuro se marcan desde `Movements`. Palabras del humano: «solo que los movimientos de dinero sean rigurosos, fiables y estables» |
| ~~16~~ | **Revisión, `Movements` (2026-10-06).** En el desplegable de categoría que se abre al pulsar la etiqueta de una línea, cada categoría sale dos veces: una como cabecera de grupo y otra como opción. Comprobado en el navegador: `[Supermercado] Supermercado`, y así las 13 de gasto y las 3 de ingreso. Ocurre porque ninguna categoría tiene subcategorías. El desplegable `Category` de la barra de filtros no lo hace (16 nombres, sin repetir) | ✅ **arreglado por la F28** (2026-10-12). Sin probar todavía con sus datos reales (cabo 32) |
| ~~17~~ | **Revisión, `Movements` (2026-10-06).** El nombre del banco sale dos veces en cada cuenta, en el desplegable `Account` y en cada línea de la lista: `Bankinter · bankinter ···6182`. Es el nombre del banco seguido del alias que da el backend, que ya lleva el banco. No le gusta. Lo mismo anotó en `Review` el 2026-10-08 | ✅ **arreglado por la F28** (2026-10-12). Sin probar todavía con sus datos reales (cabo 32) |
| ~~18~~ | **Revisión, `Movements` (2026-10-06).** El importe de un movimiento `Not counted` no se distingue del de uno normal. Medido: sale en `rgb(205, 213, 221)` frente a `rgb(247, 249, 251)` de un gasto normal, dos grises claros casi iguales sobre fondo oscuro. Él no llegó a verlo en gris en ningún momento | ✅ **arreglado por la F29** (2026-10-12). Sin ver todavía con sus datos reales en el navegador |
| ~~19~~ | **Revisión, `Movements` (2026-10-06).** No vio el botón `Undo` donde lo esperaba: el aviso de lo que acaba de cambiar sale encima de la lista, lejos de la línea tocada, y al botón lo llama «reload» (su icono es una flecha curva). Funciona: al pulsarlo, la categoría y las cifras volvieron a como estaban | ✅ **arreglado por la F27** (2026-10-11). Sin probar todavía con sus datos reales en el navegador |
| ~~20~~ | **Revisión, `Movements` (2026-10-06).** No entiende los colores de las etiquetas de categoría: las de ingreso salen en verde (`Intereses`, `Otros ingresos`) y las de gasto y `Uncategorized` sin color. Tampoco entiende ver `Not counted` junto a una categoría en la misma línea | ✅ **arreglado por la F29** (2026-10-12). Sin ver todavía con sus datos reales en el navegador |
| ~~21~~ | **Revisión, `Movements` (2026-10-06).** La pantalla mezcla inglés y español: los textos de la aplicación están en inglés y los nombres de las categorías vienen del backend en español (`Not counted` junto a `Intereses`) | ✅ **cerrado el 2026-10-16**: decidido ese día: toda la aplicación en inglés; los nombres de categoría vienen del backend en español y se aceptan así |
| ~~22~~ | **Revisión, `Movements` (2026-10-06).** No entiende la nota gris de debajo de las cifras (la que empieza por `These figures already leave out what does not count`). Son tres frases largas en inglés | ✅ **arreglado por la F29** (2026-10-12). Sin ver todavía con sus datos reales en el navegador |
| ~~23~~ | No era un cabo suelto sino una idea de mejora. Pasada el 2026-10-10 a `../docs/ideas-de-mejora.md`, idea 2 | — |
| ~~24~~ | **Revisión, `Review` (2026-10-08).** Al pulsar `Confirm` en una fila, la fila desapareció y el número del menú bajó de 1.607 a 1.606, pero **no salió la línea `1 movement confirmed` ni el botón `Undo`**, así que no pudo deshacerlo. Con categorizar (pasos 10 y 11) el aviso y el `Undo` sí salieron. Comprobado por el leader en la API ese día: 1.606 pendientes y 1 confirmado (id 42522, 0,45 €, del 2026-09-11). **Causa sin comprobar.** Una posibilidad leída en `ReviewView.vue`: el aviso de regla recién creada (`RuleCreatedNotice`) y el aviso de la última acción (`ActionNotice`) son excluyentes, y manda el primero mientras exista una regla recién creada. **No reproducido** por el leader el 2026-10-08, con su permiso para escribir y sin haber creado él ninguna regla: confirmar una fila sin casilla, con casilla, y tras categorizar y deshacer en esa misma fila, enseñó las tres veces `1 movement confirmed` con `Undo`, y deshizo bien. Lo único hallado: al confirmar una fila de abajo de la página (la nº 100, con la página bajada 5.556 px), el aviso sale arriba y queda **fuera de la vista**. No se sabe si fue su caso. El movimiento 42522 se devolvió a pendiente (1.607 pendientes, 0 confirmados) . Repetido con él paso a paso ese mismo día: confirmando la primera fila sin bajar, el aviso y el `Undo` salieron y deshicieron bien; confirmando una fila del final de la página, **desde donde estaba no los veía, y al subir sí estaban**. Lo que hay que arreglar es eso: el aviso de la última acción y su `Undo` tienen que verse desde la fila que se toca, en `Review` y, por lo anotado en el cabo 19, también en `Movements` | ✅ **arreglado por la F27** (2026-10-11). Sin probar todavía con sus datos reales en el navegador |
| ~~25~~ | No era un cabo suelto sino una idea de mejora. Pasada el 2026-10-10 a `../docs/ideas-de-mejora.md`, idea 3 | — |
| ~~26~~ | **Revisión, `Rules` (2026-10-10).** Tras pulsar `Apply rules`, en `Review` anotó «no veo que haya cambiado nada». Sí cambió: comprobado en la API ese día, los pendientes sin categoría pasaron de 1.373 (2026-09-22) a 1.011, y los `AB Servicios Selecta E` llevan `Comer y beber fuera` con hora 04:48:50 de ese día. Pero en `Review` no se nota: el número del menú sigue en 1.607 (aplicar reglas categoriza, no confirma), `In`, `Out` y `Net` no se mueven, y nada dice qué movimientos se tocaron. El paso 15 de la guía prometía ver la lista «al día» sin decir qué mirar | ✅ **arreglado por la F30** (2026-10-14), con la feature 56 del backend. Sin probar todavía con sus datos reales (cabo 32) |
| ~~27~~ | No era un cabo suelto sino una idea de mejora. Pasada el 2026-10-10 a `../docs/ideas-de-mejora.md`, idea 4 | — |
| ~~28~~ | **Fiabilidad de los datos (2026-10-10).** El humano pide repasar todos los movimientos y apuntar cada caso en que haya la mínima duda de que se cuente mal, para decidir después qué medida toma cada uno. Para él es lo fundamental de la aplicación: datos fiables al máximo, de entrada y en su manejo. Primera pasada hecha por el leader contra la API, con once clases de caso medidas: `progress/explorations/fiabilidad-de-los-datos.md` | ✅ **cerrado el 2026-10-16**: revisado con el humano ese día clase por clase: A y B marcados a mano (ver 14); C resuelto por la F57 del backend y por el archivo de producto del depósito vencido el 25/08/2025 (sus 34,01 € de interés ya cuentan); D, E, F, G, H, K: el humano confirmó que son movimientos reales o que el neto es el mismo y se dejan como están (los dos recibos de gimnasio de un mismo día son uno por cada hija; los dos cobros de 36,50 € son dos bonos); I y J: Revolut dejó de usarse y sigue activa con 2 €, sin archivos que falten. Los datos hasta el 2026-10-16 se dan por buenos y limpios *(Nota del 2026-12-05: que esa revisión no sea de una sola vez sino después de cada importación, idea 6 de `../docs/ideas-de-mejora.md`, lo hacen la feature 72 del backend y la F43 del frontend: el apartado `Needs attention` del informe de la importación y la pantalla `Needs attention`.)* |
| 29 | **La primera revisión con `docs/guia-de-uso.md` se dio por terminada el 2026-10-11, sin acabar.** Quedan sin probar: en `Import`, todo lo que necesita archivos nuevos (no tenía ninguno); en `Transfers`, los grupos dudosos (no hay ninguno en sus datos); y el apartado «El trabajo que solo puedes hacer tú», que dejó a medias porque le resulta lioso y poco claro, y había cosas que no veía. Antes de la segunda revisión hay que reescribir ese apartado de la guía. **La guía ya está actualizada para la segunda revisión** (cabos 36 y 37a cerrados el 2026-10-16) **Aplazada por el humano el 2026-11-04** hasta tener todos los archivos de noviembre. | **deber del humano**: segunda revisión, después de los arreglos |
| 30 | **Restos de la F27, medidos por el reviewer en Chromium (2026-10-11).** Al pulsar `Undo` con la fila en parte detrás del aviso, la página sube 19 px y, al encoger o desaparecer el aviso, la fila queda unos 13 px más abajo de lo necesario. Y abrir el diálogo de `Create rule` desde una fila en parte detrás del aviso sube la página 19 px sin que la fila haya cambiado. Ninguno incumple un requirement. Sin comprobar: Firefox, WebKit, zoom y escalado de Windows **El 2026-11-04 el humano decidió arreglarlo.** **Cerrado el 2026-11-04:** `StickyBelowTopBar` no recoloca la fila mientras la acción espera respuesta, y al acabar solo si cambió lo que enseña el aviso; `touchedRow` se escribe al guardar la regla con éxito. Medido en Chromium: los tres saltos pasan a 0 px y no se abre ninguno al cancelar, ni al fallar al guardar la regla. 270 de 270 en los tres navegadores (`progress/reviews/notice-page-jump.md`) | cerrado |
| ~~31~~ | **Los números de cuenta reales del humano estuvieron en un archivo de tests** (`src/shared/__tests__/accounts.spec.ts`) desde el commit `869e027` (2026-09-27, F20), ya subido. Hallado por el reviewer de la F28 y confirmado por el leader contra la API el 2026-10-12. La F28 los sustituye por inventados en el árbol de trabajo; **siguen en el histórico de git** | ✅ **cerrado el 2026-10-16**: decidido ese día: el repositorio es solo suyo y el histórico se queda como está |
| 32 | **Prueba con sus datos reales de las F27 a F30.** Hecha por el leader el 2026-10-16 en el navegador, con permiso del humano, salvo aplicar las reglas: todo como se pidió. F28: cuentas como `Banco ···dígitos` en `Movements`, `Review`, `Transfers` y `Net Worth`; ningún desplegable de categoría repite. F29: lo que no cuenta, tachado y en gris, con `Not counted`/`Transfer` bajo el concepto; frase corta y explicación plegada; mayo de 2023 y noviembre de 2026 con la casilla dicen `No movements in …`. F30: `1051 pending movements have no category.`, igual que la API. F27: aviso y `Undo` a la vista al confirmar la última fila de `Review` (página bajada 5.484 px) y al marcar la última línea de julio en `Movements` (5.846 px); los dos `Undo` dejaron la API como estaba (1.667 pendientes, 30 marcados; un marcado que quedó al cortarse una prueba se deshizo a mano). **Aplicar las reglas, hecho el 2026-10-29** por el leader con permiso del humano, con 0 movimientos elegibles: la ventana dijo `0 movements categorized`, el recuadro `Rules applied at 17:36: no movements were categorized.` salió en `Rules` y en `Review`, y `Dismiss` lo quitó de las dos; los 1.667 movimientos y las 131 reglas quedaron idénticos (`progress/explorations/real-data-tests-2026-10-29.md`). **Falta:** ver la lista `Show the … movements` con algo categorizado de verdad, que solo puede salir cuando haya pendientes sin categoría (tras una importación) **Aplazada por el humano el 2026-11-04** hasta tener todos los archivos de noviembre. | el humano o el leader, tras la próxima importación |
| ~~33~~ | **Resto de la F28.** Los grupos dudosos de `Transfers` y dos listas del informe de importación (saldos que no cuadran y traspasos por emparejar) siguen nombrando la cuenta con el alias del backend (`n26 ···4136`), porque ahí la API solo manda `accountAlias`, sin el banco ni el IBAN | ✅ **cerrado el 2026-10-16**: el backend (commit `c76438d`) manda `accountBank` y `accountIban` en cada movimiento de los grupos dudosos (`POST /api/import` y `GET /api/transfers/ambiguous`) y en cada descuadre de saldo (`POST /api/import` y `GET /api/import/warnings`), sin quitar `accountAlias`; los tres sitios (`AmbiguousGroupCard.vue`, `AmbiguousTransferList.vue`, `BalanceMismatchList.vue`) nombran la cuenta con `accountLabel` (`Bankinter ···0236`), como el resto desde la F28 |
| 34 | **Restos de la F29, medidos en Chromium (2026-10-12).** (a) Con el ratón encima de una línea de `Movements`, el fondo de la fila y el de la etiqueta de categoría son el mismo color: el recuadro de la etiqueta deja de distinguirse y queda solo su texto; sin el ratón ya se distingue muy poco (cociente 1,09). (b) El gris tachado de un importe que no cuenta y el verde de un ingreso tienen casi la misma luminosidad (1,03); se distinguen por el color y el tachado. (c) Un lector de pantalla lee el importe tachado sin decir que está tachado, aunque sí lee `Not counted` o `Transfer` en la misma línea. Ninguno incumple lo aprobado; los juzga el humano al verlo **El 2026-11-04 el humano decidió:** arreglar (a) y (b); (c) descartado. **Cerrado el 2026-11-05:** (a) en `Movements` la etiqueta con categoría lleva fondo `--surface-hover` (cociente con la línea 1,72 sin ratón y 1,88 con él; antes 1,09 y 1,00), solo en `StatementRow.vue`; (b) se queda como está, decisión del humano tras ver las capturas (`progress/explorations/cabo-34/`, `progress/reviews/statement-category-badge.md`) | cerrado |
| ~~35~~ | **Un check de una feature cerrada deja de pasar por el trabajo de otra.** El último check de la F27 compara `src/features/statement/store.ts` con el commit `8f0dce6` (`git diff --quiet`), y desde la F29, que añade 12 líneas a ese archivo, sale con 1. Avisado en el design de la F29. `./init.sh --checks 27` ya no sale en verde, sin que la F27 esté rota | ✅ **cerrado el 2026-10-13**: retirados los checks de ese tipo de las F26, F27 y F29, y apuntada la lección 3 de `docs/lessons.md` |
| ~~36~~ | Dos pasajes de `docs/guia-de-uso.md` fuera de la sección `Movements` (el apartado A de «El trabajo que solo puedes hacer tú», paso 4, y `Transfers`) siguen hablando de «la etiqueta `Transfer` / `Not counted`» y de la nota gris como estaban antes de la F29 | ✅ **cerrado el 2026-10-16**: los dos pasajes (y el paso 7 del apartado A) dicen ya lo mismo que `Movements`: importe tachado y en gris, con `Transfer` o `Not counted` bajo el concepto, y la frase bajo las cifras con `More about what counts` |
| ~~37~~ | **Los movimientos de depósito se ven como si contaran enteros.** Desde la feature 57 del backend (migración aplicada a la base real el 2026-10-16), las sumas cuentan una apertura o una cancelación como 0 y un vencimiento solo por su interés, y los 29 movimientos de depósito ya no llevan la marca de «no cuenta». Comprobado en el navegador ese día: en `Movements`, octubre de 2026, las tres `APERTURA DEP.` salen en blanco y sin tachar, las dos `CANCELACION DEP` y el `INTERESES DEP.` de 25.037,07 € en verde y sin tachar, mientras las cifras de arriba ya los dejan fuera (`Money in` 203,92 €). Y la frase bajo las cifras dice que solo se dejan fuera los `Transfer` y `Not counted`, que ya no es verdad. El backend manda en cada uno un campo `deposit` con lo que cuenta (`countedAmount`) y, si es dudoso, el motivo | ✅ **arreglado por la F31** (2026-10-16), comprobado por el reviewer con datos reales |
| 39 | **Prueba con sus datos reales de la F33 que escribe**, sin hacer: crear una regla desde una propuesta en `Rules` (`Create rule`) y cambiar una regla (`Edit` → `Save`), y ver qué movió en el recuadro y en la línea verde. Lo que lee la pantalla de la respuesta del backend al crear o cambiar una regla solo se ha probado con datos simulados. La lista de propuestas sí se comprobó con datos reales, solo leyendo (67, en el mismo orden que la API). Crear una regla escribe en sus datos **Aplazada por el humano el 2026-11-04** hasta tener todos los archivos de noviembre. | el humano, en la segunda revisión, o el leader con su permiso |
| 40 | **Prueba con sus datos reales de la F34**, sin hacer: cambiar a mano la categoría de un movimiento en `Movements` y en `Review`, ver la pregunta con cuántos y cuáles se moverían, y decir que sí a una (crea una regla y escribe en sus datos) y que no a otra. Ver también el texto gris `Set when the import was closed` en movimientos que estén en `Otros gastos` por el cierre de la importación. **Hecho el 2026-10-29** por el leader con permiso del humano (`progress/explorations/real-data-tests-2026-10-29.md`): en `Movements`, cambiar a mano tres movimientos `manual` y deshacerlo funciona como dice la guía y dejó los datos idénticos; `Set when the import was closed` sale en las 8 líneas así de octubre de 2026. **La pregunta no puede salir con los datos de hoy**: de los 212 textos de los movimientos manuales, 23 ya los usa una regla y los otros 189 no moverían ningún otro movimiento. **Falta:** la pregunta y sus tres botones, que necesitan un concepto compartido con un movimiento sin categoría o del cierre; la parte de `Review`, que hoy está vacío; y decir que sí (crea una regla) **Aplazada por el humano el 2026-11-04** hasta tener todos los archivos de noviembre. **El 2026-12-16** la F45 `categorize-similar` sustituyó la pregunta de la F34 (respuesta A del humano en su borrador): lo que faltaba de la pregunta y sus tres botones ya no aplica. De la F34 solo queda el texto gris `Set when the import was closed`, ya comprobado. | cerrado (sustituida por la F45) |
| 41 | **Una prueba de navegador de la F33 falla a veces sin cambiar nada.** `e2e/category-rules.spec.ts:761` compara el fondo de un botón y a veces difiere en 1 unidad de color: el reviewer de la F34 la vio fallar 9 de 60 veces en una copia del commit `a88aa4e`, anterior a la F34. Hace que `./init.sh` salga con 1 de vez en cuando **El 2026-11-01:** la prueba ya está en la línea `:779` y siguió fallando a veces (2 de 415 con las versiones de antes de la actualización de ese día). Ese día también falló una vez `e2e/action-notice-in-view.spec.ts:992` (`watch.aborted` con `GET /api/movements`), solo con las versiones nuevas; el reviewer no lo hizo fallar en 60 repeticiones con ninguna de las dos. Detalle en `progress/reviews/dependency-upgrade-2026-11-01.md`. **El 2026-11-04** (revisión de la F40): `:779` con `--repeat-each=15` falló 4 de 15 con las F39 y F40 y 3 de 15 en el commit `29eec8d`, anterior a las dos; no viene de ellas. Causa sin comprobar: habría que repetirla con las transiciones de CSS desactivadas (`progress/reviews/investments-gains.md`) **Cerrado el 2026-11-04:** la prueba (ahora `:793`) daba el bloque por quieto con dos lecturas que podían caer en el mismo fotograma, mientras el botón aún cambiaba de color; ahora espera a que no quede hover ni transición en marcha. Solo cambia la prueba. 120 de 120 en chromium (`progress/implementations/e2e-category-rules-779.md`, `progress/reviews/e2e-category-rules-779.md`). `action-notice-in-view.spec.ts:992` sigue sin causa comprobada (`docs/stack.md`) | cerrado |
| 42 | **Prueba con sus datos reales de la F35**, sin hacer con un caso real: el 2026-10-21 no había ningún movimiento dudoso de dinero propio en su base. Cuando llegue el primero (una transferencia a una cuenta que solo se reconoce por el nombre de su banco), ver en `Transfers` la sección de dudosos y el número del menú, decir «es mío» o «no es mío» y deshacerlo, y ver que sale en el informe de la importación, en el apartado `Needs attention`, grupo `Doubtful: between your accounts?` (desde la F43, 2026-12-05, sustituye a la línea de la F35, que se quitó). Lo que sí se comprobó con datos reales, solo leyendo: de 200 movimientos, 10 reconocidos como suyos salen como `Between your accounts` **Aplazada por el humano el 2026-11-04** hasta tener todos los archivos de noviembre. | el humano, cuando llegue el primer dudoso, o el leader con su permiso |
| ~~43~~ | **Prueba con sus datos reales de la F36 que escribe.** Hecha por el leader el 2026-10-22 en Chromium, con permiso del humano, siguiendo los pasos 1 a 12 de `docs/guia-de-uso.md` §7b salvo el 8: las 12 filas con sus datos y las 2 formas del nombre, sin botón de borrar; la ventana `Add an account` bloquea `Save` con campos vacíos y con un texto de 2 letras (`Use at least 3 letters or digits.`), `Cancel` no manda nada; `Edit` en Criptan guardó un texto (`PATCH /api/own-accounts/12 {"texts":["Criptan Wallet"]}`) y la fila lo enseñó; en Cartera Metal, `2026-09-30` (antes de abrir) dijo `The closing date can't be before the opening date.` y `2026-10-22` se guardó y salió en `Closed`; `Save` sin cambios no hizo ninguna petición; una tercera forma del nombre se guardó y salió en orden alfabético. Todo se vio igual tras recargar y **se deshizo desde la pantalla** (texto quitado, cierre a `null`, forma quitada): la API quedó como estaba. El paso 8, dar de alta una cuenta, no se hizo: no se puede deshacer y el humano decidió ese día no crear cuentas nuevas | ✅ **cerrado el 2026-10-22**: el alta se probará si algún día le hace falta una fila |
| 44 | **Seis pruebas de navegador fallan en Firefox y WebKit**, y ya fallaban antes de la actualización de librerías del 2026-10-28: el reviewer las lanzó ese día en una copia del commit anterior (Playwright 1.63.0) con `npx playwright test --project=firefox --project=webkit e2e/statement.spec.ts e2e/action-notice-in-view.spec.ts` → `7 failed`, con los mismos errores (`Expected: "month"` / `Received: "text"`, y `its bottom (493.55…) is below the window (411)`). `./init.sh` no lo ve porque solo lanza chromium. Aparte, dos de `e2e/category-rules.spec.ts` (`[chromium] :779`, fondo con 1 unidad de color de diferencia, que es el cabo 41 (arreglado el 2026-11-04, ahora `:793`), y `[firefox] :370`, `page.goto` de más de 30 s) fallaron una vez y pasaron 60 de 60 al repetirlos. Detalle en `progress/reviews/dependency-upgrade-2026-10-28.md` **Cerrado el 2026-11-04:** 252 de 252 en los tres navegadores (`progress/reviews/e2e-firefox-webkit.md`). Eran tres cosas: (1) Firefox y WebKit no tienen selector de mes y pintan «Jump to month» como texto; el humano decidió mantenerlo y añadir la pista `YYYY-MM` (también sale en `Overview` y `Expenses by category`, que usan el mismo campo); (2) WebKit en Windows al 175 % veía una ventana de 731 × 411: `playwright.config.ts` le pone `__COMPAT_LAYER=DpiUnaware`, solo a WebKit y solo en Windows; (3) WebKit corta los decimales al desplazar: la prueba redondea ella misma | cerrado |
| 45 | **La pantalla `Investments` de la F40 no se ha probado con datos reales**: el backend estaba apagado durante la implementación y la revisión (2026-11-04). Hay que abrirla con el backend en marcha y mirar que las cifras de tus fondos son las de MyInvestor, y que los depósitos dudosos que salgan son los que esperas. *(Sustituye al cabo de la tarjeta Deposits de la F38, que la F40 ha borrado.)* **Hecho el 2026-11-04:** con el backend en marcha, el leader comprobó que la respuesta real cuadra (total = suma de las 5 vivas, 4,71 %) y que la pantalla la acepta; el humano la vio en el navegador y está bien. El `Depósito a 3 meses` sin cobro y las cifras de `Cartera Metal` y `Fondo Inversión inmobiliario` están desfasadas porque faltan los archivos de noviembre: se arreglan al importarlos | cerrado |
| 38 | El vencimiento de un depósito cuyo archivo de producto no existe cuenta 0 € de interés y sale como dudoso (`principal_not_found`); el 2026-10-16 pasó con el depósito vencido el 25/08/2025 y se resolvió escribiendo su archivo en Drive con una fecha de apertura aproximada. Si aparece otro, es el mismo remedio **Cerrado por el humano el 2026-11-04:** no es código del frontend; el remedio queda en `docs/guia-de-uso.md`, sección `Investments`. | cerrado |
| 46 | **En una ventana baja, el aviso que sale arriba de la lista queda por debajo del borde.** `e2e/action-notice-in-view.spec.ts` (la de «at the top of the page the notice sits between…») falla también en Chromium con una ventana de 731 × 411: el aviso queda en 493,5 px. Visto por el implementer del cabo 44 el 2026-11-04; sin comprobar si es lo esperado o un fallo (`progress/implementations/e2e-firefox-webkit.md`) **Cerrado el 2026-11-06, no es un fallo:** R6 de la F27 pide que, con la página arriba, el aviso esté en su sitio de antes, no que quepa en la ventana. La prueba toca una fila que en 731 × 411 está fuera de la ventana, algo que el usuario no puede hacer sin bajar; bajando lo justo para ver una fila, el aviso queda entero a la vista en todos los casos medidos (`progress/implementations/notice-low-window.md`) | cerrado |
| 47 | **En `Movements`, un `Undo` que falla (por ejemplo, con un 409) devuelve la página arriba del todo** al recargar el mes, y se pierde el sitio donde estabas. Ya pasaba antes del arreglo del cabo 30; lo midió el reviewer el 2026-11-04 (`progress/reviews/notice-page-jump.md`, segunda revisión) **Cerrado el 2026-11-06:** la recarga tras un fallo ya no vacía la lista (se mantiene pintada hasta que llega la respuesta), y `Load more` no hace nada mientras dura. La página se queda donde estaba (Chromium 2630 → 2611). Primera revisión rechazada: abría una pérdida de filas con `Load more` durante la recarga, y la prueba no fallaba siempre en WebKit; corregido (`progress/reviews/failed-undo-scroll.md`) | cerrado |
| ~~48~~ | **En `Movements`, `Load more` puede quedarse sin responder en dos carreras raras**, que ya pasaban antes del arreglo del cabo 47: (1) un `refreshQuietly` (al aplicar reglas) mientras dura la recarga tras un fallo deja `Load more` parado hasta cambiar de mes o de filtro; (2) un `Load more` en vuelo cuando falla una escritura deja `isLoadingMore` en `true`. Visto en tests del store por el reviewer del cabo 47 el 2026-11-06; no se ha encontrado un camino desde la pantalla para (1) y no se ha comprobado en navegador (`progress/reviews/failed-undo-scroll.md`, segunda revisión) **El 2026-12-17** el reviewer vio que (2) es más amplio: cambiar de mes o de filtro, o una escritura con filtro que sale bien, mientras `Load more` espera respuesta, también lo deja parado (`progress/reviews/fixes-2026-12-17.md`) | ✅ **cerrado el 2026-12-17 por la F47** (`progress/summaries/search-all-months.md`) |
| ~~49~~ | **`vue-router` se queda en 5.4.0 por una prueba de navegador.** `e2e/category-rules.spec.ts:842` cuenta todo lo que hay en `sessionStorage` para comprobar que el resultado de aplicar las reglas no se guarda ahí. Desde la 5.5, `vue-router` guarda allí su propia clave `vue-router:scroll`, y la prueba falla siempre (`"session": 0` esperado, `1` recibido); la aplicación sigue sin guardar nada. Lo reprodujo el reviewer el 2026-11-21 en una copia con `vue-router` 5.5.1: falla esa prueba y pasan las otras 94 y toda la suite unitaria (`progress/reviews/dependency-upgrade-2026-11-21.md`, punto 9). El 2026-11-30 se probó la 5.5.3: la misma prueba falla 5 de 5 igual (`progress/implementations/dependency-upgrade-2026-11-30.md`). Hay que decidir si esa línea ignora las claves del router o comprueba solo las de la aplicación; mientras no se decida, `vue-router` no se sube | ✅ **cerrado el 2026-12-24**: `vue-router` 5.7.2, y la prueba deja fuera solo la clave `vue-router:scroll` (`progress/summaries/dependency-upgrade-2026-12-17.md`) |
| 50 | **Prueba con sus datos reales de la F43**, sin hacer: el apartado `Needs attention` del informe de la importación solo sale importando de verdad, y en la implementación y la revisión estaba prohibido importar contra la base real. Lo que sí se comprobó con datos reales el 2026-12-05 (solo leyendo): la pantalla `Needs attention` enseña los 14 pendientes (9 compras de MyInvestor sin certeza y 5 tramos sin datos). En la próxima importación real, mirar qué dice el apartado `Needs attention` del informe: cuántas cosas nuevas y cuántas pendientes en total, y que el enlace lleva a la pantalla | el humano, en la próxima importación real |
| 51 | **Las pruebas de navegador dependen de que llegue a tiempo Google Fonts.** El 2026-12-05, en un `./init.sh` completo, falló `e2e/category-rules.spec.ts:793` (F33): midió el resultado de aplicar reglas en `Rules` con la fuente de reserva y en `Review` ya con `JetBrains Mono` (314,5 frente a 343,2 px, mismos valores medidos aparte con y sin la fuente). No viene de la F43: en 18 pasadas completas, con y sin ella, no se repitió. Las fuentes se cargan desde la red (`src/assets/styles/fonts.css`, `display=swap`) y ninguna prueba las espera. Opciones: esperar a `document.fonts.ready` antes de medir en esa prueba, o que las pruebas no dependan de Google Fonts. Detalle en `progress/explorations/e2e-793-f43.md` **El 2026-12-17 lo repitió el reviewer:** `e2e/category-rules.spec.ts:829` y `:834`, 2 fallos de 120 con las librerías anteriores y 3 de 40 con las nuevas, con las mismas medidas; con la letra remota bloqueada, 80 de 80 (`progress/reviews/dependency-upgrade-2026-12-17.md`) | sin dueño |
| 52 | **Prueba con sus datos reales de la F44**, sin hacer: dar por mirado y quitar la marca solo se ha probado con datos inventados (en la implementación y la revisión estaba prohibido escribir en la base real). Con la app: dar por mirada una de las 9 compras de MyInvestor sin certeza con una nota, ver que pasa a `Already looked at` y que el total baja, y quitarle la marca | el humano |
| 53 | **Prueba con sus datos reales de la F45**, sin hacer: cambiar la categoría de los demás solo se ha probado con datos inventados (en la implementación y la revisión estaba prohibido escribir en la base real). Con la app: poner a un movimiento una categoría distinta de la que tienen los suyos (por ejemplo «FRUTAS Y VERDURAS TRES», que tiene 24 en `Supermercado`), ver la lista, desmarcar alguno y decir que sí; o, solo para mirar, `No, only this one` y luego `Undo`. Lo que cambies con el sí queda como puesto a mano y no se deshace desde la app | el humano |
| ~~54~~ | **En `Movements`, `Undo` no hace nada con un filtro de categoría puesto.** La línea tocada sale de la lista y `write` (`src/features/statement/store.ts`) la busca en pantalla; si no está, sale sin avisar. Va contra `specs/21-statement-fix-category/decisions.md`, punto 3. Hallado en la revisión del 2026-12-17, `progress/explorations/revision-2026-12-17-fallos.md`, 1 | ✅ **cerrado el 2026-12-17** (`progress/summaries/fixes-2026-12-17.md`, `progress/reviews/fixes-2026-12-17.md`). Sin ver con datos reales (cabo 62) |
| ~~55~~ | **Las compras de inversión de MyInvestor salen en `Movements` como gasto que cuenta**, y las cifras no las incluyen: el frontend no lee `investmentPurchase` (feature 71 del backend). `progress/explorations/revision-2026-12-17-fallos.md`, 2 y `progress/explorations/revision-2026-12-17-contrato.md`, 1 | ✅ **cerrado el 2026-12-17** (`progress/summaries/fixes-2026-12-17.md`, `progress/reviews/fixes-2026-12-17.md`). Sin ver con datos reales (cabo 62) |
| ~~56~~ | **Tras importar, la ventana dice «N new movements are waiting for your review»** aunque la propia importación los ha confirmado ya (`closing`). `progress/explorations/revision-2026-12-17-fallos.md`, 3 | ✅ **cerrado el 2026-12-17** (`progress/summaries/fixes-2026-12-17.md`, `progress/reviews/fixes-2026-12-17.md`). Sin ver con datos reales (cabo 62) |
| ~~57~~ | **Cambiar de mes o de página mientras se guarda algo puede dejar la lista en «Loading…»** en `Movements` y en `Review`: `refreshQuietly` sube `loadRun` y la carga en curso no apaga `isLoading`. `progress/explorations/revision-2026-12-17-fallos.md`, 4 | ✅ **cerrado el 2026-12-17** (`progress/summaries/fixes-2026-12-17.md`, `progress/reviews/fixes-2026-12-17.md`). Sin ver con datos reales (cabo 62) |
| ~~58~~ | **Si se pierde la respuesta al guardar o borrar una regla, dice «Nothing was saved» o «Nothing changed»** aunque puede haberse escrito. Es el cabo 9, que solo se arregló para los movimientos. `progress/explorations/revision-2026-12-17-fallos.md`, 5 | ✅ **cerrado el 2026-12-17** (`progress/summaries/fixes-2026-12-17.md`, `progress/reviews/fixes-2026-12-17.md`). Sin ver con datos reales (cabo 62) |
| ~~59~~ | **Al deshacer una pareja o quitar `Not counted` se afirma que el dinero vuelve a contar**, y no vuelve si es dinero propio o una compra de MyInvestor. `GET /api/transfers` no trae los campos para saberlo. `progress/explorations/revision-2026-12-17-contrato.md`, 2 | ✅ **cerrado el 2026-12-17** (`progress/summaries/fixes-2026-12-17.md`, `progress/reviews/fixes-2026-12-17.md`). Sin ver con datos reales (cabo 62) |
| ~~60~~ | **Ocho fallos menores de la revisión del 2026-12-17:** en `progress/explorations/revision-2026-12-17-fallos.md`, 7 a 10 (número de `Review` en el menú tras `Undo`; error de `Close everything pending…` detrás de la ventana; cifras del mes anterior mientras carga; búsqueda que vuelve tras `Clear filters`); en `progress/explorations/revision-2026-12-17-contrato.md`, 4 a 7 (importar con otra importación en marcha; dos motivos de archivo rechazado sin explicación; años anteriores al 2000; recuento sin categoría de `Overview`) | ✅ **cerrado el 2026-12-17** (`progress/summaries/minor-fixes-2026-12-17.md`, `progress/reviews/minor-fixes-2026-12-17.md`) |
| ~~61~~ | **Con más de 200 movimientos en el filtro y `Load more` ya pulsado, un `Undo` en `Movements` quita de la lista otro movimiento**, sin `Load more` para traerlo; al recargar vuelve. Solo se ve en pantalla, no cambia datos. Con el `Undo` de `Exclude from totals` ya pasaba; desde el arreglo del cabo 54 pasa también con el de una categoría con filtro puesto. Tu mes más cargado tenía 93 (`progress/reviews/fixes-2026-12-17.md`, Menor 1) | ✅ **cerrado el 2026-12-17 por la F47** (`progress/summaries/search-all-months.md`) |
| 62 | **Prueba con sus datos reales de los cabos 54 a 59**, sin hacer: el backend estaba apagado. Con la app: en `Movements`, ver que las compras de MyInvestor salen tachadas con `MyInvestor purchase`; filtrar por `Uncategorized` o por una categoría, cambiar una línea y pulsar `Undo`; y en la próxima importación, que ya no diga que hay movimientos esperando en `Review` | el humano |
| ~~63~~ | **Prueba con sus datos reales de la F47.** En `Movements`, escribir `Trade Republic`, marcar `Search all months` y ver que salen los movimientos de otros meses con su año; quitar la casilla y ver que vuelve el mes | ✅ **cerrado el 2026-12-17**: el humano dijo que lo había probado |
| ~~64~~ | **Tres restos menores de la F47** (`progress/reviews/search-all-months.md`, ronda 1): al marcar la casilla, las cifras del mes se ven un instante con el texto `in all months`; con más de 100 letras, la casilla queda marcada y apagada hasta acortar el texto; y falta un test del texto `Reloading the list` cuando falla `Exclude from totals` | ✅ **cerrado el 2026-12-17** (`progress/summaries/minor-fixes-2026-12-17.md`, `progress/reviews/minor-fixes-2026-12-17.md`) |
| ~~65~~ | **`Review` enseña las cifras del filtro anterior mientras carga el nuevo** (`src/features/review/views/ReviewView.vue:5`). Es lo mismo que se arregló en `Movements` con el cabo 60. `progress/reviews/minor-fixes-2026-12-17.md`, Preexistente 1 | ✅ **cerrado el 2026-12-17** (`progress/summaries/review-figures-2026-12-17.md`, `progress/reviews/review-figures-2026-12-17.md`) |
| 66 | **En `Movements`, con más de 100 letras en `Search`, tocar otro filtro pierde la búsqueda** y quita `Search all months` (`src/features/statement/components/StatementFilterBar.vue:125`). `progress/reviews/minor-fixes-2026-12-17.md`, Preexistente 2 | sin dueño |
| ~~67~~ | **Falta un test del `Clear filters` de la tarjeta de error**, en `Review` y en `Movements`: funciona, pero si dejara de olvidar la búsqueda pendiente nada se pondría en rojo. `progress/reviews/minor-fixes-2026-12-17.md`, Menor 1 | ✅ **cerrado el 2026-12-17** (`progress/summaries/review-figures-2026-12-17.md`, `progress/reviews/review-figures-2026-12-17.md`) |
| 68 | **La ventana `Close everything pending…` dice que los movimientos de inversión se quedan sin categoría** (`src/features/review/components/ConfirmAllDialog.vue:12`), y hoy sí la reciben: el backend solo salta los que tienen `productId`, y nada lo escribe todavía. `progress/reviews/explain-categories-rules.md`, comprobación del leader | sin dueño |

> Los cabos 3, 4 y 5 **no son tuyos**: son del backend. Está aquí porque bloquea bloques
> de la vista de Patrimonio y la regla de oro del workspace dice que el backend
> va primero. Si aparece aquí antes de estar resuelto allí, la feature nace mal.

---

## La regla que manda en este proyecto

**El backend es dueño del contrato y va primero.** Si hace falta un endpoint que
`../gastos-backend/docs/api-contract.md` no tiene, **se para**: se anota como
dependencia del backend en [`progress/current.md`](../progress/current.md) y se
implementa allí, en su propia sesión. Detalle en
[`docs/related-projects.md`](./related-projects.md).

---

## Cómo se mantiene este archivo

1. **Se lee al empezar** la sesión, después de `progress/current.md`
   (`proceso/AGENTS.md` del plugin `harness`, §1).
2. **Se actualiza al cerrar** una feature, en el mismo paso en que se vacía
   `current.md` (`proceso/AGENTS.md` del plugin `harness`, §5): cambiar el estado de su etapa y
   tachar el cabo suelto que haya resuelto. Normalmente son **dos líneas**.
3. **No crece.** Si una etapa necesita más de cinco líneas, su sitio es el
   `intent` de una feature, no aquí.
