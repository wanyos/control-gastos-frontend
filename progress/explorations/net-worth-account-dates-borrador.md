# Borrador de la feature 46: cada cuenta de `Net Worth` enseña su propia fecha

Nombre interno propuesto: `net-worth-account-dates`. Sin hoja de decisiones (`sdd`: no): es
un arreglo pequeño y lo que hay que decidir está en esta página.

**De dónde sale cada frase:** `[encargo]` = venía en el encargo que pasó la sesión del
backend. `[leader]` = lo propongo yo.

## Qué es esa fecha

En `Net Worth`, abajo, en `Details`, cada banco tiene su tarjeta. Debajo del nombre de cada
cuenta pone `Data up to 16 Dec 2026`: «tengo movimientos de esta cuenta hasta ese día». Sirve
para saber si el saldo está al día o si falta importar un extracto.

Hoy todas las cuentas ponen 16 Dec 2026, porque la pantalla repite en todas la fecha más
reciente de toda la aplicación. Comprobado el 2026-12-16 contra `GET /api/last-imports` (las
fechas de cada cuenta se enseñaron en la conversación y no se guardan aquí).


## Qué quiero que pase

- Cada cuenta de `Net Worth` enseña la fecha de su último movimiento, no la de toda la
  aplicación. `[encargo]`

## Por qué lo quiero

- Con la misma fecha en todas, parece que una cuenta está al día cuando su último movimiento es
  de hace meses. `[encargo]`, con palabras del leader

## Cómo sabré que está bien

1. Dos cuentas con fechas distintas enseñan cada una la suya. `[encargo]`
2. Una cuenta sin ningún movimiento pone `No data yet` («todavía no hay datos»), el mismo
   texto que ya usa la ventana `Last imports`. `[leader]`
3. Si la consulta de las fechas falla, o no trae esa cuenta, la cuenta pone
   `Date not available` («fecha no disponible»). El total, los saldos y el resto de la
   pantalla se ven igual. Que la pantalla no deje de verse: `[encargo]`; el texto: `[leader]`
4. Mientras las fechas llegan, la pantalla no espera: se ve todo y el hueco de la fecha está
   vacío. `[leader]`
5. Después de importar, si `Net Worth` ya estaba cargada, las fechas se actualizan igual que
   los saldos. `[leader]`
6. La frase de arriba sigue con la fecha más reciente de toda la aplicación, y las inversiones
   siguen con `Valued …` y `Matures …`. `[encargo]`
7. En la aplicación, Revolut y Openbank enseñan su propia fecha. `[encargo]`

## Qué NO quiero

- Tocar el backend, importar nada ni cambiar datos. `[encargo]`
- Datos reales en el repositorio: los de los tests son inventados. `[encargo]`
- Cambiar ninguna cifra ni la ventana `Last imports`. `[leader]`

## Cómo se hace por dentro (decisión del leader)

`net-worth` no puede usar código de `import` (`docs/architecture.md`: la dependencia va solo
de `import` a `net-worth`, y lo que necesiten las dos se mueve a `shared/`). Así que la
consulta `GET /api/last-imports`, sus tipos y su comprobación pasan a `src/shared/`, y las
usan las dos. El store de `net-worth` pide las fechas a la vez que el patrimonio, con su
propio error.

## Comprobaciones al cerrar

- Tests de `Net Worth` para los puntos 1 a 6 (`pnpm vitest run src/features/net-worth src/features/import`).
- Los tests de navegador de la ventana `Last imports` siguen pasando (`e2e/last-imports.spec.ts`).
- `./init.sh` y `pnpm build` en verde.
- El punto 7 se mira en la aplicación, solo leyendo.
