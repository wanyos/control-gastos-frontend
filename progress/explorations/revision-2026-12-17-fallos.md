# Fallos de comportamiento que los tests no ven — 2026-12-17

**Qué se hizo.** Se leyeron los stores, las vistas y los textos de `src/`, y cada sospecha
se probó con un spec temporal (Vitest, `fetch` simulado, datos inventados; ya borrado).
Cada test afirmaba lo correcto, así que **un test en rojo es el fallo reproducido**.
Resultado: 15 tests, 14 en rojo y 1 de control en verde.

**Qué no se hizo.** No se cambió código. El backend estaba apagado
(`curl localhost:3000/api/accounts` no conectó), así que nada se ha visto con datos reales
ni en un navegador. Lo que se dice del backend sale de su `docs/api-contract.md`, leído, no
ejecutado.

| # | Fallo | Gravedad | Dónde |
|---|---|---|---|
| 1 | `Undo` no hace nada en `Movements` con un filtro de categoría puesto | **Alta** | `statement/store.ts:459` |
| 2 | Las compras de MyInvestor se ven como gasto que cuenta, pero no están en las cifras | **Alta** | `statement/components/StatementRow.vue:226` |
| 3 | Tras importar, dice que los movimientos «esperan tu revisión», y ya están confirmados | **Media** | `import/summary.ts:54` |
| 4 | La lista se queda en «Loading…» sin fin si cambias de mes o página durante una escritura | **Media** | `statement/store.ts:416`, `review/store.ts:249` |
| 5 | Si se pierde la respuesta al guardar o borrar una regla, afirma que no se guardó nada | **Media** | `category-rules/rules.ts:263`, `:286`, `:298` |
| 6 | «Vuelve a contar en las sumas», dicho de dinero entre tus cuentas, que no vuelve a contar | **Media** | `transfers/pairs.ts:111`, `:127`; `statement/actions.ts:71` |
| 7 | El número de `Review` en el menú sube de más con cada `Undo` | **Baja** | `review/store.ts:288` |
| 8 | Si falla `Close everything pending…`, su ventana no dice nada | **Baja** | `review/views/ReviewView.vue:339` |
| 9 | Mientras carga un mes, las cifras son las del mes anterior con el nombre del nuevo | **Baja** | `statement/views/StatementView.vue:31` |
| 10 | Una búsqueda a medio escribir vuelve sola después de `Clear filters` | **Baja** | `StatementFilterBar.vue:124`, `ReviewFilterBar.vue:144` |

Las rutas de la tabla son relativas a `src/features/`.

---

## Reproducido

### 1. `Undo` no hace nada en `Movements` con un filtro de categoría — Alta

**Pasos.** `Movements` → marca `Uncategorized` (o elige una `Category`) → cambia la
categoría de una línea. La línea desaparece, como se decidió, y arriba sale
`Categorized as … [Undo]`. Pulsa `Undo`: no pasa nada, ni deshace ni avisa.

**Por qué.** `undoLast` (`src/features/statement/store.ts:515`) llama a `write`, que busca
la línea en la pantalla y, si no está, sale sin decir nada (`:459-460`). Con el filtro
puesto la línea ya no está nunca.

**Va contra lo decidido.** `specs/21-statement-fix-category/decisions.md`, punto 3: la línea
que se va «sigue recuperable con `Undo`, que se queda en pantalla».

**Prueba.** La vista montada, con un backend simulado que aplica el filtro. Se esperaban dos
`PATCH` (el cambio y el contrario):

```
✓ CONTROL sin filtro: Undo manda el PATCH inverso
× filtro Uncategorized   | PATCH: [ '{"categoryId":2}' ] | aviso: Categorized as Groceries  Undo
× filtro Category=Food   | PATCH: [ '{"categoryId":2}' ] | aviso: Categorized as Groceries  Undo
  AssertionError: expected [ { method: 'PATCH' } ] to have a length of 2 but got 1
```

**Por qué no lo ven los tests.** Los de `Undo` son sin filtro; los de filtro no pulsan
`Undo`. En `Review` no pasa: allí se deshace por id.

### 2. Las compras de MyInvestor parecen gasto que cuenta — Alta

**Pasos.** `Movements` → un mes con una compra de fondo o ETF en la cuenta de MyInvestor que
no hayas marcado a mano.

**Qué se ve.** La compra sale en blanco, sin tachar y sin ninguna palabra que la distinga,
pero `Money out` no la incluye. La frase de debajo dice que las cifras solo dejan fuera lo
etiquetado `Transfer` o `Not counted` y casi todo lo de los depósitos. Con `Hide what does
not count` marcada, la compra sigue en la lista. Sumando las líneas, el mes no cuadra y nada
explica por qué.

**Por qué.** Desde su feature 71 (2026-11-10) el backend no cuenta esas compras y lo dice en
`investmentPurchase`, en cada movimiento. El frontend no lee ese campo: `parseMovement`
(`src/shared/movements.ts`) lo descarta y `isLeftOut`
(`src/features/statement/components/StatementRow.vue:226`) no lo conoce. La frase está en
`MonthTotals.vue:96`.

**Prueba.** Una compra inventada de 300 € con `investmentPurchase: { certain: true }`, los
`totals` a cero (lo que manda el contrato) y la casilla marcada:

```
× ETC INVENTADO METAL @ 3 · MyInvestor · Uncategorized · -300,00 €
  clases: … text-ink-strong  (se esperaba line-through)
  Money out: 0,00 €
```

**Ya apuntado en parte.** `../gastos-backend/docs/roadmap.md` (F71) dice que el frontend
«puede leer» el campo. No está en los cabos sueltos de este proyecto, ni consta que la
pantalla dice algo falso mientras tanto. Que la misma frase no mencione el dinero entre tus
cuentas sí se dijo en la hoja de la F35, y no se cuenta aquí.

### 3. «Waiting for your review» tras importar, cuando ya está todo confirmado — Media

**Pasos.** Importa archivos con movimientos nuevos y lee el informe.

**Qué se ve**, en la misma ventana:

```
39 new movements are waiting for your review
Closed: 41 movements confirmed, 5 given a category.
```

La primera frase es falsa: desde el 2026-10-16 cada importación acaba confirmando todo lo
pendiente, y al ir a `Review` no hay nada. Solo es verdad si ese último paso falla o faltan
las dos categorías genéricas (`closing: null`).

**Por qué.** `reviewSentence` (`src/features/import/summary.ts:54`) mira `importedCount` y
no `closing`. Es de la F13, anterior a ese paso.

**Prueba.** `ImportSummary` e `ImportDetails` montados con el `FULL_REPORT` de los propios
tests; la salida es la de arriba. `docs/guia-de-uso.md:1842` repite la frase.

### 4. La lista se queda en «Loading…» sin fin — Media

**Pasos en `Movements`.** `Select movements` → marca líneas → `Exclude from totals` y, antes
de que conteste, `Previous`. Pasa igual tras decir que sí a «Change N movements» (F45).
**En `Review`.** `Confirm` en una fila y, antes de que conteste, `Next`.

**Qué se ve.** Todo ha contestado bien, pero queda `Loading August 2026…` sin lista y sin
error, hasta que cambias otra vez de mes, de página o de filtro.

**Cuándo ocurre.** Solo si la escritura contesta **mientras** la lista nueva está en camino.
Con el backend en el mismo ordenador es una ventana corta; crece con lotes grandes. Los
botones de mes y de página no se bloquean durante la escritura.

**Por qué.** Al terminar la escritura, `refreshQuietly` (`statement/store.ts:416`,
`review/store.ts:249`) sube `loadRun`. La carga en curso ve que ya no es la última y no
apaga `isLoading` (`statement/store.ts:269`, `review/store.ts:137`); `refreshQuietly`
tampoco lo apaga.

**Prueba.** Las vistas montadas, con las respuestas retenidas y soltadas en ese orden:

```
× Movements, Exclude from totals  | loading: Loading August 2026… | filas: 0 | error: false
× Movements, sí a los parecidos   | loading: true | filas: 0
× Review, Confirm y Next          | loading: true | filas: 0
```

**No es el cabo 48.** Comparte el contador `loadRun`, pero allí se para `Load more` (que
necesita más de 200 movimientos en un mes) y aquí desaparece la lista entera, con un camino
desde la pantalla.

### 5. «Nothing was saved» cuando la regla sí se guardó — Media

**Pasos.** `Create rule` (o borrar una regla) y que se pierda la respuesta: el backend se
reinicia, se corta la conexión o tarda más de 30 s.

**Qué se ve.** `Couldn't reach the server. Nothing was saved.`, o al borrar
`Couldn't delete the rule. Nothing changed.`. La regla puede estar guardada y haber movido
movimientos. No se vuelve a pedir la lista ni se avisa a `Movements` y `Review`, que se
quedan con las categorías viejas. Si lo intentas otra vez, el contrato contesta 409 y dirá
`Nothing was saved: another rule already uses that text.`

**Por qué.** `ruleErrorMessage`, `deleteErrorMessage`, `wroteNothing` y `needsRulesReload`
(`src/features/category-rules/rules.ts:263`, `:286`, `:298`, `:304`) dan por hecho que un
fallo de red significa que no se escribió.

**Prueba.** Un `fetch` simulado que guarda la regla y corta antes de contestar:

```
× crear  | guardadas en el backend: 1 | dice: Couldn't reach the server. Nothing was saved.
         | avisa a Movements/Review: false
  borrar | en el backend: 0           | dice: Couldn't delete the rule. Nothing changed.
```

**Sobre la decisión.** El texto está en `specs/17-category-rules/requirements.md:133`. Pero
el cabo 9 (2026-10-16) corrigió esta misma idea para los movimientos, «porque la escritura
pudo llegar y perderse solo la respuesta», y las reglas se quedaron sin corregir.

### 6. «Vuelve a contar» dicho de dinero entre tus cuentas — Media

**Pasos (a).** `Transfers` → `Unlink` en una pareja cuyo concepto lleva tu nombre o un texto
de `My accounts` que no sea solo el nombre de un banco. La ventana dice `Both movements will
count in your totals again.` y el aviso, `Pair unlinked. Its two movements count in your
totals again.`
**Pasos (b).** `Movements` → selecciona un movimiento `Between your accounts` que además esté
marcado `Not counted` → `Include in totals`. Dice `1 movement back in totals`.

**Por qué es falso.** Según el contrato (§ Movimientos entre tus cuentas en las sumas), un
movimiento reconocido como tuyo **no cuenta** aunque no tenga pareja ni marca. Los textos son
de las F22 y F24, anteriores a esa regla, y solo miran la marca
(`src/features/transfers/pairs.ts:103-127`, `src/features/statement/actions.ts:71`).

**Prueba.**

```
× (a) notice: Pair unlinked. Its two movements count in your totals again.
× (b) aviso: 1 movement back in totals
      fila:  TRANSF /TITULAR INVENTADO · Between your accounts · -400,00 €   Money out: 0,00 €
```

En (b) el aviso y la fila se contradicen en la misma pantalla. En (a) está comprobado que el
texto sale siempre que no hay marcas; que esos movimientos sigan sin contar está leído en el
contrato, no ejecutado. `GET /api/transfers` no dice si un movimiento es tuyo, así que ahí la
pantalla no puede saberlo: la frase no debería afirmarlo.

### 7. El número de `Review` en el menú sube de más — Baja

**Pasos.** `Review` con `Uncategorized` puesto (u otro filtro que la categoría cambie) → da
categoría a una fila → `Undo`. Repite.

**Qué se ve.** El número del menú sube 1 con cada `Undo`, aunque nada ha entrado ni salido de
pendiente. Se corrige al quitar los filtros, al importar o al recargar.

**Por qué.** `applyUpdated` (`src/features/review/store.ts:288-290`) suma 1 cuando vuelve una
fila pendiente que no está en pantalla, suponiendo que venía de estar confirmada. Con filtros
puestos, `adoptPage` no corrige el número (`:120`).

**Prueba.** `número del menú: al empezar y tras cada Undo [ 7, 8, 9 ] | el backend dice 7`.

**Por qué es baja.** `Review` suele estar vacío desde que la importación confirma todo.

### 8. `Close everything pending…` falla y su ventana no dice nada — Baja

**Pasos.** `Review` → `Close everything pending…` → `Yes, close everything`, con el servidor
caído.

**Qué se ve.** La ventana sigue abierta, igual que antes. El error está escrito en la página,
**detrás** de la ventana. Solo se ve al cancelar.

**Por qué.** `ReviewView.vue:339` cierra solo si fue bien, y `ConfirmAllDialog.vue` no tiene
dónde enseñar un error (la ventana de reglas sí).

**Prueba.** `ventana abierta: true | dentro dice «reach the server»: false | detrás: Couldn't
reach the server. Reloading, to be sure of what was written.`

### 9. Cifras del mes anterior con el nombre del nuevo — Baja

**Pasos.** `Movements` con un filtro → `Previous`, con el servidor lento.

**Qué se ve.** Hasta que contesta, el rótulo ya dice `August 2026` y la lista se quita, pero
`Money in`, `Money out` y `Difference` son los de septiembre. La línea del filtro afirma
`5 movements match these filters in August 2026`, con el recuento de septiembre. Con el
backend en el mismo ordenador dura un instante; con uno que no responde, hasta 30 s.

**Por qué.** Las cifras se pintan con `v-if="store.result"` (`StatementView.vue:31`), que
guarda el mes viejo durante la carga; la lista sí mira `isLoading` (`:126`).

**Prueba.** La vista montada con agosto retenido: `August 2026 | 59.096,42 € | 5 movements
match these filters in August 2026 …`, siendo 59.096,42 € (dato inventado) el de septiembre.

### 10. Una búsqueda vuelve sola tras `Clear filters` — Baja

**Pasos.** En `Movements` o `Review`, con otro filtro puesto, escribe en `Search` y pulsa
`Clear filters` antes de 350 ms.

**Qué se ve.** Los filtros se quitan y un momento después la búsqueda se aplica sola.

**Por qué.** `Clear filters` no cancela el temporizador de la búsqueda
(`StatementFilterBar.vue:50` y `:124`; `ReviewFilterBar.vue:79` y `:144`).

**Prueba** (en `StatementFilterBar`; en `ReviewFilterBar` el código es el mismo, leído y no
ejecutado): emite `q: ""` y después `q: "luz"`.

---

## Posible, sin comprobar

- **`Overview`, recuento de lo que no tiene categoría.** La frase «X € … (…, N movements)»
  pide `transfer=none&excluded=none` (`src/features/overview/service.ts`). Por el contrato,
  esa consulta incluye compras de MyInvestor y dinero entre tus cuentas sin categoría: no
  suman en X, pero contarían en N. Haría falta un mes real que mezcle ambas cosas, con el
  backend encendido.

## Mirado y sin fallo

- **Cambio de año y fechas.** Leídos `shiftMonth`, `monthRange`, los 12 y los 24 meses de
  `Overview`, el cambio entre mes y año de `Expenses by category` y `formatDate` (en UTC). No
  encontré ningún fallo para enero de 2027. Es lectura: no escribí tests nuevos de esto.
- **Dinero.** Sumas y porcentajes van en céntimos enteros; no encontré ninguna cuenta con
  decimales ni un redondeo doble.

## Descartado por estar ya decidido o apuntado

- `Expenses by category` no se actualiza al importar con la pantalla abierta:
  `specs/37-expenses-by-category/decisions.md`, punto 4.
- El número de dudosos junto a `Transfers` no cambia al guardar en `My accounts`:
  `specs/36-own-accounts-table/decisions.md`.
- El aviso de grupos dudosos de `Movements`, y las categorías, se piden una vez por sesión:
  requisito de las F23, F15 y F20.
- `Load more` parado: cabo 48.
