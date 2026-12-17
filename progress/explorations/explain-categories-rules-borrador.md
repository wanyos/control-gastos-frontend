# Borrador de la feature 48: explicar en `Rules` qué es una categoría y qué es una regla

Nombre interno propuesto: `explain-categories-rules`. Sin hoja de decisiones (`sdd`: no).
**Aprobado por el humano el 2026-12-17.**

`[humano]` = lo ha dicho él (idea 4 de `../docs/ideas-de-mejora.md` o el 2026-12-17).
`[leader]` = lo propongo yo.

## Qué quiero que pase

- La aplicación explica qué es una categoría, qué es una regla y cómo se relacionan. `[humano]`
- Va en `Rules`, plegada. `[humano]`

## Por qué lo quiero

- Hoy no lo explica ninguna pantalla, y no me quedaba claro. `[humano]`

## Cómo sabré que está bien

1. En `Rules`, debajo de la frase de arriba y encima de las reglas propuestas, hay una línea
   `What are categories and rules?`. `[leader]`
2. Al entrar está plegada; al pulsarla se abre y al volver a pulsarla se cierra. `[leader]`
3. Se puede leer aunque las reglas no hayan cargado o no haya ninguna. `[leader]`
4. Dice lo del apartado «El texto». `[leader]`

## El texto

Comprobado con `../gastos-backend/docs/api-contract.md` (líneas 294, 619-660, 722-840, 1933-1941).

- **Category.** What a movement was about, like `Supermercado` or `Gasolina`. Each movement has one
  at most.
- **Rule.** An instruction of yours: if the text of a movement contains these words, give it this
  category.
- **How they work together** (sin punto, como lo vio el humano)
  - When you import, your rules give the new movements their category.
  - If no rule matches, or two rules disagree, the import puts the movement in `Otros gastos` or
    `Otros ingresos`, unless it is already a linked transfer.
  - When you create or change a rule, it also picks up matching movements an import left in
    `Otros gastos` or `Otros ingresos`.
  - A category you choose by hand is never changed by a rule.
  - Deleting a rule doesn't change any movement.

## Qué NO quiero

- Tocar el backend ni cómo funcionan las reglas. `[leader]`
- Quitar ni cambiar la frase que ya hay arriba. `[leader]`
- Que recuerde si la dejé abierta. `[leader]`
