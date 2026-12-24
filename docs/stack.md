# Stack del proyecto

> Este archivo describe QUÉ tecnologías usa el proyecto. Es el primero que
> debe leer un agente para entender el entorno antes de tocar nada.
>
> Estado: **rellenado desde la configuración real del repo** (package.json,
> tsconfig, vite/vitest/playwright config, prettier, editorconfig). Todo lo de
> aquí es descubrible; si algo cambia en esos archivos, actualiza este doc.

## Lenguaje

- **TypeScript** `~6.0.3` (rango en `package.json` → serie 6.0.x).
  **Bloqueado en la serie 6 a propósito**: ver *Mantenimiento de dependencias*
  → «Por qué TypeScript 7 no entra (todavía)».
- **Modo estricto: sí.** `strict: true` viene de `@vue/tsconfig` (base que
  heredan los tsconfig del proyecto vía `@vue/tsconfig/tsconfig.dom.json`).
  Además:
  - `noUncheckedIndexedAccess: true` (en `tsconfig.app.json`) — accesos a
    array/objeto pueden ser `undefined`.
  - `verbatimModuleSyntax: true` — obliga a `import type` / `export type`
    explícitos para tipos.
  - `moduleResolution: bundler`, `target: ESNext` con `lib: ES2022` (el target
    real de compilación lo fija Vite).
  - **`ES2023.Intl` añadido a `lib`** (feature #9) en `tsconfig.app.json` y en
    `tsconfig.vitest.json`: tipa `Intl.NumberFormat#format(string)` y
    `useGrouping: 'always'`. Los importes se formatean **desde el string decimal
    exacto** de la API (ECMA-402 NumberFormat v3), sin pasar por `number` ni
    castear; ver `src/shared/money.ts` y *Formato de cifras y fechas* en
    `docs/conventions.md`. Soporte en navegador: Chrome 106, Firefox 116,
    Safari 15.4.

## Framework / Runtime

- **Vue 3** `^3.5.48` — SFC (`.vue`) con Composition API. `jsx: preserve` /
  `jsxImportSource: vue` habilitados por si se usa TSX.
- **Runtime Node** — `engines`: `^22.22.2 || ^24.15.0 || >=26.0.0`. En desarrollo todo
  corre sobre Vite; no hay servidor propio (el backend es un proyecto hermano).

## Librerías clave

- **Estado / store:** Pinia `^4.1.1` — se usan *setup stores* (función que
  devuelve refs/computed/acciones). Se registra en `src/main.ts` como plugin
  base. Desde la v4, Pinia es **ESM-only** (sin problema: el proyecto es
  `"type": "module"` y se empaqueta con Vite). Declara `@vue/devtools-api` como
  peer **no opcional**; desde la feature #12 **ya no se declara en
  `package.json`**: la resuelve pnpm sola (`autoInstallPeers: true`, la opción
  por defecto, registrada en `settings` de `pnpm-lock.yaml`) y además
  `vue-router` 5 la trae como dependencia directa. `pnpm peers check` queda
  limpio. Si algún día se desactiva `autoInstallPeers`, habrá que volver a
  declararla. El store de ejemplo del scaffold (`src/stores/counter.ts`) se retiró en
  el bootstrap; los stores viven por feature en `src/features/<feature>/store.ts`
  (ver `docs/architecture.md`).
- **Routing:** Vue Router `^5.7.6` — `createWebHistory(import.meta.env.BASE_URL)`.
  Ver `src/router/index.ts`: desde la feature #8 declara las rutas reales del
  shell (`/` redirige a `/net-worth`), y su `meta.label` / `meta.icon` es la
  única fuente de verdad de la sidebar y del título de la topbar.
- **Iconos:** **Lucide** vía `@lucide/vue` — ver *Iconos (Lucide)* más abajo.
- **Validación de schemas:** ninguna instalada (no Zod, no Typebox). Decisión
  (feature #2, 2026-07-10): la configuración de entorno se valida **a mano** en
  `src/shared/config.ts` (una sola variable hoy; ver ADR-004 en
  `docs/architecture.md`). **Revisado en la feature #7** al consumir la primera
  respuesta de la API: se mantiene la validación a mano
  (`parseNetWorth` en `src/features/net-worth/service.ts`, ~60 líneas de
  guardas que lanzan `ValidationError` con el campo que falla). Vuelve a
  plantearse cuando haya varios endpoints con esquemas grandes; con uno solo,
  una librería de schemas no paga todavía su dependencia.
  **Feature #13:** las guardas se extraen a `src/shared/validation.ts`
  (`createValidators(context)`, mismos mensajes `<context>: <path> is not <expected>`)
  y las comparten `net-worth` y `import` (`parsePendingFiles`, `parseImportReport`).
  Con tres endpoints se sigue sin librería.
- **Cliente HTTP:** ninguno instalado (no axios); se usa `fetch` nativo.
  El cliente base vive en `src/services/http.ts` (feature #2): `createHttp()`
  con config inyectada + cliente `http` por defecto ligado a `appConfig`;
  normaliza fallos HTTP/red a `ApiError`.
- **Estilos:** **Tailwind CSS v4** (utility-first) — instalado en la feature #3
  (2026-07-10). Versiones exactas (lockfile): `tailwindcss` **4.3.5** +
  `@tailwindcss/vite` **4.3.5** (rango `^4.3.5` en `package.json`, dev deps).
  Configuración según la doc oficial de v4: plugin `tailwindcss()` registrado en
  `vite.config.ts` y CSS global `src/assets/main.css` con `@import 'tailwindcss'`,
  cargada como primera import de `src/main.ts`. **Sin** `tailwind.config.js` ni
  PostCSS (v4 no los necesita con el plugin de Vite).
  Política de uso y de `@apply`: `docs/conventions.md` → *Estilos / UI*.
  Los valores del theme (colores, tipografía, radios, sombras) los aporta el
  design system: ver *Design system y tokens* más abajo. Qué ficheros mira
  Tailwind para decidir qué CSS emite: ver *Qué ficheros escanea Tailwind*.
- **Test utils:** `@vue/test-utils` `^2.6.0`.

## Design system y tokens

> Feature #4 (`design-tokens`, 2026-07-14). **No se añadió ninguna dependencia.**

### De dónde salen

El design system **control·cuentas** lo generó el humano con Claude. La carpeta
original vive en **`design-system/`** (raíz del repo, fuera de `src/`), y es
**material de referencia de solo lectura**: se conserva íntegra y **no se toca**,
para (a) poder portar sus componentes React a Vue3 poco a poco y (b) poder
re-copiar los tokens si el design system se regenera. Su guía completa está en
`design-system/readme.md`.

Está fuera de `src/` a propósito: `tsconfig.app.json` incluye `src/**/*`, así que
dentro sus `.d.ts` de React entraban en el type-check. Además se excluye
explícitamente en `.oxlintrc.json` (glob-ea desde la raíz, así que mudarla no
bastaba) y `.prettierignore`.

### Dónde viven en el proyecto

Enfoque **híbrido**: los CSS de tokens se copian **tal cual** (mismos valores,
misma estructura que la fuente) a `src/assets/styles/`, y encima va una capa
`@theme inline` en `src/assets/main.css` que los mapea a los namespaces de
Tailwind. Así, si el design system se regenera, basta **volver a copiar** los
CSS sin retraducir nada.

| Fuente (`design-system/`) | Copia (`src/assets/`) | Cambios respecto a la fuente |
|---|---|---|
| `fonts.css` | `styles/fonts.css` | ninguno (idéntico) |
| `tokens/typography.css` | `styles/tokens/typography.css` | ninguno (idéntico) |
| `tokens/spacing.css` | `styles/tokens/spacing.css` | ninguno (idéntico) |
| `tokens/colors.css` | `styles/tokens/colors.css` | **solo** el renombrado `--text-*` → `--ink-*` (7 alias) |
| `tokens/base.css` | `styles/tokens/base.css` | **solo** los usos de esos 7 alias |
| `styles.css` (entry) | — | no se copia; su papel lo hace `main.css` |

`src/assets/__tests__/styles.spec.ts` vigila estas invariantes: si alguien edita
un valor de la copia o rompe el orden de imports, los tests fallan.

### La colisión `--text-*` y la tabla de equivalencias

El design system usa `--text-*` para **dos** cosas: los **tamaños** de fuente y
los **colores** de texto. En Tailwind v4 `--text-*` es el namespace de
*font-size*, así que los colores generarían utilidades rotas (`text-muted` sería
un tamaño con valor de color).

Los **tamaños** (`--text-2xs`…`--text-5xl`) se quedan igual: encajan con el
namespace nativo y lo sobreescriben **a propósito** (el diseño quiere
`text-base` = 14px, no los 16px de Tailwind). Los **7 alias de color** se
renombran a `--ink-*` **solo en la copia**.

**Tabla de traducción al portar un componente de `design-system/` a `src/`:**

| Design system | Proyecto (`src/assets/styles/`) | Utilidad Tailwind |
|---|---|---|
| `var(--text-strong)`   | `var(--ink-strong)`   | `text-ink-strong`   |
| `var(--text-body)`     | `var(--ink-body)`     | `text-ink-body`     |
| `var(--text-muted)`    | `var(--ink-muted)`    | `text-ink-muted`    |
| `var(--text-faint)`    | `var(--ink-faint)`    | `text-ink-faint`    |
| `var(--text-link)`     | `var(--ink-link)`     | `text-ink-link`     |
| `var(--text-on-brand)` | `var(--ink-on-brand)` | `text-ink-on-brand` |
| `var(--text-on-dark)`  | `var(--ink-on-dark)`  | `text-ink-on-dark`  |

> Ojo al portar: en la referencia `--text-muted` es un **color**, pero
> `--text-base` es un **tamaño**. Solo se renombran los 7 de arriba.

### Cómo se consumen desde Tailwind

**Criterio (decidido en la feature #4): se exponen como utilidad los alias
semánticos, no las escalas crudas.** El propio design system dice que la UI debe
consumir los alias (`--brand`, `--surface-app`, `--positive`), no las escalas
(`--green-300`, `--neutral-700`). Para un caso raro que pida un peldaño crudo,
sigue estando `var(--green-300)` en CSS.

| Grupo | Utilidades | Ejemplo |
|---|---|---|
| Marca | `brand`, `brand-hover`, `brand-active`, `brand-subtle`, `brand-subtle-2`, `accent` | `bg-brand`, `ring-brand/30` |
| Superficies | `surface-app`, `surface-card`, `surface-sunken`, `surface-inverse`, `surface-hover`, `surface-overlay` | `bg-surface-card` |
| Texto (ink) | `ink-strong`, `ink-body`, `ink-muted`, `ink-faint`, `ink-link`, `ink-on-brand`, `ink-on-dark` | `text-ink-muted` |
| Bordes (line) | `line-subtle`, `line-default`, `line-strong`, `line-brand` | `border border-line-subtle` |
| Señales | `positive`, `negative`, `warning`, `info` (+ `-subtle`) | `text-positive`, `bg-negative-subtle` |
| Charts | `chart-1`…`chart-8` | `bg-chart-3`, `fill-chart-3` |
| Tipografía | `font-display`, `font-sans`, `font-mono`; `text-2xs`…`text-5xl` | `font-mono tabular-nums` |
| Radios / sombras | `rounded-xs`…`rounded-2xl`, `rounded-pill`; `shadow-xs`…`shadow-xl`, `shadow-brand`, `shadow-inset` | `rounded-lg shadow-sm` |

**Espaciado: no se mapea nada.** La rejilla de 4px del design system
(`--space-1: 0.25rem`…) coincide con el `--spacing: 0.25rem` por defecto de
Tailwind, que ya genera `p-4`, `gap-6`… dinámicamente. `spacing.css` se copia
igualmente porque lleva radios, sombras, z-index, motion y layout vars.

**Notas de por qué `main.css` está montado así** (verificado contra el CSS
servido y contra los estilos computados en Chromium, no solo leído):

1. **`fonts.css` va antes que `@import 'tailwindcss'`.** Solo contiene un
   `@import` remoto a Google Fonts, y un `@import` remoto sobrevive al build
   únicamente si no le precede nada. Si se baja de sitio, las webfonts dejan de
   cargarse **en silencio** y la app cae a `system-ui`.
2. **Los tokens van después de Tailwind**, para que sus `:root` ganen a los
   valores por defecto del theme (así `text-base` = 14px y `rounded-md` = 10px).
3. **Las sombras se mapean una a una en `@theme inline`.** `--font-*`,
   `--text-*` y `--radius-*` generan utilidades que apuntan a `var(--token)`, así
   que el override por `:root` les basta; **`--shadow-*` no**: Tailwind incrusta
   sus propios valores en la utilidad e ignora el `:root`. Sin esos mapeos,
   `shadow-sm` pintaría la sombra de Tailwind, no la del diseño.
4. **El escaneo va por lista blanca** (`source('../')`): ver *Qué ficheros
   escanea Tailwind* más abajo.

### Tema oscuro: dónde vive (feature #10, 2026-09-13)

> Sin dependencias nuevas. La regla de uso está en `docs/conventions.md` →
> *La app es solo oscura*.

**La app es solo oscura** y el design system viene en claro. El tema vive en
**`src/assets/theme-dark.css`**, fuera de `src/assets/styles/` (que sigue siendo
copia literal), y se importa en `src/assets/main.css` **después** de
`tokens/base.css`. Redefine en `:root` los **alias semánticos** (`--surface-*`,
`--ink-*`, `--border-*`, `--brand*`, `--positive/negative/warning/info` y sus
`-subtle`) apuntando a peldaños de la paleta del design system; no lleva colores
literales. Añade también `color-scheme: dark` (scrollbars y controles nativos).

Por qué basta con redefinir los alias: el puente `@theme inline` hace que cada
utilidad apunte a la variable (`.bg-surface-card{background-color:var(--surface-card)}`,
comprobado en el CSS construido), y el `:root` del tema va detrás del de
`colors.css`, así que gana. Con modificador de opacidad (`bg-surface-app/85`)
Tailwind genera `color-mix(in oklab, var(--surface-app) 85%, transparent)`:
también sigue al tema. Los `-subtle` oscuros se obtienen con
`color-mix(in srgb, <tono> N%, var(--surface-card))`.

Lo vigila `src/assets/__tests__/theme-dark.spec.ts`:

- el import va detrás de los tokens y el tema solo redefine alias existentes, sin
  colores literales;
- ningún `--surface-*` ni `*-subtle` es más claro que `--neutral-700`;
- **contraste WCAG medido**: los pares que se usan juntos están declarados como
  líneas `contrast: <texto> on <fondo> [over <base>] >= <mínimo>` en el propio
  `theme-dark.css`, y el test los resuelve con los valores reales (4.5 texto,
  3 barras, bordes, puntos e iniciales decorativas);
- cada color que expone el puente de `main.css` tiene al menos un par medido;
- ningún `.vue` de `src/` lleva colores crudos (hex, `rgb()`, `bg-white`,
  `text-slate-500`…).

### Qué ficheros escanea Tailwind (lista blanca)

> Feature #5 (`tailwind-source-whitelist`, 2026-07-20). Sin dependencias nuevas.

Tailwind v4 decide qué CSS emite **leyendo ficheros como texto plano** y
extrayendo lo que parezca un nombre de clase. Por defecto parte del directorio
de trabajo, así que escaneaba **todo el repo**: `docs/`, `progress/` y
`feature_list.json` citan nombres de utilidades al explicar cosas, y Tailwind
los tomaba por usados. El bundle traía `.bg-chart-3`, `.fill-chart-3`,
`.text-red-500`, `.container`… que ninguna pantalla usa.

La base del escaneo se fija en `src/assets/main.css`:

```css
@import 'tailwindcss' source('../');   /* main.css vive en src/assets/ → src/ */
@source '../../index.html';
```

**Por qué lista blanca y no exclusiones.** Ir excluyendo carpetas
(`@source not …`) es un juego de topos: solo tapa lo que ya has descubierto y la
contaminación crece sola (`progress/history.md` no se poda nunca). Declarar
dónde vive el código lo invierte. Consecuencias:

- Escribir documentación **ya no cambia** lo que se compila.
- El bundle vuelve a ser fiable para saber qué está vivo: si borras una clase
  del código, desaparece del CSS aunque un informe antiguo la nombre.
- La exclusión `@source not '../../design-system'` **se eliminó**: la carpeta de
  referencia está fuera de `src/`, así que ya no entra por definición.

**La consecuencia práctica, y la trampa:** un fichero con clases **fuera de
`src/` no se escanea salvo que se declare**. Si añades clases a `index.html` o a
cualquier plantilla externa sin su `@source`, se caen del CSS **en silencio**
(sin error de build). Por eso `index.html` se declara explícitamente aunque hoy
no lleve ninguna clase: es código de aplicación y vive en la raíz.

**Lo vigila un test de efecto**, no de configuración:
`src/assets/__tests__/tailwind-sources.spec.ts` compila el bundle de producción
real y comprueba que las clases citadas solo fuera de `src/` **no** están y que
las que usa `App.vue` **sí**. Un `grep` de `source('../')` no valdría: seguiría
pasando si el escaneo se ensancha por otra vía.

> Al escribir en este documento: los nombres de utilidad de las tablas de arriba
> **ya no contaminan** el bundle. El reverso es que `src/` sí se escanea entero,
> **tests incluidos**: una clase escrita literalmente en un `.spec.ts` acaba en
> el CSS de producción (por eso ese spec compone sus nombres en tiempo de
> ejecución).

**Deuda conocida (heredada del design system, ver `design-system/readme.md`):**
las webfonts se cargan desde el CDN de Google Fonts (`@import`), así que no hay
build offline ni `@font-face` local. Si algún día se quiere, hay que bajar los
woff2 y sustituir el `@import`.

**Iconos:** los iconos **Lucide** que el design system asume se instalaron en la
feature #8; ver *Iconos (Lucide)*.

### Iconos (Lucide)

> Feature #8 (`app-shell`, 2026-09-12). **Dependencia nueva aprobada** para esta
> feature.

- **Paquete:** `@lucide/vue` **1.96.0** (rango `^1.96.0` en `dependencies`; es
  código de runtime). Peer: `vue >=3.0.1`.
- **Por qué este paquete y no otro:**
  - Es el paquete **oficial** de Lucide para Vue. `lucide-vue-next`, el nombre
    histórico para Vue 3, está **deprecado** en npm («Please use @lucide/vue
    instead»); instalarlo hoy sería nacer con deuda.
  - El paquete plano `lucide` (vanilla, `createIcons()` sobre `data-lucide`, que
    es lo que hace la referencia React del design system) **no se usa**:
    reescribe el DOM por fuera de Vue y, al registrar iconos por nombre, empuja a
    importar el set entero.
- **Cómo no arrastra todo el set al bundle:** cada icono es un componente ESM
  independiente y el paquete declara `"sideEffects": false`, así que Vite solo
  empaqueta los que se importan **por nombre**:

  ```ts
  import { Wallet } from '@lucide/vue'          // sí: tree-shakable
  import * as icons from '@lucide/vue'          // no: mete los ~1.700 iconos
  ```

  Verificado en el build de producción de la feature #8: el bundle contiene
  exactamente los 5 iconos del shell (`wallet`, `layout-dashboard`,
  `arrow-left-right`, `chart-line`, `file-up`) y ninguno más; el JS total de la
  app queda en ~95 kB (37 kB gzip).
- **Feature #13:** `FileUp` sale del router (ya no hay ruta `/import`) y pasa al
  botón Import de la barra superior (`ImportButton.vue`); se añaden `X`,
  `CircleCheck`, `Circle`, `CircleX` y `TriangleAlert` para el modal de importación.
- **Feature #15:** `ListChecks` (entrada Review de la barra lateral), `Search` (campo
  de búsqueda) y `ChevronLeft` / `ChevronRight` (paginación de la cola). Nombres
  confirmados contra `@lucide/vue` antes de usarlos.
- **Feature #19:** ninguno nuevo. El extracto reutiliza `ChevronLeft` / `ChevronRight`
  (flechas de mes) y `TriangleAlert` (la nota fija sobre las sumas).
- **Feature #23:** `Info`, y **sale** `TriangleAlert` del extracto: la nota de las
  sumas deja de ser un aviso ámbar y pasa a nota gris informativa. No es dependencia
  nueva (`@lucide/vue` ya está instalado y cada icono se importa por nombre); es el
  único del paquete que significa «información», y el que se retira era justo la alarma
  que la feature viene a quitar.
- **Feature #24:** `Link2`, la entrada `Transfers` de la barra lateral (no se usaba con
  otro significado). El aviso de la pantalla reutiliza `Undo2` (hasta la feature #27,
  que lo retira).
- **Feature #25:** ninguno nuevo. `Overview` conserva `LayoutDashboard`, y la pantalla
  reutiliza las flechas de `MonthNav`.
- **Feature #26:** ninguno nuevo. Los 24 meses de debajo del mes no llevan iconos: la
  leyenda de las barras son dos puntos de color (`bg-chart-8` y `bg-chart-5`).
- **Feature #27:** ninguno nuevo, y **sale** `Undo2`: el botón `Undo` de `Review`,
  `Movements` y `Transfers` pasa a ser la palabra sola con borde (variante `secondary`
  de `BaseButton`), porque con la flecha curva se leyó como un botón de recargar. Ningún
  archivo de `src/` importa ya `Undo2`.
- **Feature #32:** `ReceiptEuro`, la entrada `Monthly cost` del menú.
- **Feature #37:** `ChartBar`, la entrada `Expenses by category` del menú; sale
  `ReceiptEuro`, que ningún archivo de `src/` importa ya.
- **Tipo para pasar iconos como dato:** `LucideIcon` (`import type`). Se usa en
  `RouteMeta.icon` (`src/router/index.ts`).
- **Tamaño y color:** prop `:size` en px; el color lo hereda por `currentColor`,
  así que se tiñe con las utilidades de texto del contenedor (`text-accent`…),
  nunca con la prop `color`.

## Build / Dev tooling

- **Bundler / build tool:** Vite `^8.4.5` con `@vitejs/plugin-vue` `^6.1.2` y
  `@tailwindcss/vite`. **Sin `vite-plugin-vue-devtools`** desde la feature #12
  (decisión del humano): ya no aparece el botón flotante de Vue DevTools en
  `pnpm dev`. Para inspeccionar componentes o stores sigue valiendo la extensión
  de navegador Vue.js devtools.
- **Gestor de paquetes:** **pnpm** 11 (`pnpm-lock.yaml`). **No hay
  `pnpm-workspace.yaml`**: solo contenía exclusiones de `minimumReleaseAge` y se
  retiró al quedar todas obsoletas (feature #12; ver *Mantenimiento de
  dependencias*).
- **Alias de imports:** `@` → `./src` (definido en `vite.config.ts` y en los
  `paths` de `tsconfig.app.json`).
- **Comandos** (definidos en `package.json`):

  | Acción | Comando | Qué hace |
  |--------|---------|----------|
  | Dev | `pnpm dev` | Arranca Vite (por defecto `http://localhost:5173`). |
  | Build | `pnpm build` | `run-p type-check "build-only"` → type-check + `vite build`. |
  | Preview | `pnpm preview` | Sirve el build de producción (`4173`). |
  | Type-check | `pnpm type-check` | `vue-tsc --build` (incluye `.vue`). |
  | Lint | `pnpm lint` | `run-s lint:*` → solo `oxlint . --fix`; **arregla** (ver *Lint (solo oxlint)*). |
  | Lint (check) | `pnpm lint:oxlint:check` | `oxlint .` sin `--fix`; **no toca archivos**. Es el que corre `./init.sh`. |
  | Format | `pnpm format` | `prettier --write` sobre **todo el código** (ver *Formato (Prettier)*). |
  | Format (check) | `pnpm format:check` | `prettier --check` sobre las mismas rutas; **no toca archivos**. Es el que corre `./init.sh`. |

## Formato (Prettier)

> Tarea de higiene, 2026-09-23. Sin dependencias nuevas.

**Prettier** `3.10.3`, configurado en `.prettierrc.json`: `semi: false`,
`singleQuote: true`, **`printWidth: 100`**. Se invoca con `--experimental-cli`.

`pnpm format` va por **lista de rutas explícita**, no por `.` :

```
prettier --write --experimental-cli src/ e2e/ "*.config.ts" env.d.ts index.html \
  "tsconfig*.json" .oxlintrc.json package.json
```

- **Por qué lista y no `.`**: en la raíz conviven código y **estado del harness**
  (`feature_list.json`, `progress/`, `specs/`, `docs/`). Pasar Prettier por todo
  reformatearía ficheros que escriben los agentes y la documentación, mezclando
  ruido de formato con cambios reales. La lista declara «esto es código».
- **`e2e/` entró aquí** (antes el script solo cubría `src/`, así que la carpeta
  nunca se formateaba y acumulaba líneas de más de 100 columnas). Al ampliarlo
  se reformatearon `e2e/category-rules.spec.ts`, `index.html`,
  `playwright.config.ts`, `tsconfig.node.json` y `vite.config.ts`.
- **Al añadir una carpeta de código nueva fuera de `src/`, hay que añadirla al
  script**; si no, queda sin formatear en silencio (misma trampa que la lista
  blanca de `@source` de Tailwind).
- Exclusiones en `.prettierignore`: `src/assets/styles/` (copia literal del
  design system, debe seguir byte-idéntica) y `design-system/`.
- **`pnpm format:check`** (higiene 2026-09-30) es el mismo comando con
  `--check` en vez de `--write`: **misma lista de rutas**, misma config, pero no
  escribe nada. Es el que ejecuta `./init.sh` (sección 6), porque una puerta de
  verificación comprueba y no arregla. Si al añadir una carpeta al script se te
  olvida añadirla también a `format:check`, la puerta deja de vigilarla en
  silencio: **las dos listas tienen que ir siempre iguales**.

## Lint (solo oxlint)

> Feature #12 (`dependency-cleanup-and-upgrade`, 2026-09-13). Decisión del
> humano: **ESLint y todo su ecosistema se retiraron**; el único linter es
> **oxlint** `~1.99.0`. `pnpm lint` = `run-s "lint:*"` → `oxlint . --fix`.

**Dos entradas: una arregla, otra comprueba** (higiene 2026-09-30).
`pnpm lint` lleva `--fix` y **modifica archivos**: perfecto mientras trabajas,
inaceptable en una puerta de verificación. Por eso existe
**`pnpm lint:oxlint:check`** (`oxlint .`, sin `--fix`), que es la que ejecuta
`./init.sh` (sección 5). El nombre es largo a propósito: `pnpm lint` es
`run-s "lint:*"` y ese glob **capturaría** un `lint:check` (comprobado), con lo
que el uso a mano pasaría a correr también la comprobación; el `*` de
npm-run-all no cruza los dos puntos, así que `lint:oxlint:check` queda fuera y
`pnpm lint` no cambia. Un linter nuevo seguiría el patrón
`lint:<herramienta>` + `lint:<herramienta>:check`.

Configuración en `.oxlintrc.json`:

- **Plugins base:** `eslint`, `typescript`, `unicorn`, `oxc`, `vue`; `env.browser`.
- **Categorías:** `correctness` y `suspicious` en `error`.
- **Reglas explícitas** que antes activaba `vueTsConfigs.recommended` de ESLint y
  que oxlint no mete en esas categorías: `no-array-constructor`, `no-var`,
  `prefer-const`, `prefer-rest-params`, `prefer-spread`,
  `typescript/ban-ts-comment`, `no-empty-object-type`, `no-explicit-any`,
  `no-namespace`, `no-require-imports`, `no-unsafe-function-type`.
- **Override `src/**/__tests__/**`:** plugin `vitest` (sus reglas `correctness` y
  `suspicious`) más las de estilo que tenía el recomendado de
  `@vitest/eslint-plugin` (`no-identical-title`, `no-import-node-test`,
  `no-interpolation-in-snapshots`, `no-mocks-import`,
  `no-unneeded-async-expect-function`, `prefer-called-exactly-once-with`).
- **Desactivadas a propósito** (falsos positivos en este código):
  - `unicorn/no-array-sort`: todos los `.sort()` del repo ordenan una copia
    recién creada (`[...x].sort()`), y `toSorted()` no está tipado con
    `lib: ES2022`.
  - `unicorn/consistent-function-scoping`: los helpers locales de los tests son
    intencionados, y en el e2e el helper de `page.evaluate()` **tiene** que vivir
    dentro del callback (se ejecuta en el navegador).
- `oxlint` va con `~` (solo parches): un minor nuevo puede meter reglas en
  `correctness`/`suspicious` y poner el lint en rojo sin tocar código; se sube a
  mano y se revisa.

**Lo que oxlint NO cubre (cobertura perdida al quitar ESLint):**

- **El `<template>` de los `.vue` no se lintea.** oxlint solo analiza el
  `<script>`. Se pierden las ~56 reglas de plantilla de
  `eslint-plugin-vue` `flat/essential`: `require-v-for-key`, `valid-v-*`,
  `no-use-v-if-with-v-for`, `no-dupe-v-else-if`, `no-duplicate-attributes`,
  `no-unused-components`, `no-unused-vars` (del template), `no-mutating-props`,
  `no-ref-as-operand`, `multi-word-component-names`, `no-deprecated-*`… El
  compilador de Vue (`vue-tsc` y `vite build`) sigue rompiendo con plantillas
  inválidas, pero no avisa de claves de `v-for` ni de props mutadas.
- **Playwright: sin reglas.** oxlint no tiene plugin de Playwright, y sus
  plugins `jest`/`vitest` **no reconocen** `test`/`expect` importados de
  `@playwright/test` (comprobado: `test.only`, títulos duplicados o `expect` sin
  matcher no se detectan). El e2e solo pasa por las reglas base. Mitigación
  existente: `forbidOnly` en CI (`playwright.config.ts`). Se pierden, entre
  otras, `missing-playwright-await`, `no-focused-test`, `no-skipped-test`,
  `no-wait-for-timeout`, `prefer-web-first-assertions`, `valid-expect`.
- La vía para recuperarlas sería `jsPlugins` de oxlint cargando
  `eslint-plugin-vue`/`eslint-plugin-playwright`, lo que reintroduce paquetes
  del ecosistema ESLint: descartado por la decisión del humano.

## Testing

- **Unitarios:** **Vitest** `^5.1.2`, entorno `jsdom` `^31.3.0`, con
  `@vue/test-utils`. El requisito de Node del proyecto lo marca **jsdom**, que
  es más estricto que Vite o Vue: ver *Restricciones / decisiones de versionado*.
  - Comando: `pnpm test:unit`.
  - Ubicación: co-localizados por módulo en `src/**/__tests__/*.spec.ts`
    (así lo esperan el override de `.oxlintrc.json` y `tsconfig.vitest.json`).
  - **Tipos DOM en los tests:** `tsconfig.vitest.json` declara
    `lib: ["ES2022", "ES2023.Intl", "DOM", "DOM.Iterable"]` y `types: ["node"]`.
    Antes los globals del DOM (`HTMLElement`, `location`…) llegaban de rebote por
    `@types/jsdom`; al quitarlo (feature #12) se declaran explícitamente. Ningún
    test usa la API de `jsdom` (`new JSDOM(...)`): el entorno lo monta Vitest.
- **E2E:** **Playwright** `^1.66.1`. Tras subir de versión hay que refrescar los
  navegadores con `npx playwright install`; los binarios van atados a la versión.
  - Comando: `pnpm test:e2e`.
  - Ubicación: `e2e/`.
  - Navegadores: chromium, firefox, webkit. `baseURL` = `5173` en local
    (dev server) / `4173` en CI (preview). Config: `playwright.config.ts`.
  - **WebKit en Windows se lanza con `__COMPAT_LAYER=DpiUnaware`** (cabo 44 de
    `docs/roadmap.md`, 2026-11-04). Con la pantalla de Windows escalada (175 %), el
    WebKit de Playwright 1.64.1 dividía la ventana por la escala: la página veía
    731 × 411 en vez de los 1280 × 720 de `Desktop Safari`, y fallaban las pruebas
    que miden posiciones. La variable la pone `playwright.config.ts` solo para el
    proyecto `webkit` y solo si `process.platform === 'win32'`; no hay que
    exportarla en la consola. Chromium y Firefox no la necesitan (ven 1280 × 720).
  - **El campo `Jump to month` no es un selector de mes en Firefox ni en WebKit**:
    no conocen `type="month"` y lo pintan como caja de texto, con la pista
    `YYYY-MM` cuando está vacía. `e2e/statement.spec.ts` (`the month picker reads
    legibly…`) comprueba lo que hace cada navegador.
  - **Headless por defecto en todos los modos** (para que la puerta de
    `./init.sh` no abra ventanas). Para observar la ejecución:
    `HEADED=1 pnpm test:e2e`.
  - **La puerta de `./init.sh` ejecuta solo chromium**
    (`pnpm test:e2e --project=chromium`) y termina en rojo si falla; si faltan
    los navegadores de Playwright, degrada con un aviso de instalación en vez
    de fallar. Los tres navegadores quedan disponibles con `pnpm test:e2e`.

#### E2E en cada modo (feature #6, 2026-08-10)

El e2e es una **prueba de humo de arranque real** (`e2e/app-boot.spec.ts`),
no una aserción sobre el scaffold: verifica que la app monta, que el shell
aplica el fondo y la tipografía del design system (comparando **estilos
computados** contra los tokens de `:root`, sin nombres de clase literales,
para no depender de —ni contaminar— el CSS de Tailwind) y que no hay errores
de consola ni de `pageerror` durante la carga.

Desde la feature #9 la home (`/net-worth`) pide `GET /api/net-worth` al montar.
Sin backend, el proxy responde 502 y Chromium lo escribe como error de consola,
así que el smoke **intercepta `**/api/net-worth` con `page.route`** y responde
una muestra pequeña y coherente con el contrato. Sigue probando el arranque
real, no la vista, y no depende de tener el backend en `:3000`.

Desde la feature #46 la home pide además `GET /api/last-imports` al montar, a la vez que
`GET /api/net-worth`, para la fecha de cada cuenta. Los specs que entran por la home
(`app-boot`, `expenses-by-category`, `import-dialog`, `investments`, `last-imports`,
`overview`, `statement` y `transfer-pairs-review`) interceptan también
`**/api/last-imports` con una muestra inventada; sin esa ruta, la ruta `**/api/**` que cada
spec registra primero la aborta y se ponen rojos (comprobado: 13 tests en rojo en chromium antes de añadirla).
`e2e/last-imports.spec.ts` cuenta ahora una petición de la home antes de abrir la ventana
y una más al abrirla.

`GET /api/investments/gains` lo pide la pantalla `Investments` (`/investments`)
al montar, no la home. Antes, desde la feature #39, esa pantalla pedía
`GET /api/investments/deposits` (la #38 lo había puesto en la home y la #39 lo
trasladó); la feature #40 la cambió por `GET /api/investments/gains` y ya no se pide
desde ninguna pantalla. Lo responde solo `e2e/investments.spec.ts`, que entra por la
home, comprueba que allí no se pide y abre `Investments` desde el menú.

Desde la feature #13 la barra superior pide `GET /api/ingestion/pending` al
montar, en todas las rutas: el smoke intercepta también `**/api/ingestion/pending`
(`{ totalPending: 0, banks: [] }`). Comprobado antes de añadirla: sin ella el
smoke se pone rojo con el 502 del proxy.

**Convención: todo e2e monta primero su red de seguridad.** Antes de sus rutas
concretas, cada spec registra `await page.route('**/api/**', route => route.abort())`
y encima declara las llamadas que sí espera (las rutas posteriores ganan). Motivo:
el proxy de `vite.config.ts` reenvía `/api` al backend real de `:3000`, así que una
llamada no prevista **saldría de verdad** — con la red, se aborta y el test se pone
rojo, que es lo que queremos ver. La cumplen los **diecinueve** specs de `e2e/` (contados el
2026-12-16: la feature #45 borró `e2e/manual-category-offers-rule.spec.ts`, de la #34, y
añadió `e2e/categorize-similar.spec.ts`, así que el número no cambió; el decimonoveno fue
`e2e/needs-attention.spec.ts`, de la feature #43, y el decimoctavo
`e2e/last-imports.spec.ts`, de la feature #42); el smoke
`app-boot.spec.ts` la incorporó en la higiene del 2026-09-23 (era el único que le
faltaba) sin que ninguna llamada nueva apareciera: sus tres rutas ya lo cubrían.
El sexto es `e2e/statement.spec.ts` (feature #19, el extracto mes a mes): de
**solo lectura**, con las tres rutas que la pantalla necesita (`/api/movements` del mes
y del recuento de la barra lateral, `/api/ingestion/pending` y `/api/net-worth` de la
home por la que se entra al menú) y una aserción de que **ninguna** petición de la
sesión usa un método distinto de `GET`.
El séptimo es `e2e/statement-fix-category.spec.ts` (feature #21, corregir la categoría
desde el extracto) y es el primero de esa pantalla que **escribe**: intercepta además el
`PATCH **/api/movements/*` (y el `POST **/api/category-rules` del diálogo de reglas), lee
el cuerpo que viaja para comprobar que solo lleva `categoryId`, y su aserción de métodos
es la de esta feature — en toda la sesión solo hay `GET` y `PATCH`, nunca un `DELETE` ni
un `PUT`. Como toda petición a `/api` está interceptada y la red de seguridad aborta
cualquier otra, **nunca** sale una escritura de verdad hacia el backend de `:3000`.
El octavo es `e2e/statement-exclude-from-totals.spec.ts` (feature #22, marcar lo que no
cuenta): también **escribe**, y en bloque. Intercepta `PATCH **/api/movements` (la ruta
del listado, así que distingue por método), lee el cuerpo para comprobar que solo lleva
`ids` y `excludedFromTotals`, y afirma que los únicos métodos de toda la sesión son
`GET` y `PATCH`.

El décimo es `e2e/transfer-pairs-review.spec.ts` (feature #24, la pantalla `Transfers`) y
es el primero que manda un `POST` y un `DELETE` sobre parejas de traspaso: intercepta
`**/api/transfers**` con una imitación con estado (el `DELETE` quita la pareja de verdad
y el `POST` la crea), lee el cuerpo del `POST` letra por letra
(`{"movementIds":[33339,24377]}`) y afirma que los únicos métodos de la sesión son `GET`,
`POST` y `DELETE`, que las escrituras solo van a `/api/transfers*` y que **la red de
seguridad no tuvo que parar ninguna llamada** (cada `abort()` de este spec apunta método y
ruta en una lista que debe acabar vacía: una llamada no prevista pone el test en rojo). Lo que impide que algo llegue a `:3000` es
la red de seguridad, no una aserción: el navegador siempre habla con el dev server y el
salto lo daría el proxy, así que mirar el puerto de la petición no prueba nada. (El noveno, `e2e/statement-noise-toggle.spec.ts`, es de la
feature #23 y de solo lectura.)

El undécimo es `e2e/overview.spec.ts` (feature #25, el mes de un vistazo) y es de **solo
lectura**: responde `**/api/movements*` según la query (el mes sin filtros, el gasto sin
categoría, la fecha del último dato y el recuento de la barra lateral) con las cifras
reales de los meses, entra por la barra lateral, cambia de mes, recarga, vuelve atrás y
abre el extracto del mismo mes para comprobar que enseña las mismas cifras. Afirma que la
red de seguridad no tuvo que parar ninguna llamada y que **todos** los métodos de la
sesión son `GET`. Desde la feature #26 tiene **tres tests** en vez de dos y responde una
pregunta más: un `GET /api/movements` cuyo `from` y `to` son de meses distintos (las sumas
del periodo). Solo contesta al rango `2024-10-01` → `2026-08-31`; cualquier otro se
aborta y se apunta en la lista que debe acabar vacía, para que un periodo mal calculado no
pase en silencio. El test nuevo
(«reads the previous months below the month and moves on a click») abre agosto de 2026,
lee la frase de lo ahorrado, cuenta 24 filas, comprueba la fila marcada, la del mes
incompleto y las de los meses sin movimientos, pulsa enero de 2026 y comprueba la URL,
que la navegación de mes vuelve a estar a la vista y que «atrás» regresa. El test del mes
posterior al último dato cuenta ahora 27 lecturas de la pantalla, no 2.

El duodécimo es `e2e/action-notice-in-view.spec.ts` (feature #27, la frase de la última
acción a la vista con la página bajada) y es el único que mide **posiciones**: jsdom no
sabe dónde queda nada en la ventana. Trae sus propias respuestas imitadas, con listas
largas para que la página tenga recorrido (64 filas en `Review`, 66 líneas en
`Movements` y 24 parejas en `Transfers`, en la ventana de 1280×720 de `Desktop
Chrome`), y **escribe**: `PATCH` de un movimiento y en bloque, `POST
/api/category-rules`, y `DELETE` y `POST` de `/api/transfers`, todos contestados por
`page.route`. Su primera ruta aborta cualquier `/api` no prevista y apunta método y
ruta en una lista que cada test comprueba vacía al acabar. Su función `expectInView`
afirma tres cosas de un elemento, midiendo dentro del navegador con `evaluate` (que no
desplaza la página; un `click` de Playwright sí la desplazaría hasta el elemento y
taparía justo el fallo que se busca): su rectángulo está entero dentro de la ventana, su
borde superior no queda por encima del borde inferior de la barra superior, y
`document.elementFromPoint` en su centro devuelve un elemento suyo. **`toBeInViewport`
solo no vale** para esto: da por visto un elemento que está detrás de la barra superior.

Desde la feature #15 la **barra lateral** pide `GET /api/movements` (el recuento de
pendientes, `pageSize=1`) también al montar y en todas las rutas, así que el smoke
intercepta además `**/api/movements*` con una página vacía. Misma comprobación previa:
sin esa ruta el smoke se pone rojo con el 502. Por el mismo motivo la intercepta
`e2e/import-dialog.spec.ts`. La pantalla de revisión tiene su propio e2e,
`e2e/review-queue.spec.ts` (lista, paginación, búsqueda y «sin categoría»), con todas
las llamadas a `/api` interceptadas y una red de seguridad que aborta cualquier otra:
es una feature de **solo lectura** y ninguna petición suya escribe nada. Además `e2e/import-dialog.spec.ts`
prueba el modal (informe parcial con un único POST sin cuerpo ni `Content-Type`,
y 503 de Drive en el POST) con todas las llamadas a `/api` interceptadas: una red
de seguridad aborta cualquier `/api` no prevista, así que **nunca** llega un
`POST /api/import` a un backend real. Desde la feature #43 el informe de ejemplo trae el
bloque `needsAttention`, y un tercer test importa, comprueba el bloque (lo nuevo por tipo,
sin botones ni enlaces dentro de los grupos) y pulsa `See everything that needs attention`
para llegar a la pantalla, que responde `**/api/needs-attention`. Ya no hay lecturas de
dudosos de dinero propio antes y después de importar (las quitó la #43); la ruta de
`ownership=doubtful` que queda contesta solo el número junto a `Transfers` del menú.

`e2e/categorize-similar.spec.ts` (feature #45) cambia la categoría de una línea de
`Movements` y comprueba la pregunta de qué otros movimientos contienen el mismo texto, con
una respuesta imitada de `GET /api/movements/:id/similar` de 205 elementos. Escribe: el
`PATCH` de la línea y los `PATCH /api/movements` en bloque del sí, contestados por
`page.route` con una imitación con estado. Sus tres tests comprueban que, al desmarcar uno
y decir que sí, viajan dos peticiones (200 y 4 ids, cada una con solo `ids` y
`categoryId`); que al decir que no solo viaja el `PATCH` de la línea; y que si la segunda
petición falla no se manda nada más y la línea dice cuántos cambiaron y cuántos no. Su
primera ruta aborta cualquier `/api` no prevista y apunta método y ruta en una lista que
cada test comprueba vacía al acabar. Desde la misma feature,
`e2e/action-notice-in-view.spec.ts` y `e2e/statement-fix-category.spec.ts` responden
`GET /api/movements/:id/similar` (por defecto, sin otros movimientos) en lugar de
`GET /api/category-rules/preview`.

`e2e/needs-attention.spec.ts` (feature #43) entra en `Needs attention` desde el menú, marca
un descuadre de saldo como revisado y comprueba que sale de la lista: en la sesión solo
hay `GET` y ese `PATCH`, con el cuerpo `{"status":"reviewed"}`, y la red de seguridad no
tuvo que parar ninguna llamada. Desde la feature #44 tiene dos tests, y sus respuestas de
`GET /api/needs-attention` traen el bloque `checked`. El segundo da por mirada una compra de
MyInvestor sin certeza con una nota, la ve en `Already looked at` y le quita la marca: el
`POST` y el `DELETE` de `/api/needs-attention/checks` los responde el propio test (201 y
204), que guarda la marca entre lecturas. Comprueba que en la sesión hay un `GET` al
entrar, el `POST` con `{"list":"uncertainPurchases","movementId":…,"note":"…"}`, un `GET`,
el `DELETE` del id de la marca y otro `GET`. `e2e/import-dialog.spec.ts` solo añade
`checked` vacío a su respuesta de `**/api/needs-attention`.

- **Modo local (`pnpm test:e2e`)**: Playwright arranca el **dev server**
  (`npm run dev` → 5173) si no hay uno corriendo. `VITE_API_URL` se lee de
  `.env.development`.
- **Modo CI (`CI=true pnpm test:e2e`)**: Playwright arranca `npm run preview`
  contra el **build de producción** en 4173. Requiere `dist/` → ejecutar
  `pnpm build` antes. El puerto es sobreescribible con
  `E2E_PREVIEW_PORT` (útil si el 4173 cae en un rango de puertos excluidos por
  Windows en la máquina local, p. ej. 4151–4250). Aquí la app **también debe montar**: `VITE_API_URL` se
  hornea en el bundle desde `.env.production` en tiempo de build. El fail-fast
  de `src/shared/config.ts` **no se relaja**: si el entorno de build es
  inválido, la app se niega a arrancar y el e2e lo descubre (página en blanco
  + errores de consola).
- **Cobertura de la puerta (`./init.sh`, sección 6)**: solo chromium, contra
  el dev server. Es la red de seguridad diaria: si alguien rompe el arranque
  (config invalidada, tokens que dejan de cargar, CSS de producción que se
  cae), `./init.sh` termina en rojo.

## Base de datos / Persistencia

- **No aplica en el frontend.** No hay ORM ni acceso directo a datos. La
  persistencia vive en el backend hermano (**gastos-backend**: Fastify +
  Prisma + PostgreSQL) y se consume **solo por la API**.
- Fuente de verdad del contrato: `gastos-backend/docs/api-contract.md`
  (ver `docs/related-projects.md`).

## Restricciones / decisiones de versionado

- **Node bloqueado** a `^22.22.2 || ^24.15.0 || >=26.0.0` (campo `engines`).
  Ese suelo **no es arbitrario: lo dicta `jsdom`** (30, y la 31 desde el
  2026-11-21 pide exactamente el mismo rango), que es la dependencia más
  exigente del stack. Se subió el 2026-08-03 al actualizar jsdom, para que quien
  esté por debajo falle al instalar con un mensaje claro en vez de reventar a
  mitad de los tests. Si algún día se baja jsdom, este rango puede relajarse.
  El resto de dependencias usan rangos semver estándar (`^` / `~`) fijados en
  `package.json`; el lockfile es `pnpm-lock.yaml`.
- **Librerías prohibidas:** ninguna declarada aún. Si se decide vetar algo
  (p. ej. un UI kit para forzar componentes propios), anótalo en
  `docs/conventions.md` → *Estilos / UI* y aquí.
- **Bootstrap (feature #1, 2026-07-08):** se confirman las versiones ya fijadas
  en `package.json` (TypeScript `~6.0.3`, Vue `^3.5.39`, Vite `^8.1.3`, Pinia
  `^3.0.4`, Vue Router `^5.1.0`, Vitest `^4.1.10`) como línea base; **no se
  añadió ninguna dependencia nueva**. Se creó el esqueleto feature-based en
  `src/` (`features/`, `shared/`, `services/`, con `.gitkeep` para carpetas
  vacías) y se retiró el scaffold de ejemplo (`src/stores/counter.ts`). El
  cliente HTTP (`services/http.ts`) y Tailwind quedan para sus features
  respectivas (#2 y #3).

## Mantenimiento de dependencias

> Última pasada: **2026-12-24**, tarea de mantenimiento (no es una feature): ocho
> paquetes menores y de parche (Vue 3.5.48, `vue-router` 5.7.6, `@lucide/vue`
> 1.96.0, Vite 8.4.5, `@vitejs/plugin-vue` 6.1.2, `vue-tsc` 3.4.4, oxlint 1.99.0,
> Playwright 1.66.1). TypeScript **7.1.2** se probó con `vue-tsc` 3.4.4 y sigue sin
> entrar. `pnpm audit`: 3 moderados antes y después, todos de los tests.
> Informe: `progress/implementations/dependency-upgrade-2026-12-24.md`.
> Pasadas anteriores: 2026-12-17 (`progress/implementations/dependency-upgrade-2026-12-17.md`:
> doce menores y de parche, `vue-router` sale de la 5.4.0),
> 2026-11-30 (`progress/implementations/dependency-upgrade-2026-11-30.md`:
> siete menores y de parche),
> 2026-11-21 (`progress/implementations/dependency-upgrade-2026-11-21.md`:
> doce menores y de parche, `jsdom` 31.0.1 mayor),
> 2026-11-01 (`progress/implementations/dependency-upgrade-2026-11-01.md`),
> 2026-10-28 (`progress/implementations/dependency-upgrade-2026-10-28.md`),
> 2026-10-04 (`progress/implementations/dependency-upgrade-2026-10.md`)
> y 2026-09-13, feature #12 (`dependency-cleanup-and-upgrade`), informe en
> `progress/implementations/dependency-cleanup-and-upgrade.md`.

### Cómo se hace una actualización aquí

`pnpm outdated` lista lo desatendido (o `ncu`, que no es dependencia del proyecto: hay
que tenerlo instalado en la máquina), pero **no se sube todo de golpe**: si algo rompe,
mezclar 20 paquetes hace imposible saber cuál fue. El orden que funciona es:

1. Línea base: `./init.sh` en verde **antes** de tocar nada.
2. Todo lo **minor/patch** junto → verificar. En la pasada del 2026-10-04 se hizo con
   `pnpm add` paquete a paquete, conservando el tipo de rango que tenía cada uno; con
   `ncu -u --target minor` sale lo mismo.
3. Cada **major uno a uno**, verificando entre medias.
4. Cierre: `pnpm build` (lo demás lo cubre ya `./init.sh`, incluidos los tipos
   desde el 2026-10-04).

Desde la higiene del **2026-09-30**, `./init.sh` cubre **lint sin `--fix`**,
**formato (`prettier --check`)**, la suite unitaria y el e2e smoke en chromium.
Desde la higiene del **2026-10-04** comprueba además los tipos con `vue-tsc`, que
mira los `.vue`; desde el **2026-12-17** lo hace el paso 4 del plugin `harness`,
también en `--fast`. Lo que sigue **sin** cubrir es `pnpm build`: en una
actualización de dependencias hay que lanzarlo a mano. Ver la tabla completa en
`docs/verification.md` → *Qué comprueba la puerta*.

### Lo que subió por debajo en la pasada del 2026-12-24

Comparando las claves de `packages:` del lockfile antes y después (**253 → 252**).
Ninguna versión mayor de dependencias indirectas:

- `vue-tsc` 3.4.4 sube los cuatro `@volar/*` de 2.4.33 a **2.4.35** (siguen pidiendo
  `typescript <7`).
- `vue-router` 5.7.6 deja de usar `muggle-string` 1.0.6, que sale (queda la 0.4.1,
  de `vue-tsc`).
- Los `@vue/compiler-*` y `@vue/shared` quedan en una sola versión, 3.5.48: al subir
  `vue`, `@vue-macros/common` (de `vue-router`) y `@vue/test-utils` seguían en las
  3.5.47; se igualaron con `pnpm update --depth 10`, dentro de los rangos.
- `brace-expansion` 5.1.5 → 5.1.6. `rolldown` no cambia (sigue en 1.5.1).

### Lo que subió por debajo en la pasada del 2026-12-17

Comparando las claves de `packages:` del lockfile antes y después (**254 → 253**):

- **Avisos de seguridad**, con `pnpm update --depth 10 <paquetes>`, dentro de los
  rangos y sin tocar `package.json`: `cross-spawn` 7.0.6 → **7.1.2** (la pide
  `npm-run-all2`), `brace-expansion` 5.0.9 → **5.1.5**, `semver` 7.8.5 → **7.8.6** y
  `glob` 13.0.6 → **13.0.7** (las tres, por `@vue/test-utils` > `js-beautify`).
  **Quedan cuatro avisos moderados**, dos de `glob` (arreglados en la 14.0.6) y dos
  de `minimatch` (en la 11.0.8): `js-beautify` 2.0.3 pide `glob ^13.0.6`, y
  `editorconfig` 3.0.2 y `glob` 13 piden `minimatch` 10. Solo llegan por
  `@vue/test-utils`, que es de los tests: `pnpm audit --prod` no da ninguno.
- **Versiones mayores de dependencias indirectas:** `bcp-47` y `bcp-47-match`
  2 → 3 y `chokidar` 5 → 6. Con `vue-router` 5.7.2 entran también `local-pkg` 2.0.0,
  `muggle-string` 1.0.6 y `quansync` 1.0.0, que conviven con las anteriores.
- `vite` 8.4.4 sube `rolldown` 1.3.4 → **1.5.1**.
- Los `@vue/compiler-*` quedan en una sola versión, 3.5.47 (antes, 3.5.45 y 3.5.46).

### Lo que subió por debajo en la pasada del 2026-11-30

Comparando las claves de `packages:` del lockfile antes y después (**256 → 254**).
Ninguna versión mayor de dependencias indirectas:

- `vite` 8.4.0 sube `rolldown` 1.2.19 → **1.3.4** (y `@oxc-project/types`
  0.156.0 → 0.160.0) y trae `napi-windows-process-start-time` 0.1.0. Con
  `rolldown` 1.3.4 el binario opcional `@rolldown/binding-wasm32-wasi` sigue, pero
  **salen** `@napi-rs/wasm-runtime`, los tres `@emnapi/*` (los `2.0.0-beta.2` que
  entraron el 2026-11-21), `@tybys/wasm-util` y `tslib`.
- `npm-run-all2` 9.1.0 trae `argsclopts` 1.1.1 y deja de usar `ansi-styles` 7 y
  `memorystream`.
- `vue` 3.5.46 trae su `@vue/compiler-sfc` y `@vue/compiler-ssr` 3.5.46, con
  `postcss` 8.5.34 y `source-map-js` 1.2.4 **al lado** de las 8.5.32 y 1.2.2, y
  `csstype` 3.2.4. Las 3.5.45 de `@vue/compiler-*` siguen: las piden
  `@vue-macros/common` (de `vue-router` 5.4.0), `vue-tsc` 3.3.14 y
  `@vue/test-utils` 2.6.0 (`pnpm why @vue/compiler-dom`).

### Lo que subió por debajo en la pasada del 2026-11-21

Comparando las claves de `packages:` del lockfile antes y después (**277 → 256**).
Dos versiones mayores de dependencias indirectas, ninguna del build de producción:

- `jsdom` 31 cambia su motor de CSS por uno propio: **salen** `@asamuzakjp/css-color`,
  `@asamuzakjp/dom-selector`, `@bramus/specificity`, los seis `@csstools/*`,
  `css-tree`, `mdn-data`, `bidi-js` y `require-from-string`; **entran** `bcp-47`,
  `bcp-47-match`, `is-alphabetical`, `is-alphanumerical`, `is-decimal` y
  `parse5-parser-stream`. `parse5` sube a 8.1.1 y con él `entities` **8 → 9**
  (la 7 sigue para el compilador de Vue).
- `rolldown` 1.2.19 (lo traen Vite 8.3.8 y `unplugin` 3.7.0) declara un binario
  opcional para WebAssembly, `@rolldown/binding-wasm32-wasi`, con
  `@napi-rs/wasm-runtime` 1.2.6, `@emnapi/core` y `@emnapi/runtime`
  **2.0.0-beta.2**, `@emnapi/wasi-threads` 2.2.0, `@tybys/wasm-util` y `tslib`.
  Solo se instala en máquinas `wasm32`; en Windows x64 no está en `node_modules`.
- Sale la copia duplicada de `lightningcss` 1.32.0 (queda la 1.33.0) y la de
  `source-map-js` 1.2.1 (queda la 1.2.2).

### Lo que subió por debajo en la pasada del 2026-11-01

Ninguna versión mayor. `vue-tsc` 3.3.14 sube `@volar/language-core`,
`@volar/source-map` y `@volar/typescript` de 2.4.28 a 2.4.30 y
`@vue/language-core` de 3.3.13 a 3.3.14, y trae cinco paquetes nuevos:
`@volar/language-service` 2.4.30 (lo pide `@volar/typescript` 2.4.30),
`vscode-jsonrpc` 10.0.0, `vscode-languageserver-protocol` 3.18.5,
`vscode-languageserver-textdocument` 1.0.16 y `vscode-languageserver-types` 3.18.5.
Son de la comprobación de tipos, no van al build de producción (el bundle salió
idéntico, mismo hash `index-oXIqPBcg.js`). El lockfile pasó de 272 a 277
paquetes. **Dato a recordar:** `@volar/typescript` y `@volar/language-service`
2.4.30 declaran `peerDependencies: { "typescript": "<7" }` (la 2.4.28 no
declaraba ninguna), así que desde esta pasada `pnpm add` de TypeScript 7 avisa de
peers.

### Lo que subió por debajo en la pasada del 2026-10-28

En el diff del lockfile entran nueve versiones mayores de dependencias indirectas
y salen cuatro (contadas por el reviewer comparando las claves de `packages:`):

- De los tests (las trae `jsdom` 30.1.3 o `vitest` 5.0.5, ninguna va al build de
  producción): `@asamuzakjp/dom-selector` 9 → 10, `data-urls` 7 → 8,
  `whatwg-url` 16 → 17 (convive con otra 17.x), `tr46` 6 → 7 y `obug` 2 → 3.
- De `vue-router` 5.4.0, a través de `ast-walker-scope` 0.10.0: entran
  `ast-kit` 3 y `@babel/parser`, `@babel/types`, `@babel/helper-string-parser` y
  `@babel/helper-validator-identifier` 8, **al lado** de las 2.x y 7.x
  que siguen usando el compilador de Vue y `@vue-macros/common`. Son
  herramientas de compilación, no código que se sirva al navegador.

El lockfile pasó de 261 a 272 paquetes. La suite (2.077 tests) y el build
pasaron con ellas.

### Lo que subió por debajo en la pasada del 2026-10-04

Al subir `jsdom` a 30.1.1 y `vitest` a 5.0.3 cambiaron de versión mayor cinco
dependencias indirectas, todas de los tests y ninguna del build de producción:
`@asamuzakjp/css-color` 6 → 7, `@asamuzakjp/dom-selector` 8 → 9,
`html-encoding-sniffer` 6 → 7, `w3c-xmlserializer` 5 → 6 y `why-is-node-running` 2 → 3.
El lockfile pasó de 237 a 234 paquetes. Lo leyó el reviewer en el `git diff` del
lockfile; la suite (1.703 tests) pasó con ellas.

### Por qué TypeScript 7 no entra (todavía)

TypeScript 7 está publicado (`7.0.2`) y **la config del proyecto ya es
compatible**: no usa nada de lo que la 7 elimina (`baseUrl`, `outFile`,
`target: ES5`, `moduleResolution: node10`…). Aun así se **descarta a propósito**
y `typescript` se queda en `~6.0.3` (la última 6.0.x publicada):

1. **TS 7 no tiene API programática estable.** Sus `exports` solo publican
   `version` y rutas `unstable/*` (`unstable/sync`, `unstable/ast`…); ya no hay
   `typescript/lib/*` ni la API JS clásica.
2. **`vue-tsc` depende de esa API y no arranca.** Comprobado por última vez el
   **2026-12-24** con `vue-tsc` **3.4.4** y `typescript` **`7.1.2`**, instalados
   en el propio repo; antes, el 2026-12-17 con `vue-tsc` 3.4.2 y `typescript` 7.0.2, el 2026-11-30, el 2026-11-21 y el 2026-11-01 con la misma `vue-tsc`
   3.3.14, el 2026-10-28 con 3.3.13 y el 2026-10-04 con 3.3.12. Las siete veces `pnpm type-check`
   termina con exit 1 y este error, antes de comprobar ningún archivo:

   ```
   Error [ERR_PACKAGE_PATH_NOT_EXPORTED]: Package subpath './lib/tsc' is not
   defined by "exports" in …/node_modules/typescript/package.json
       at resolveTscPath (…/vue-tsc/index.js:73:43)
   ```

   `pnpm build` cae con él (exit 1, `ERROR: "type-check" exited with 1.`), porque
   lanza `type-check` en paralelo. Es un fallo duro, no un aviso. Es el mismo
   error que dio `vue-tsc` 3.3.11 en la feature #12 (2026-09-13).
3. **`./init.sh` no lo detectaba en la prueba del 2026-10-04.** Con TypeScript 7
   instalado, ese día `./init.sh` terminó con exit 0 (tsc, lint, formato, 1703 tests
   unitarios y el e2e de chromium): entonces no ejecutaba `vue-tsc` ni el build.
   Ese mismo día, después de la prueba, se añadió a `init.local.sh` un paso que
   ejecuta `pnpm type-check` y pone `./init.sh` en rojo si falla (ver
   `docs/verification.md` → *Comprobación de tipos dentro de `./init.sh`*; desde el
   2026-12-17 lo hace el paso 4 del plugin `harness`, no `init.local.sh`). Hasta el
   2026-10-28 no se repitió la prueba con TypeScript 7 instalado; el paso sí se
   comprobó entonces con un error de tipos en un `.vue`. `pnpm build` sigue
   sin ejecutarlo `./init.sh`: hay que lanzarlo a mano.

   **Prueba del 2026-10-28**, ya con ese paso: con TypeScript 7.0.2 y `vue-tsc`
   3.3.13, `./init.sh` termina con **exit 1**. Su sección 6b dice
   `[FAIL] Fallido: pnpm type-check (exit 1)` con el mismo
   `ERR_PACKAGE_PATH_NOT_EXPORTED`, y el resumen
   `[FAIL] Entorno NO está listo`. Ahora `./init.sh` sí lo detecta. (El paso 4,
   `npx tsc --noEmit --incremental`, siguió diciendo «Type check OK».)

   **Prueba del 2026-11-01**, con TypeScript 7.0.2 y `vue-tsc` 3.3.14: lo mismo.
   `pnpm type-check` exit 1 con el mismo `ERR_PACKAGE_PATH_NOT_EXPORTED`,
   `pnpm build` exit 1 (`ERROR: "type-check" exited with 1.`) y `./init.sh`
   exit 1 (`[FAIL] Fallido: pnpm type-check (exit 1)` en 6b). Novedad: `pnpm add`
   avisa ya de peers (`✕ unmet peer typescript`, `Wanted: <7` por
   `@volar/typescript` 2.4.30 y `@volar/language-service` 2.4.30). Es decir, la
   serie 3 de `vue-tsc` declara ahora por escrito que no admite TypeScript 7.

   **Prueba del 2026-11-21**, con TypeScript 7.0.2 y `vue-tsc` 3.3.14 (la misma
   combinación, porque no ha salido ninguna `vue-tsc` nueva): `pnpm add` vuelve a
   avisar de peers (`✕ unmet peer typescript`, `Wanted: <7`), `pnpm peers check`
   sale con 1 y `pnpm type-check` sale con 1 con el mismo
   `ERR_PACKAGE_PATH_NOT_EXPORTED`. Esta vez solo se lanzó `pnpm type-check`;
   `pnpm build` y `./init.sh` no se repitieron con la 7 instalada.

   **Prueba del 2026-11-30**, otra vez con TypeScript 7.0.2 y `vue-tsc` 3.3.14:
   `pnpm add` avisa de peers igual, `pnpm peers check` sale con 1 (`Wanted: <7`
   por `@volar/typescript` y `@volar/language-service` 2.4.30), `pnpm type-check`
   sale con 1 con el mismo `ERR_PACKAGE_PATH_NOT_EXPORTED` y `pnpm build` sale
   con 1 (`ERROR: "type-check" exited with 1.`). `./init.sh` no se repitió con la
   7 instalada.

   **Prueba del 2026-12-17**, con TypeScript 7.0.2 y `vue-tsc` **3.4.2**: lo mismo.
   `vue-tsc` declara ella `typescript >=5.0.0`, pero `@volar/typescript` y
   `@volar/language-service` 2.4.33 siguen pidiendo `<7` (`pnpm peers check` sale
   con 1), y `pnpm type-check` sale con 1 con el mismo
   `ERR_PACKAGE_PATH_NOT_EXPORTED`. `pnpm build` y `./init.sh` no se repitieron con
   la 7 instalada.

   **Prueba del 2026-12-24**, con TypeScript **7.1.2** (la primera 7.1 estable) y
   `vue-tsc` **3.4.4**: lo mismo. `pnpm add` avisa de peers y `pnpm peers check`
   sale con 1 (`@volar/typescript` y `@volar/language-service` 2.4.35 piden `<7`);
   `pnpm type-check --force` sale con 1 con el mismo `ERR_PACKAGE_PATH_NOT_EXPORTED`
   (`resolveTscPath`, `vue-tsc\index.js:100:43`) y `pnpm build` sale con 1
   (`ERROR: "type-check" exited with 1.`). `./init.sh` no se repitió con la 7
   instalada.

Tras las pruebas del 2026-10-04, del 2026-10-28, del 2026-11-01, del 2026-11-21,
del 2026-11-30, del 2026-12-17 y del 2026-12-24 se volvió a `typescript` `~6.0.3` (la última 6.0.x publicada) y los comandos
quedaron otra vez en exit 0.

**El camino que hay (investigado el 2026-11-01; detalle, fuentes y opciones en
`progress/implementations/dependency-upgrade-2026-11-01.md` → «TypeScript 7:
opciones»):**

- La serie 3 de `vue-tsc` **no va a admitir TypeScript 7**. Lo que viene es la
  **versión 4 de las herramientas de Vue** (`vuejs/language-tools`, PR #6170, en
  alfa), que **elimina `vue-tsc`**: los `.vue` los comprueba el propio `tsc` de
  **TypeScript 7.1**, con la opción `contentMappers` del `tsconfig` apuntando al
  paquete `@vue/content-mapper` y lanzando `tsc --runExternalCode`. Exige
  `typescript >=7.1.0-beta`; no funciona con la 7.0.
- Estado el 2026-11-01: `@vue/content-mapper` y `@vue/language-core`
  `4.0.0-alpha.2` (publicadas el 2026-10-29), `typescript` `7.1.0-beta`
  (2026-10-20). El plan de TypeScript 7.1 (microsoft/TypeScript#63703) pone la RC
  el 2026-11-10 y la estable el **2026-11-24**; la beta salió dos semanas más tarde
  de lo previsto.
- Estado el 2026-11-21 (`pnpm view … dist-tags`): `typescript` sigue con
  `latest 7.0.2` y `beta 7.1.0-beta`; **no hay RC de la 7.1** (la prevista para
  el 2026-11-10 no ha salido), solo `next 7.1.0-dev.20261120.1`.
  `@vue/content-mapper` y `@vue/language-core` van por `4.0.0-alpha.3` (la de
  `@vue/content-mapper`, publicada el 2026-11-01; el `latest` de `@vue/content-mapper` sigue apuntando
  a `4.0.0-alpha.0`). `vue-tsc` sigue en `latest 3.3.14`. Ninguna de las dos
  condiciones de «Cuándo reintentarlo» se cumple.
- Estado el 2026-11-30 (`pnpm view … dist-tags` y `time`): `typescript` sigue con
  `latest 7.0.2` y `beta 7.1.0-beta`; **no hay 7.1.0 estable** (prevista el
  2026-11-24) **ni RC** (no hay ninguna `7.1.0-rc` en la lista de versiones), solo
  `next 7.1.0-dev.20261129.1`. `@vue/content-mapper` y `@vue/language-core` van
  por `4.0.0-alpha.5` (publicada el 2026-11-30T01:30Z; la `alpha.4`, el
  2026-11-29); el `latest` de `@vue/content-mapper` sigue en `4.0.0-alpha.0` y
  `vue-tsc` en `latest 3.3.14`. Ninguna de las dos condiciones se cumple.
- Estado el 2026-12-17 (`pnpm view … dist-tags` y `time`): la **7.1.2 estable se
  publicó ese mismo día**, a las 21:07 UTC. `@vue/content-mapper` sigue en alfa
  (`4.0.0-alpha.13`). Se cumple una de las dos condiciones. Con `typescript` 7.1.2,
  `vue-tsc` 3.4.2 da el mismo `ERR_PACKAGE_PATH_NOT_EXPORTED` (probado por el
  reviewer fuera del repo).
- Estado el 2026-12-24 (`pnpm view … dist-tags`): `typescript` `latest 7.1.2`;
  `@vue/content-mapper` sigue en alfa (`alpha 4.0.0-alpha.18`, `latest
  4.0.0-alpha.0`). Sigue cumpliéndose solo una de las dos condiciones.
- Probado el 2026-11-01 en una **copia del proyecto fuera del repo** (no en el
  repo): con TypeScript 7.1.0-beta y `@vue/content-mapper` 4.0.0-alpha.2, `tsc -b
  --runExternalCode` sí revisa los `.vue` (detecta un error metido a propósito en
  el `<script setup>` y otro en la plantilla), pero da **1.270 errores falsos**
  con la configuración por defecto (los `data-*`, `aria-*`, `onClick`, `lang`,
  `title` que se pasan a componentes) y **4** tras añadir
  `dataAttributes`, `htmlAttributes` y `fallthroughAttributes`. `vite build`
  salió con el mismo bundle. En Windows, con el `node_modules` de pnpm por
  defecto, el `tsc` de la 7.1 beta se cae por una ruta de más de 260 caracteres;
  hubo que instalar con `node-linker=hoisted`.
- Usar TypeScript 7 **solo para los `.ts`** dejando `vue-tsc` en la 6 es
  posible (se comprobó en otra copia: `typescript` como alias de
  `@typescript/typescript6`, que `vue-tsc` 3.3.14 reconoce, y la 7 con otro
  nombre), pero aquí casi no gana nada: solo `tsconfig.node.json` (los 3 archivos de
  configuración `vite`, `vitest` y `playwright`) no tiene `.vue`; `tsconfig.app.json` y
  `tsconfig.vitest.json` importan `.vue` y siguen necesitando `vue-tsc`.

El otro motivo que había (`typescript-eslint` limitaba TypeScript a `<6.1.0`)
**desapareció con ESLint** en la feature #12; no cambia la conclusión.

**Cuándo reintentarlo:** ya no tiene sentido repetir la prueba con una 3.3.x
nueva de `vue-tsc`: la 3.3.14 declara `typescript <7` (por `@volar` 2.4.30). Hasta
el 2026-10-28 la regla era «cuando `vue-tsc` publique una versión posterior a la
3.3.13»; salió la 3.3.14 y seguía pidiendo `typescript/lib/tsc`. La 3.4.2
(2026-12-17) y la 3.4.4 (2026-12-24, ya con `typescript` 7.1.2), tampoco. Desde el
2026-11-01 se reintenta cuando se cumplan **las dos**: `typescript` **7.1.0
estable** publicada (prevista el 2026-11-24) y una **4.0.0 no alfa** de
`@vue/content-mapper` (beta o estable). Hasta entonces, en cada pasada basta con
mirar `pnpm view @vue/content-mapper dist-tags` y `pnpm view typescript dist-tags`.
La prueba entonces ya no son los tres comandos de antes: es cambiar
`pnpm type-check` a `tsc --build --runExternalCode` con `contentMappers` en el
`tsconfig`, y que `pnpm type-check`, `pnpm build` y `./init.sh` salgan con 0 sin
errores falsos. Es un cambio de configuración y de `package.json`, no una subida
de versión: lo decide el humano. Hasta entonces `pnpm outdated` seguirá
ofreciendo la 7: es esperado, no es un despiste.

### Otras trampas conocidas

- **`pnpm add` de un major puede añadir peers nuevas sin avisar en claro.**
  Comprueba siempre `pnpm peers check` después (así salió la peer no opcional
  `@vue/devtools-api` de Pinia 4, que hoy resuelve `autoInstallPeers`).
- **Antigüedad mínima de versiones (pnpm 11).** pnpm rechaza versiones
  publicadas hace menos de `minimumReleaseAge` (1 día por defecto). Si hace
  falta una más reciente, pnpm crea `pnpm-workspace.yaml` con
  `minimumReleaseAgeExclude`. **Esas entradas caducan solas**: en cuanto la
  versión cumple la antigüedad sobran. En cada pasada se revisan y se borran las
  obsoletas; en la feature #12 se borraron todas (oxlint 1.73/1.77, Vue 3.5.41,
  Vite 8.2.1, `@vitest/eslint-plugin`, `eslint-plugin-oxlint`) y con ellas el
  fichero, porque no contenía nada más.
  **`pnpm outdated` ya no enseña las versiones demasiado nuevas:** en la pasada
  del 2026-10-28, `ncu` ofrecía `@types/node` 26.6.6 y `@lucide/vue` 1.63.0,
  publicadas ese mismo día, y `pnpm outdated` daba como última 26.6.5 y 1.62.0.
  No se forzaron: se subió a esas dos y no hizo falta crear `pnpm-workspace.yaml`.
  En la pasada siguiente ya cumplirán la antigüedad. (Así fue: el 2026-11-01
  `pnpm outdated` ya daba 26.6.6 y 1.66.0, y las tres de esa pasada, la más
  reciente `@lucide/vue` 1.66.0 del 2026-10-31, entraron sin excepción.)
  El 2026-11-21 pasó otra vez: `vue` 3.5.46 se había publicado el día anterior
  (2026-11-20T08:21Z) y `pnpm outdated` daba 3.5.45; se subió a 3.5.45.
  El 2026-11-30, igual con `@lucide/vue`: la 1.84.0 se había publicado el día
  anterior (2026-11-29T06:12Z) y `pnpm outdated` daba 1.83.0; se subió a 1.83.0.
  (La 3.5.46 de `vue` entró ese día sin excepción.)
- **`vue-router` escribe en `sessionStorage` desde la 5.5**, bajo la clave
  `vue-router:scroll`, aunque el router no tenga `scrollBehavior` (este no lo
  tiene). Por eso se quedó en 5.4.0 en las pasadas del 2026-11-21 y del 2026-11-30:
  `e2e/category-rules.spec.ts` exigía `sessionStorage` vacío. Desde el
  **2026-12-17** ya no está en la 5.4.0 (hoy, 5.7.6; repetido el 2026-12-24) y esa prueba exige que no haya ninguna clave **salvo
  esa, por su nombre exacto**. Al navegar no cambia nada: el router solo guarda
  posiciones con `history.scrollRestoration` en `manual`, que solo pone él si hay
  `scrollBehavior`; aquí sigue en `auto` y lo guardado es siempre `{}`. Medido en
  chromium con la 5.4.0 y la 5.7.2 (entrar, cambiar de página, atrás, adelante y
  recargar): las mismas posiciones. Si algún día se añade `scrollBehavior`, sí
  guardará posiciones ahí.
- **`@vue/test-utils` 2.6.0 ya no hace profundamente reactivas las props**
  (pasada del 2026-11-21). Un objeto o array pasado como prop y mutado después en
  el test ya no repinta el componente: hay que envolverlo en `reactive()` antes de
  montar o pasar un valor nuevo con `setProps`. Los 2.202 tests de hoy pasan con
  ella; afecta a los que se escriban a partir de ahora.
- **`./init.sh` reutiliza cualquier servidor que ya esté en el puerto 5173.**
  `playwright.config.ts` tiene `reuseExistingServer` fuera de CI; si otro
  proyecto tiene su `vite` levantado en ese puerto, el e2e se ejecuta contra esa
  otra aplicación y fallan todas las pruebas (el 2026-11-21: 95 de 95, con la
  página de otro proyecto en la captura). Antes de culpar a la subida, mirar
  quién escucha en el 5173 (`netstat -ano | grep LISTENING | grep :5173`).
  Pasa también con **este** proyecto: un `pnpm dev` abierto antes de la subida sigue
  con el Vite anterior en memoria, y el e2e no prueba las versiones nuevas (el
  2026-12-17 se lanzó además contra otro servidor, con configuración propia y otro
  puerto). Hay que reiniciar ese `pnpm dev` después de actualizar.
- **Sin navegadores de Playwright, `./init.sh` se salta el e2e y sale con 0**
  (solo un `[WARN] Navegadores de Playwright no encontrados`). El 2026-11-21 la
  carpeta de navegadores estaba vacía antes de tocar nada; hubo que instalar
  chromium para que la línea base incluyera el e2e. Mirar ese aviso en la salida
  de cada `./init.sh` de una pasada.
- **El e2e de chromium falló a veces por dos pruebas.**
  - `category-rules.spec.ts:779` (ahora `:793`, cabo 41 de `docs/roadmap.md`),
    **arreglada el 2026-11-04**: un color de fondo que difería en 1
    (`rgb(21, 28, 35)` frente a `rgb(20, 27, 34)`). La prueba daba el bloque por
    quieto con dos lecturas que podían caer en el mismo fotograma, mientras el
    botón recién pulsado aún cambiaba de color. Ahora espera antes a que no quede
    nada en hover ni ninguna transición en marcha: 120 de 120 en chromium
    (`progress/reviews/e2e-category-rules-779.md`).
  - `action-notice-in-view.spec.ts:998` (era `:992` hasta el 2026-11-04), **sin causa comprobada**: el 2026-11-01
    un `./init.sh` salió con exit 1 por ella (`watch.aborted` con
    `"GET /api/movements"`) y el siguiente salió con 0; no se ha visto fallar con
    las versiones de antes de esa pasada, y el reviewer no la hizo fallar en 60
    repeticiones. Si `./init.sh` cae solo en el e2e, repetirlo antes de culpar a la
    subida.
- **Subir Playwright obliga a bajar navegadores** (`npx playwright install`): los
  binarios van atados a la versión.
- **Vitest 5** (feature #12) no exigió cambios en `vitest.config.ts`. Lo que
  cambia de comportamiento y conviene recordar al escribir tests: limpia los
  mocks antes de cada test por defecto, falla si un `expect` asíncrono no se
  espera con `await`, exige `vi.mock`/`vi.hoisted` en el nivel superior del
  fichero y deja sus salidas (json, junit, blob, adjuntos) en `.vitest/`.
- **El e2e del scaffold (`e2e/vue.spec.ts`) estuvo roto de fábrica** desde la
  feature #1 (esperaba `<h1>You did it!</h1>` que `App.vue` ya no pinta) hasta
  la feature #6, que lo sustituyó por la prueba de humo `e2e/app-boot.spec.ts`.

## Acceso a la API en desarrollo: proxy + base relativa

> Feature #7 (`api-types-and-net-worth-client`, 2026-09-12). Sin dependencias
> nuevas.

El backend **no tiene CORS** (se decide en su despliegue). Si el navegador
llama directo a `http://localhost:3000`, la petición se bloquea. La solución es
el **proxy del dev server**, declarado en `vite.config.ts`:

```ts
server: { proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } } }
```

**El choque que había que resolver.** El proxy solo interviene si la petición
sale contra el **origen del dev server**. Pero `createHttp` construye la URL con
`new URL(path, config.apiUrl)` y `loadConfig` exigía una URL **absoluta**: con
`VITE_API_URL=http://localhost:3000` el navegador se saltaba el proxy y chocaba
con CORS. Proxy y configuración se contradecían.

**Decisión: `VITE_API_URL` admite una base *root-relative*, y los entornos
locales usan `/`.** `loadConfig(raw, origin)` acepta dos formas:

| Valor | Qué hace |
|---|---|
| `/` (empieza por `/`) | Se resuelve contra el origen de la página (`location.origin`) → la petición es **same-origin** y el proxy la reenvía. |
| `http://host:puerto` | Base absoluta: el navegador llama a ese origen directamente (necesita CORS en el backend). |

El fail-fast **no se relaja**: una base relativa sin origen que resolver (SSR,
Node puro) y un valor que no es ni URL parseable ni ruta absoluta siguen
lanzando `ConfigError` al importar `appConfig`. `apiUrl` sigue siendo siempre
una **URL absoluta ya resuelta**, así que `services/http.ts` no cambia.

**Trade-off.** La alternativa era apuntar `VITE_API_URL` al propio dev server
(`http://localhost:5173`): no tocaba `config.ts`, pero ata la configuración a un
puerto concreto — si el 5173 está ocupado, Vite arranca en el 5174 y **todas**
las llamadas se van al servidor equivocado sin error claro. La base relativa no
puede desincronizarse: sea cual sea el puerto, es el de la página. A cambio,
`AppConfig.apiUrl` deja de ser literalmente lo que pone el `.env` (se resuelve),
y un despliegue con la API en otro origen **tiene que** escribir la URL absoluta
y habilitar CORS.

**Consecuencia en los paths:** la base es el **origen** de la API, no
`…/api`. Los servicios piden rutas absolutas que ya incluyen el prefijo
(`http('/api/net-worth')`), como hace `src/features/net-worth/service.ts`.

Los cuatro `.env` committeados usan `/`: desarrollo (para el proxy), test (jsdom
aporta el origen) y producción (la app se sirve desde el mismo origen que la
API; ver `docs/related-projects.md`). La forma absoluta sigue cubierta por los
tests de `loadConfig`.

## Variables de entorno requeridas

- Convención Vite: solo las variables con prefijo **`VITE_`** se exponen al
  cliente vía `import.meta.env`. Playwright lee `CI` para su comportamiento
  en CI.
- La configuración se valida al arrancar en `src/shared/config.ts`
  (`loadConfig` + singleton `appConfig`); un entorno inválido impide el
  arranque con un `ConfigError` claro (feature #2, ADR-004).
- Ficheros committeados (sin secretos): `.env.example` (plantilla),
  `.env.development` (valores locales de `pnpm dev`), `.env.test` (Vitest),
  `.env.production` (valores del build de producción; necesario para que el
  build monte bajo `vite preview` en el e2e CI, ver *E2E en cada modo*).
  Overrides personales via `*.local` (git-ignored).

| Nombre | Descripción | Obligatoria | Ejemplo |
|--------|-------------|-------------|---------|
| `VITE_API_URL` | Base de la API: **origen absoluto** (`http://localhost:3000`) o **ruta root-relative** (`/`), que se resuelve contra el origen de la página. | sí | `/` |

> Puerto del backend **confirmado** contra el proyecto hermano en la feature #7:
> `http://localhost:3000`, y es el `target` del proxy de `vite.config.ts`.
