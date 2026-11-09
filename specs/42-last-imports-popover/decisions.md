# Decisiones — F42 `last-imports-popover`

> **Esto es lo único que necesitas leer para aprobar.** Los otros tres archivos
> (`requirements` / `design` / `tasks`) son material del implementer y del reviewer.
> Si algo de aquí no te convence, dilo y se cambia ahí; no hace falta que los abras.

**Qué hace:** pone un botón pequeño a la derecha de `Import`, en la barra de arriba, que abre una ventana emergente con, por cada cuenta y cada producto vivo, hasta qué fecha hay datos, qué día se importó por última vez y qué tramos le faltan. Lee la consulta del backend `GET /api/last-imports` (su feature 69, ya hecha). **No toca** el botón `Import` ni su ventana, el menú, ninguna pantalla ni el backend: solo mira.

---

## 🔴 Confirma o corrige (6)

| # | Decisión | Alternativa si no te gusta |
|---|---|---|
| 1 | **El botón es solo un icono** (un calendario con un reloj), justo a la derecha de `Import`; al pasar el ratón dice `Last imports`. | Un botón con el texto `Last imports`: se entiende sin pasar el ratón, pero en pantalla estrecha aprieta la barra de arriba. |
| 2 | **Los datos se piden cada vez que abres la ventana**, así que tras importar salen al día; mientras llegan, `Loading…` un instante. Al cargar la app no se pide nada. *(añadido)* | Pedirlos al arrancar y otra vez tras cada importación: abre al instante, pero hay que tocar la importación, que pediste no cambiar. |
| 3 | **Cada línea:** el nombre (en un producto, también su tipo: `Fund`, `Interest account`…) y debajo `Data until 15 Oct 2026 · Imported 2 Nov 2026`. Bancos en orden alfabético; dentro de cada uno, primero las cuentas y después los productos. | Una tabla con columnas (banco, nombre, hasta, importado): no cabe en una pantalla estrecha y los tramos no tienen dónde ir. |
| 4 | **Tramos sin datos: todos**, uno por renglón, en ámbar: `Missing 1 Sept 2026 – 30 Sept 2026`. Si son muchos, la ventana se desplaza por dentro. *(añadido: todos)* | Solo cuántos y el último (`2 missing periods, last: Sept 2026`): más corto, pero no ves cada uno. |
| 5 | **Depósito con vencimiento:** `No monthly file · Matures on 20 May 2027` en lugar de la fecha de datos; el `Imported …` se queda. *(añadido: la fecha de vencimiento)* | Solo `No monthly file`, sin la fecha. |
| 6 | **Pantalla estrecha** (menos de 768 px, el mismo punto en que el menú lateral pasa a solo iconos): la ventana ocupa todo el ancho bajo la barra, con un margen pequeño a cada lado, y se desplaza por dentro si pasa del 70 % del alto. | La misma caja que en pantalla ancha, colgando del botón: se saldría por la izquierda. |

## 🔤 Textos (inglés → traducción)

| En pantalla | Traducción |
|---|---|
| `Last imports` (botón y título de la ventana) | Últimas importaciones |
| `Data until 15 Oct 2026` · `Imported 2 Nov 2026` | Datos hasta el · Importado el |
| `No data yet` · `Never imported` | Aún no hay datos · Nunca se ha importado |
| `Missing 1 Sept 2026 – 30 Sept 2026` | Faltan del … al … |
| `No monthly file · Matures on 20 May 2027` | No lleva archivo mensual · Vence el |
| `Loading…` · `Couldn't load the last imports.` + `Try again` | Cargando · No se pudieron cargar las últimas importaciones + Reintentar |
| `No accounts or products yet.` | Aún no hay cuentas ni productos |

Los nombres de banco y de tipo de producto son los que ya enseña `Net Worth`.

## ✅ Ya las cerraste tú (5)

- **Una ventana emergente junto al botón de importar** (2026-11-08, vía el backend).
- **Ninguna pantalla nueva ni entrada en el menú; el botón `Import` y su ventana no cambian.**
- **Los productos cerrados o vencidos no salen:** el backend no los manda, y aquí no se filtra nada.
- **Los tramos sin datos, en ámbar y con sus fechas; el depósito dice que no lleva archivo mensual.**
- **Se cierra al pulsar fuera o con Escape.** Además se cierra al volver a pulsar el botón, y con Escape el cursor del teclado vuelve al botón.

## 🧪 Cómo se comprobará que está hecho

| Tu frase de «cómo sé que está bien» | Se comprueba ejecutando |
|---|---|
| Botón junto a Import; abre; se cierra fuera o con Escape | Test de que el botón está justo detrás de `Import`, y tests de abrir, cerrar pulsando fuera y cerrar con Escape |
| Una línea por cuenta y producto, por banco, con las dos fechas | Test de la ventana con una respuesta inventada, test del orden por banco y prueba en navegador abriéndola desde la barra |
| Tramos con sus fechas, en ámbar | Test de la ventana y test de los textos de cada tramo |
| El depósito dice que no lleva archivo mensual | Test de la ventana con un depósito |
| Nunca importado o sin datos, con palabras | Test de la ventana y test de los textos |
| Falla → no se pudo cargar y reintentar; vacío → lo dice | Test del fallo con `Try again`, test de que `Try again` vuelve a pedir y test de la lista vacía |
| Inglés, fechas, todo en verde | Los comandos de tipos, lint, formato, tests, build y `./init.sh`. «Inglés», además, lo mira el reviewer |

Más 3 comprobaciones marcadas *(añadido)*: que se pide al abrir y nunca al cargar, que una respuesta que no cumple el contrato de la API cuenta como fallo, y la prueba en navegador a 375 px de ancho de que la ventana cabe.

## ⚙️ Técnicas — decididas, no necesitan tu visto bueno (4)

1. **Una respuesta que no cumple el contrato de la API se trata como un fallo** y enseña `Couldn't load…`, como el resto de la app.
2. **La ventana y sus datos van aparte de la importación:** archivos nuevos dentro de `src/features/import/`; de lo que ya existe solo cambia una línea de la barra de arriba (`AppShell.vue`).
3. **Sin librerías nuevas** y sin la ventana emergente que traen los navegadores: el entorno de los tests no la tiene, y cerrar fuera y con Escape se quedaría sin test.
4. **Se actualizan `docs/architecture.md` y `docs/guia-de-uso.md`** (el apartado del botón `Import` gana cómo probar la ventana nueva).

## 📌 Consecuencias que te tocan a ti (no son código)

- **Abrir la ventana con el backend en marcha y tus datos** y mirar que, en cada cuenta y producto, las fechas cuadran con lo que recuerdas haber importado.

## ⚠️ Incoherencias conocidas que se heredan

- **«En claro y en oscuro»:** la app solo tiene tema oscuro (decidido en la feature 10); se comprueba en oscuro.
- **Si algún día un depósito trae fotos mensuales,** su fecha de datos no se vería: la línea dice `No monthly file`. Hoy ningún depósito las tiene.
