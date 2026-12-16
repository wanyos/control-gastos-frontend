# Borrador de la feature 45 — nombre propuesto `categorize-similar`

> Para que lo revise el humano. Cuando lo apruebe (con cambios o sin ellos), el
> leader lo pasa a `feature_list.json` como feature 45. Lo que no sale de su
> mensaje del 2026-12-16 va marcado **[propuesto por el leader]**.
> La pregunta A del final la tiene que contestar él antes de seguir.

**Nombre interno propuesto:** `categorize-similar`, el mismo que la feature 74 del
backend [propuesto por el leader].

**Título:** Al poner una categoría a un movimiento, ofrecer ponérsela también a los
demás que son de lo mismo

**Con hoja de decisiones (`sdd: true`)** [propuesto por el leader]: toca `Movements`
y `Review`, choca con la pregunta que ya hace la feature 34 (ver pregunta A) y puede
mandar varias peticiones que escriben.

---

## Qué quiero que pase

- Cuando pongo una categoría a un movimiento que tiene otros de lo mismo, que me
  diga cuántos y cuáles antes de tocarlos, y yo digo sí o no.
- Poder desmarcar los que no quiero. De entrada, todo marcado menos lo que puse a
  mano.
- Si digo que sí, solo se cambian los que ya hay: no se crea ninguna regla.
- Si no tiene otros de lo mismo, que no me pregunte nada.

## Por qué lo quiero

Idea 2 de `../docs/ideas-de-mejora.md`: «Tengo 20 movimientos que son de lo mismo,
con darle la categoría a uno automáticamente se ponga para todos.» El backend ya
dice cuáles son de lo mismo (su feature 74, 2026-12-16). Que no se cree ninguna
regla lo decidí en la hoja de esa feature del backend (punto 3).

## Cómo sabré que está bien

1. Pongo una categoría a un movimiento en `Movements` o en `Review` y, si hay otros
   de lo mismo, la app me dice cuántos son y me enseña cuáles, antes de cambiar
   ninguno. [propuesto por el leader: en las dos pantallas, como la feature 34]
2. En la lista veo de cada uno su fecha, su descripción, su importe, su categoría
   de ahora y de dónde salió (sin categoría, `Otros` del cierre, por regla, puesta a
   mano). [propuesto por el leader: es lo que da el backend]
3. De entrada están todos marcados menos los que puse yo a mano, y puedo marcar y
   desmarcar cada uno.
4. Los que ya tienen la categoría que acabo de poner no salen en la lista ni
   cuentan. [propuesto por el leader: el contrato dice que los descarta la app]
5. Si digo que sí, cambian solo los marcados, y veo cuántos han cambiado. Los
   desmarcados se quedan como estaban.
6. Si digo que no, solo ha cambiado el movimiento que toqué.
7. No se crea ninguna regla, diga que sí o que no.
8. Si no hay otros de lo mismo (o el movimiento no admite categoría), no me pregunta
   nada.
9. Si no se puede consultar cuáles son de lo mismo, la categoría del movimiento que
   toqué se queda guardada igual, y la app me dice que no pudo comprobar si hay
   otros. [propuesto por el leader]
10. Si al cambiar los marcados algo falla, la app me dice cuántos se cambiaron y
    cuántos no. Con más de 200 van en varias peticiones y las que ya salieron bien
    no se deshacen. [propuesto por el leader: es como funciona el backend]
11. Ninguna suma cambia; solo el reparto por categoría. [propuesto por el leader:
    lo garantiza el backend]
12. Con mis datos de hoy: al movimiento «FRUTAS Y VERDURAS TRES» del 2026-11-08 le
    salen 24 de lo mismo, todos puestos por regla. (Comprobado por el leader el
    2026-12-16 con `curl http://localhost:3000/api/movements/43306/similar` →
    `matchText: "frutas y verduras tres"`, 24 movimientos, los 24 `rule`.)
13. Textos en inglés, en el tema oscuro, y `./init.sh` y `pnpm build` en verde.
    [propuesto por el leader]: estándar del proyecto

## Qué NO quiero / límites

- Que se cambie ningún movimiento sin que yo diga que sí.
- Que se cree ninguna regla.
- Tocar el backend. [propuesto por el leader]
- Que pregunte al poner una categoría a varios movimientos seleccionados a la vez:
  solo al poner la de uno. [propuesto por el leader]

## Lo que NO sé y delego en el agente

- Cómo se hace la pregunta: en la propia línea o en una ventana, y cómo se ve la
  lista cuando es larga. [propuesto por el leader]
- Los textos exactos en inglés, con su traducción en la hoja de decisiones.

---

## A. Pregunta que solo puedes contestar tú: la pregunta de la feature 34

**Ya hay una pregunta al cambiar a mano una categoría.** Lo he comprobado en el
código: desde la feature 34 (2026-10-18), al cambiar a mano la categoría de un
movimiento en `Movements` o en `Review`, sale una pregunta
(`src/features/category-rules/components/OtherMovementsQuestion.vue`, usada en
`ReviewView.vue:80` y `StatementView.vue:60`) que ofrece **crear una regla** con un
texto que puedes cambiar, y dice cuántos movería. Lo que pides ahora sale en el
mismo momento. Opciones:

- **(a) La nueva sustituye a la de la feature 34.** Al cambiar una categoría solo
  sale la lista de los de lo mismo, sin regla. Una regla se sigue pudiendo crear con
  `Create rule` en `Review` y desde `Rules`. Es lo coherente con lo que decidiste en
  el backend (la regla no respeta lo que desmarcas y repite los fallos en cada
  importación).
- **(b) Una sola pregunta con las dos cosas:** la lista para cambiar los que ya hay
  y, aparte, la opción de crear además la regla.
- **(c) Las dos preguntas, una detrás de otra.**

Sin tu respuesta no se puede seguir: cambia lo que hace la feature 34, que está
cerrada.

**Respuesta (2026-12-16): (a).** La nueva sustituye a la de la feature 34. El
borrador se aprobó tal cual el mismo día.

## Notas para el spec-author (no son decisiones del humano)

- Contrato: `../gastos-backend/docs/api-contract.md`, `GET /api/movements/:id/similar`
  (~línea 1694) y `PATCH /api/movements` (máximo 200 ids por petición).
- `matchText` es `null` en los `neutral` o si de la descripción no sale texto;
  entonces la lista viene vacía.
- La lista del backend va completa, sin paginar.
- Pasar a `"manual"` un movimiento puesto por regla hace que ninguna regla lo vuelva
  a mover: decirlo en la hoja.
