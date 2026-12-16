# Decisiones — F44 `needs-attention-looked-at`

> **Esto es lo único que necesitas leer para aprobar.** Los otros tres archivos
> (`requirements` / `design` / `tasks`) son material del implementer y del reviewer.
> Si algo de aquí no te convence, dilo y se cambia ahí; no hace falta que los abras.

**Qué hace:** en la pantalla `Needs attention`, las compras de MyInvestor sin certeza, los movimientos de depósito dudosos y los tramos sin datos ganan un botón para darlos por mirados, con una nota si quieres; lo marcado pasa a un apartado al final de la pantalla, desde donde se le quita la marca. Usa las dos rutas nuevas del backend (`POST` y `DELETE /api/needs-attention/checks`). **No toca** los otros cuatro tipos, el informe de la importación, `Transfers`, `Movements` ni ninguna cifra.

---

## 🔴 Confirma o corrige (5)

| # | Decisión | Alternativa si no te gusta |
|---|---|---|
| 1 | **El apartado `Already looked at` va al final de la misma pantalla, abierto**, con los tres tipos en el orden de arriba; **si no hay nada marcado, no sale**. *(delegado)* | Plegado, con un botón para abrirlo (un botón y un estado más); o que salga siempre, con `Nothing looked at yet.` |
| 2 | **La nota se pide dentro del elemento**: `Mark as looked at` abre un campo de una línea (500 caracteres como mucho, el tope del backend) con `Save` y `Cancel`. Nada se guarda hasta `Save`, que hace de confirmación. *(delegado)* | Una ventana encima de la pantalla; o marcar con un clic y sin nota. |
| 3 | **`Remove mark` es de un clic, sin preguntar**, aunque la nota se pierda (para recuperarla hay que volver a escribirla). *(delegado)* | Preguntar antes de quitarla cuando tiene nota: un requisito más. |
| 4 | **La frase `Can't be resolved from the app yet.` se queda** junto al botón nuevo: sigue siendo verdad, solo se aparta. *(añadido)* | Quitarla de los tres tipos ahora que tienen botón. |
| 5 | **En el apartado de lo ya mirado, el depósito dudoso no lleva `See it in Movements`**; solo sus datos, la nota, el día y `Remove mark`. *(añadido)* | Mantener el enlace también ahí. |

## 🔤 Textos nuevos (inglés → traducción)

| En pantalla | Traducción |
|---|---|
| `Mark as looked at` · `Note (optional)` · `Save` · `Cancel` | Dar por mirado · Nota (opcional) · Guardar · Cancelar |
| `Already looked at` (con su número) · `Looked at on 21 Nov 2026` · `Remove mark` | Ya mirado · Mirado el 21 nov 2026 · Quitar la marca |
| `Couldn't save it as looked at.` · `Couldn't remove the mark.` | No se pudo dar por mirado · No se pudo quitar la marca |
| `The list had changed, so it has been read again.` | La lista había cambiado y se ha vuelto a leer |

## ✅ Ya las cerraste tú (5)

- **Nombre interno `needs-attention-looked-at`**; en ningún texto ni código se llama `checks`.
- **Solo esos tres tipos se marcan**; los otros cuatro se resuelven como en la F43.
- **La nota no se edita**: se quita la marca y se vuelve a poner.
- **El informe de la importación no cambia**: lo marcado ya no sale ahí porque lo aparta el backend.
- **Nada se marca ni se desmarca solo**: abrir la pantalla o importar solo leen.

## 🧪 Cómo se comprobará que está hecho

| Tu frase de «cómo sé que está bien» | Se comprueba ejecutando |
|---|---|
| Botón en los tres tipos · los otros cuatro sin él | Un test de pantalla para cada caso |
| Nota o nada | Tests de que nada se manda hasta `Save`, de lo que se manda exactamente y del tope de 500 |
| Sale de pendientes, baja el total y aparece aparte · quitar la marca y vuelve | Tests de pantalla y de releer tras marcar y tras quitar, y una prueba en navegador que marca con nota y quita la marca |
| Cada marcado con su nota y su día | Tests de pantalla, del día en tu calendario y de la lectura del bloque del ejemplo del contrato |
| Nada se marca solo | Tests de que abrir, `Try again` e importar solo leen |
| Tramo que cambia · algo que se resuelve solo | Test de que la pantalla enseña solo lo que diga la última lectura |
| No se puede guardar · la lista había cambiado | Tests de cada fallo y del aviso con la nueva lectura |
| Sin nada marcado, el apartado no sale | Un test de pantalla |
| 14 pendientes y nada mirado con tus datos | — lo mira el reviewer con el backend en marcha, solo leyendo: depende de la base de ese día |
| Inglés, oscuro, todo en verde | Los comandos de tipos, lint, formato, tests, build y `./init.sh` |

Más 1 *(añadido)*: si la respuesta no trae bien el bloque de lo ya mirado, la pantalla dice que no se pudo cargar.

## ⚙️ Técnicas — decididas, no necesitan tu visto bueno (5)

1. **Tras marcar o quitar una marca, la pantalla vuelve a pedir la lista** al backend sin parpadear a `Loading…`; así enseña siempre lo que él dice.
   ⚠️ *Efecto:* si esa lectura falla, ves `Couldn't load…` con `Try again` aunque la marca sí se guardó.
2. **Una respuesta sin el bloque de lo ya mirado es un fallo de carga**, como cualquier respuesta que no cumple el contrato de la API (F43).
3. **Pulsar `Save` dos veces seguidas manda una sola marca.** La nota se guarda sin espacios a los lados; si queda vacía, sin nota.
4. **El campo de texto compartido de la app gana un tope de caracteres opcional**; nada cambia donde ya se usa.
5. **15 requisitos, en el tope.** Se actualizan `docs/architecture.md`, `docs/guia-de-uso.md` y `docs/stack.md`.

## 📌 Consecuencias que te tocan a ti (no son código)

- **Con el backend en marcha, dar por mirada una de tus 9 compras y quitarle la marca**: es la primera vez que se escribe en tu base real con estas rutas; ninguna prueba lo hace.
- **Los depósitos dudosos solo se probarán con datos inventados**: hoy no tienes ninguno.

## ⚠️ Incoherencias conocidas que se heredan

- **Una comprobación de la F43 dejará de pasar**: busca un test llamado «… cannot be resolved from the app yet, with no button», que ya no es cierto y se renombra. La reescribe el leader al cerrar, como pasó con la F35 en la F43.
- **La pantalla seguirá en 14 hasta que tú marques**: la app no aparta nada sola.
