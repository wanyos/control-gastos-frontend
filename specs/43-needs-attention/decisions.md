# Decisiones — F43 `needs-attention`

> **Esto es lo único que necesitas leer para aprobar.** Los otros tres archivos
> (`requirements` / `design` / `tasks`) son material del implementer y del reviewer.
> Si algo de aquí no te convence, dilo y se cambia ahí; no hace falta que los abras.

**Qué hace:** una pantalla nueva con todo lo pendiente de mirar, en los siete tipos que da el backend (`GET /api/needs-attention`), y un apartado nuevo en el informe de cada importación con lo que ha entrado nuevo. Los descuadres de saldo y las filas que no se pudieron leer se marcan como revisados desde la pantalla; lo demás lleva a `Transfers` o a `Movements`, o dice que hoy no se resuelve. **No toca** `Transfers`, `Movements`, ninguna cifra ni el backend.

---

## 🔴 Confirma o corrige (6)

| # | Decisión | Alternativa si no te gusta |
|---|---|---|
| 1 | **Pantalla nueva `Needs attention`**, la primera del grupo `Manage` del menú, encima de `Review`. *(delegado)* | La última del grupo, debajo de `Rules`; o un apartado dentro de `Review`. |
| 2 | **Sin número al lado en el menú.** *(delegado)* | Número como el de `Review` y `Transfers`: una petición más al abrir cualquier pantalla y tocar las 18 pruebas en navegador. |
| 3 | **El informe enseña cada cosa nueva** (no solo cuántas), por tipo, hasta 10 por tipo y `and N more`, sin botones. Un descuadre nuevo sale dos veces: aquí y en `Balance mismatches`, como hoy. *(añadido: el tope)* | Una línea por tipo con su número (`3 balance mismatches`), sin repetir; el detalle, en la pantalla. |
| 4 | **Desaparece la línea de la feature 35** del informe (`2 new doubtful movements: say in Transfers…`): esos movimientos salen ya en el apartado nuevo. *(añadido)* | Dejar las dos: dicen lo mismo con dos cálculos que pueden no coincidir. |
| 5 | **`Mark as reviewed` de un clic**: sin preguntar, sin nota y sin deshacer; desaparece al momento. *(añadido)* | Un `Undo` unos segundos tras marcar (el backend lo permite): un requisito más. |
| 6 | **`Open Transfers` lleva a la pantalla, no al movimiento**: los dudosos de cuenta propia están arriba del todo, y los traspasos justo debajo. *(delegado)* | Ir al movimiento concreto y resaltarlo: obliga a tocar `Transfers`, que pediste no cambiar. |

## 🔤 Textos (inglés → traducción) y cómo se ve

| En pantalla | Traducción |
|---|---|
| `Needs attention` · `14 things to look at` | Necesita tu atención · 14 cosas que mirar |
| Informe: `3 new things to look at · 17 pending in total` | 3 cosas nuevas que mirar · 17 pendientes en total |
| Informe: `Nothing new to look at · 14 still pending from before` · `Nothing to look at.` | Nada nuevo · 14 siguen pendientes de antes · Nada que mirar |
| Informe: `Couldn't check what needs your attention.` · `See everything that needs attention` | No se pudo comprobar · Ver todo lo pendiente |
| `Mark as reviewed` · `Couldn't mark it as reviewed.` · `Open Transfers` · `See it in Movements` | Marcar como revisado · No se pudo marcar · Abrir Transfers · Verlo en Movements |
| `Can't be resolved from the app yet.` · `Nothing needs your attention.` · `Couldn't load what needs your attention.` + `Try again` | Hoy no se puede resolver desde la app · Nada pendiente · No se pudo cargar + Reintentar |

**Orden de los tipos** *(delegado)*: primero los que se resuelven (`Doubtful: between your accounts?`, `Transfers to match`, `Balance mismatches`, `Unread lines`), después los que no (`Doubtful deposit movements`, `Uncertain MyInvestor purchases`, `Missing data`). **Cada elemento** *(delegado)*: un movimiento, con fecha, cuenta, concepto e importe; un descuadre, con cuenta, fecha, qué comprobación y la diferencia; una fila, con archivo, número y motivo (en castellano, como hoy); un tramo, con banco, nombre y `Missing 1 Feb 2026 – 31 Mar 2026`.

## ✅ Ya las cerraste tú (4)

- **Descuadres y filas sin leer se marcan como revisados desde esta lista** (opción a, 2026-12-03).
- **Un depósito dudoso lleva además a `Movements`, en su mes** (delegado en el leader).
- **Compras sin certeza, depósitos dudosos y tramos sin datos: frase y ningún botón.**
- **Nada se resuelve solo y `Transfers` no cambia.**

## 🧪 Cómo se comprobará que está hecho

| Tu frase de «cómo sé que está bien» | Se comprueba ejecutando |
|---|---|
| Informe: cuántas nuevas, total y nuevas por tipo · nada nuevo · no se pudo comprobar | Tests del apartado del informe en cada caso, del informe sin el apartado, y prueba en navegador importando |
| Pantalla con los tipos y el total; vacía lo dice; falla y reintentar | Tests de la pantalla, del orden, de la lectura de la respuesta, de la ruta y del menú sin número |
| Del informe a la pantalla | Test del enlace que cierra la importación y abre la pantalla |
| Transfers · Movements en su mes · la frase sin botón | Un test de pantalla por cada uno |
| Marcar como revisado, deja de salir, nunca solo | Tests de marcar cada tipo, de lo que se manda, de que abrir no marca nada, y prueba en navegador |
| Lo resuelto no sale la vez siguiente | Tests de que se pide al abrir y tras una importación |
| 14 pendientes con tus datos | — lo mira el reviewer con el backend en marcha: depende de la base de ese día |
| Inglés, oscuro, todo en verde | Los comandos de tipos, lint, formato, tests, build y `./init.sh` |

Más 3 comprobaciones *(añadido)*: que si marcar falla el aviso se queda y lo dice, y dos de que la línea de la feature 35 ya no sale ni se calcula.

## ⚙️ Técnicas — decididas, no necesitan tu visto bueno (5)

1. **Se pide cada vez que abres la pantalla** y tras importar si está abierta; nada al cargar la app.
2. **Respuesta que no cumple el contrato de la API**: en la pantalla, fallo con `Try again`; en el informe, `Couldn't check…` y el resto del informe igual.
3. **Al marcar, se quita de la lista sin volver a pedirla**; la siguiente apertura lee lo de verdad.
4. **16 requisitos, uno más del tope de ~15**: no se parte porque informe y pantalla pintan las mismas cosas con la misma pieza.
5. **Se actualizan `docs/architecture.md`, `docs/guia-de-uso.md` y `docs/stack.md`.**

## 📌 Consecuencias que te tocan a ti (no son código)

- **Abrir `Needs attention` con el backend en marcha** y ver los 14: 9 compras de MyInvestor y 5 tramos de 4 productos.
- **En tu próxima importación real**, mirar qué dice el apartado nuevo del informe.

## ⚠️ Incoherencias conocidas que se heredan

- **La pantalla no bajará de 14 mientras existan esas compras y esos tramos:** hoy no hay forma de resolverlos (lo dijiste: «de momento se quedan ahí»).
- **El test del menú de la feature 41 conserva su nombre** («Review, Transfers, My accounts and Rules») con cinco entradas: lo busca una comprobación de la feature 41.
