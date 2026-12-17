# Guía de uso y de prueba de la aplicación

> **Para qué sirve este documento.** Para sentarte con la aplicación abierta al
> lado y probarla pantalla por pantalla: recuerda qué hace cada cosa, qué debes
> ver al pulsar, qué escribe en tus datos y cómo se deshace. En cada pantalla hay
> un bloque para que apuntes lo que falle o lo que quieras cambiar.
>
> **Escrita el 2026-10-05**, leyendo el código, los resúmenes de cierre de cada
> feature y el roadmap. Después se repasó en el navegador, ese mismo día, contra
> tus datos reales y **solo leyendo** (sin pulsar nada que escriba).
>
> **Lo que NO se ha comprobado en el navegador:** el apartado «Qué verás si el
> backend no está arrancado»; todos los pasos que escriben en tus datos (poner
> categoría, crear o aplicar reglas, marcar, enlazar o desenlazar parejas,
> importar); y si al crear una regla desde `Movements` sale luego en `Review` el
> aviso de la regla creada. Eso sale de leer el código y de las
> pruebas hechas al cerrar cada feature, no de esta revisión. (Ese aviso llevaba
> entonces un botón `Apply rules now`; desde la feature 33 ya no existe: crear la
> regla ya pone su categoría a los movimientos que casan.)
>
> **Sobre las cifras.** Las cifras de tus datos que aparecen aquí llevan la fecha
> en que se midieron. Son de ese día, no de hoy: si has importado o marcado algo
> después, verás otras.
>
> **Sobre los textos en inglés.** La aplicación está en inglés. Lo que aparece
> `así` es el texto tal como sale en pantalla. Una excepción: las etiquetas de
> las tarjetas de cifras (`Net worth`, `Money in`, `Money out`, `Savings`,
> `Savings rate`) se ven en pantalla **en mayúsculas** (`NET WORTH`, `MONEY IN`…).

---

## Antes de empezar

Tienen que estar arrancadas tres cosas, en este orden.

| Qué | Dónde | Comando | Qué deja |
|---|---|---|---|
| La base de datos | carpeta `gastos-backend/` | `docker compose up -d` | PostgreSQL en el puerto 5434 |
| El backend | carpeta `gastos-backend/` | `pnpm run dev` | La API en `http://localhost:3000` |
| El frontend | carpeta `gastos-frontend/` | `pnpm dev` | La aplicación en `http://localhost:5173` |

La documentación del backend pone, entre la base de datos y el backend, el
comando `pnpm run prisma:migrate`, que aplica las migraciones de la base.

**Dirección que abrir:** `http://localhost:5173`. Te lleva sola a `Net Worth`.
Si el puerto 5173 está ocupado, Vite arranca en el 5174: mira la dirección que
escribe en el terminal.

**Para saber si el backend está vivo** antes de abrir la aplicación, abre
`http://localhost:3000/health` en el navegador. Debe responder con
`"status":"ok"`. `http://localhost:3000/health/db` dice además si llega a la
base de datos.

### Qué verás si el backend no está arrancado

> No comprobado en el navegador: sale de leer el código.

La aplicación se abre igual, con su menú y su barra superior, pero ninguna
pantalla tiene datos. Cada una lo dice a su manera:

| Pantalla | Qué sale |
|---|---|
| `Net Worth` | Una tarjeta `Couldn't load your net worth` con un texto técnico debajo que empieza por `HTTP`. No tiene botón para reintentar: hay que recargar la página. |
| `Review` | `Something went wrong loading the list.` con un botón `Try again`. En el menú, `Review` sale sin número. |
| `Rules` | `Something went wrong loading your rules.` con `Try again`. |
| `Transfers` | `Couldn't load the doubtful transfers.` y `Couldn't load the linked pairs.`, cada una con su `Try again`. Desde la feature 35, también `Couldn't load the doubtful movements.` con su `Try again`, y en el menú `Transfers` sale sin número. |
| `Overview` y `Movements` | `Something went wrong loading this month.` con `Try again`. En `Movements`, con `Search all months` marcada, `Something went wrong searching in all months.` |
| `Expenses by category` (desde la feature 37) | `Something went wrong loading your spending.` con `Try again`. |
| `My accounts` (desde la feature 36) | En lugar de la tabla, `Something went wrong loading your accounts.` con `Try again`, y en el bloque `Forms of your name`, `Something went wrong loading the forms of your name.` con su propio `Try again`. |
| Botón `Import` | No sale el aviso de archivos nuevos. Al pulsarlo: `Couldn't reach the server` y `Nothing has been imported.` |
| Botón pequeño del calendario, junto a `Import` (desde la feature 42) | Al pulsarlo, la ventana `Last imports` dice `Couldn't load the last imports.` con `Try again`. |

En algunos casos el texto puede ser `Couldn't reach the server.` en lugar de
`Something went wrong…`. Significa lo mismo: arranca el backend y pulsa
`Try again`.

### Tres cosas que valen para toda la aplicación

- **El menú de la izquierda** tiene diez entradas en dos grupos (desde la
  feature 41). Arriba, sin título, las cinco para ver tus datos: `Net Worth`,
  `Overview`, `Expenses by category`, `Movements`, `Investments`. Debajo, tras
  una línea y con el título pequeño `Manage`, las cinco donde cambias o
  revisas cosas: `Needs attention` (desde la feature 43, sin ningún número al
  lado), `Review`, `Transfers`, `My accounts`, `Rules`. Con la barra
  estrecha, solo con iconos, la línea se sigue viendo y el título `Manage` no.
  `My accounts` está desde la feature 36 y `Expenses by category` desde la
  feature 37, en el sitio de `Monthly cost` (feature 32), que la feature 37
  quitó. Junto a `Review`
  puede salir un número (sección 5) y, desde la feature 35, otro junto a
  `Transfers` (sección 7).
- **La barra de arriba** enseña el nombre de la pantalla y, a la derecha, el
  botón `Import` y, desde la feature 42, justo a su derecha un botón pequeño
  con un calendario (`Last imports` al pasar el ratón). Está en todas las
  pantallas.
- **Importes, fechas y conceptos no se pueden editar desde ninguna pantalla.**
  Son lo que dijo el banco. Lo único que la aplicación escribe sobre un
  movimiento es: su categoría, si está pendiente o confirmado, si cuenta o no
  en las sumas, y con qué otro movimiento está enlazado como traspaso. Desde la
  feature 35, también tu respuesta a si un movimiento dudoso es dinero tuyo
  (`It's mine` o `Not mine`, en `Transfers`).

---

## Mapa de la aplicación

| Pantalla | Para qué sirve | ¿Escribe? |
|---|---|---|
| `Net Worth` | Cuánto tienes hoy y de qué está hecho, por tipo y por banco | Solo mira |
| `Overview` | Un mes resumido: qué entró, qué salió, cuánto ahorraste, y debajo los últimos 24 meses | Solo mira |
| `Expenses by category` | Lo gastado en un mes o en un año, por categoría, separado en gasto fijo y variable, comparado con el periodo anterior, con los movimientos de cada categoría. Desde la feature 37; sustituye a `Monthly cost` (feature 32), que la feature 37 quitó | Solo mira |
| `Investments` | Lo que gana o pierde cada inversión (fondos, ETF, carteras y depósitos) y el total de las vivas; las cerradas, aparte. Desde la feature 40 (antes, desde la 39, solo la tarjeta `Deposits`) | Solo mira |
| `Movements` | Todos tus movimientos mes a mes, con sus sumas, y un buscador que puede mirar en todos los meses | **Escribe**: la categoría de un movimiento, y si un movimiento cuenta o no en las sumas |
| `Review` | La lista de lo importado que aún no has dado por bueno | **Escribe**: la categoría y el estado (pendiente o confirmado) |
| `Rules` | Las reglas que ponen categoría solas según el texto del concepto, y las reglas que propone la aplicación | **Escribe**: crea, cambia y borra reglas; al crearlas, cambiarlas o aplicarlas, pone categoría a muchos movimientos de golpe |
| `Transfers` | Los traspasos entre tus cuentas que la aplicación tiene enlazados de dos en dos. Desde la feature 35, también los movimientos dudosos de dinero propio: los que solo nombran el banco de una de tus cuentas, para que digas si son tuyos | **Escribe**: enlaza y desenlaza dos movimientos, y guarda tu respuesta a un movimiento dudoso (`It's mine` o `Not mine`) |
| `My accounts` | La tabla de tus cuentas y productos, de cualquier banco, con los textos con los que aparece cada una en los conceptos, y las formas de tu nombre. Desde la feature 36 | **Escribe**: da de alta y cambia filas de la tabla de tus cuentas y las formas de tu nombre; no borra |
| `Needs attention` | Todo lo pendiente de mirar, en siete tipos, con el total, y debajo lo que ya diste por mirado. Desde la feature 43 (lo dado por mirado, desde la 44) | **Escribe**: marca como revisado un descuadre de saldo o una línea que no se pudo leer; da por mirada (con nota o sin ella) una compra de MyInvestor sin certeza, un movimiento de depósito dudoso o un tramo sin datos, y quita esa marca. Nada más |
| Botón `Import` (barra superior) | Trae los archivos nuevos de Google Drive. Desde la feature 43, el informe dice además qué cosas nuevas hay que mirar y cuántas quedan pendientes en total (sustituye a la línea de movimientos dudosos de dinero propio de la feature 35) | **Escribe**: crea movimientos, y puede crear cuentas y productos. No se deshace desde la aplicación |
| Botón pequeño del calendario, junto a `Import` (barra superior) | Abre la ventana `Last imports`: por cada cuenta y cada producto vivo, hasta qué fecha hay datos, qué día se importó por última vez y qué tramos le faltan. Desde la feature 42 | Solo mira |

---

# Recorrido de prueba

El orden va de lo que solo mira a lo que escribe. Dentro de cada pantalla que
escribe, los primeros pasos solo miran y los últimos escriben.

**Antes de las pruebas que escriben**, si quieres una copia de la base de
datos: el backend tiene el comando `pnpm run db:backup` (carpeta
`gastos-backend/`, necesita Docker en marcha). Los pasos están en
`gastos-backend/docs/database-backup.md`.

---

## 1. `Net Worth` — solo mira

**Para qué sirve.** Es la pantalla de inicio. Enseña el total de lo que tienes,
una frase que lo resume, el reparto por tipo y por banco, y una ficha por banco
con cada cuenta y cada producto.

### Qué probar

1. Abre `http://localhost:5173`. **Debes ver** que la dirección cambia a
   `/net-worth` y que arriba hay una cifra grande con la etiqueta `Net worth`.
   -- ok

2. Lee la frase bajo la cifra. **Debe** empezar por `Data up to` y una fecha (la
   más reciente de toda la aplicación; `As of today` si no hay ningún dato), decir
   el total y en cuántos bancos está. Si tienes saldo en cuentas corrientes,
   acaba diciendo qué porcentaje es (`… is idle in checking accounts.`).
   -- la fecha que pone debajo no corresponde con el ultimo import, debria poner la ultima fecha de import para saber
      cual fue el ultimo import

3. Mira la tarjeta `By type`. **Debes ver** hasta cuatro filas, cada una con su
   importe, su porcentaje y una barra: `Checking accounts`, `Savings`,
   `Market investments` y `Fixed-term deposits`. La de `Checking accounts`
   lleva la etiqueta `Idle money`.
   -- ok

4. Mira la tarjeta `By bank`. **Debes ver** una fila por banco, de mayor a
   menor importe.
   -- ok

5. Baja a `Details`. **Debes ver** una ficha por banco. Compara el importe que
   lleva la ficha de un banco en su cabecera con el de ese mismo banco en
   `By bank`: **tienen que ser iguales**.
   -- ok

6. Dentro de una ficha, mira una cuenta y un producto. Las cuentas dicen
   `As of` y una fecha. Los depósitos dicen `Matures` o `Matured` y una fecha.
   Los demás productos dicen `Valued` y una fecha.
   -- ok

   **Cambiado en la feature 46, sin probar en tu primera revisión:** cada cuenta
   dice `Data up to` y la fecha de **su** último movimiento, la misma que da la
   ventana `Last imports` para esa cuenta; ya no repite la fecha de la frase de
   arriba. Una cuenta sin ningún movimiento dice `No data yet`. Si esas fechas no
   se han podido leer, o el backend no trae esa cuenta, dice `Date not available`,
   y el resto de la pantalla se ve igual. Mientras llegan, la línea de la fecha
   de las cuentas no sale. **Debes ver**, por ejemplo, que Revolut y Openbank
   enseñan fechas distintas entre sí y distintas de la de la frase.

7. Si hay una tarjeta `Data warnings`, léela. Solo sale cuando el backend
   avisa de algo: un producto sin valoración, una valoración antigua, o un
   depósito vencido sin cerrar. El 2026-10-05 había una: `Depósito 1 mes
   matured on 2 Oct 2026 but is not closed yet; its money may be counted
   twice.` Mientras siga ahí, la cifra grande puede estar contando ese dinero
   dos veces.
   -- ok

### Lo que no hace o hace a medias

- **No tiene histórico.** No dice cuánto ha crecido ni cómo ha evolucionado: el
  backend no sirve todavía el patrimonio a una fecha pasada.
- **No dice desde cuándo hay dato** de cada producto. El backend no lo envía.
- Un producto sin valoración sale con el texto `No valuation` en lugar de un
  importe, y **no suma** en ningún total. No es un cero.
- Si la carga falla, la tarjeta de error **no tiene botón de reintentar**.
- El 2026-10-05 la frase decía: `As of 5 Oct 2026, you have 88.852,64 € across
  6 banks. 31,6 % of it is idle in checking accounts.`

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar: me gustaria trener como referncia la ultima fecha que se hizo un import de algun archivo
                     por regla general hare un import con todos los archivos, pero me gustaria ver la fecha 
                     del ultimo import para saber de cuando son los datos
> - No entiendo: el tema de las fechas que pone en varias tarjetas, lo de los depositos correcto, cuando
                  vencen o de cuando son, pero en casi todos los sitios pone la fecha de hoy y no se para que

---

## 2. `Overview` — solo mira

**Para qué sirve.** Enseña un mes de un vistazo: una frase que lo resume,
cuatro cifras, si fue un mes habitual y cuánto gasto está sin categoría. Debajo,
los 24 meses que acaban en el mes de tu último movimiento, cada uno con lo que
entró y lo que salió.

**Importante antes de probar.** La pantalla se abre en el mes del calendario de
hoy. Si tus datos acaban antes (el 2026-10-04 acababan en septiembre de 2026),
verás solo una frase del tipo `No movements in October 2026.` seguida de
`Your data ends on` y la fecha de tu último movimiento. No es un fallo: pulsa
`Previous`.

### Qué probar

1. Pulsa `Overview` en el menú. **Debes ver** el título `Overview`, y debajo
   los botones `Previous` y `Next` con el nombre del mes en medio, y a la
   derecha el campo `Jump to month`. `Next` está apagado cuando estás en el mes
   de hoy.
   -- ok

2. Ve a agosto de 2026 con `Jump to month`. **Debes ver** primero una frase.
   El 2026-10-02 decía: `In August 2026, 2.590 € came in and 4.004 € went out:
   you spent 1.414 € more than came in.`
   -- ok

3. Bajo la frase, **debes ver** cuatro tarjetas: `Money in`, `Money out`,
   `Savings` y `Savings rate`.
   -- ok

4. En `Money in` y `Money out`, **debes ver** una etiqueta (`More than usual`,
   `Less than usual` o `About usual`) y una línea que dice cuánto por encima o
   por debajo está de tu mes habitual. El 2026-10-02, en agosto de 2026,
   `Money out` salía `More than usual`, un 34,9 % por encima de 2.967,58 €, y
   `Money in` salía `About usual`.
   -- ok

5. Bajo las tarjetas, lee la línea pequeña. **Debe** decir con cuántos meses se
   ha comparado: `Your usual month is the middle value of the previous 12
   months, worked out here from each month's totals.`
   -- ok

6. Mira la tarjeta siguiente. **Debe** decir cuánto del gasto del mes no tiene
   categoría, con el porcentaje y el número de movimientos
   (`… spending has no category yet`).
   -- ok

   **Desde el 2026-12-17**, ese número cuenta solo los movimientos que suman en
   el importe. Antes contaba también el dinero entre tus cuentas, las compras de
   MyInvestor y las aperturas de depósito sin categoría, que no suman.

7. Pulsa el enlace `See the movements of August 2026`. **Debes llegar** a
   `Movements` en agosto de 2026, sin filtros. Comprueba que las tres cifras
   de arriba (`Money in`, `Money out`, `Difference`) **son las mismas** que
   las de `Overview`. Vuelve con el botón de atrás del navegador.
   -- ok

8. Ve a septiembre de 2026 (o al mes en que acaben tus datos, si ese mes no
   está completo). **Debes ver** que la frase dice que el mes
   `is incomplete`, que `Savings rate` enseña `—` con el texto
   `Not shown: the month is incomplete.`, y que no hay etiquetas de mes
   habitual: `No comparison for an incomplete month.`
   -- ok

9. Baja a la tarjeta `Month by month`. **Debes ver** 24 filas, de la más
   reciente a la más antigua. Cada fila: el nombre del mes, dos barras, y tres
   cifras (`Money in`, `Money out`, `Savings`). `Savings` sale en rojo y con
   signo menos en los meses en que salió más de lo que entró.
   -- ok 

10. En esa tarjeta, **comprueba tres marcas**: el mes que tienes arriba lleva
    `Shown above`; el mes incompleto lleva `Incomplete`, no tiene barras y en
    su lugar dice `Data ends on` y una fecha; un mes sin movimientos diría
    `No movements` (el 2026-10-05 ninguna de las 24 filas lo decía: todas
    tenían datos, así que esta marca no la vas a ver).
   -- ok

11. Lee la frase de encima de las filas. **Debe** decir lo que entró y lo que
    salió en todo el periodo. El 2026-10-04 acababa en `you spent 41.887 €
    more than came in`. Debajo, una línea dice qué mes se queda fuera de esa
    suma por estar incompleto (`… is left out: it is incomplete.`).
   -- ok

12. Pulsa el nombre de un mes de la tarjeta. **Debes ver** que la página sube,
    que ese mes pasa a ser el de arriba, que la marca `Shown above` se mueve a
    su fila, y que las 24 filas **no cambian de sitio**. El botón de atrás del
    navegador te devuelve al mes anterior.
   -- ok

13. Recarga la página. **Debes seguir** en el mismo mes: el mes va en la
    dirección (`/overview?month=2026-08`).
    ok

### Lo que no hace o hace a medias

- **La etiqueta de mes habitual todavía no es de fiar en todos los meses.** El
  2026-10-02, enero de 2026 salía «53,5 % menos de lo habitual», y no es
  verdad: entre octubre de 2024 y septiembre de 2025, siete de los doce meses
  pasan de 5.000 € de salida por traspasos a tus cuentas de inversión que
  nadie ha marcado. No se arregla con código: se arregla marcándolos tú (ver
  «El trabajo que solo puedes hacer tú»).
- **Lo ahorrado en el periodo sale muy negativo** por el mismo motivo.
- **Las barras de los meses normales quedan cortas** mientras haya meses de
  más de 10.000 €: todas comparten una escala, y la marca el mes más alto. El
  2026-10-04 la barra más ancha era la salida de julio de 2025 (11.527,15 €).
- El mes habitual es **el valor central** de los doce meses anteriores, no la
  media. Es la única cifra que la pantalla calcula por su cuenta. Los importes
  vienen del backend, y los porcentajes salen de dividir dos de esos importes.
- Un mes se da por incompleto mirando el último movimiento **de toda la
  base**, no el de cada banco.
- Los 24 meses cuelgan de tu último movimiento, no del mes que mires. Si vas a
  un mes más antiguo, la tarjeta lo dice (`… is not one of these months.`) y
  no señala ninguno.
- **No hay reparto por categoría** ni gráficos por categoría. Está aplazado
  hasta que haya más gasto categorizado.
- La pantalla de inicio sigue siendo `Net Worth`, no esta.

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar:
> - No entiendo: hay meses que pone un gasto excesivo, quizas es lo que me dices hasta que no este todo categorizado no se ve bien, por ejemplo hay muchos meses en el año 2024 con un gasto que no es real

---

## 2b. `Expenses by category` — solo mira

> **Sección nueva desde la feature 37, sin probar en tu primera revisión.** Sale
> de leer el código y de las pruebas hechas al cerrar la feature, con datos
> inventados. Nadie ha abierto todavía esta pantalla en el navegador contra tus
> datos. Sustituye a la pantalla `Monthly cost` (feature 32), que la feature 37
> quitó del menú y del código: su dirección, `/monthly-cost`, lleva ahora a
> `Net Worth`, como cualquier dirección que no existe.

**Para qué sirve.** Dice cuánto gastaste en un mes o en un año natural, en qué
categorías, separado en gasto fijo y gasto variable (según la marca de gasto
fijo de cada categoría, que se pone en el backend), y cuánto cambió frente al
periodo con que se compara. Cada categoría se puede abrir para ver sus
movimientos. No pulsa nada que escriba: solo elige el periodo y abre y cierra
listas.

### Qué probar

1. Pulsa `Expenses by category` en el menú, justo debajo de `Overview`.
   **Debes ver** que la dirección cambia a `/expenses-by-category`, el título
   `Expenses by category` y, mientras carga, la frase `Reading your spending…`
   sin ninguna cifra.

2. **Debes ver** arriba los botones `Month` (marcado) y `Year`, el desplegable
   `Compare with` en `Previous month` y el mes en curso con sus flechas
   `Previous` y `Next` (`Next` apagado en el mes en curso). Desde el 2026-12-17,
   `Previous` se apaga en enero de 2000, y en el año 2000 con `Year`: el backend
   no admite nada anterior. Una dirección con un año anterior abre el mes en
   curso.

3. Lee lo primero que sale debajo: una frase, antes de cualquier cifra. En el
   mes en curso dice algo como `So far in October 2026 you spent …, … more than
   in the whole of September 2026.`; en un mes cerrado empieza por `In`. Si
   no hubo gasto en ninguno de los dos meses, dice
   `No spending counted in … or in ….`

4. Debajo, la cifra grande con la etiqueta `Total spent` (en pantalla, en
   mayúsculas, como las demás etiquetas de cifras), y bajo ella el mes
   comparado, lo que se gastó en él y la diferencia con signo
   (`September 2026: … · +…`). **Comprueba una vez** con un mes cerrado que el
   total es el `Money out` de ese mes en `Overview`: deben ser iguales.

5. Lee la línea de lo que no tiene categoría. **Debe** decir cuántos
   movimientos de gasto no tienen categoría y qué parte del gasto son
   (`… movements with no category — … % of the spending`), o
   `All of the spending in this period has a category.` si no hay ninguno.

6. Mira los bloques `Fixed` y, después, `Variable`. Cada uno lleva a la derecha
   de su título lo gastado, lo del periodo comparado y la diferencia. Debajo,
   una fila por categoría: el nombre (`No category` para lo que no tiene), una
   barra con el porcentaje que esa categoría es del total del periodo, lo
   gastado, lo del periodo comparado y la diferencia con signo (en rojo si
   subió, en verde si bajó). Un bloque sin categorías dice
   `Nothing spent here in either period.`

7. Busca una categoría con la etiqueta `New` (no tuvo gasto en el periodo
   comparado) o `Gone` (tuvo gasto en el comparado y ninguno en este). Las
   demás no llevan etiqueta.

8. Pulsa `Show movements` en una categoría. **Debes ver** justo debajo de su
   fila sus movimientos del periodo, cada uno con su fecha, su concepto y su
   importe, y que el botón pasa a decir `Hide movements`. Una categoría `Gone`
   no tiene ese botón: no tiene movimientos en este periodo.

9. Cambia `Compare with` a `Same month last year`. **Debes ver** que la frase,
   la cifra comparada y las columnas pasan a comparar con el mismo mes del año
   anterior, y que la dirección lleva `compare=same-month-last-year`.

10. Pulsa `Year`. **Debes ver** el año del mes que estabas mirando, con sus
    flechas `Previous` y `Next`, sin el desplegable `Compare with`: un año se
    compara siempre con el anterior. Todas las filas llevan una columna más,
    `A month`, con la media mensual de esa categoría. En el año en curso la
    frase empieza por `So far in` y nombra los meses que lleva el año.

11. Recarga la página, o ve atrás con el navegador. **Debes ver** el mismo
    periodo que tenías: el periodo va en la dirección.

### Lo que no hace o hace a medias

- **No escribe nada.** Hace una lectura al backend cada vez que entras o
  cambias de periodo.
- **Qué gasto cuenta, qué categoría es fija y todas las cifras las decide el
  backend.** La pantalla solo calcula el porcentaje de cada barra y comprueba
  que los bloques sumen el total y las filas sumen su bloque. Si lo que llega
  no suma, no lo enseña: dice
  `The server answered, but the spending couldn't be read.` con `Try again`.
- **La marca de gasto fijo de una categoría no se cambia desde aquí.** Se pone
  en el backend.
- **La cuenta de cada movimiento no sale**, ni el nombre de la categoría madre
  de una subcategoría: salen como llegan del backend.
- **No recarga tras importar mientras estás en ella.** Cambia de periodo o sal
  y vuelve a entrar para ver las cifras nuevas.
- En un año al que le faltan meses por importar, la media mensual divide igual
  entre todos los meses del año: no avisa de los que faltan.

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar:
> - No entiendo:

---

## 3. `Investments` — solo mira

**Para qué sirve.** Lo que gana o pierde cada inversión desde que la abriste
(fondos, ETF, carteras gestionadas y depósitos) y el total de las que siguen vivas.
Desde la feature 40; antes (features 38 y 39) solo enseñaba la tarjeta
`Deposits`, que ya no existe: cada depósito es ahora una fila más de las listas.
Ninguna cuenta sale aquí, tampoco la remunerada.

### Qué probar

1. Pulsa `Investments` en el menú. **Debes ver** arriba la cifra grande
   `Gain or loss on live investments`, debajo la tarjeta `Your investments` y,
   si tienes algo cerrado, la tarjeta `Closed`. No hay tarjeta `Deposits`.

2. Mira la cifra grande. **Debes ver** lo que ganas o pierdes con las
   inversiones vivas en euros y en %, con signo (`+686,35 €` · `+3,08 %`): en
   verde si ganas, en rojo si pierdes y en el color normal si es exactamente 0.
   Debajo, `on <importe> put in` (sobre cuánto se calcula el %) y, si alguna viva
   no entra en el total, `Not included: <nombre> (<motivo>)`. **Debe** ser la
   suma de las cifras de las filas de `Your investments`; si el backend mandara
   un total que no cuadra, la pantalla dice que no se pudo leer en vez de
   enseñarlo.

3. Mira las filas de `Your investments`. **Debes ver** una por producto vivo,
   de la que más gana a la que más pierde en euros; las que no tienen cifra, al
   final. Cada fila lleva el nombre, el tipo (`Fund`, `ETF`,
   `Managed portfolio`, `Fixed-term deposit`), el banco, `Started <fecha>`,
   `Put in <importe>` y `Worth <importe> today`, o `Worth <importe> on <fecha>`
   si la valoración no es de hoy. A la derecha, lo que gana o pierde en € y en
   %, en verde o en rojo. Debajo, una barra que sale de una línea central: verde
   hacia la derecha si gana, roja hacia la izquierda si pierde, más larga cuanto
   más gana o pierde respecto a la que más.

4. En un depósito vivo **debes ver** lo que lleva ganado hasta hoy como cifra de
   la fila y, debajo, `Counted day by day: <importe> when it matures on <fecha>`
   (lo que ganará cuando venza).

5. Un dato que el backend no tiene sale como `—`, nunca como 0, con su motivo
   debajo: `No valuation on file`, `The valuation has no gain`,
   `The valuation has no gain percent`, `Its payment is not in your statement`,
   `Several possible payments in your statement`,
   `It paid back less than you put in` o `Its conditions are incomplete`. Si le
   falta lo ganado, añade `· Not in the total`.

6. Mira la tarjeta `Closed`. **Debes ver** la frase
   `Not part of the total: when they closed, the money went back to your account.`
   y una fila por cada producto cerrado (un fondo vendido, un depósito vencido o
   cancelado), toda en gris y sin barra: nombre, tipo, banco, `Started`,
   `Closed` y lo ganado en € y % con su signo. Un depósito cancelado antes de
   vencer añade `Cancelled before it matured` (y sale con 0).

7. Si no tienes inversiones, la pantalla dice `You have no investments yet.`;
   si solo tienes cerradas, en lugar de la cifra grande dice
   `No live investments right now.` Si el backend no responde, dice
   `Couldn't load your investments`, el motivo y el botón `Try again`. Si
   importas después de haber abierto esta pantalla, lo ganado se vuelve a pedir
   solo.

### Lo que no hace o hace a medias

- **Solo mira:** desde aquí no se edita ningún producto ni se elige el cobro de
  un depósito dudoso.
- **Un depósito vivo no vale lo mismo aquí que en `Net Worth`:** aquí, capital +
  lo ganado por días; allí, solo el capital. Uno vencido sin cierre escrito está
  aquí en `Closed` y allí sigue sumando con su aviso. Así lo define el backend.
- **Sin enlace a `Movements`:** la tarjeta `Deposits` llevaba `See in Movements`
  y, en los dudosos, el número de cobros posibles o lo que devolvió; ahora solo
  queda el motivo.
- **El efectivo sin invertir de un fondo no sale aquí:** está en `Net Worth`.
- **Si vence un depósito cuyo archivo de producto no está en Drive**, el backend
  cuenta su interés como 0 € y lo marca como dudoso (`principal_not_found`). El
  remedio es escribir el archivo del depósito en la carpeta del banco en Drive,
  aunque la fecha de apertura sea aproximada, y volver a importar. Así se resolvió
  el depósito vencido el 25/08/2025 (el 2026-10-16).

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar:
> - No entiendo:

---

## 4. `Movements` — mira y escribe

**Para qué sirve.** Es tu histórico completo, mes a mes: lo pendiente y lo
confirmado juntos, agrupado por días, con lo que entró, lo que salió y la
diferencia. Desde aquí se corrige la categoría de un movimiento y se decide qué
movimientos no cuentan en las sumas.

**Importante antes de probar.** Igual que `Overview`, se abre en el mes del
calendario de hoy. Si ese mes no tiene datos verás `No movements in` y el
nombre del mes. Pulsa `Previous`.

### Qué probar — primero lo que solo mira

1. Pulsa `Movements` y ve a julio de 2026 con `Jump to month`. **Debes ver**,
   de arriba abajo: los botones de mes, una barra de filtros, una casilla
   `Hide what does not count`, una tarjeta con cuatro datos (el número de
   movimientos, `Money in`, `Money out` y `Difference`), una nota gris, un
   botón `Select movements` y la lista por días.
   -- ok

2. Mira la lista. **Debes ver** una cabecera por día con la fecha, y en cada
   línea: el concepto, el banco y la cuenta, la categoría (o `Uncategorized`)
   y el importe. Las entradas van en verde y las salidas con signo menos.
   Las etiquetas de categoría son todas grises, sea entrada o salida; la de
   `Uncategorized` se distingue por el borde a rayas y porque no tiene fondo.
   -- ok

3. Busca una línea que lleve la palabra `Transfer` bajo el concepto, junto a
   la cuenta, y el importe tachado y en gris. Es uno de los dos movimientos
   de un traspaso entre tus cuentas. **Está en la lista pero no está en las
   sumas.**
   -- ok

4. Busca una línea que lleve `Not counted` bajo el concepto, junto a la
   cuenta, y el importe tachado y en gris. Es un
   movimiento marcado como que no cuenta. **Tampoco está en las sumas.** Su
   etiqueta de categoría sigue a la derecha: dice qué fue el movimiento. El
   2026-09-29 los 29 apuntes de depósito de la cuenta de myinvestor estaban
   marcados así; hoy ya no (ver el párrafo de debajo de tu nota).
   -- la cantidad no esta en gris, pone not counted, pero al lado en verde intereses, ademas en español

   **Nuevo desde la feature 31, sin probar en tu primera revisión:** los
   apuntes de depósito ya no son un ejemplo de este paso. Desde su feature 57,
   el backend decide solo cuánto cuenta cada movimiento de depósito, sin que
   nadie lo marque, y su cambio quitó la marca `Not counted` a los que la
   tenían. En una línea de depósito ya no salen `Transfer` ni `Not counted`:
   sale lo que cuenta de verdad. Cómo se ve, en el paso que hay después del 13.

5. Marca la casilla `Hide what does not count`. **Debes ver** que desaparecen
   de la lista las líneas `Transfer` y `Not counted`, que a la derecha sale
   `Hiding` y un número de movimientos, y que **las tres cifras no se mueven**.
   El 2026-09-30, julio de 2026 pasaba de 93 a 79 filas. Las cifras no cambian
   porque nunca contaron esas líneas: lo que cambia es que la lista deja de
   enseñarlas.
   -- ok

   **Nuevo desde la feature 31, sin probar en tu primera revisión:** la
   casilla quita también las aperturas y cancelaciones de depósito
   (`Deposit opening` y `Deposit cancellation` bajo el concepto), y las suma
   al número de `Hiding`. **No quita** un vencimiento de depósito que cuenta
   sus intereses ni uno dudoso. El número de movimientos de la tarjeta baja con
   lo que se quita. Las tres cifras siguen sin moverse.

   **Nuevo desde la feature 35, sin probar en tu primera revisión:** la
   casilla quita también las líneas con `Between your accounts` junto a la
   cuenta (dinero entre tus cuentas, que no cuenta), y las suma al número de
   `Hiding`. **No quita** las que llevan `Doubtful` en ámbar: esas sí cuentan.
   Las tres cifras siguen sin moverse.

6. Con la casilla puesta, pulsa `Previous`. **Debe** seguir puesta en el mes
   anterior. Recarga la página: **debe** seguir puesta. Quítala: **vuelven**
   todas las líneas.
   -- ok

   **Desde el 2026-12-17**, mientras carga otro mes, otro filtro, esta casilla o
   `Search all months`, la tarjeta de las cifras no se ve: antes enseñaba un
   momento las anteriores con el nombre de lo nuevo.

7. En `Account`, elige una cuenta. **Debes ver** solo sus movimientos, las
   tres cifras recalculadas para esa cuenta, y bajo las cifras una línea que
   dice cuántos movimientos casan y con qué filtro
   (`… movements match these filters in July 2026 · Account …`).
   -- no me gusta como esta el texto del select ni como se ponen los nombres de los bancos, es un string que repite dos veces el mismo nombre
      Bankinter - bankinter -- 3954

8. Marca `Uncategorized`. **Debes ver** solo los que no tienen categoría. Ahora
   elige una categoría en `Category`: **`Uncategorized` se desmarca sola**. Las
   dos cosas a la vez no pueden estar.
   -- el funcionamiento es correcto, los texto del select no me gustan, aparecen siempre dos lineas repetidas de la misma categoria

9. En `Search`, escribe un trozo de un concepto en minúsculas y sin tildes.
   **Debe** encontrarlo aunque el concepto esté en mayúsculas o lleve tildes.
   La búsqueda sale sola al dejar de teclear. Con una sola letra no busca.
   -- ok

   **Nuevo desde la feature 47, sin probar en tu primera revisión: buscar en
   todos los meses.** Debajo del buscador hay una casilla, `Search all months`.
   Está apagada hasta que el texto tiene 2 letras o más.

   - Escribe un texto que esté en movimientos de varios meses y márcala. **Debes
     ver** los de cualquier mes, del más reciente al más antiguo, con su fecha y
     su año. Los botones de mes y `Jump to month` desaparecen.
   - Las cifras de la tarjeta son las de todos los encontrados, y la línea de
     debajo dice `… movements match these filters in all months · "<texto>"`.
   - `Account`, `Category`, `Uncategorized` y `Hide what does not count` siguen
     funcionando, ahora sobre todos los meses. En cada línea puedes hacer lo
     mismo que en un mes: cambiar la categoría, `Undo` o marcarla como que no
     cuenta.
   - Recarga la página: **debe** seguir igual.
   - Desmarca la casilla, borra el texto o pulsa `Clear filters`. **Debes**
     volver al mes en el que estabas. Si borraste el texto, al escribir otro la
     casilla sigue quitada: hay que volver a marcarla.
   - Desde el 2026-12-17, marcada se puede quitar siempre, también con un texto de
     más de 100 letras: vuelves al mes con la última búsqueda que sí se hizo.

10. Busca algo que no exista. **Debes ver**
    `No movements match these filters in July 2026.` con un botón
    `Clear filters`. Es una frase distinta de la del mes vacío.
   -- ok

11. Pulsa `Clear filters`. **Debes ver** el mes entero otra vez, **en el mismo
    mes** en que estabas. La casilla `Hide what does not count`, si estaba
    puesta, **sigue puesta**: `Clear filters` no la toca.
   -- ok

    **Desde el 2026-12-17**, aquí y en `Review`, si lo pulsas nada más escribir en
    `Search`, ese texto se borra y no se busca. Antes la búsqueda salía sola un
    momento después.

12. Pon un filtro, cambia de mes con `Previous`, y comprueba que el filtro
    **sigue puesto**. Pulsa atrás en el navegador: vuelves al mes anterior.
   -- ok

13. Lee la nota gris bajo las cifras. Hasta la feature 31, a la vista había
    una sola frase:
    `These figures leave out the movements labelled "Transfer" or "Not counted".`
    Debajo, al pulsar `More about what counts`, **se abrían** cinco frases más. Dicen
    que esos movimientos siguen en la lista con el importe tachado, quién pone
    `Transfer` y quién `Not counted`, que un movimiento que no cuenta conserva
    su categoría, y avisan de dos cosas que la aplicación no puede saber. Esa
    parte sale plegada cada vez que entras. La nota no se puede cerrar, a
    propósito.
    -- esta parte no la entiendo

    **Nuevo desde la feature 31, sin probar en tu primera revisión:** la frase
    a la vista es ahora
    `These figures leave out the movements labelled "Transfer" or "Not counted", and count a deposit only by its interest.`
    Al pulsar `More about what counts` se abren **seis** frases fijas; la
    sexta es
    `Opening or cancelling a deposit is not counted. When one matures, only its interest counts. A doubtful one counts nothing until the app knows how much was put in.`
    Si hay grupos que parecen traspasos y no se pudieron emparejar, su frase
    sigue saliendo la última, después de las fijas.

    **Desde el 2026-12-17** la frase a la vista nombra también las compras de
    inversión:
    `These figures leave out the movements labelled "Transfer", "Not counted" or "MyInvestor purchase", and count a deposit only by its interest.`
    Las frases fijas son **siete**; la séptima es
    `"MyInvestor purchase" is put by the app on the money you invest from MyInvestor. It does not count, even without "Not counted".`

**Nuevo desde la feature 31, sin probar en tu primera revisión: los
movimientos de depósito.** Desde su feature 57, el backend reconoce solo los
movimientos de depósito de myinvestor y decide cuánto cuenta cada uno en las
cifras: abrir un depósito o cancelarlo no cuenta nada, y de un vencimiento
solo cuentan sus intereses. La pantalla lo enseña así:

- Ve a octubre de 2026 con `Jump to month` y la casilla
  `Hide what does not count` quitada. **Debes ver** las aperturas con
  `Deposit opening` bajo el concepto, junto a la cuenta, y las cancelaciones
  con `Deposit cancellation`: las dos con el importe tachado y en gris y el
  concepto en gris, como lo que no cuenta. El 2026-10-16 ese mes tenía tres
  aperturas y dos cancelaciones.
- En el mismo mes, busca el vencimiento. **Debes ver**
  `Deposit maturity · only the interest counts` bajo el concepto, el importe
  que dio el banco en gris y **sin** tachar, y debajo de él, en verde,
  `Counts 37,07 €`: lo único que entra en `Money in`.
- En todas esas líneas el importe es el que dio el banco, con su signo: no se
  cambia por lo que cuenta.
- Ve a agosto de 2025. **Debes ver** un vencimiento con el importe tachado y
  en gris y, bajo el concepto, en ámbar,
  `Doubtful deposit maturity · no deposit amount found for it · not counted for now`.
  Es dudoso: el backend no encuentra con qué depósito casa, y de momento no
  cuenta nada. Resolverlo a mano no es de esta feature.
- Pon la casilla `Hide what does not count` en octubre de 2026. **Debes ver**
  que desaparecen las aperturas y cancelaciones, que siguen el vencimiento con
  `Counts 37,07 €` y que las tres cifras no se mueven. En agosto de 2025, con
  la casilla puesta, el vencimiento dudoso **sigue** en la lista.

**Nuevo desde la feature 34, sin probar en tu primera revisión: de dónde salió
la categoría.** Busca un movimiento cuya categoría pusiera el cierre de la
importación (`Close everything pending…` de `Review`). **Debes ver**, en gris
y pequeño en la línea de la cuenta bajo el concepto,
`Set when the import was closed`. En los que categorizaste tú o una regla no
sale nada.

**Nuevo desde la feature 35, sin probar en tu primera revisión: el dinero entre
tus cuentas y los movimientos dudosos.** Desde su feature 62, el backend
reconoce el dinero que se mueve entre tus cuentas y no lo cuenta en las sumas;
cuando un movimiento solo nombra el banco de una de tus cuentas, lo deja como
dudoso y lo sigue contando hasta que respondas en `Transfers`. La pantalla lo
enseña así, con la casilla `Hide what does not count` quitada:

- Busca una línea con `Between your accounts` en gris junto a la cuenta.
  **Debes ver** el importe tachado y en gris y el concepto en gris, como lo
  que no cuenta. Al dejar el ratón encima de `Between your accounts` sale
  `Money between your accounts: not counted in this month's figures`. Si ese
  movimiento además está enlazado como traspaso o marcado como que no cuenta,
  salen las dos palabras (`Between your accounts` y `Transfer` o
  `Not counted`). Sale igual si fuiste tú quien respondió que era tuyo.
- Un movimiento dudoso lleva junto a la cuenta, en ámbar,
  `Doubtful · names <texto> · counts until you answer in Transfers`, con el
  importe **sin** tachar y con su color de siempre: cuenta. **El 2026-10-21 no
  había ningún dudoso en tus datos**, así que esta línea no se puede ver
  todavía; solo se ha probado con datos inventados.
- En un movimiento de depósito no sale nada de esto: manda lo de la
  feature 31.
- Tras cambiar la categoría de una línea con `Between your accounts`, la línea
  **sigue** tachada y con ese texto.

**Nuevo desde el 2026-12-17: las compras de inversión de MyInvestor.** Desde su
feature 71, el backend no cuenta en las sumas lo que inviertes desde la cuenta de
MyInvestor, aunque no lo marques. Antes esas líneas salían aquí como un gasto
normal y las cifras no cuadraban con la lista. Ahora:

- Una compra lleva `MyInvestor purchase` en gris junto a la cuenta, con el importe
  tachado y en gris y el concepto en gris. Al dejar el ratón encima sale
  `MyInvestor purchase: not counted in this month's figures`. Sale igual si la
  aplicación está segura de que es una compra o si no lo está (esas últimas son
  las de `Uncertain MyInvestor purchases` en `Needs attention`).
- Si además la marcaste tú, salen las dos palabras: `MyInvestor purchase` y
  `Not counted`.
- La casilla `Hide what does not count` la quita de la lista y la suma al número
  de `Hiding`. Las tres cifras no se mueven.
- Si una compra es también dudosa de dinero propio, aquí solo dice
  `MyInvestor purchase`: no cuenta, respondas lo que respondas en `Transfers`.

### Qué probar — corregir la categoría de un movimiento (escribe)

14. Elige un movimiento cualquiera y **apunta su categoría actual**. Pulsa
    sobre su etiqueta de categoría. **Debes ver** que en ese mismo sitio
    aparece un desplegable, un botón `Create rule` y un botón `Close`.
   -- ok

15. Elige otra categoría en el desplegable. **Se guarda sola, sin botón de
    guardar.** **Debes ver** que la etiqueta de la línea cambia y que, bajo las
    cifras, aparece una línea verde `Categorized as` y el nombre, con un botón
    `Undo`. Las tres cifras **no cambian**: cambiar una categoría no mueve
    ninguna suma.
   -- cambie la categoria, solo cambia la categoria en este movimiento, cambia el texto nada mas

    **Nuevo desde la feature 45, sin probar en tu primera revisión** (sustituye
    a la pregunta de la feature 34, que ofrecía crear una regla y ya no sale):
    si hay otros movimientos que contienen el mismo texto que el concepto de esa
    línea y tienen otra categoría, **debajo** de la línea verde y de su `Undo`
    sale una pregunta:
    `N other movements contain "<texto>". Change them to <categoría> too?`
    (con uno solo, `1 other movement contains "<texto>". Change it to <categoría> too?`),
    y debajo la lista de esos movimientos en un recuadro con su propia barra de
    desplazamiento (unas 8 filas a la vista). Cada fila lleva una casilla, la
    fecha, el concepto, el importe (un gasto, con `-` delante), su categoría de
    ahora (`No category` si no tiene) y de dónde salió: `Set by you`,
    `Set by a rule` o `Set when the import was closed`. Debajo, dos botones:
    `Change N movements` y `No, only this one`. Hasta que respondes no se ha
    escrito nada más que el cambio de esa línea, y **no se crea ninguna regla**,
    digas que sí o que no.

    - De entrada **están marcados todos menos los que pusiste tú a mano**
      (`Set by you`). Desmarca o marca los que quieras: el botón dice cuántos
      quedan marcados y se apaga con 0. Los que ya tienen la categoría que
      acabas de elegir no salen en la lista ni cuentan.
    - Pulsa `No, only this one`. **Debes ver** que la pregunta desaparece y
      que solo ha cambiado esa línea; la línea verde y su `Undo` siguen.
    - Repite el cambio en otra línea y pulsa `Change N movements`. Mientras se
      mandan, la lista del mes, la barra de selección y el `Undo` no responden.
      **Debes ver** en lugar de la pregunta
      `Changed N other movements to <categoría>.`; el mes se vuelve a pedir y
      los marcados salen con la categoría nueva, los desmarcados como estaban.
      La línea verde y su `Undo` siguen, y **el `Undo` deshace solo la línea que
      tocaste, no los demás**. Lo cambiado con el sí queda como puesto a mano
      (`Set by you`), ninguna regla lo vuelve a mover y **no se deshace desde la
      aplicación**. Con más de 200 marcados se mandan en varias peticiones de
      200; si una falla, no se mandan las que faltan y sale
      `Changed 200 of 370 movements to <categoría>. Couldn't change the other 170.`
      (con tus números): lo que ya cambió se queda cambiado.
    - **No sale la pregunta** si eliges `No category`, si el movimiento no
      admite categoría o si ningún otro movimiento con ese texto tiene otra
      categoría. Si no se puede consultar cuáles son, la categoría de la línea
      se queda guardada igual y sale `Couldn't check for other movements like this one.`
    - Cualquier otra escritura de la pantalla, el `Undo`, abrir `Create rule` o
      salir de `Movements` la cierran sin enviar nada.
    - Para verla con tus datos, elige para la línea una categoría **distinta**
      de la que ya tienen los otros movimientos de ese texto: con la misma, todos
      quedan fuera de la lista y no sale la pregunta. Si solo quieres mirar,
      pulsa `No, only this one` y luego `Undo`.

16. Pulsa `Undo`. **Debes ver** la categoría anterior en la línea y el texto
    `Change undone`, ya sin botón.
   -- ese boton no lo veo

17. Abre el editor de otra línea y pulsa `Esc` o `Close`. **Debe** cerrarse sin
    cambiar nada.
   -- ok

18. Busca una línea cuyo importe salga en gris, sin tachar y sin signo (un movimiento de
    tipo neutro, si tienes alguno). Su etiqueta de categoría **no se puede
    pulsar**.
    -- el boton aparece arriba de la tabla, al dar al boton reload cambio el texto de la categoria don lo habia cambiado

### Qué probar — marcar que un movimiento no cuenta (escribe y mueve las sumas)

19. **Apunta las tres cifras del mes.** Pulsa `Select movements`. **Debes ver**
    una casilla en cada línea y una barra con: cuántos llevas marcados,
    `Exclude from totals`, `Include in totals`, `Select all shown`,
    `Clear selection` y `Done`. Mientras las casillas están a la vista, las
    etiquetas de categoría **no se pueden pulsar**.
   -- ok

20. Con `Hide what does not count` quitada, marca la casilla de **un solo**
    movimiento que hoy cuente (sin `Not counted` ni `Transfer` bajo el concepto) y
    pulsa `Exclude from totals`. **Debes ver**:
    que la línea sigue en la lista, ahora con `Not counted` bajo el concepto y
    el importe tachado y en gris; que la cifra correspondiente **baja exactamente en ese importe**;
    y una línea verde `1 movement excluded from totals` con `Undo`.
    -- escojo un movimiento, al pulsar en exclude total, baja la cantidad con ese valor, pulso el boton reload y vuelve todo como estaba
       cantidad en gris nunca la vi

    **Nuevo desde la feature 31, sin probar en tu primera revisión:** para
    esta prueba no elijas un movimiento de depósito. En ellos la marca se
    guarda, pero desde la feature 57 del backend no cambia ninguna cifra, y la
    línea no enseña `Not counted`: sigue enseñando lo que cuenta de verdad.

21. Pulsa `Undo`. **Debes ver** que `Not counted` desaparece y el importe deja de estar tachado, que las tres cifras
    **vuelven a ser las que apuntaste**, y el texto `1 movement back in totals`.
    -- ok

    **Desde el 2026-12-17**, si el movimiento sigue sin contar aunque le quites la
    marca (dinero entre tus cuentas, una compra de MyInvestor, un `Transfer`…), el
    texto lo dice: `Mark removed: 1 movement still not in totals`. Con varios,
    `2 movements back in totals, 1 still not in totals`.

22. Marca un movimiento que ya tenga `Not counted` y pulsa
    `Exclude from totals`. **Debes ver**
    `Nothing to change: those movements are already like that.` No se envía
    nada.
    -- ok

23. Pulsa `Done`. **Debes ver** que las casillas desaparecen y la pantalla
    queda como al principio.
    -- ok

### Qué escribe y cómo se deshace

| Acción | Qué cambia exactamente | Qué no cambia nunca | Cómo se deshace |
|---|---|---|---|
| Elegir una categoría en una línea | Solo la categoría de ese movimiento. Funciona igual si está pendiente o confirmado | Importe, fecha, concepto y estado (no se puede confirmar ni devolver a pendiente desde aquí) | `Undo` en la línea verde. O volviendo a abrir el editor y eligiendo la categoría de antes (o `No category`) |
| `Exclude from totals` / `Include in totals` | Solo la marca de «no cuenta en las sumas» de los movimientos marcados. Las tres cifras se vuelven a pedir al backend. En un movimiento de depósito la marca se guarda, pero no cambia ninguna cifra (desde la feature 57 del backend) | Importe, fecha, concepto, categoría y estado. El movimiento **no se borra ni se esconde** | `Undo`, que devuelve exactamente los que cambiaron. O seleccionándolos y pulsando la acción contraria |
| `Change N movements` en la pregunta que sale tras cambiar una categoría (desde la feature 45; sustituye al `Create rule` de la pregunta de la feature 34) | Solo la categoría de los movimientos marcados de la lista, que pasan a la que elegiste y quedan como puestos a mano (`Set by you`). No crea ninguna regla. El mes se vuelve a pedir solo | Los desmarcados y la línea que tocaste (que ya tenía su cambio). Importe, fecha, concepto y estado. Ninguna suma | **No se deshace desde la aplicación**: el `Undo` de la línea verde deshace solo la línea que tocaste. Los demás se corrigen movimiento a movimiento |
| `Create rule` desde el editor | Crea una regla y, desde la feature 33, en ese mismo momento el backend pone su categoría a los pendientes sin categoría que contienen el texto y a los que categorizó el cierre de una importación (confirmados o no). El movimiento del que sale cambia solo si es de esos. El mes se vuelve a pedir solo | Lo que categorizaste a mano, y lo que ya categorizó otra regla. Importe, fecha, concepto y estado | La regla, borrándola en `Rules`. Lo que movió **no se deshace desde la aplicación**: se corrige movimiento a movimiento |

**El `Undo` dura poco.** Solo deshace la última acción, y desaparece al cambiar
de mes, al tocar un filtro, al tocar la casilla `Hide what does not count` o
`Search all months`, o al salir de la pantalla. Pasado ese momento, se deshace a mano como dice la
tabla.

A partir de 20 movimientos, `Exclude from totals` e `Include in totals`
preguntan antes, diciendo el número exacto (al quitar la marca,
`Remove "Not counted" from 21 movements?`). Lo marcado con las casillas se
suelta al cambiar de mes o de filtro: marcar una cuenta entera son varias
veces, una por mes.

### Lo que no hace o hace a medias

- **No dice el importe de lo que esconde**, solo cuántos movimientos son. El
  backend no envía ese importe.
- **Con la casilla `Hide what does not count` quitada, el recuento y las
  cifras no cuadran a ojo**: el número de movimientos cuenta también los
  `Transfer`, los `Not counted`, las aperturas y cancelaciones de depósito y,
  desde la feature 35, los `Between your accounts`, además de los
  `MyInvestor purchase`, y las tres cifras no.
  Con la casilla puesta, cuadran salvo en dos casos que la casilla deja a la vista a propósito: un vencimiento de depósito, que en la
  lista enseña lo que dio el banco y en las cifras solo suma lo que dice
  `Counts …`, y uno dudoso, que no suma nada.
- **Nada se marca solo.** Ni las reglas ni la importación marcan un movimiento
  como que no cuenta. Lo marcas siempre tú. Los movimientos de depósito son
  aparte: desde su feature 57, el backend los reconoce solo y cuenta cada uno
  por sus intereses, también los que entren en cada importación, así que ya no
  hay que marcarlos. Desde la feature 35 (feature 62 del backend), lo de
  entre tus cuentas también: el backend decide solo qué es dinero entre tus
  cuentas y no lo cuenta (`Between your accounts`); lo que no tiene claro lo
  deja como dudoso, y eso lo respondes tú en `Transfers`.
- **Con más de 200 movimientos en un mes, o encontrados en todos los meses**, la
  casilla `Hide what does not count` no resta las aperturas
  y cancelaciones de depósito de lo que aún no se ha cargado hasta pulsar
  `Load more`: hasta entonces `Hiding` dice menos de lo que esconderá. Desde
  la feature 35 pasa lo mismo con los `Between your accounts`.
- **La nota gris bajo las cifras no habla del dinero entre tus cuentas**
  (desde la feature 35): sigue diciendo que se dejan fuera los `Transfer`, los
  `Not counted` y lo de los depósitos, aunque los `Between your accounts`
  tampoco cuentan.
- **La marca `Not counted` no cambia lo que suma un movimiento de depósito**
  (lo decide el backend desde su feature 57), pero la casilla sí esconde un
  vencimiento marcado o emparejado como traspaso, aunque cuente sus
  intereses: eso lo filtra el backend.
- **Un traspaso tuyo cuyo otro movimiento nunca se importó sigue contando**
  como entrada o salida hasta que lo marques. La nota gris lo avisa, dentro de
  `More about what counts`.
- **No se puede marcar desde `Review`**, solo desde aquí.
- **Filtrar por una categoría no incluye sus subcategorías.** El backend busca
  la categoría exacta.
- **No se ven todos los meses seguidos sin buscar nada**: `Search all months`
  necesita un texto.
- No hay filtro por fechas sueltas (manda el mes), ni por tipo, ni por estado,
  ni por forma de pago. Este último no va a existir.
- No hay columna de saldo, ni exportar, ni acciones en bloque sobre la
  categoría.
- **Crear una regla desde aquí ya pone su categoría a los movimientos que casan**
  (desde la feature 33). Desde la feature 34 esta pantalla dice cuántos fueron,
  en la línea verde `Rule “…” → … created: N movements categorized.`; el
  recuadro con la lista de cuáles sigue saliendo solo en `Rules` y en `Review`.
- La frase que la nota gris añade a veces sobre grupos que parecen traspasos y
  no se pudieron emparejar está dentro de `More about what counts`, la última:
  no se ve hasta que lo abres. Se lee **una sola vez**, la primera vez que abres
  `Movements` después de cargar la página. Si arreglas algo en `Transfers`, no
  cambia hasta que recargues. Si no hay ninguno, la frase no sale.
- **Un mes sin nada en la lista con la casilla `Hide what does not count`
  puesta** dice una de tres cosas. Si el mes no tiene ningún movimiento:
  `No movements in October 2026.`, sin botón y sin `Hiding 0 movements`. Si
  los tiene y están todos escondidos: `Nothing left to show in October 2026:
  everything in this month is hidden.`, con el botón `Show everything`, que
  quita la casilla. Y durante el instante en que la pantalla aún no sabe cuál
  de los dos casos es, o si esa comprobación falla:
  `Nothing to show in October 2026 while "Hide what does not count" is ticked.`,
  también con `Show everything`. Puedes ver cambiar la frase al cargar. Hasta
  el 2026-10-12 la pantalla decía siempre que todo estaba escondido.
- `Load more` solo aparece si un mes tiene más de 200 movimientos, o si la
  búsqueda en todos los meses encuentra más de 200. El 2026-09-26 tu mes más
  cargado tenía 93.
- Si una escritura falla por un corte de red, la pantalla dice
  `Couldn't reach the server. Reloading, to be sure of what was written.` y vuelve
  a pedir el mes: lo que ves después es lo que quedó escrito. Si el servidor sigue
  sin contestar, sale el error del mes con `Try again`.

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar: los textos de los selets, aparecen textos repetidos, en los movimeintos aparecen igual
> - No entiendo: hay movimientos que pone la etique not counted seguida por ejemplo de la etiqueta ocio, es un gasto
                  transferecnias, en unas pone en verde que seran de entrada, otras en blanco que seran de salida
                  en verde pone otros ingresos, en blanco pone uncategriced, mezcla ingles con español tambien

---

## 4b. `Needs attention` — mira, y escribe solo al marcar como revisado o dar por mirado

> **Sección nueva desde la feature 43, sin probar en tu primera revisión.** El
> 2026-12-04 se abrió con tus datos reales y solo leyendo: salieron
> `14 things to look at`, 9 en `Uncertain MyInvestor purchases` y 5 en
> `Missing data`. No se pulsó `Mark as reviewed`.

**Para qué sirve.** Junta en una sola lista todo lo que necesita que lo mires,
en los siete tipos que da el backend, con el total arriba. Es la primera entrada
del grupo `Manage` del menú. Se pide cada vez que entras en la pantalla, y otra
vez al terminar una importación si ya la habías abierto.

### Qué probar — primero lo que solo mira

1. Pulsa `Needs attention` en el menú. **Debes ver** un momento `Loading…` y
   después una frase como `14 things to look at` (o `1 thing to look at`). Junto
   a la entrada del menú no sale ningún número.

2. **Debes ver** un grupo por cada tipo que tenga algo, con su título y su
   número, siempre en este orden: primero los que se resuelven
   (`Doubtful: between your accounts?`, `Transfers to match`,
   `Balance mismatches`, `Unread lines`) y después los que no
   (`Doubtful deposit movements`, `Uncertain MyInvestor purchases`,
   `Missing data`). Un tipo sin nada no sale.

3. Cada elemento enseña lo suyo: un movimiento, su fecha, la cuenta, el concepto
   y el importe; un descuadre, la cuenta, la fecha, qué comprobación falló y
   `Difference …`, con el archivo; una línea no leída, el archivo, `Line …` y el
   motivo en castellano; un tramo sin datos, el banco, el nombre y
   `Missing 1 Feb 2026 – 31 Mar 2026` en ámbar.

   Desde el 2026-12-17, un dudoso de dinero propio que además es una compra de
   inversión termina en `not counted: MyInvestor purchase`, en vez de decir que
   cuenta hasta que respondas.

4. En los dudosos de dinero propio y en los traspasos por enlazar, **debes ver**
   `Open Transfers`: lleva a `Transfers` (a la pantalla, no al movimiento). En un
   movimiento de depósito dudoso, `See it in Movements` abre `Movements` en el
   mes de ese movimiento.

5. En las compras de MyInvestor sin certeza, los depósitos dudosos y los tramos
   sin datos, **debes ver** `Can't be resolved from the app yet.` y, desde la
   feature 44, el botón `Mark as looked at` (ver los pasos 9 a 12). En los otros
   cuatro tipos ese botón no sale.

6. Si no hay nada pendiente, **debes ver** `Nothing needs your attention.` Si no
   se puede leer (por ejemplo, con el backend parado),
   `Couldn't load what needs your attention.` y `Try again`.

### Qué probar — marcar como revisado (escribe)

7. En un descuadre de saldo o en una línea no leída, pulsa `Mark as reviewed`.
   **Debes ver** que desaparece al momento, y que el total y el número de su
   grupo bajan uno. No pregunta antes ni pide nota.

8. Si marcar falla, el elemento se queda donde estaba, con el botón otra vez
   pulsable, y debajo `Couldn't mark it as reviewed.`

### Qué probar — dar por mirado y quitar la marca (escribe; desde la feature 44)

> **Sin probar con tus datos.** Ninguna prueba ha escrito todavía una marca en tu
> base real; los depósitos dudosos solo se han probado con datos inventados.

9. En una compra de MyInvestor sin certeza, un depósito dudoso o un tramo sin
   datos, pulsa `Mark as looked at`. **Debes ver**, dentro de ese elemento, un
   campo `Note (optional)` (500 caracteres como mucho) con `Save` y `Cancel`.
   Todavía no se ha guardado nada. `Cancel` lo cierra sin guardar.

10. Escribe una nota, o nada, y pulsa `Save`. **Debes ver** que el elemento sale
    de su grupo, que el total baja uno y que, al final de la pantalla, aparece el
    apartado `Already looked at` con su número y el elemento en su grupo, con tu
    nota (si la pusiste) y `Looked at on …` con el día de hoy. Si no queda nada
    pendiente, el apartado sale debajo de `Nothing needs your attention.`

11. En `Already looked at`, pulsa `Remove mark`. No pregunta antes. **Debes ver**
    que el elemento vuelve a su grupo de pendientes y al total, y que, si era el
    único, el apartado `Already looked at` desaparece. La nota se pierde: para
    recuperarla hay que volver a escribirla.

12. Si no se puede guardar o quitar la marca, el elemento se queda donde estaba
    y debajo dice `Couldn't save it as looked at.` o `Couldn't remove the mark.`
    Si la lista había cambiado mientras tanto (ya estaba marcado, o ya no existe),
    **debes ver** arriba `The list had changed, so it has been read again.` y la
    lista nueva.

### Qué escribe y cómo se deshace

Marcar como revisado guarda en el backend que ese descuadre o esa línea ya los
miraste; nada más. No cambia ningún movimiento ni ninguna suma. **No hay `Undo`
en la aplicación.** Abrir la pantalla no marca nada: solo se marca al pulsar.

Dar por mirado guarda una marca con tu nota; tampoco cambia ningún movimiento ni
ninguna suma. Se deshace con `Remove mark`, en el apartado `Already looked at`.
Abrir la pantalla, `Try again` o importar no ponen ni quitan ninguna marca.

### Lo que no hace o hace a medias

- **No baja sola de lo que hoy no se puede resolver.** Las compras de MyInvestor
  sin certeza y los tramos sin datos seguirán saliendo como pendientes mientras
  existan y no los des por mirados.
- **La nota no se edita.** Para cambiarla, quita la marca y vuelve a ponerla.
- **Un tramo dado por mirado que cambia de fechas** (llega el archivo de un mes de
  en medio) vuelve a salir como pendiente; lo que se resuelve solo deja de salir
  también en `Already looked at`. Lo decide el backend; la pantalla lo enseña.
- **`Open Transfers` no lleva al movimiento concreto**, solo a la pantalla: los
  dudosos de dinero propio están arriba del todo y los traspasos por enlazar,
  justo debajo.
- **Lo marcado como revisado se quita sin volver a pedir la lista.** La próxima
  vez que entres verás lo que diga el backend. Al dar por mirado o quitar esa
  marca, en cambio, la lista se vuelve a pedir en el momento.

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar:
> - No entiendo:

---

## 5. `Review` — mira y escribe

**Para qué sirve.** Es la lista de trabajo: todo lo importado que todavía está
pendiente de que lo des por bueno. Aquí le pones categoría y lo confirmas, de
uno en uno o varios a la vez. Lo confirmado sale de esta lista.

### Qué probar — primero lo que solo mira

1. Mira el menú. **Debes ver** un número junto a `Review`: son los movimientos
   pendientes. El 2026-10-04 eran 1.607. Si no queda ninguno pendiente, no
   sale número.
   -- ok

2. Pulsa `Review`. **Debes ver** arriba cuatro datos: cuántos movimientos hay,
   `In`, `Out` y `Net`. El número de movimientos **debe ser el mismo** que el
   del menú.
   -- ok

   **Nuevo desde la feature 30, sin probar en tu primera revisión:** debajo,
   sin marcar ningún filtro, una frase dice cuántos de los pendientes no tienen
   categoría (`… pending movements have no category.`, o
   `Every pending movement has a category.` si no queda ninguno). Se pone al
   día después de cada acción, de cada `Undo` y de aplicar las reglas.

3. Mira una fila. **Debes ver**: una casilla, el concepto, el banco con la
   cuenta y la fecha, la categoría (o `Uncategorized`), el importe, un
   desplegable de categoría, un botón `Confirm` y un botón `Create rule`.
   -- ok

   **Nuevo desde la feature 31, sin probar en tu primera revisión:** una fila
   de un movimiento de depósito se ve igual que en `Movements` (ver el paso
   que hay después del 13 de `Movements`): `Deposit opening`,
   `Deposit cancellation`, `Deposit maturity · only the interest counts` o el
   texto de dudoso en ámbar, en el renglón de la cuenta y la fecha; el importe
   tachado y en gris en las aperturas, cancelaciones y dudosos; y en un
   vencimiento, el importe del banco en gris y debajo `Counts …` en verde. Las
   demás filas no cambian.

   **Nuevo desde la feature 34, sin probar en tu primera revisión:** en una
   fila cuya categoría puso el cierre de la importación, la línea de la
   cuenta y la fecha dice además `Set when the import was closed`, en gris y
   pequeño. En las que categorizaste tú o una regla no sale nada.

4. Baja al final. **Debes ver** `Page 1 of` y el total de páginas, con
   `Previous` y `Next`. Van de 100 en 100. Pulsa `Next` y luego el botón de
   atrás del navegador: **vuelves** a la página 1.
   -- ok

5. Marca `Uncategorized`. **Debes ver** que el número de movimientos y las
   cifras de arriba cambian. El 2026-09-22 eran 1.373 sin categoría. El número
   del menú **no cambia**: cuenta todos los pendientes.
   -- ok

6. En `Search`, escribe un trozo de un concepto sin tildes y en minúsculas.
   **Debe** encontrarlo igual.
   -- ok

7. Prueba `Type` (`Expense`, `Income`, `Neutral`), `From` y `To`. La lista y
   las cifras **deben** ajustarse cada vez.
   -- ok

   **Desde el 2026-12-17**, mientras carga otro filtro, los cuatro datos de
   arriba no se ven: antes seguían un momento los del filtro anterior. Al pasar
   de página con el mismo filtro siguen a la vista, porque cuentan todas las
   páginas.

8. Recarga la página con filtros puestos. **Deben seguir puestos**: van en la
   dirección.
   -- ok

9. Pulsa `Clear filters`. **Vuelves** a la lista entera.
   -- ok

### Qué probar — sobre un solo movimiento (escribe)

10. Elige una fila y **apunta su categoría**. En el desplegable de la fila,
    elige una categoría. **Se guarda sola.** **Debes ver** la etiqueta nueva
    en la fila y, sobre la lista, una línea verde
    `1 movement categorized as` y el nombre, con un botón `Undo`. La fila
    **sigue en la lista**: categorizar no es confirmar.
   -- ok

    **Nuevo desde la feature 45, sin probar en tu primera revisión** (sustituye
    a la pregunta de la feature 34, que ofrecía crear una regla y ya no sale):
    si hay otros movimientos que contienen el mismo texto que el concepto de esa
    fila y tienen otra categoría, debajo de la línea verde y de su `Undo` sale
    la misma pregunta que en `Movements` (ver el paso 15 de `Movements`): cuántos
    son, la lista con casillas en su recuadro, `Change N movements` y
    `No, only this one`. Si cambias una fila del final de la lista, la pregunta
    se ve igual, pegada bajo la barra de arriba con la línea verde y su `Undo`,
    sin taparlos. `No, only this one` la cierra y solo queda el cambio de esa
    fila. `Change N movements` cambia solo los marcados y sale
    `Changed N other movements to <categoría>.`; mientras se mandan, la lista
    no responde. La lista y el número sin categoría se vuelven a pedir y **el
    `Undo` sigue ahí y deshace solo esa fila**. No se crea ninguna regla. No
    sale cuando das categoría a varias filas a la vez con la barra de los pasos
    14 a 16, ni en los casos que dice `Movements`. `Confirm`, otra acción, el
    `Undo`, abrir `Create rule` o salir de `Review` la cierran sin enviar nada.

11. Pulsa `Undo`. **Debes ver** la categoría de antes en la fila, y la línea
    verde desaparece.
    -- ok

12. **Apunta el número del menú.** Pulsa `Confirm` en esa fila. **Debes ver**
    que la fila desaparece al momento, que el número del menú **baja en uno**,
    y la línea `1 movement confirmed` con `Undo`. El 2026-09-22 esta prueba
    bajó la lista de 1.607 a 1.606.
   -- bajo a 1606 pero no aparece la linea ni el boton undo

13. Pulsa `Undo`. **Debes ver** que la fila vuelve y que el número del menú
    **sube en uno**.
   -- no esta el boton

### Qué probar — varios a la vez (escribe)

14. Marca las casillas de dos o tres filas. **Debes ver** una barra nueva con
    cuántos llevas (`3 selected`), un desplegable `Choose a category…`,
    `Apply category`, `Confirm 3 movements` y `Clear selection`.
   -- ok

15. Elige una categoría en el desplegable de la barra. **Debes ver** una frase
    del tipo `Applies to 2 of 3 selected`: dice a cuántos de los marcados se
    les puede poner. Una categoría de gasto no se aplica a un ingreso.
   -- ok

16. Pulsa `Apply category`. **Debes ver** las etiquetas cambiadas y la línea
    verde con `Undo`. Pulsa `Undo`: **cada movimiento vuelve a su categoría
    anterior**, no a una común.
   -- ok

17. Marca la casilla `Select all` de la cabecera. **Debes ver** marcadas todas
    las filas de la página. Con solo algunas marcadas, esa casilla sale con un
    guion.
    -- ok

18. Con 20 o más marcadas, pulsa `Confirm … movements` y **mira la pregunta sin
    aceptarla**: dice el número exacto y
    `It is all or nothing: either every movement changes or none of them does.`
    Pulsa `Cancel`.
    -- ok

19. Cambia de página con las casillas marcadas. **Deben soltarse**: lo marcado
    no viaja entre páginas.
    -- ok

### Qué escribe y cómo se deshace

| Acción | Qué cambia exactamente | Qué no cambia nunca | Cómo se deshace |
|---|---|---|---|
| Elegir categoría en una fila, o `Apply category` | Solo la categoría | Importe, fecha, concepto | `Undo`. O eligiendo la de antes (o `No category`) |
| `Change N movements` en la pregunta que sale tras elegir categoría en una fila (desde la feature 45; sustituye al `Create rule` de la pregunta de la feature 34) | Solo la categoría de los movimientos marcados de la lista, que quedan como puestos a mano. No crea ninguna regla | Los desmarcados y la fila que tocaste. Importe, fecha, concepto y estado | **No se deshace desde la aplicación**: el `Undo` deshace solo la fila que tocaste |
| `Confirm` o `Confirm N movements` | Solo el estado: pasa de pendiente a confirmado y sale de esta lista | Importe, fecha, concepto, categoría | **Solo con `Undo`**, y solo mientras siga en pantalla |

**Cuidado con confirmar.** El `Undo` deshace solo la última acción y desaparece
con la siguiente acción, al cambiar de página, de filtro o de búsqueda, y al
salir de la pantalla. **Pasado el `Undo`, ninguna pantalla devuelve un
movimiento confirmado a pendiente.** Su categoría sí se puede seguir cambiando,
desde `Movements`.

Cada acción en bloque es todo o nada: o cambian todos los movimientos, o no
cambia ninguno.

### Lo que no hace o hace a medias

- **El desplegable `Account` solo enseña las cuentas que hay en la página
  cargada**, no todas. Con un filtro estrecho enseñará pocas.
- La barra de filtros no se queda fija arriba al bajar por 100 filas.
- No hay la casilla `Hide what does not count`, ni se puede marcar un
  movimiento como que no cuenta: eso es solo de `Movements`.
- **No enseña el dinero entre tus cuentas ni los dudosos** (desde la
  feature 35): una fila así se ve como cualquier otra, sin
  `Between your accounts` ni `Doubtful`. Eso solo sale en `Movements`, y los
  dudosos se responden en `Transfers`.
- Los movimientos de tipo neutro no admiten categoría: su desplegable está
  apagado y dice `Neutral movements can't be categorized`. Su botón
  `Create rule` también está apagado.
- No se resuelven aquí los traspasos dudosos ni los choques entre reglas.
- Si actúas con filtros puestos y la relectura posterior falla, el número del
  menú puede quedar un poco desfasado hasta la siguiente carga.
- No existe: marcar un rango con Mayúsculas ni recordar la última categoría
  aplicada.

### Qué probar — cerrar todo lo pendiente de una vez (escribe y no se deshace)

Añadido el **2026-10-16**, por tu decisión de que categorizar a mano no te
compensa y de que lo que quieres es que ninguna cifra quede incompleta.

20. Con pendientes en la cola, **debes ver** arriba a la derecha, junto a la
    frase de cuántos no tienen categoría, el botón `Close everything pending…`.
    Si la cola está vacía, el botón no sale.

21. Púlsalo. **Debes ver** una pregunta con dos desplegables: la categoría para
    los gastos sin categoría y la categoría para los ingresos sin categoría.
    Vienen propuestas `Otros gastos` y `Otros ingresos` si existen (el backend
    las crea con `pnpm run seed:categories`). Y la frase
    `This cannot be undone.` Pulsa `Cancel`: no cambia nada.

22. Vuelve a pulsarlo y acepta con `Yes, close everything`. **Debes ver** que la
    cola se vacía, el número del menú desaparece, la frase pasa a
    `Every pending movement has a category.` y debajo del título una línea
    `Closed: N movements confirmed, M given a category.` con `Dismiss`.

    **Desde el 2026-12-17**, si falla, la ventana sigue abierta y dice dentro por
    qué, en rojo. Antes el motivo salía en la página, detrás de la ventana. Si la
    cierras con `Cancel`, el motivo queda escrito en la página.

**Qué escribe exactamente:** a cada gasto sin categoría le pone la primera; a
cada ingreso sin categoría, la segunda; y pasa a confirmado todo lo pendiente.
Las piernas de un traspaso enlazado y los movimientos de un producto de
inversión se quedan sin categoría. Ningún importe, fecha, concepto ni suma
cambia. **No se deshace**: la categoría de cualquier movimiento se sigue
pudiendo cambiar desde `Movements`, pero de confirmado no vuelve a pendiente.

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar: los nombre de banco en el select, estan duplicados
> - No entiendo: ahora mismo hay 1607 movimientos sin confirmar, esto hay que hacerlo todos los meses?
                  aparte me gustaria que si le doy una categoria a un movimiento y la confirmo sea para todos
                  los movimientos igual, es decir tengo 20 movimientos que son de lo mismo, con darle la categoria
                  a uno automaticametne se ponga para todos

---

## 6. `Rules` — mira y escribe

**Para qué sirve.** Una regla dice: «todo movimiento cuyo concepto contenga
este texto va a esta categoría». Las reglas se aplican solas al importar, y
también cuando tú pulsas `Apply rules`; ahí solo tocan movimientos
**pendientes y sin categoría**. Desde la feature 33, **crear o cambiar una
regla también las aplica**, en ese mismo momento y con todas las reglas, y
además recoloca los movimientos cuya categoría puso el cierre de una
importación (confirmados o no). Nunca tocan lo que categorizaste a mano ni lo
que ya categorizó una regla.

Las reglas se crean desde un movimiento (en `Review` o en `Movements`) o,
desde la feature 33, desde la lista de **reglas propuestas** de esta misma
pantalla. Aquí se ven, se crean desde una propuesta, se cambian, se borran y se
aplican.

### Qué probar — primero lo que solo mira

1. Pulsa `Rules`. **Debes ver** una lista con una fila por regla: el texto
   entre comillas, una flecha, la categoría, una etiqueta `Income` o
   `Expense`, y los botones `Edit` y `Delete`. El 2026-09-22 había 63 reglas.
   -- ok

   **Nuevo desde la feature 33, sin probar en tu primera revisión:** esa lista
   lleva ahora el título `Your rules` y tiene encima el bloque de reglas
   propuestas (pasos 16 a 22). La frase bajo el título `Rules` dice ahora:
   `Rules categorize pending movements without a category when you import, or
   when you apply them here. Creating or changing a rule also moves the
   movements whose category was set when the import was closed.`

   **Nuevo desde la feature 48, sin probar en tu primera revisión:** debajo de
   esa frase, y encima de los avisos y de las reglas propuestas, hay una línea
   plegada, `What are categories and rules?`. Púlsala. **Debes ver** qué es una
   categoría (`Category.`), qué es una regla (`Rule.`) y cinco frases sobre cómo
   se relacionan (`How they work together`). Púlsala otra vez y se pliega. Sale
   plegada cada vez que entras, y se puede leer aunque tus reglas estén
   cargando, hayan fallado o no haya ninguna. No escribe nada.

2. Pulsa `Edit` en una regla. **Debes ver** una ventana `Edit rule` con el
   texto, y debajo, sin teclear nada, una frase que dice cuántos movimientos
   pendientes sin categoría contienen ese texto
   (`… pending movements without a category contain this text.`), con hasta
   cinco ejemplos. Pulsa `Cancel`.
   -- ok

3. Pulsa `Apply rules` y **lee la pregunta sin aceptarla**. **Debe** decir:
   `Only pending movements without a category are touched.`,
   `Confirmed and already categorized movements are never changed.` y, en
   rojo, `This can't be undone from the app.` Pulsa `Cancel`.
   -- ok

### Qué probar — crear una regla y ver a cuántos afectaría (escribe una regla)

4. Ve a `Review`, marca `Uncategorized` y elige un movimiento de un comercio
   que se repita. Pulsa su `Create rule`. **Debes ver** la ventana
   `Create a rule`, con el concepto original arriba (`From …`) y un texto
   propuesto en `Text to look for`.
   -- ok

5. Mira la frase bajo el texto. **Debe** decir a cuántos pendientes sin
   categoría afectaría, con hasta cinco ejemplos y, en letra pequeña,
   `Estimate: what a pass would look at today, not what it will change.`
   -- ok

   **Nuevo desde la feature 33, sin probar en tu primera revisión:** la letra
   pequeña ya no es esa. **Debe** decir `Saving also moves the matching
   movements whose category was set when the import was closed. They are not
   in this count.` El número sigue contando solo los pendientes sin categoría.

6. Cambia el texto y espera un momento. **El número debe actualizarse solo.**
   -- ok

7. Deja el texto en dos letras. **Debes ver** `Use at least 3 letters or
   digits.` y el botón `Create rule` apagado.
   -- ok

8. Escribe un texto muy general (por ejemplo, una palabra que salga en muchos
   conceptos). Si casan más de 50, **debes ver** un aviso en ámbar:
   `That is a lot — check the examples below before you save.` Avisa, pero
   **no impide guardar**.
   -- ok

9. Vuelve a un texto concreto, elige la categoría y pulsa `Create rule`.
   **Debes ver** la ventana cerrarse y, sobre la lista de `Review`, una línea
   verde con la regla creada y un botón `Apply rules now`. **El movimiento del
   que salió la regla sigue sin categoría**: crear una regla no categoriza
   nada.
   -- ok

   **Nuevo desde la feature 33, sin probar en tu primera revisión:** lo de
   arriba ya no pasa así. Crear la regla ya pone su categoría a los
   movimientos que casan, sin pulsar nada más, y el botón `Apply rules now` ya
   no existe. Al pulsar `Create rule` **debes ver** la ventana cerrarse; una
   línea verde `Rule “…” → … created: N movements categorized.`, que se queda
   a la vista aunque bajes por la lista; y, bajo el título de `Review`, un
   recuadro que empieza por `Rule “…” → … created at`, la hora y cuántos
   movimientos se categorizaron, con `Show the N movements` para ver cuáles.
   La lista de `Review` se vuelve a pedir sola, así que el movimiento del que
   salió la regla, si casaba, ya sale con su categoría. Si no se pudieron
   mover todos, la línea y el recuadro añaden `Not all of its movements could
   be moved; the rest will move the next time you create or change a rule.`

10. Repite el paso 4 con el mismo texto. Al guardar, **debes ver**
    `Nothing was saved: another rule already uses that text.` La ventana sigue
    abierta.
   -- ok

11. Ve a `Rules`. **Debes ver** la regla nueva en la lista.
   -- ok

### Qué probar — cambiar y borrar una regla (escribe una regla)

12. Pulsa `Edit` en la regla que has creado, cambia el texto y pulsa `Save`.
    **Debes ver** el texto nuevo en la lista.
    -- ok

    **Nuevo desde la feature 33, sin probar en tu primera revisión:** guardar
    el cambio también pone su categoría a los movimientos que casan con la
    regla cambiada. **Debes ver** además, bajo el título de `Rules`, un
    recuadro que empieza por `Rule “…” → … saved at`, la hora y cuántos
    movimientos se categorizaron. Lo que la regla ya había categorizado antes
    se queda como estaba.

13. Pulsa `Delete`. **Debes ver** una pregunta que dice
    `Movements it already categorized keep their category.` Pulsa `Delete`.
    **La regla desaparece** de la lista.
    -- ok

    **Desde el 2026-12-17**, si se corta la red al crear, cambiar o borrar una
    regla, sale
    `Couldn't reach the server. Reloading, to be sure of what was written.` y la
    lista de reglas se vuelve a pedir: la regla puede haberse guardado aunque no
    llegara la respuesta. Antes decía que no se había guardado nada.

### Qué probar — aplicar las reglas (escribe en muchos movimientos y no se deshace)

> **Haz este paso solo si quieres.** Aplica **todas** tus reglas, no solo la
> última, sobre todos los pendientes sin categoría. No se puede deshacer desde
> la aplicación. Al terminar dice cuántos categorizó y deja a la vista la lista
> de cuáles, cada uno con la categoría que se le puso (paso 15).

14. Pulsa `Apply rules`, y en la pregunta, otra vez `Apply rules`. Mientras
    trabaja, la ventana no se puede cerrar. Al terminar **debes ver**
    `Rules applied` y tres líneas: cuántos movimientos se categorizaron,
    cuántos siguen sin regla que les case (`… still without a matching rule`)
    y cuántos choques hay. Debajo, la lista de choques: movimientos a los que
    les casan dos reglas de categorías distintas, y que se quedan sin
    categoría. El 2026-09-22, tras crear la regla `tulotero`, esta ventana
    dijo: 5 categorizados, 1.372 sin regla y 1 choque.
    -- ok

15. Cierra la ventana. **Debes ver**, bajo el título de `Rules`, un recuadro
    que empieza por `Rules applied at`, la hora y cuántos movimientos se
    categorizaron (`… movements categorized.`, o `no movements were
    categorized.` si no fue ninguno), y debajo cuántos siguen sin regla y
    cuántos choques hay. Pulsa `Show the … movements`: **debes ver** una fila
    por cada movimiento categorizado, con su fecha, su concepto, el texto de la
    regla que casó con él, la categoría que se le puso y su importe. Si hubo
    choques, `Show the … conflicts` enseña la misma lista de choques que la
    ventana. Ve a `Review`. **Debes ver**, sin recargar, el mismo recuadro bajo
    el título, y que la lista, sus cifras, la frase de los pendientes sin
    categoría y el número del menú ya están al día. `Dismiss` quita el recuadro
    de las dos pantallas. También se va al recargar la página, y otra
    aplicación lo sustituye por su resultado.
    -- no veo que haya cambiado nada despues del paso anterior

### Qué probar — las reglas propuestas (nuevo desde la feature 33; crear una escribe)

> **Nuevo desde la feature 33, sin probar en tu primera revisión.** La
> aplicación busca textos que se repiten entre los movimientos que ninguna
> regla reconoce y te los propone como reglas, de la que más movimientos
> recoge a la que menos. No se crea nada hasta que eliges una categoría y
> pulsas `Create rule`.

16. Pulsa `Rules`. **Debes ver**, entre el título y `Your rules`, un bloque
    `Suggested rules` con la frase `Texts that repeat among the movements no
    rule recognises. Choose a category to create the rule; nothing is created
    until you do.` y una fila por propuesta: el texto entre comillas, una
    etiqueta `Expenses` o `Income`, cuántos movimientos recogería
    (`… movements`), un botón `Show the … movements`, un desplegable que
    empieza en `Choose a category…` y un botón `Create rule` apagado. Mientras
    llega la lista sale `Loading suggested rules…`; si no hay ninguna,
    `No suggested rules right now.`; si falla, una frase en inglés con
    `Try again`.

17. Pulsa `Show the … movements` en una propuesta. **Debes ver** debajo sus
    movimientos, cada uno con fecha, concepto e importe con signo. Pulsa
    `Hide the movements` y se pliegan. Esto no escribe nada.

18. Abre el desplegable de una propuesta. **Debes ver** solo categorías de su
    tipo (de gasto en una de `Expenses`, de ingreso en una de `Income`).
    `Create rule` se enciende solo al elegir una. El texto de la propuesta no
    se puede cambiar.

19. Si una propuesta dice `… movements you categorized by hand also contain
    this text. They will not move.`, esos movimientos que categorizaste tú se
    quedan con su categoría aunque crees la regla.

20. No hay ningún botón para descartar una propuesta: la que no te interese,
    la dejas y sigues.

21. **(Escribe una regla y pone categoría a varios movimientos.)** Elige una
    categoría en una propuesta y pulsa su `Create rule`. **Debes ver** que la
    propuesta desaparece de la lista; la línea verde
    `Rule “…” → … created: N movements categorized.`, que se queda a la vista
    aunque hayas bajado; bajo el título, el recuadro
    `Rule “…” → … created at …: N movements categorized.` con
    `Show the N movements`, que lista cuáles y con qué categoría; y la regla
    nueva en `Your rules`. Ve a `Review`: el mismo recuadro está bajo el
    título y la lista ya está al día. La regla se deshace con `Delete`; lo que
    movió **no se deshace desde la aplicación**.

22. Si crear la regla falla (por ejemplo, porque otra regla ya usa ese
    texto), **debes ver** la frase en inglés en la fila de esa propuesta
    (`Nothing was saved: another rule already uses that text.`), y la lista,
    tus reglas y el recuadro como estaban. Si lo que falla es la red, no se sabe
    si se guardó: las propuestas y tus reglas se vuelven a pedir.

### Qué escribe y cómo se deshace

| Acción | Qué cambia exactamente | Qué no cambia nunca | Cómo se deshace |
|---|---|---|---|
| `Create rule` (desde un movimiento o desde una regla propuesta) | Crea una regla y, desde la feature 33, en ese mismo momento aplica todas las reglas: pone categoría a los pendientes sin categoría que casan y recoloca los que categorizó el cierre de una importación (confirmados o no). Lo dicen la línea verde y el recuadro | Lo que categorizaste a mano y lo que ya categorizó una regla. Importe, fecha, concepto y estado | La regla, con `Delete` en `Rules`. Lo que movió **no se deshace desde la aplicación**: se corrige movimiento a movimiento en `Review` o en `Movements` |
| `Edit` → `Save` | El texto o la categoría de la regla y, desde la feature 33, lo mismo que al crearla: aplica todas las reglas en ese momento. Lo dice el recuadro | Lo que categorizaste a mano. Lo que la regla ya categorizó se queda como estaba | La regla, editándola otra vez. Lo que movió, movimiento a movimiento |
| `Delete` | Borra la regla | Ningún movimiento. Lo que categorizó conserva su categoría | Creándola de nuevo desde un movimiento |
| `Apply rules` | Pone categoría a los **pendientes sin categoría** que casan con alguna regla | Lo confirmado, lo que ya tiene categoría, los movimientos neutros. Importe, fecha, concepto y estado | **No se deshace desde la aplicación.** Se corrige movimiento a movimiento en `Review` o en `Movements` |

### Lo que no hace o hace a medias

- **El número de la ventana no es exactamente lo que se moverá.** Solo cuenta
  pendientes sin categoría: desde la feature 33, al guardar también se mueven
  los que categorizó el cierre de una importación, y la letra pequeña lo dice.
  Puede quedarse corto al editar una regla (lo que ya categorizó ya no está
  «sin categoría») y largo si otra regla casa con los mismos movimientos,
  porque un choque los deja sin categorizar. El número de una regla propuesta
  sí es exactamente el que se mueve.

- **El texto que propone a veces es malo.** Arrastra palabras de trámite y
  puntuación (de «ANUL. /VivaGym» propone `anul. /vivagym`) y se queda flojo
  con nombres de canal (`trans inm`, `tpv virtual`). El texto se puede editar
  antes de guardar. Está anotado como pendiente, sin fecha.

- **Los choques se ven, pero no se resuelven** desde la aplicación. Al cerrar
  la ventana siguen a la vista en el recuadro de `Rules` y de `Review`
  (`Show the … conflicts`), pero no se guardan: se van con `Dismiss` y al
  recargar la página. Para volver a verlos se aplica otra vez, que no cambia
  nada de lo ya hecho.

- **El recuadro con lo que hizo la última aplicación no se guarda.** Vive
  mientras la página esté abierta: se va con `Dismiss`, al recargar y al
  aplicar otra vez (desde la feature 33, también lo sustituye lo que movió
  crear o cambiar una regla). Su lista es solo para mirar: para cambiar uno de esos
  movimientos hay que buscarlo en `Review`. Lo que categorizan las reglas al
  importar no sale en él, y si la aplicación falla a medias tampoco se pinta,
  aunque algún movimiento se haya categorizado.

- **No se puede crear una regla en blanco** desde `Rules`: aquí solo se crean
  desde una regla propuesta, con su texto tal cual.
- No se crean, renombran ni borran categorías.
- Si a un pendiente le quitas la categoría y hay una regla que casa con él,
  al aplicar se la vuelve a poner (desde la feature 33, también al crear o
  cambiar cualquier regla). Para evitarlo: confírmalo sin categoría, o
  cambia la regla.
- Aplicar las reglas borra el `Undo` y las casillas marcadas que tuvieras en
  `Review` (desde la feature 33, también crear o cambiar una regla).
- Por encima de 100 caracteres de texto, la ventana deja de contar, aunque
  deja guardar.

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar:
> - No entiendo: no termino de entender el concepto de categoria y regla, me corriges en lo que tenga mal
                  una categoria, un gasto o ingreso esta dentro de una de las diferentes categorias que tenemos
                  para poner un movimiento en una categoria debe estar basado en las reglas, una regla es un
                  texto o parte de un texto que se categoriza dentro de ua categoria, por ejemplo varios textos
                  estaran dentro de la regla vivienda

---

## 7. `Transfers` — mira y escribe

**Para qué sirve.** Cuando mueves dinero entre dos cuentas tuyas, la
importación enlaza los dos movimientos (la salida de una cuenta y la entrada en
la otra) para que **ninguno de los dos cuente** como gasto ni como ingreso.
Esta pantalla enseña todas esas parejas y deja desenlazar la que no sea un
traspaso tuyo. Arriba van los grupos que la importación no supo emparejar, para
que los enlaces tú.

**Desde la feature 35**, arriba del todo va además otra sección,
`Doubtful: between your accounts?`, con los movimientos dudosos de dinero
propio: movimientos sueltos que solo nombran el banco de una de tus cuentas, y
en los que dices si son tuyos. No son lo mismo que los `Doubtful transfers`,
que son grupos que la importación no supo emparejar.

### Qué probar — primero lo que solo mira

1. Pulsa `Transfers`. **Debes ver** dos secciones: `Doubtful transfers` y
   `Linked pairs` con el número de parejas entre paréntesis. El 2026-10-02
   había 38 parejas y ningún grupo dudoso.
   -- ok

   **Nuevo desde la feature 35, sin probar en tu primera revisión:** ahora
   son **tres** secciones, en este orden: `Doubtful: between your accounts?`,
   `Doubtful transfers` y `Linked pairs`. La primera se prueba en
   «Qué probar — los movimientos dudosos de dinero propio», más abajo.

2. Si no hay grupos dudosos, **debes ver** una frase que empieza por
   `No doubtful transfers.` y explica cuándo aparecerían.
   -- ok

3. Mira una pareja. **Debes ver** dos líneas, `Money out` y `Money in`, cada
   una con el concepto, la fecha, la cuenta y el importe, y un botón `Unlink`.
   -- ok

4. Repasa la lista buscando parejas que **no** sean un traspaso tuyo. Si el
   concepto de alguno de los dos movimientos contiene «bizum», la pareja lleva
   la etiqueta `Bizum` y la frase
   `A Bizum usually comes from another person, not from one of your accounts.`
   El 2026-10-02 ninguna de las 38 la llevaba.
   -- no he visto ninguna etiqueta con bizum. De todas formas igual hay que revisar conceptos
         una transferencia puede ser a una cuenta propia mia o a una cuenta que no sea mia
         un bizum, nunca sera hacia alguna cuenta mia, siempre sera a una cuenta que no es mia

5. Pulsa `Unlink` en una pareja y **lee la pregunta sin aceptarla**. **Debe**
   nombrar los dos movimientos y decir
   `Both movements may count in your totals again.` y
   `The next import won't pair these two again.` Pulsa `Cancel`.
   -- ok

   Hasta el 2026-12-17 decía `will` en vez de `may`. Un movimiento que es dinero
   entre tus cuentas, una compra de MyInvestor o de un depósito puede seguir sin
   contar sin la pareja, y esta pantalla no tiene ese dato. Si uno de los dos está
   marcado como `Not counted`, sí dice seguro que ese sigue fuera.

### Qué probar — desenlazar y volver a enlazar (escribe y mueve las sumas)

> **Hazlo sobre una pareja que sepas que está bien, y pulsa `Undo` en el acto,
> sin salir de la pantalla.** Pasado el `Undo`, una pareja desenlazada no se
> puede volver a enlazar desde la aplicación.

6. Elige una pareja y **apunta su fecha y su importe**. Abre en otra pestaña
   `Movements` en ese mes y **apunta las tres cifras**.
   -- ok

7. En `Transfers`, pulsa `Unlink` y luego `Yes, unlink`. **Debes ver** que la
   pareja desaparece, que el número de `Linked pairs` baja en uno, y la línea
   verde `Pair unlinked. Its two movements may count in your totals again.` con
   `Undo`.
   -- ok

8. En la otra pestaña, recarga `Movements`. **Debes ver** que `Money in` y
   `Money out` han subido, cada una, exactamente en el importe de la pareja, salvo
   que el movimiento salga con `Between your accounts`, `MyInvestor purchase` o
   como depósito: ese sigue sin contar (de un vencimiento, solo el interés).
   El 2026-10-02, con una pareja de 1.000 € del 9 de septiembre de 2026,
   septiembre pasó de 161,82 € y 966,84 € a 1.161,82 € y 1.966,84 €.
   -- ok

9. Vuelve a `Transfers` y pulsa `Undo`. **Debes ver** `Pair linked again.`, la
   pareja de vuelta en la lista y el número como al principio. Recarga
   `Movements`: **las tres cifras vuelven a ser las que apuntaste**.
   -- ok

### Qué probar — enlazar un grupo dudoso (escribe)

Solo se puede probar si hay algún grupo en `Doubtful transfers`. **El
2026-10-02 no había ninguno**, y esta mitad de la pantalla solo se ha probado
con datos fabricados.

10. Si hay un grupo, **debes ver** su importe y dos columnas, `Money out` y
    `Money in`, con los movimientos candidatos. Elige uno de cada columna.
    El botón `Link these two` no se enciende hasta que hay uno por columna.

11. Si eliges dos de la misma cuenta, **debes ver**
    `Both movements are in the same account. Pick one from another account.`

12. Pulsa `Link these two`. No pregunta. **Debes ver**
    `Linked as a transfer. These two movements no longer count in your
    totals.` con `Undo`, y la pareja nueva en `Linked pairs`.

### Qué probar — los movimientos dudosos de dinero propio (nuevo desde la feature 35; responder escribe y mueve las sumas)

> **El 2026-10-21 no había ningún movimiento dudoso en tus datos.** Hoy solo
> puedes probar los pasos 13 y 14. Del 15 en adelante se han probado solo con
> datos inventados; podrás hacerlos cuando llegue el primer dudoso (por
> ejemplo, con una transferencia a una cuenta tuya cuyo único texto en el
> concepto es el nombre de su banco).

13. Mira el menú. Si hay algún movimiento dudoso, **debes ver** un número junto
    a `Transfers`, con el mismo aspecto que el de `Review`: cuántos dudosos
    hay. Con 0 **no sale** ningún número (lo esperado el 2026-10-21). Como el
    de `Review`, en una ventana estrecha no se ve.

14. Pulsa `Transfers`. **Debes ver**, arriba del todo, la sección
    `Doubtful: between your accounts?` con la frase
    `Each one only names the bank of one of your accounts. It counts in your totals until you answer, unless it is a deposit movement or a MyInvestor purchase.`
    Si no hay ninguno, debajo sale
    `No doubtful movements. When a movement only names the bank of one of your accounts, it shows up here so you can say whether it is yours.`

15. Si hay alguno, **debes ver** una tarjeta por cada uno con: la fecha y la
    cuenta en pequeño, el concepto, el motivo
    (`Names "<texto>", the bank of your account "<cuenta>"`, y detrás
    `· MyInvestor purchase` si es una compra de inversión), el importe con su
    signo y dos botones, `It's mine` y `Not mine`.

16. Pulsa `It's mine` en uno que sepas que es tuyo. No pregunta. **Debes ver**
    la línea verde de arriba
    `Marked as yours. It no longer counts in your totals.` con `Undo`; que la
    tarjeta desaparece de la lista; y que el número junto a `Transfers` baja
    en uno. En `Movements`, recargando, ese movimiento sale con
    `Between your accounts` y el importe tachado, y la cifra de su mes ha
    bajado en su importe.

17. Pulsa `Undo`. **Debes ver** `Answer undone.`, ya sin botón, y la tarjeta
    de vuelta en la lista.

18. Pulsa `Not mine` en uno que no sea tuyo. **Debes ver**
    `Marked as not yours. It counts in your totals.` con `Undo`, y que la
    tarjeta desaparece de la lista. Ese movimiento sigue contando, como antes
    de responder, y en `Movements` deja de llevar `Doubtful`.

    En una compra de MyInvestor, la respuesta no cambia ninguna cifra y la línea
    verde lo dice: `Marked as yours. It does not count in your totals.` o
    `Marked as not yours. It does not count in your totals: it is a MyInvestor purchase.`
    En un movimiento de depósito dice solo `Marked as yours.` o
    `Marked as not yours.`

19. Mientras se guarda una respuesta, los botones `It's mine` y `Not mine` de
    todas las tarjetas están apagados: se responde de uno en uno. Abrir o
    recargar la pantalla no responde nada: solo tu clic.

20. Si el servidor rechaza una respuesta, **debes ver**
    `Nothing changed. The server rejected that answer.`, sin `Undo`, y la
    lista como estaba. Si se corta la red, sale
    `Couldn't reach the server. Reloading, to be sure of what was written.` y
    la lista se vuelve a pedir.

### Qué escribe y cómo se deshace

| Acción | Qué cambia exactamente | Qué no cambia nunca | Cómo se deshace |
|---|---|---|---|
| `Unlink` | Quita el enlace entre los dos movimientos. Los dos vuelven a contar en las sumas de su mes, salvo el que no cuente por otro motivo (marcado, dinero entre tus cuentas, compra de MyInvestor o depósito). El backend recuerda que no debe volver a emparejarlos | Importe, fecha, concepto, categoría, estado y la marca de «no cuenta» | **Solo con `Undo`**, que los vuelve a enlazar |
| `Link these two` | Enlaza los dos movimientos. Los dos dejan de contar en las sumas | Lo mismo | `Undo`. O más tarde, con `Unlink` sobre la pareja nueva |
| `It's mine` (desde la feature 35) | Guarda que ese movimiento es dinero tuyo: deja de contar en las sumas de `Movements`, `Overview` y `Expenses by category`, y deja de salir como dudoso | Importe, fecha, concepto, categoría, estado, la marca de «no cuenta» y los traspasos | **Solo con `Undo`**, mientras sigas en la pantalla. Pasado el `Undo`, se corrige desde la API, en una sesión del backend |
| `Not mine` (desde la feature 35) | Guarda que ese movimiento no es dinero tuyo: sigue contando y deja de salir como dudoso | Lo mismo | Lo mismo |

El `Undo` deshace solo la última acción y desaparece con la siguiente o al
salir de la pantalla.

Si uno de los dos movimientos de una pareja está marcado como que no cuenta,
al desenlazar **ese sigue sin contar**. La pregunta y el aviso lo dicen.

### Lo que no hace o hace a medias

- **Pasado el `Undo`, una pareja desenlazada no se recupera desde la
  aplicación**: la importación no la vuelve a juntar y no sale como dudosa.
- **La etiqueta `Bizum` solo ve Bizums.** Una pareja falsa que no lleve esa
  palabra no lleva ninguna marca: para eso está la lista entera a la vista.
- La lista no se puede ordenar, filtrar ni buscar. Sale en el orden en que la
  envía el backend.
- **Un traspaso tuyo cuya otra mitad nunca se importó no sale aquí**: no tiene
  con quién emparejarse y no aparece como dudoso. Se marca a mano en
  `Movements`.
- En `Movements`, los dos movimientos de una pareja salen con el importe
  tachado y en gris y con `Transfer` bajo el concepto, junto a la cuenta. La
  frase bajo las cifras avisa, dentro de `More about what counts`, de que una
  pareja puede no ser un traspaso, pero no enlaza a esta pantalla.
- Cada `Unlink` mueve tus sumas históricas. Desenlaza solo lo que sepas que no
  es un traspaso tuyo.
- **Lo que ya respondiste en `Doubtful: between your accounts?` deja de verse
  aquí** (desde la feature 35), y no hay una lista de lo ya respondido: el
  `Undo` solo deshace la última respuesta y mientras sigas en la pantalla.
- La sección de dudosos de dinero propio enseña como mucho 200; el número del
  menú dice el total.
- El número junto a `Transfers` cuenta solo los movimientos dudosos de dinero
  propio, no los grupos de `Doubtful transfers`.

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar:
> - No entiendo:

---

## 7b. `My accounts` — mira y escribe

> **Sección nueva desde la feature 36, sin probar en tu primera revisión.** El
> 2026-10-22 el leader recorrió con tus datos reales todos los pasos menos el 8
> (dar de alta una cuenta, que no se puede deshacer) y deshizo lo que escribió:
> todo salió como se describe aquí. Las 12 filas están comprobadas contra el
> backend.

**Para qué sirve.** Enseña la tabla de tus cuentas y productos, de cualquier
banco, con los textos con los que aparece cada una en los conceptos, y encima
las formas en que aparece tu nombre. Con esa tabla y esas formas, el backend
decide qué movimientos son dinero que va de una cuenta tuya a otra (y no
cuentan en las sumas) y cuáles son dudosos (los que salen en `Transfers`). Desde
aquí se da de alta una fila, se cambia una fila y se cambia la lista de formas
de tu nombre. **No se borra ninguna fila.**

### Qué probar — primero lo que solo mira

1. Pulsa `My accounts` en el menú, justo debajo de `Transfers`. **Debes ver**
   que la dirección cambia a `/own-accounts`, el título `My accounts`, debajo
   una frase que empieza por `Your accounts and products, in any bank`, y a la
   derecha el botón `Add account`.

2. Mira el bloque `Forms of your name`, encima de la tabla. **Debes ver** cada
   forma de tu nombre en su línea, en orden alfabético, y un botón `Edit`. Si
   no hubiera ninguna, dice `No forms of your name yet.`

3. Mira la tabla. **Debes ver** una fila por cuenta (12 según lo que dijiste al
   pedir la feature), ordenadas por banco y después por nombre, con las
   columnas `Name`, `Bank`, `Number`, `Type`, `Opened`, `Closed` y
   `Appears as`, y un botón `Edit` al final de cada fila. El número de cuenta
   sale entero. El tipo sale como `Checking account`, `Savings account`,
   `Investment`, `Deposit`, `Crypto` u `Other`. En `Appears as`, cada texto en
   su línea.

4. Busca una fila sin número o sin fechas. **Debes ver** `—` en esa celda, no
   una celda vacía. Una fila sin textos dice `No texts`. Una cuenta cerrada se
   ve igual que una abierta, con su fecha en `Closed`.

5. Busca un botón para borrar una fila. **No debe haber ninguno.**

### Qué probar — dar de alta y cambiar (escribe)

6. Pulsa `Add account`. **Debes ver** una ventana `Add an account` con la
   frase `A row with no texts recognizes nothing. Rows can't be deleted: leave
   it with no texts instead.` y los campos `Name`, `Bank`, `Account number`,
   `Type` (con `Choose a type…`), `Opened on`, `Closed on` y, bajo
   `Appears as`, un botón `Add text`. Con `Name`, `Bank` o `Type` vacíos,
   **debes ver** `Save` desactivado y junto al campo `Write something here.` o
   `Choose a type.`

7. En la misma ventana, pulsa `Add text` y escribe un texto de una o dos
   letras. **Debes ver** debajo `Use at least 3 letters or digits.` y `Save`
   desactivado. Cuentan solo letras y cifras: los símbolos no suman. Pulsa
   `Remove` junto a ese campo: desaparece. Pulsa `Cancel` sin guardar.

8. **Escribe.** Da de alta una fila de verdad solo si te hace falta una. Rellena
   al menos `Name`, `Bank` y `Type` y pulsa `Save`. **Debes ver** que la
   ventana se cierra y que la fila nueva sale en la tabla en su sitio (por
   banco y nombre). Los campos que dejes vacíos no se mandan.

9. **Escribe.** Pulsa `Edit` en una fila y cambia sus textos (cambia uno, añade
   otro con `Add text` o quita uno con `Remove`). Pulsa `Save`. **Debes ver**
   que la ventana se cierra y que la fila enseña la lista nueva. Si dos textos
   son iguales una vez comparados (sin mayúsculas, tildes ni símbolos), el
   backend guarda solo el primero y la fila enseña uno.

10. **Escribe.** Pulsa `Edit` en una cuenta que hayas cerrado y pon la fecha en
    `Closed on`. Pulsa `Save`. **Debes ver** la fecha en la columna `Closed` de
    esa fila. Una fecha de cierre anterior a la de apertura no deja guardar:
    dice `The closing date can't be before the opening date.`

11. Pulsa `Edit` en una fila y, sin cambiar nada, pulsa `Save`. **Debes ver**
    que la ventana se cierra: no se manda nada.

12. **Escribe.** Pulsa `Edit` en el bloque `Forms of your name`. **Debes ver**
    una ventana con un campo por forma (`Form 1`, `Form 2`…), cada uno con
    `Remove`, y un botón `Add a form`. Cambia la lista y pulsa `Save`. **Debes
    ver** que el bloque enseña la lista que guardó el backend, en orden
    alfabético.

13. Ve a `Movements` u `Overview` y mira si las sumas cambian como esperas.
    Esta pantalla no te lo dice.

### Qué escribe y cómo se deshace

| Acción | Qué guarda | Qué no toca | Cómo se deshace |
|---|---|---|---|
| `Save` en `Add an account` | Una fila nueva en la tabla de tus cuentas, con sus textos | Ningún movimiento directamente; cambia qué movimientos cuentan en las sumas la próxima vez que se pidan | **No se puede borrar.** Se deja sin textos con `Edit` y entonces no reconoce nada |
| `Save` en `Edit account` | Solo los campos que cambiaste de esa fila. Los textos, si cambia cualquiera, se guardan como la lista entera | Lo mismo | Volviendo a `Edit` y poniendo lo que había. No hay `Undo` |
| `Save` en `Forms of your name` | La lista entera de formas de tu nombre. **Guardar la lista vacía las borra todas**, sin preguntar más | Lo mismo | Volviendo a `Edit` y escribiendo las que había. No hay `Undo` |

Si guardar falla, la ventana se queda abierta con lo que escribiste y dice por
qué: `Nothing was saved: the server didn't accept one of the fields.` (o
`… one of the forms.`), `Nothing was saved: that account no longer exists.`, o,
si no se sabe si se guardó, `Something went wrong saving.` y la tabla (o la
lista) vuelve a pedirse para enseñar lo que hay de verdad. Si tampoco se puede
volver a leer (por ejemplo, sin conexión), dice que no se pudo leer otra vez y
que recargues la página para ver lo que tiene el servidor.

### Lo que no hace o hace a medias

- **No borra filas.** El backend no lo permite: una fila que no sirve se deja
  sin textos.
- **No dice qué movimientos cambian al guardar.** Para verlo, entra en
  `Movements`, `Review`, `Overview`, `Expenses by category` o `Transfers`: todas
  vuelven a pedir sus datos cada vez que entras.
- **El número junto a `Transfers` en el menú puede no cambiar** al guardar aquí
  hasta que se vuelva a pedir (por ejemplo, al entrar en `Transfers`).
- El banco se escribe a mano, no se elige de una lista.
- La tabla no se puede ordenar, filtrar ni buscar. Sale en el orden del backend.

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar:
> - No entiendo:

---

## 8. El botón `Import` — mira hasta que confirmas; luego escribe

**Para qué sirve.** Trae a la base de datos los archivos nuevos que hayas
dejado en Google Drive. Está arriba a la derecha en todas las pantallas. Si hay
archivos nuevos, a su lado sale un aviso con cuántos son.

### Qué probar — solo mirar

1. Mira la barra superior. Si hay archivos nuevos en Drive, **debes ver** un
   aviso del tipo `3 new files` junto al botón. Si no hay, no sale nada.
   -- ok

2. Pulsa `Import`. **Debes ver** la ventana `Import from Google Drive` con el
   texto `Checking Drive for new files…`.
   -- ok

3. Si no hay nada nuevo, **debes ver** `You're up to date` y
   `No new files in Google Drive.` Pulsa `Close`. No se ha escrito nada.
   -- ok

4. Si hay archivos, **debes ver** la lista, agrupada por banco y por año, la
   frase `Files are moved to the processed folder in Drive once imported.` y
   dos botones: `Cancel` y uno que dice cuántos va a importar. **Hasta aquí
   solo se ha leído.** Pulsa `Cancel` si no quieres importar.
   -- ok

### Qué probar — importar de verdad (escribe y no se deshace)

> **Hazlo solo si quieres importar esos archivos.** No hay `Undo`.

5. Pulsa el botón de importar. **Debes ver** el texto `Importing` con el
   número de archivos y `This can take a few seconds.` Mientras importa, la
   ventana **no se puede cerrar**.

   **Desde el 2026-12-17**, si ya hay otra importación en marcha (otra pestaña, o
   recargaste la página a mitad), dice `Another import is already running` y
   `Wait for it to finish, then try again.` Antes decía que no llegaba al
   servidor.

6. Al terminar, **debes ver** un titular, que es uno de estos cuatro:
   `Import complete`, `Imported, with a few things to check`,
   `Partially imported` o `Nothing was imported`.

7. Bajo el titular, **debes ver** cuatro contadores: `New movements`,
   `Already imported`, `Investment files updated` y `Files not imported`.

   La importación confirma sola lo que trae. Solo si no ha podido hacerlo y han
   entrado movimientos nuevos, una frase dice cuántos esperan tu revisión
   (`39 new movements are waiting for your review`). Hasta el 2026-12-17 esa
   frase salía siempre, aunque en `Review` no quedara nada.

   **Nuevo desde la feature 43, sin probar en tu primera revisión:** justo
   debajo, un bloque `Needs attention` con lo que la importación ha dejado por
   mirar que no estaba antes. Dice una de estas frases:
   `3 new things to look at · 17 pending in total`;
   `Nothing new to look at · 14 still pending from before`; o
   `Nothing to look at.` si no queda nada. Si hay cosas nuevas, debajo salen
   agrupadas por tipo, como en la pantalla `Needs attention` (sección 4b), pero
   sin ningún botón ni enlace, y como mucho 10 por tipo (`and … more`). Si el
   backend no pudo comprobarlo, sale en ámbar
   `Couldn't check what needs your attention.` y el resto del informe igual.
   Salvo cuando no queda nada pendiente, **debes ver**
   `See everything that needs attention`: al pulsarlo se cierra la ventana y se
   abre la pantalla `Needs attention`.

   Esto sustituye a la línea de la feature 35
   (`2 new doubtful movements: say in Transfers…`), que ya no sale: los
   movimientos dudosos de dinero propio nuevos salen ahora en el bloque, en el
   grupo `Doubtful: between your accounts?`.

8. Si algún archivo no entró, **debes ver** otro bloque, también titulado
   `Needs attention`, con el motivo en inglés de cada uno. Bajo `Details` está el mensaje original del
   backend, en castellano.

   **Desde el 2026-12-17** explica dos motivos más, los dos de archivos de
   producto. Uno, que otro archivo de la misma importación tiene el mismo banco,
   nombre y fecha: corrige el nombre o borra el archivo repetido de Drive **antes
   de reintentar**, porque si no sustituye el valor guardado. Otro, que ya hay un
   producto del mismo tipo abierto el mismo día con otro nombre: si es el mismo,
   pon en el archivo el nombre que sale en `Details`.

9. Si hay cosas que revisar, **debes ver** `Things to check` con secciones
   plegadas, cada una con su recuento: `Balance mismatches`, `Unread lines`,
   `Transfers to match`, `Category rule conflicts`. Al final, si entró algún
   archivo, `Imported files`. Ábrelas y comprueba que se entienden.

10. Pulsa `Close` y comprueba, sin recargar: que el aviso de archivos nuevos
    ha bajado o ha desaparecido; que el número junto a `Review` ha subido en
    los movimientos nuevos; y que `Net Worth`, si la habías abierto antes,
    enseña los saldos nuevos y, desde la feature 46, la fecha nueva de cada cuenta.

    **Nuevo desde la feature 35, sin probar en tu primera revisión:** el número
    junto a `Transfers` también se pone al día al terminar la importación.

### Qué probar — la ventana `Last imports` (solo mira)

**Nuevo desde la feature 42, sin probar en tu primera revisión.** El botón
pequeño con un calendario, justo a la derecha de `Import`, abre una ventana con
las últimas importaciones. No importa nada ni cambia nada: solo mira.

1. Pasa el ratón por encima del botón. **Debes ver** `Last imports`.

2. Púlsalo. **Debes ver**, debajo del botón, la ventana `Last imports` y, un
   instante, `Loading…`. Los datos se piden cada vez que la abres, así que tras
   importar salen al día.

3. **Debes ver** los bancos en orden alfabético y, dentro de cada uno, primero
   las cuentas y después los productos. Cada línea lleva el nombre (en un
   producto, también su tipo: `Fund`, `Interest account`…) y debajo algo como
   `Data until 15 Oct 2026 · Imported 2 Nov 2026`. Comprueba que las fechas
   cuadran con lo que recuerdas haber importado.

4. Si a una cuenta o a un producto le faltan tramos, **debes ver** debajo de su
   línea, en ámbar, uno por renglón: `Missing 1 Sept 2026 – 30 Sept 2026`.

5. Un depósito con vencimiento dice `No monthly file · Matures on …` en lugar
   de la fecha de datos. Una cuenta sin movimientos dice `No data yet`, y una
   que nunca se importó, `Never imported`.

6. Pulsa fuera de la ventana: se cierra. Ábrela otra vez y pulsa `Escape`: se
   cierra y el botón queda marcado para el teclado. Volver a pulsar el botón
   también la cierra.

7. En una ventana estrecha del navegador (menos de 768 px de ancho), la ventana
   ocupa todo el ancho bajo la barra de arriba, con un margen pequeño a cada
   lado, y si es muy larga se desplaza por dentro.

### Qué escribe y cómo se deshace

Según el resumen de cierre de esta feature (2026-09-15), importar de verdad:

- crea movimientos nuevos, todos **pendientes**, que aparecen en `Review`;
- puede crear cuentas y productos de inversión nuevos;
- vuelve a pasar la detección de traspasos y las reglas de categoría sobre
  toda la base;
- mueve los archivos importados a la carpeta de procesados en Drive.

**No se deshace desde la aplicación.** Importar dos veces el mismo archivo no
duplica nada: lo ya importado se cuenta en `Already imported`. El 2026-09-15 se
probó con un archivo que ya estaba importado y dio 35 duplicados.

### Lo que no hace o hace a medias

- **El detalle del informe se pierde al cerrar la ventana.** No queda guardado
  en ninguna pantalla. Si quieres conservarlo, apúntalo o haz una captura
  antes de pulsar `Close`.

- **No enseña todo.** Como mucho 5 líneas no leídas por archivo y 10 traspasos
  o choques de reglas, y en el bloque de la feature 43, 10 por tipo; el resto
  solo se cuenta (`and … more`).

- **No se resuelve nada desde el informe.** Los traspasos se revisan después
  en `Transfers`; los choques de reglas, a mano. Los movimientos dudosos de
  dinero propio (desde la feature 35), también en `Transfers`. Los descuadres y
  las líneas no leídas se marcan como revisados en `Needs attention` (desde la
  feature 43).

- No hay progreso archivo a archivo: una fase «importando» y luego el
  resultado.

- La importación no tiene límite de tiempo. Si el navegador corta una llamada
  muy larga, verás un fallo de conexión aunque el backend termine por detrás.
  El texto lo avisa: `Some files may already have been imported. Trying again
  is safe: nothing is imported twice.`

- `Try again`, tras un fallo, vuelve a mirar Drive. No relanza la importación
  sola.

- El aviso de archivos nuevos se mira al abrir la aplicación, al abrir la
  ventana y al terminar una importación. No se actualiza solo mientras tanto.

- **El detalle de `Things to check` no se había visto con un informe real** el
  día en que se cerró (2026-09-15): solo con datos de prueba.

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar:
> - No entiendo:

---

# El trabajo que solo puedes hacer tú

Hay dos trabajos que ninguna feature va a hacer por ti y que cambian lo que
dicen las cifras. Los dos se hacen con pantallas que ya existen.

## A. Marcar los traspasos a tus cuentas que no tienen pareja

**Por qué.** Cuando envías dinero a una cuenta tuya y el otro movimiento nunca
se importó (porque esa cuenta no está dada de alta, o su archivo no entró), la
aplicación no puede saber que es un traspaso. Lo cuenta como una salida. Eso
hace que:

- en `Overview`, la comparación con tu mes habitual salga torcida (el
  2026-10-02, enero de 2026 salía «53,5 % menos de lo habitual»);

- en `Overview`, lo ahorrado en el periodo salga peor de lo que es (el
  2026-10-04: 41.887 € más de salida que de entrada en 23 meses).

El 2026-10-02 los meses afectados eran sobre todo los de octubre de 2024 a
septiembre de 2025: siete de esos doce pasaban de 5.000 € de salida. El
2026-09-29 se contaron 17 traspasos propios sin pareja; es un recuento hecho a
mano ese día, no un dato que la aplicación calcule.

**Cómo, paso a paso.**

1. Abre `Overview` y baja a `Month by month`. Apunta los meses con `Money out`
   muy por encima de lo normal.
   --ok

2. Abre `Movements` y ve al primero de esos meses con `Jump to month`.
   -- ok

3. En `Account`, elige la cuenta desde la que salió el dinero.
   -- ok

4. Busca los envíos a tus propias cuentas que todavía cuentan: los que llevan
   el importe sin tachar y **no** tienen `Transfer`, `Not counted` ni (desde
   la feature 35) `Between your accounts` bajo el concepto, junto a la
   cuenta. Solo tú sabes cuáles son.
   

5. Apunta las tres cifras del mes.
   

6. Pulsa `Select movements`, marca la casilla de esos movimientos y pulsa
   `Exclude from totals`.

7. Comprueba que `Money out` ha bajado exactamente en la suma de lo marcado, y
   que las líneas llevan ahora `Not counted` bajo el concepto y el importe
   tachado y en gris. Si te has equivocado, `Undo`.

8. Pulsa `Previous` o `Next` para ir al mes siguiente y repite. Las casillas
   siguen a la vista al cambiar de mes, pero lo marcado se suelta: va mes a
   mes.

9. Al terminar, pulsa `Done`.

10. Vuelve a `Overview`. Mira otra vez enero de 2026 y la frase del periodo:
    las dos deben haber cambiado.

**Los movimientos de depósito de myinvestor ya no se marcan.** Hasta la
feature 57 del backend había que marcarlos a mano cada vez que importabas.
Desde ella, el backend los reconoce solo y cuenta cada uno por sus intereses
(abrir o cancelar un depósito no cuenta nada), también los que entren en cada
importación; su cambio quitó la marca a los que la tenían. Este trabajo queda
solo para los traspasos a tus cuentas.

**Desde la feature 35, parte de este trabajo lo hace el backend.** Desde su
feature 62, el dinero que va a una de tus cuentas y que el backend reconoce
sale con `Between your accounts` y ya no cuenta. Cuando solo nombra el banco
de una de tus cuentas, sale como dudoso y lo respondes en `Transfers`
(sección 7). Lo que quede sin ninguna de las dos cosas se sigue marcando como
dicen los pasos de arriba.

## B. Poner categoría al gasto

**Por qué.** El 2026-10-02 solo el 6,9 % del gasto tenía categoría. Por eso el
reparto por categoría está aplazado: hoy sería un gráfico que no sabe lo que
enseña. La línea de `Overview` que dice cuánto gasto del mes no tiene
categoría es donde se ve avanzar este trabajo.

**Cómo, paso a paso.**

1. Abre `Review` y marca `Uncategorized`.

2. Elige un comercio que se repita y pulsa su `Create rule`. Mira en la
   ventana a cuántos afectaría y repasa los ejemplos. Ajusta el texto hasta
   que el número y los ejemplos sean los que esperas. Guarda. Desde la
   feature 33, guardar ya categoriza los movimientos que casan: el recuadro
   que sale bajo el título dice cuántos, y `Show the … movements` enseña
   cuáles. Repasa que cada uno ha ido a la categoría que esperabas. Recuerda
   que esto no se deshace desde la aplicación.

3. Repite con los comercios que más se repitan. Desde la feature 33 es más
   rápido desde `Rules`, con la lista `Suggested rules`: los textos que más
   se repiten ya vienen propuestos y solo eliges la categoría (sección 6,
   pasos 16 a 22).

4. Ve a `Rules` y pulsa `Apply rules` si quieres pasar todas las reglas otra
   vez sobre lo pendiente sin categoría. Lee cuántos se categorizaron y los
   choques. Al cerrar la ventana, ese número sigue a la vista bajo el título:
   pulsa `Show the … movements` y repasa que cada movimiento ha ido a la
   categoría que esperabas. Recuerda que esto no se deshace desde la
   aplicación.

5. Lo que quede suelto, categorízalo a mano en `Review`, de uno en uno o
   marcando varios y con `Apply category`. La frase de debajo de las cifras de
   `Review` dice cuántos pendientes siguen sin categoría.

6. Cuando un movimiento esté bien, pulsa `Confirm`. Recuerda que, pasado el
   `Undo`, no vuelve a pendiente.

7. Lo que ya esté confirmado con una categoría equivocada se corrige en
   `Movements`, pulsando sobre su etiqueta de categoría.

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar:
> - No entiendo:

---

# Lo que está pendiente

Sacado de `docs/roadmap.md` (última revisión del roadmap: 2026-10-04). Nada de
esto existe todavía en la aplicación.

- **El reparto por categoría.** Aplazado hasta que haya más gasto
  categorizado.

- **La evolución del patrimonio** y **desde cuándo hay dato** de cada
  producto, en `Net Worth`. Esperan al backend.

- **Usar la aplicación desde otro sitio que no sea este ordenador**: dónde se
  sirve y cómo se controla el acceso. Sin empezar.

- **Cuentas tuyas que no están dadas de alta.** Mientras no existan como
  cuenta, sus traspasos no pueden tener pareja. Es una conversación de
  producto sin abrir; mientras tanto se resuelve con el trabajo A.

- **El texto que propone la ventana de reglas**, que a veces arrastra palabras
  de trámite. Anotado, sin fecha.

- No hay página para una dirección que no existe.

Los gastos recurrentes, que estaban en esta lista esperando al backend,
existieron desde la feature 32 como la pantalla `Monthly cost`, que la feature
37 quitó; el gasto por categoría, fijo y variable, está desde la feature 37 en
la pantalla `Expenses by category` (sección 2b).

---

# Notas generales

Para lo que no encaje en ninguna pantalla.

> **Mis notas de esta prueba**
> - Falla:
> - Quiero cambiar:
> - No entiendo:
