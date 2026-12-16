# Decisiones — F45 `categorize-similar`

> **Esto es lo único que necesitas leer para aprobar.** Los otros tres archivos
> (`requirements` / `design` / `tasks`) son material del implementer y del reviewer.
> Si algo de aquí no te convence, dilo y se cambia ahí; no hace falta que los abras.

**Qué hace:** al poner la categoría a **un** movimiento en `Movements` o en `Review`, la app pregunta al backend qué otros movimientos contienen su mismo texto (la consulta de su feature 74) y, si queda alguno con otra categoría, te enseña la lista con casillas; con tu sí cambia solo los marcados, sin crear ninguna regla. **Sustituye** a la pregunta de la feature 34 (la que ofrecía crear una regla). **No toca** el backend, `Create rule` (en `Review`, `Movements` y `Rules`) ni ninguna suma. 15 requisitos.

---

## 🔴 Confirma o corrige (6)

| # | Decisión | Alternativa si no te gusta |
|---|---|---|
| 1 | **La pregunta sale donde salía la de la feature 34**: debajo de la línea del cambio y su `Undo`, con la lista ya abierta en un recuadro con su propia barra (unas 8 filas a la vista; según la hoja de la feature 74 del backend, la más larga ronda los 370). Dice también el texto común, para que veas por qué son «de lo mismo». *(delegado; el texto, añadido)* | Una ventana encima de la pantalla: más sitio para la lista, pero en `Review` tendrías que cerrarla tras cada categoría que pongas. |
| 2 | **Se borra la pregunta de la feature 34 y su código, y se retiran 11 de sus 12 comprobaciones automáticas**; se queda la de «de dónde salió la categoría», con una nota que dice que la F45 sustituyó la pregunta. Lo aplica el leader al aprobar esta hoja. | Conservar el código viejo sin usar y sus comprobaciones: seguirían pasando, pero comprobarían algo que ya no ves. |
| 3 | **Lo cambiado con tu sí no se deshace desde la app.** El `Undo` de la línea sigue ahí y deshace solo el movimiento que tocaste. *(añadido)* | Que `Undo` deshaga también los demás: volverían a su categoría, pero como puestos a mano; «por regla» o «del cierre» no se pueden devolver. |
| 4 | **Con más de 200 marcados, si una petición falla, no se mandan las que faltan**, y la línea dice `Changed 200 of 370 movements to Ocio. Couldn't change the other 170.` *(añadido)* | Seguir mandando las demás: si el fallo es por los datos, fallarían igual. |
| 5 | **Mientras se cambian los marcados (unos segundos), la lista de la pantalla no deja hacer otros cambios.** *(añadido)* | Dejarte seguir: habría que decidir qué pasa con una pregunta nueva mientras la anterior aún se está mandando. |
| 6 | **Si no contestas y haces otra cosa en la pantalla** (otra categoría, `Undo`, confirmar, `Create rule`, cambiar de pantalla), **la pregunta se cierra sin cambiar nada**, como la de la feature 34. *(añadido)* | Que se quede hasta que contestes, y las preguntas nuevas esperen. |

## 🔤 Textos (inglés → traducción)

| En pantalla | Traducción |
|---|---|
| `24 other movements contain "frutas y verduras tres". Change them to Ocio too?` | Otros 24 movimientos contienen «frutas y verduras tres». ¿Los pasas también a Ocio? |
| `Change 24 movements` · `No, only this one` | Cambiar 24 movimientos · No, solo este |
| Cada fila: fecha, concepto, importe, `Supermercado` · `Set by a rule` | … · Puesta por una regla |
| `Set by you` · `Set when the import was closed` · `No category` | Puesta por ti · Puesta al cerrar la importación · Sin categoría |
| `Changed 24 other movements to Ocio.` | Cambiados otros 24 movimientos a Ocio |
| `Couldn't check for other movements like this one.` | No se pudo comprobar si hay otros movimientos como este |

## ✅ Ya las cerraste tú (6)

- **La pregunta nueva sustituye a la de la feature 34** (respuesta A del borrador, 2026-12-16).
- **No se crea ninguna regla**, digas sí o no; las reglas, con `Create rule` en `Review`, `Movements` y `Rules`.
- **De entrada, todo marcado menos lo que pusiste tú a mano**; cada casilla se desmarca.
- **Los que ya tienen esa categoría no salen ni cuentan.**
- **Solo al poner la categoría de uno**; con varias filas a la vez en `Review`, no pregunta.
- **Nada en el backend.**

## 🧪 Cómo se comprobará que está hecho

| Tu frase de «cómo sé que está bien» | Se comprueba ejecutando |
|---|---|
| En las dos pantallas me dice cuántos y cuáles antes de cambiar ninguno | Tests de la consulta tras el cambio, de cada pantalla y de la lista pintada |
| Fecha, descripción, importe, categoría y de dónde salió | Test de cada fila y de la lectura del ejemplo del contrato |
| Todo marcado menos lo mío; marcar y desmarcar | Tests del marcado de entrada y de las casillas |
| Los que ya la tienen no salen | Test de ese filtro |
| Sí: solo los marcados, veo cuántos, los demás igual | Tests de lo que se manda, de la línea y de que la pantalla se vuelve a leer, y prueba en navegador que desmarca uno y manda 205 en dos peticiones |
| No: solo el que toqué | Test y prueba en navegador de que no sale nada más |
| Ninguna regla | Tests de que nunca se pide crear una, en las dos pantallas |
| Sin otros, no pregunta | Test sin texto y sin otros |
| No se puede consultar | Tests del fallo y de una respuesta que no cumple el contrato |
| Algo falla al cambiar, más de 200 | Tests del reparto de 200 en 200 y del fallo a mitad, también en navegador |
| Ninguna suma cambia | Test de que solo viajan los ids y la categoría (que no cambien lo garantiza el backend) |
| Los 24 de «FRUTAS Y VERDURAS TRES» | — lo mira el reviewer con el backend en marcha, solo leyendo: depende de tu base de ese día |
| Inglés, oscuro, todo en verde | Los comandos de tipos, lint, formato, tests, build y `./init.sh` |

Más 5: no preguntar con varias filas a la vez, y una por cada punto 🔴 3, 5 y 6 y por el sitio del punto 1.

## ⚙️ Técnicas — decididas, no necesitan tu visto bueno (5)

1. **Carpeta nueva `src/features/categorize-similar/`**, que usan `Review` y `Movements`; en el código se llama `similar` porque así se llama la ruta del backend que aprobaste.
2. **El movimiento que tocaste no se vuelve a mandar** en el cambio en bloque: ya está guardado.
3. **Una respuesta del backend que no cumple el contrato de la API cuenta como «no se pudo comprobar».**
4. **Tras tu sí, la pantalla vuelve a leer su lista** al backend sin quitar la línea del cambio.
5. **Se actualizan `docs/architecture.md`, `docs/guia-de-uso.md` y `docs/stack.md`.**

## 📌 Consecuencias que te tocan a ti (no son código)

- **Lo que cambies con tu sí queda como «puesto a mano»: ninguna regla lo vuelve a mover**, tampoco al aplicar las reglas.
- **Para ver los 24 de «FRUTAS Y VERDURAS TRES» tienes que elegir otra categoría que no sea `Supermercado`**: todos la tienen ya, y con ella no sale la pregunta. Si solo quieres mirarlo, pulsa `No, only this one` y luego `Undo`: tu sí los cambiaría de verdad y no se puede deshacer desde la app.

## ⚠️ Incoherencias conocidas que se heredan

- **La guía de uso describía la pregunta de la feature 34**: se reescribe en esta feature, así que lo que probaste allí deja de valer.
