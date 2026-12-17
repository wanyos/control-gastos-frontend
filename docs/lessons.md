# Lecciones de este proyecto

> **Qué es este archivo.** Las correcciones que el humano ha hecho a los agentes
> en este proyecto y que ha aprobado apuntar, para que no se repitan.
>
> **Quién lo lee:** todos los agentes, al arrancar. Cada uno cumple como regla
> las entradas `activa` dirigidas a él (columna *Agente*) o a `todos`.
>
> **Quién escribe:** el `leader`, al cerrar una feature, y **solo lo que el
> humano aprueba** (ver `agents/leader.md` del plugin `harness`, `§Las correcciones del humano
> se apuntan`). El comando `/harness:lessons` propone limpiezas, pero tampoco escribe
> sin aprobación.
>
> **El update del harness no lo toca nunca:** lo crea si falta y a partir de ahí
> es de este proyecto.

## Formato de una entrada

Una fila por lección, en lenguaje llano:

- **Qué pasó:** el fallo concreto, en una línea.
- **Qué hay que hacer:** la regla que evita que vuelva a pasar, redactada para
  que el agente la pueda cumplir sin contexto (nombra archivos, comandos o
  símbolos concretos si los hay).
- **Alcance:** `proyecto` si solo tiene sentido aquí; `harness` si es un fallo
  del harness que pasaría en cualquier proyecto.
- **Estado:** `activa` · `en plantilla v<versión>` · `retirada`. Solo las
  `activa` obligan a los agentes. Una lección `harness` sigue `activa` aquí hasta
  que la plantilla la incorpora y el proyecto se actualiza a esa versión; entonces
  pasa a `en plantilla v<versión>`, porque ya la cumple el propio agente.

Si el archivo pasa de ~20 entradas activas, deja de leerse con atención: es la
señal para lanzar `/harness:lessons` y consolidar.

## Entradas

| # | Fecha | Feature | Agente | Qué pasó | Qué hay que hacer | Alcance | Estado |
|---|---|---|---|---|---|---|---|
| 1 | 2026-10-04 | higiene (`init-local-type-check`) | motor del harness (`init.sh`) | El paso 4 de `init.sh` lanza `npx tsc --noEmit --incremental`, que con un `tsconfig.json` de solo `references` y `"files": []` no comprueba ningún archivo y sale con 0. Dijo «Type check OK» durante 26 features sin mirar nada. `./init.sh --fast` sigue igual. | En un proyecto con `references`, el paso de tipos de `init.sh` tiene que usar el script de tipos del proyecto (`tsc --build` o `vue-tsc --build`), o fallar si la lista de archivos sale vacía. | harness | en plantilla v0.2.0 |
| 2 | 2026-10-10 | revisión del humano con `docs/guia-de-uso.md` | leader | Apuntó como «cabos sueltos» ideas de mejora de la aplicación que el humano tuvo mientras se hacía otra tarea, mezclándolas con los fallos de funcionalidades que ya existen. | Cuando al humano le surja una idea de mejora de la aplicación ajena a la tarea en curso, el agente la apunta en el momento en el documento de ideas de mejora (aquí, `../docs/ideas-de-mejora.md`), con las palabras del humano, le dice dónde la ha puesto y sigue con la tarea. «Cabo suelto» queda solo para algo que ya existe y falla o hay que revisar. Las correcciones del humano a los agentes no son ideas de mejora: van aquí, a `docs/lessons.md`. | harness | activa |
| 3 | 2026-10-12 | F27 y F29 | spec-author | Un check de la F27 exigía que `src/features/statement/store.ts` siguiera idéntico al de un commit concreto (`git diff --quiet 8f0dce6 …`). Servía para demostrar «esta feature no toca ese archivo», pero la F29, que sí debía tocarlo, lo hizo fallar: `./init.sh --checks 27` dejó de pasar sin que la F27 estuviera rota. | Un check no puede comparar un archivo con un commit concreto. «Esta feature no cambia X» se demuestra con un test del comportamiento de X, que sigue pasando aunque otra feature edite el archivo, o se comprueba una sola vez en la revisión y no se deja como check. | harness | activa |
| 4 | 2026-11-03 | F38 y F39 | leader | Al redactar la feature 38 puso los depósitos en `Net Worth` sin preguntar, aunque existía la página `Investments`, vacía y pensada para eso. Hubo que trasladarlos en la F39. | Cuando una feature añade algo a la interfaz y el humano no ha dicho en qué pantalla va, se le pregunta antes de escribir la feature. Antes de preguntar se miran las rutas de `src/router/index.ts`, también las que montan `PlaceholderView`, y la sección «Para qué sirve cada pantalla» de `../docs/ideas.md` (idea #3). | proyecto | activa |
| 5 | 2026-11-08 | F41 `sidebar-groups` (y encargo al backend del 2026-11-07) | leader | Dos veces propuso cosas contra decisiones del humano ya tomadas: un encargo al backend con ganancias en `Net Worth`, siguiendo un diseño viejo de `../docs/ideas.md`; y un orden del grupo `Manage` que separaba `My accounts` de `Transfers`, contra lo decidido en la F36. | Antes de proponer o redactar algo sobre una pantalla, buscar las decisiones posteriores del humano sobre ella: las `respuestas_del_humano` de las features de `feature_list.json` que la tocan y la sección «Para qué sirve cada pantalla» de `../docs/ideas.md`. Si una decisión vieja choca con una nueva, gana la nueva, y se dice al proponer. | proyecto | activa |
| 6 | 2026-11-07 | encargo al backend (cabos 3 y 4) | todos | Usó la palabra «cascada» porque estaba escrita en `../docs/ideas.md`, sin que el humano la hubiera aprobado. | Que una palabra esté escrita en un documento del proyecto no la aprueba: solo valen los términos de la tabla de las reglas comunes del plugin `harness` y de `docs/vocabulary.md`. Si no está ahí, se describe literalmente o se propone. | harness | activa |
