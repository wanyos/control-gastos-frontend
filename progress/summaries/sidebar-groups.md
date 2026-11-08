# Resumen — feature 41 `sidebar-groups`

Fecha de cierre: 2026-11-08
Intención original: `feature_list.json` → feature `sidebar-groups`, bloque `intent`
Spec (si SDD): no es SDD.

## Qué hace ahora la app que antes no

El menú de la izquierda ahora tiene dos grupos. Arriba están las cinco pantallas para ver
tus datos: Net Worth, Overview, Expenses by category, Movements e Investments. Debajo, tras
una línea y con el título pequeño `Manage`, están las cuatro donde cambias o revisas cosas:
Review, Transfers, My accounts y Rules. Antes las nueve entradas iban mezcladas en una sola
lista.

## Por dónde se toca (puntos de entrada)

| Cómo se usa | Código |
| --- | --- |
| Marca una ruta para el grupo `Manage` (`meta.inManageGroup`) | [index.ts:33](../../src/router/index.ts#L33) |
| Lista de rutas: su orden es el orden del menú | [index.ts:59](../../src/router/index.ts#L59) |
| Lo que lista el menú (`navEntries`, ahora con `inManageGroup`) | [index.ts:127](../../src/router/index.ts#L127) |
| Reparto de las entradas en los dos grupos | [AppSidebar.vue:95](../../src/shared/components/AppSidebar.vue#L95) |
| El menú con los dos grupos, la línea y el título | [AppSidebar.vue:20](../../src/shared/components/AppSidebar.vue#L20) |

## Dónde está el código

### Rutas y entradas del menú

| Qué hace | Dónde |
| --- | --- |
| Las cuatro rutas de `Manage` van al final, con `inManageGroup: true` | [index.ts](../../src/router/index.ts) → `routes` |
| Tipo de cada entrada, con el campo nuevo | [index.ts](../../src/router/index.ts) → `NavEntry` |
| Saca `inManageGroup` de la ruta (`false` si no lo trae) | [index.ts](../../src/router/index.ts) → `navEntries` |

### Menú lateral

| Qué hace | Dónde |
| --- | --- |
| Los dos grupos (`nav-group-data`, `nav-group-manage`); el segundo con `role="group"` y `aria-label="Manage"` | [AppSidebar.vue](../../src/shared/components/AppSidebar.vue) → `groups` |
| Línea (`nav-divider`, siempre visible) y título `Manage` (`nav-group-title`, oculto con la barra estrecha) | [AppSidebar.vue](../../src/shared/components/AppSidebar.vue) → `MANAGE_TITLE` |
| Números de Review y Transfers, en su sitio de siempre | [AppSidebar.vue](../../src/shared/components/AppSidebar.vue) → `ReviewCountBadge`, `DoubtfulOwnershipCountBadge` |

### Colores

| Qué hace | Dónde |
| --- | --- |
| Contraste del título (≥ 4.5) y de la línea (≥ 3) sobre la barra, medido por el test del tema | [theme-dark.css](../../src/assets/theme-dark.css) → bloque «Sidebar», líneas `contrast:` |

### Tests

| Qué cubre | Dónde |
| --- | --- |
| Las cinco de arriba, en orden y con sus direcciones | [AppSidebar.spec.ts](../../src/shared/components/__tests__/AppSidebar.spec.ts) → `lists the five data screens first, in order` |
| Las cuatro de `Manage`, en orden, tras la línea y el título | [AppSidebar.spec.ts](../../src/shared/components/__tests__/AppSidebar.spec.ts) → `lists Review, Transfers, My accounts and Rules under Manage, after a divider` |
| Los números de Review y Transfers junto a su nombre | [AppSidebar.spec.ts](../../src/shared/components/__tests__/AppSidebar.spec.ts) → `keeps the Review and Transfers counts in the Manage group` |
| Barra estrecha: la línea se ve y el título no | [AppSidebar.spec.ts](../../src/shared/components/__tests__/AppSidebar.spec.ts) → `keeps the divider and hides the Manage title when the sidebar shows only icons` |
| Orden de rutas y entradas; My accounts justo debajo de Transfers (F36) | [router.spec.ts](../../src/router/__tests__/router.spec.ts) → `exposes one navigation entry per navigable route, in sidebar order`, `lists My accounts in the menu right below Transfers` |
| Posiciones del menú en los e2e, ajustadas al orden nuevo | [own-accounts-table.spec.ts](../../e2e/own-accounts-table.spec.ts) → `openFromMenu`; [expenses-by-category.spec.ts](../../e2e/expenses-by-category.spec.ts) → `openFromMenu`; [transfer-pairs-review.spec.ts](../../e2e/transfer-pairs-review.spec.ts) → `reaches the screen from the sidebar…` |

### Documentos

| Qué hace | Dónde |
| --- | --- |
| El orden del menú en dos grupos | [guia-de-uso.md](../../docs/guia-de-uso.md) → «Tres cosas que valen para toda la aplicación» |
| `meta.inManageGroup` en el mapa de carpetas; Transfers justo debajo de Review | [architecture.md](../../docs/architecture.md) → `router/`, `transfers/views` |

## Cumplimiento de la intención

- ✅ «Arriba, las cinco pantallas… Net Worth, Overview, Expenses by category, Movements,
  Investments.» → se cumple. Check: ✅ `lists the five data screens first, in order`.
- ✅ «Abajo, separadas por una línea y con el título pequeño «Manage»… Review, Transfers,
  My accounts, Rules.» → se cumple. Check: ✅ `lists Review, Transfers, My accounts and
  Rules under Manage, after a divider`. El check 8 de la F36 (`lists My accounts in the
  menu right below Transfers`) también sale ✅.
- ✅ «Los números de Review y Transfers se siguen viendo junto a su nombre.» → se cumple.
  Check: ✅ `keeps the Review and Transfers counts in the Manage group`.
- ✅ «Con la barra lateral estrecha… la línea se sigue viendo y el título «Manage» no.» →
  se cumple, comprobado por las clases (jsdom no aplica CSS). Check: ✅ `keeps the divider
  and hides the Manage title when the sidebar shows only icons`.
- ✅ «Las pantallas, sus direcciones y Net Worth como pantalla de inicio no cambian.» → se
  cumple. Sin check propio: lo cubren `router.spec.ts` (`resolves %s to a component`,
  `sends the root path to the net worth home`) y las direcciones de los dos primeros tests
  de `AppSidebar.spec.ts`.
- ✅ «Textos en inglés, en claro y en oscuro, y type-check, lint, test:unit, build e
  ./init.sh en verde.» → la app es solo oscura (`docs/conventions.md`), y los colores usan
  tokens del tema con su contraste medido. `./init.sh` sale con exit 0. Sin check propio.

`./init.sh --checks 41`: 4 de 4 en verde.

## Decisiones que se tomaron por ti

- (delegado) La línea es una `<hr>` con `border-ink-on-dark/40`. El título va en
  mayúsculas pequeñas con `text-ink-on-dark/70`. Las dos tienen su línea `contrast:` en
  `theme-dark.css`.
- (añadido por el leader) Con la barra estrecha el título se oculta. El grupo conserva el
  nombre `Manage` para lectores de pantalla por `aria-label`.

## Qué NO se tocó / quedó fuera

- Ninguna pantalla por dentro ni el botón `Import` de la barra de arriba.
- Las rutas y sus direcciones; la pantalla de inicio sigue siendo Net Worth.

## Notas para el futuro (opcional)

- La barra estrecha se comprueba por las clases, no en un navegador. Un e2e con dos
  anchuras de ventana lo comprobaría de verdad. Lo sugiere el implementer y no se ha
  aplicado.
