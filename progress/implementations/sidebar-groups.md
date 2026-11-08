# sidebar-groups — implementación

> **Segunda pasada (2026-11-08).** El humano cambió el orden del grupo `Manage` a
> Review, Transfers, My accounts, Rules, para que My accounts siga justo debajo de
> Transfers como decidió en la F36. El leader actualizó la F41 en
> `feature_list.json` (check 2). En esta pasada he cambiado el orden, he
> renombrado ese test, y el test de la F36 vuelve a llamarse
> `lists My accounts in the menu right below Transfers`. `feature_list.json` no lo
> he tocado en esta pasada. `./init.sh --checks 36` vuelve a dar 9 de 9.

## Archivos modificados / creados

- `src/router/index.ts`: rutas en el orden del menú (Net Worth, Overview, Expenses
  by category, Movements, Investments, Review, Transfers, My accounts, Rules);
  campo nuevo `meta.inManageGroup` en las cuatro últimas y `inManageGroup:
  boolean` en `NavEntry`. Comentario de la cabecera actualizado. Las rutas, sus
  direcciones y `HOME_ROUTE_NAME` no cambian.
- `src/shared/components/AppSidebar.vue`: el `<nav>` tiene dos `<div>`, uno por
  grupo (`data-test="nav-group-data"` y `nav-group-manage`). El segundo lleva
  `role="group"` y `aria-label="Manage"`, una `<hr>` (`data-test="nav-divider"`,
  `border-t border-ink-on-dark/40`, visible siempre) y el título `Manage`
  (`data-test="nav-group-title"`, `text-2xs font-semibold uppercase
  text-ink-on-dark/70`, `hidden md:block`). Cada enlace y sus dos números
  (`ReviewCountBadge`, `DoubtfulOwnershipCountBadge`) quedan igual que antes.
- `src/assets/theme-dark.css`: dos líneas `contrast:` nuevas en «Sidebar»: el
  título (`--ink-on-dark/70 on --surface-inverse >= 4.5`) y la línea
  (`--ink-on-dark/40 on --surface-inverse >= 3`). Comprobado que la segunda se
  mide de verdad: con `/10` el test `theme-dark.spec.ts` falla (1,28 < 3); con
  `/40` pasa.
- `src/shared/components/__tests__/AppSidebar.spec.ts` (nuevo): los cuatro tests
  de los `checks`.
- `src/router/__tests__/router.spec.ts`: orden nuevo en `declares the nine
  navigable routes…` y `exposes one navigation entry…` (más el reparto en grupos);
  `inManageGroup` en los `toEqual`; Investments pasa a ser la última del grupo de
  arriba; `lists My accounts in the menu right below Transfers` conserva su nombre
  y su comprobación (posición de `own-accounts` = la de `transfers` + 1).
- `e2e/own-accounts-table.spec.ts` (Transfers `nth(6)`, My accounts `nth(7)`),
  `e2e/expenses-by-category.spec.ts` (Overview `nth(1)`, Expenses by category
  `nth(2)`), `e2e/transfer-pairs-review.spec.ts` (Transfers `nth(6)`, Rules
  `nth(8)`): posiciones `nav a` ajustadas al orden nuevo.
- `feature_list.json`: en la primera pasada, F41 `pending` → `in_progress` (solo
  el estado). Los `checks` no los he tocado.
- `progress/current.md`: feature en curso y plan.

## Decisiones tomadas

- Qué entrada va en qué grupo lo dice la ruta (`meta.inManageGroup`), igual que
  `meta.label` y `meta.icon`: el menú sigue saliendo solo de `src/router/index.ts`.
  El orden dentro de cada grupo es el del array de rutas, que pone las cuatro de
  `Manage` al final, así que el orden de `navEntries` sigue siendo el del menú
  (los tests de `AppShell.spec.ts` que lo comparan no cambian).
- Un solo `<nav aria-label="Main">` con los dos grupos dentro, para que `nav a`
  siga listando las nueve entradas en el orden de la pantalla.
- Con la barra estrecha el título se oculta con `hidden md:block`, el mismo corte
  que ya usan los nombres de las entradas (`hidden md:inline`); la línea no lleva
  ninguna clase de corte. El grupo conserva su nombre para lectores de pantalla
  por el `aria-label`.
- Colores solo con tokens: `ink-on-dark` con opacidad sobre `surface-inverse`,
  como el resto de la barra. La app es solo oscura (`docs/conventions.md`), así
  que no hay variante clara que pintar.
- No se ha tocado el botón `Import`, ni ninguna pantalla.

## Trazabilidad (solo SDD)

No es SDD. Los `checks` apuntan a:
- Arriba, las cinco → `lists the five data screens first, in order`
- Abajo, con línea y `Manage` → `lists Review, Transfers, My accounts and Rules under Manage, after a divider`
- Números de Review y Transfers → `keeps the Review and Transfers counts in the Manage group`
- Barra estrecha → `keeps the divider and hides the Manage title when the sidebar shows only icons`
- Pantallas, direcciones y Net Worth de inicio sin cambiar → `router.spec.ts`
  (`resolves %s to a component`, `sends the root path to the net worth home`) y
  las direcciones de cada enlace en los dos primeros tests de `AppSidebar.spec.ts`.

## Documentos actualizados

`git grep -n -i "below Transfers\|debajo de .Transfers\|below Overview\|debajo de .Overview\|orden del menú\|sidebar order\|Array order\|navEntries\|nth("`
fuera de `progress/` y `specs/`, y otro con «menú / sidebar / barra lateral» en
`docs/`. Tras la segunda pasada,
`git grep -n "Rules, My accounts\|Rules and My accounts\|last of the .Manage\|última del grupo\|My accounts last"`
fuera de `progress/` y `specs/` no devuelve nada. Corregido:
- `docs/guia-de-uso.md:78`: el orden de las nueve entradas, ahora en dos grupos
  (`Review`, `Transfers`, `My accounts`, `Rules` en el de abajo).
- `docs/architecture.md:55`: `meta.inManageGroup` junto a `meta.label/meta.icon`.

Sin tocar a propósito, porque siguen siendo verdad: `docs/guia-de-uso.md:330` y
`docs/architecture.md:222` («justo debajo de `Overview`»), `docs/guia-de-uso.md:1558`
y `docs/architecture.md:245-246` («`My accounts` justo debajo de `Transfers`»).
`docs/roadmap.md:331` («`Transfers`… justo debajo de `Rules`») es la nota de
cierre de la F24, histórica.

## Prueba real (si la feature lee datos de fuera)

No aplica: la feature no lee datos nuevos de fuera. Los tests mockean `fetch` de
las dos consultas de los números, con valores inventados (7 y 3).

## Último ./init.sh

Segunda pasada (con el orden nuevo): exit 0.

```
[OK]    feature_list.json válido (41 features)
[OK]    Specs presentes para features sdd con estado no-pending
[OK]    Type check OK (tsc sin errores)
[OK]    OK: pnpm lint:oxlint:check
[OK]    OK: pnpm format:check
 Test Files  134 passed (134)
      Tests  2167 passed | 1 expected fail (2168)
[OK]    Todos los tests pasan
[OK]    Cabeceras Archivos: de 28 tasks.md: ninguna declara dos rutas que solo se distingan en mayúsculas y minúsculas
[OK]    OK: pnpm type-check (vue-tsc --build, incluye los .vue)
[OK]    E2E smoke verde (chromium)
[OK]    Entorno listo. Puedes empezar a trabajar.
```

`pnpm build`: exit 0.

En la primera pasada (orden anterior), un `./init.sh` salió con exit 1 por un
solo e2e ajeno al menú:
`e2e/action-notice-in-view.spec.ts:1536 › opening the rule dialog in Movements
from a line partly behind the notice does not move the page`
(`Expected: 3028`, `Received: 3027`). Lanzado solo 5 veces: 5 de 5 en verde; el
`./init.sh` siguiente, exit 0. En esta segunda pasada no ha fallado. No he
comprobado si ese fallo de 1 píxel pasa también sin esta feature.

## Último ./init.sh --checks (si la feature tiene checks)

```
=== --checks 41
[INFO]  Feature: F41 sidebar-groups
[OK]        exit 0
[OK]        exit 0
[OK]        exit 0
[OK]        exit 0
[OK]    Checks: 4 de 4 en verde.
exit=0
=== --checks 36
[INFO]  Feature: F36 own-accounts-table
[OK]        exit 0   (x9)
[OK]    Checks: 9 de 9 en verde.
exit=0
=== --checks 37
[INFO]  Feature: F37 expenses-by-category
[OK]        exit 0   (x14)
[OK]    Checks: 14 de 14 en verde.
exit=0
```

## Sugerencias fuera de scope (NO aplicadas)

- Los tests unitarios ven la barra estrecha por las clases (`hidden`,
  `md:block`), porque jsdom no aplica CSS. No lo he mirado en un navegador a las
  dos anchuras; un e2e con dos tamaños de ventana lo comprobaría de verdad.
