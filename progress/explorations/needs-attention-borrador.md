# Borrador de la feature 43 — `needs-attention`

> Para que lo revise el humano. Cuando lo apruebe (con cambios o sin ellos), el
> leader lo pasa a `feature_list.json` como feature 43. Lo que no sale de su
> mensaje del 2026-12-02 va marcado **[propuesto por el leader]**.
> Las dos preguntas del final las tiene que contestar él antes de seguir.

**Título:** Ver, después de cada importación y en cualquier momento, lo que necesita que lo mire yo

**Con hoja de decisiones (`sdd: true`)** [propuesto por el leader]: toca el informe de
la importación, una pantalla o sitio nuevo y los enlaces a otras dos pantallas.

---

## Qué quiero que pase

- Al terminar una importación, ver si ha entrado algo que mirar y qué es.
- Poder ver en cualquier momento todo lo pendiente, en un solo sitio.
- Desde cada elemento, llegar a donde se resuelve hoy (decir si un movimiento es
  mío, marcar un aviso como revisado, enlazar un traspaso).
- Que la app no resuelva nada sola.

## Por qué lo quiero

Idea 6 de `../docs/ideas-de-mejora.md`: que la revisión de movimientos dudosos no se
haga una sola vez, sino después de cada import. «Puede darse el caso de que hoy
hagamos esta revisión, tomemos las medidas oportunas, no lo hacemos más, dentro de
dos meses aparece un movimiento que puede causar fuga de datos, no hay nada para
impedirlo.» El backend ya lo calcula (su feature 72, 2026-12-02).

## Cómo sabré que está bien

1. Al terminar una importación, el informe dice cuántas cosas nuevas hay que mirar
   y cuántas quedan pendientes en total, y enseña las nuevas agrupadas por tipo.
2. Si la importación no trajo nada nuevo, el informe lo dice; si quedan cosas
   pendientes de antes, dice cuántas. [propuesto por el leader]
3. Si el backend no pudo calcular qué hay que mirar, el informe lo dice con
   palabras («no se pudo comprobar»), nunca «no hay nada que mirar», y la
   importación se ve guardada igual que siempre. [propuesto por el leader]
4. Hay un sitio de la app donde veo todo lo pendiente, separado en los siete tipos
   que da el backend, con el total. Un tipo sin nada no se enseña.
   [propuesto por el leader: ocultar los tipos vacíos]
5. Desde el informe de la importación se puede ir a ese sitio.
   [propuesto por el leader]
6. Un movimiento dudoso de cuenta propia y un traspaso por enlazar llevan a la
   pantalla `Transfers`, que es donde se resuelven hoy.
6b. Un descuadre de saldo y una fila que no se pudo leer se pueden marcar como
   revisados desde la propia lista, y al hacerlo dejan de salir. Nunca se marcan
   solos. (Respuesta del humano a la pregunta A, 2026-12-03: opción (a).)
7. Las compras de MyInvestor sin certeza, los depósitos dudosos y los tramos sin
   datos se ven en la lista con una frase que dice que hoy no se pueden resolver
   desde la app, sin botón ni enlace que no lleve a nada. [propuesto por el leader]
7b. Un depósito dudoso lleva además a `Movements`, abierta en el mes de ese
   movimiento, para verlo junto a los demás de ese mes. [decidido por el leader,
   delegado por el humano el 2026-12-03: es el único sitio de la app donde hoy se
   ve ese movimiento marcado como dudoso; allí tampoco se resuelve, y la frase del
   punto 7 lo sigue diciendo]
8. Lo que resuelvo deja de salir la siguiente vez que abro la lista.
9. Si no hay nada pendiente, la lista lo dice.
10. Si la consulta falla, la lista dice que no se pudo cargar y deja reintentar.
    [propuesto por el leader]
11. Con mis datos de hoy salen 14 pendientes: 9 compras de MyInvestor sin certeza y
    5 tramos sin datos en productos. (Comprobado por el leader el 2026-12-03 con
    `curl http://localhost:3000/api/needs-attention` → `total: 14`,
    `uncertainPurchases` 9, `gaps` 5, el resto 0. Los 5 tramos son de 4 productos:
    dos de `Cartera Indi`, uno de `Fondo Inversión inmobiliario`, uno de
    `etf fondo fisical oro` y uno de `saving-account` de Trade Republic.)
12. Textos en inglés, en el tema oscuro, y `./init.sh` y `pnpm build` en verde.
    [propuesto por el leader]: estándar del proyecto

## Qué NO quiero / límites

- Que la app resuelva nada sola.
- Cambiar ninguna suma ni ninguna cifra de otras pantallas. [propuesto por el
  leader: el backend garantiza que esta consulta no las cambia]
- Cambiar cómo se resuelve hoy cada cosa en `Transfers`. [propuesto por el leader]
- Inventarse una forma de resolver las compras sin certeza, los depósitos dudosos
  o los meses sin dato: «de momento se quedan ahí».

## Lo que NO sé y delego en el agente

- Dónde vive el sitio con todo lo pendiente (una pantalla nueva en el grupo de
  abajo del menú, junto a `Review` y `Transfers`, o en otro sitio) y si el menú
  enseña el número de pendientes. Que lo proponga en la hoja de decisiones.
  [propuesto por el leader]
- Cómo se ve cada elemento de la lista (qué datos de cada movimiento, de cada
  aviso, de cada mes sin dato). [propuesto por el leader]
- Si el enlace a `Transfers` lleva al movimiento concreto o solo a la pantalla.
  [propuesto por el leader]

---

## Dos preguntas que solo puedes contestar tú

**A. Marcar un aviso como revisado.** Dices «llegar a donde se resuelve hoy (…
marcar un aviso como revisado)». **Hoy el frontend no tiene ningún sitio para eso.**
Lo he comprobado: ningún archivo de `src/` llama a `/api/import/warnings`. Los
descuadres de saldo y las filas que no se pudieron leer solo se ven en el informe
de la importación, sin botón. El backend sí sabe marcarlos como revisados
(`PATCH /api/import/warnings/...`). Opciones:
- (a) Esta feature añade el botón «marcar como revisado» en esos dos tipos.
- (b) Se ven en la lista sin botón, como las compras sin certeza, y el botón va
  en otra feature.

**Respuesta (2026-12-03): (a).** Pasa al punto 6b.

**B. Los depósitos dudosos.** Comprobado el 2026-12-03 en el código: un movimiento
de depósito dudoso se ve **en `Movements`**, en su mes, con las palabras en ámbar
(`StatementRow.vue:213`). `Investments` no enseña movimientos: enseña cada producto
y, si no puede calcular su ganancia, el motivo (por ejemplo «several possible
payments in your statement»), que es algo relacionado pero no la misma lista. Hoy
hay **0** depósitos dudosos en tu base, así que no se puede ver ninguno en
pantalla.

**Respuesta (2026-12-03):** el humano lo delega en el leader. Decisión del leader:
lleva a `Movements`, en el mes del movimiento (punto 7b).
