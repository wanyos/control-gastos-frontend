# Borrador de la feature 44 — nombre propuesto `needs-attention-looked-at`

> Para que lo revise el humano. Cuando lo apruebe (con cambios o sin ellos), el
> leader lo pasa a `feature_list.json` como feature 44. Lo que no sale de su
> mensaje del 2026-12-07 va marcado **[propuesto por el leader]**.

**Nombre interno propuesto:** `needs-attention-looked-at` [propuesto por el leader].
No uso `checks`, aunque es como lo llama el backend (`/api/needs-attention/checks`),
porque `checks` ya es un término del harness con otro sentido (los comandos que
cierran una feature). Si prefieres otro nombre, dilo.

**Título:** Dar por mirado lo que no se puede resolver desde la app, y quitar esa marca

**Con hoja de decisiones (`sdd: true`)** [propuesto por el leader]: toca la
pantalla `Needs attention` en tres tipos, añade un apartado nuevo y dos peticiones
que escriben.

---

## Qué quiero que pase

- En cada elemento de los tres tipos que hoy no se pueden resolver desde la app
  (compras de MyInvestor sin certeza, movimientos de depósito dudosos y tramos sin
  datos), poder darlo por mirado, con una nota si quiero.
- Ver aparte lo que ya di por mirado y poder quitar la marca.
- Que lo demás se siga resolviendo como hasta ahora.
- Que la app no marque nada sola.

## Por qué lo quiero

Es la continuación de la idea 6 de `../docs/ideas-de-mejora.md`. Hoy hay 14
pendientes que no tienen forma de resolverse desde la app (9 compras de MyInvestor
sin certeza y 5 tramos sin datos en productos). Se quedan siempre en la lista y
esconden lo que de verdad es nuevo. El backend ya permite darlos por mirados (su
feature 73, 2026-12-06).

## Cómo sabré que está bien

1. En cada compra de MyInvestor sin certeza, cada movimiento de depósito dudoso y
   cada tramo sin datos de la pantalla `Needs attention` hay una forma de darlo por
   mirado.
2. Al darlo por mirado puedo escribir una nota, o no escribir nada.
3. Al darlo por mirado, sale de la lista de pendientes, el total de pendientes baja
   en uno y el elemento aparece en un apartado aparte de lo ya mirado.
4. En el apartado de lo ya mirado veo cada elemento con su nota (si la puse) y el
   día en que lo marqué. [propuesto por el leader: la fecha la da el backend]
5. Desde el apartado de lo ya mirado puedo quitar la marca, y el elemento vuelve a
   la lista de pendientes y al total.
6. Los otros cuatro tipos (dudosos de cuenta propia, traspasos por enlazar,
   descuadres y filas sin leer) se siguen resolviendo como hasta ahora y no tienen
   forma de darlos por mirados.
7. Nada se da por mirado ni se desmarca sin que yo lo pida: abrir la pantalla o
   importar no marca nada.
8. Si un tramo sin datos que marqué cambia (llega el archivo de un mes de en medio
   y el tramo se parte o se acorta), lo que queda vuelve a salir como pendiente.
   [propuesto por el leader: es como funciona el backend; la app solo lo enseña]
9. Si algo marcado se resuelve solo (llega la foto del mes que faltaba), deja de
   salir también en el apartado de lo ya mirado. [propuesto por el leader: lo hace
   el backend; no es la app marcando nada]
10. Si no se puede guardar o quitar una marca, la pantalla lo dice y el elemento se
    queda donde estaba. Si la lista había cambiado mientras tanto (alguien ya lo
    había marcado o ya no existe), lo dice y la vuelve a leer. [propuesto por el
    leader]
11. Si no he dado nada por mirado, el apartado de lo ya mirado no sale o dice que
    está vacío. [propuesto por el leader]
12. Con mis datos de hoy: 14 pendientes de esos tipos (9 compras de MyInvestor sin
    certeza y 5 tramos sin datos) y nada dado por mirado. (Comprobado por el leader
    el 2026-12-07 con `curl http://localhost:3000/api/needs-attention` → `total: 14`,
    `uncertainPurchases` 9, `gaps` 5, `checked.total` 0.)
13. Textos en inglés, en el tema oscuro, y `./init.sh` y `pnpm build` en verde.
    [propuesto por el leader]: estándar del proyecto

## Qué NO quiero / límites

- Que la app marque nada sola.
- Cambiar cómo se resuelven los otros cuatro tipos.
- Cambiar ninguna suma ni ninguna cifra de otras pantallas. [propuesto por el
  leader: el backend garantiza que la marca no cambia sumas]
- Tocar el apartado `Needs attention` del informe de la importación: lo marcado ya
  no sale ahí ni cuenta, porque lo aparta el backend. [propuesto por el leader]
- Editar la nota de una marca ya puesta: el backend no lo permite; para cambiarla,
  se quita la marca y se vuelve a poner. [propuesto por el leader]

## Lo que NO sé y delego en el agente

- Dónde va el apartado de lo ya mirado (al final de la misma pantalla, plegado, o
  en otro sitio) y cómo se pide la nota (un campo que se abre al marcar, una
  ventana…). [propuesto por el leader]
- Si dar por mirado o quitar la marca pide confirmación o se hace con un clic.
  [propuesto por el leader]
- Los textos exactos en inglés, con su traducción en la hoja de decisiones.

---

## Notas para el spec-author (no son decisiones del humano)

- Contrato: `../gastos-backend/docs/api-contract.md`, bloque `checked` de
  `GET /api/needs-attention` (~línea 3284), `POST /api/needs-attention/checks`
  (~3499) y `DELETE /api/needs-attention/checks/:id` (~3592).
- La respuesta de `GET /api/needs-attention` ya trae `checked` hoy. **Comprobado por el leader el 2026-12-07 en el navegador: la pantalla de la F43 sigue funcionando con ese campo (14 pendientes, consola sin errores).** Antes decía: el leader **no
  ha comprobado** que la pantalla de la F43 siga funcionando con ese campo nuevo;
  hay que comprobarlo antes de nada.
- Hoy hay 0 movimientos de depósito dudosos en la base real: ese tipo solo se puede
  probar con datos inventados.
