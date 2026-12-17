# Borrador de la feature 47: buscar en todos los meses desde `Movements`

Nombre interno propuesto: `search-all-months`. Sin hoja de decisiones (`sdd`: no): lo que hay
que decidir está en esta página. **Aprobado por el humano el 2026-12-17.**

`[humano]` = lo ha dicho él (idea 9 de `../docs/ideas-de-mejora.md` o el 2026-12-17).
`[leader]` = lo propongo yo.

## Qué quiero que pase

- El buscador de `Movements` puede buscar en todos los meses, no solo en el que se está viendo.
  `[humano]`
- Se activa con una casilla junto al buscador; sin marcarla, todo sigue igual. `[humano]`, opción A

## Por qué lo quiero

- Al buscar «Trade Republic» no salió nada, porque los movimientos eran de otros meses. `[humano]`

## Cómo sabré que está bien

1. Escribo un texto, marco `Search all months` y salen los movimientos de cualquier mes que lo
   contienen, del más reciente al más antiguo, con su fecha y su año. `[leader]`
2. La casilla solo se puede marcar con un texto de 2 letras o más en el buscador. Si borro el
   texto, se desmarca y vuelvo al mes en el que estaba. `[leader]`
3. Con la casilla puesta, las cifras de arriba (entra, sale, neto y cuántos) son las de todos los
   encontrados, y los textos dicen `in all months` en vez del mes. `[leader]`
4. Cuenta, categoría, `Uncategorized` y `Hide what does not count` siguen funcionando, sobre todos
   los meses. `[leader]`
5. Con la casilla puesta, las flechas y el selector de mes no se ven; al desmarcarla vuelve el mes
   en el que estaba. `[leader]`
6. Puedo hacer lo mismo con cada línea que en un mes: cambiar la categoría, `Undo`, marcar como
   que no cuenta. `[leader]`
7. Con más de 200 encontrados, `Load more` trae los siguientes. `[leader]`
8. La búsqueda queda en la dirección: al recargar o volver atrás sigue igual. `[leader]`
9. `Clear filters` también desmarca la casilla. `[leader]`

## Qué NO quiero

- Tocar el backend: `GET /api/movements?q=` sin `from` ni `to` ya busca en todo. `[leader]`
- Que cambie la búsqueda dentro de un mes. `[humano]`, opción A
- Ver todos los meses seguidos sin buscar nada. `[leader]`
- Datos reales en el repositorio. `[leader]`
