# Bitácora histórica (append-only)

> Cada vez que se cierra una sesión, su resumen se añade aquí.
> No edites entradas anteriores. Solo añades al final.

---

<!--
Plantilla para cada entrada nueva:

## YYYY-MM-DD — Feature N: nombre_de_la_feature
- **Agente:** quién/qué modelo
- **Plan:** descripción breve del enfoque tomado
- **Cambios:** lista de archivos tocados (alto nivel, no diff)
- **Verificación:** resultado de ./init.sh, número de tests
- **Cierre:** estado final de la feature, próxima feature
-->

## 2026-07-08 — Feature 1: bootstrap

- **Agente:** `implementer` (orquestado por `leader`) + `reviewer`. Flujo simple
  (no SDD): se trabajó a partir del `acceptance`.
- **Plan:** dejar una línea de salida limpia y repetible — arranque con un solo
  comando y estructura de carpetas base *feature-based* según
  `docs/architecture.md`, sin lógica de negocio, sin cliente HTTP y sin Tailwind.
- **Cambios:**
  - Esqueleto feature-based en `src/`: `features/`, `shared/`, `services/`
    (carpetas con `.gitkeep`; `services/http.ts` queda para la feature #2).
  - `src/App.vue` convertido en shell raíz mínimo (`<RouterView />`), retirando el
    contenido demo del scaffold; `src/__tests__/App.spec.ts` actualizado para
    verificar el outlet del router.
  - Retirado el scaffold `src/stores/counter.ts` y eliminada la carpeta
    `src/stores/`.
  - `docs/stack.md` actualizado (versiones base confirmadas, sin dependencias
    nuevas, referencia colgante a `counter.ts` eliminada).
- **Decisiones:**
  - **D1** — `App.vue` pasa a shell raíz con `<RouterView />` sin `import`
    explícito (vue-router lo registra global y aporta los tipos). Coherente con
    `architecture.md`. Aprobada por el reviewer.
  - **D2** — se elimina la carpeta `src/stores/` completa (no se deja `.gitkeep`):
    el árbol objetivo no la lista y los stores van por feature; se recreará cuando
    exista estado transversal. Aprobada por el reviewer.
  - (Delegadas en el intent) pnpm como gestor de paquetes y versiones base sin
    fijar nuevas; **ninguna dependencia instalada**.
- **Verificación:** `./init.sh` → **exit 0** (stack `node` detectado, type-check
  OK). Reejecutado en el cierre: sigue en verde. `pnpm type-check`, `pnpm build`
  y `pnpm test:unit run` en verde (Vitest: 1 archivo / 1 test). Nota no
  bloqueante y preexistente: pnpm avisa `[WARN] Unsupported engine` (node
  v24.11.0 vs `>=24.12.0`).
- **Cierre:** feature #1 `bootstrap` → **done**. Reviewer: **APPROVED**, sin
  cambios requeridos (`progress/reviews/bootstrap.md`). Trazabilidad conservada en
  `progress/implementation/bootstrap.md`, `progress/reviews/bootstrap.md` y
  `progress/summaries/bootstrap.md`. Próxima feature: #2 `fundamentos` (`pending`,
  SDD — requiere spec antes de implementar).

## 2026-07-10 — Feature 2: fundamentos

- **Agente:** `spec_author` + `implementer` + `reviewer` (orquestados por
  `leader`). Flujo **SDD**: spec en `specs/fundamentos/` aprobado por el
  humano antes de implementar; tasks T1–T13 ejecutadas en orden y marcadas `[x]`.
- **Plan:** capa transversal común, sin lógica de negocio: configuración por
  entorno tipada y validada al arrancar (fail-fast), jerarquía de errores con
  formato consistente `[<code>] <message>` + manejador global de Vue, cliente
  HTTP base reutilizable, y estructura feature-based consolidada.
- **Cambios:**
  - Creados: `.env.example`, `.env.development`, `.env.test` (committed, sin
    secretos); `src/shared/config.ts` (`AppConfig`, `loadConfig`, singleton
    `appConfig`); `src/shared/errors.ts` (`AppError` con `code`/`cause`,
    `ConfigError`, `ApiError` con `status`, `ValidationError`, `toAppError`,
    `formatError`, `handleGlobalError`); `src/services/http.ts` (`createHttp`
    + `http`); 3 specs co-localizados con 24 tests nuevos.
  - Modificados: `env.d.ts` (tipado de `VITE_API_URL`), `src/main.ts` (valida
    config antes de `mount` y registra `app.config.errorHandler`),
    `package.json` (script `"test": "vitest run"` para `init.sh`),
    `docs/architecture.md` (ADR-003 manejo de errores, ADR-004 validación
    manual de config, árbol actualizado), `docs/stack.md` (tabla de variables
    de entorno con `VITE_API_URL`, cliente HTTP hecho), `docs/verification.md`
    (retirado el aviso de que `init.sh` no ejecutaba Vitest).
  - Eliminados: `.gitkeep` de `src/shared/` y `src/services/`.
- **Decisiones:**
  - (Delegada a) patrón de errores de `docs/conventions.md` + manejador global
    en `app.config.errorHandler` → ADR-003.
  - (Delegada b) validación de config a mano, sin Zod (una sola variable hoy);
    revisar al consumir el primer endpoint → ADR-004.
  - (Añadidos aprobados en la puerta del spec) R3 (URL presente pero
    inválida), R14 (alias `"test"` en `package.json`) y `VITE_API_URL` como
    variable obligatoria concreta.
  - Detalle de implementación: `cause` declarado como propiedad propia de
    `AppError` (no `ErrorOptions` nativo) porque `tsconfig.vitest.json` usa
    `lib: []`; misma firma pública y comportamiento que el design.
- **Verificación:** `./init.sh` → **exit 0** con el bloque de tests activo
  (`pnpm test` → Vitest **25/25** en verde, sin el WARN anterior de tests);
  `pnpm type-check`, `pnpm lint` y `pnpm build` en verde. E2E omitido
  legítimamente (sin navegadores de Playwright instalados; condición prevista
  en T12). Trazabilidad completa R1–R14 → tests en
  `progress/implementation/fundamentos.md`.
- **Cierre:** feature #2 `fundamentos` → **done**. Reviewer: **APPROVED**
  (`progress/reviews/fundamentos.md`); resumen humano en
  `progress/summaries/fundamentos.md`. Trazabilidad conservada en
  `progress/implementation/fundamentos.md`. Próxima feature: #3 `tailwind-setup`
  (`pending`, flujo simple).

## 2026-07-10 — Feature 3: tailwind-setup

- **Agente:** `implementer` (orquestado por `leader`) + `reviewer`. Flujo simple
  (no SDD): se trabajó a partir del `acceptance`.
- **Plan:** dejar Tailwind CSS v4 instalado y configurado según la doc oficial
  de v4 para Vite (consultada vía ctx7): plugin `@tailwindcss/vite` +
  `@import 'tailwindcss'` en una CSS global, sin `tailwind.config.js` ni
  PostCSS; sin maquetar UI de negocio.
- **Cambios:**
  - `package.json` / `pnpm-lock.yaml`: +`tailwindcss` **4.3.2** y
    +`@tailwindcss/vite` **4.3.2** (devDependencies, exactas en lockfile).
  - `vite.config.ts`: registrado el plugin `tailwindcss()`.
  - Creado `src/assets/main.css` (CSS global, única entrada de Tailwind, con
    la excepción de `@apply`/`@reference` documentada en cabecera) e importado
    como primera línea de `src/main.ts`.
  - `src/App.vue`: clases de utilidad en el shell raíz (`min-h-screen
    bg-gray-50 text-gray-900 antialiased`); retirado el `<style scoped>` vacío.
  - `src/__tests__/App.spec.ts`: 3 tests (outlet del router, presencia de
    clases de utilidad, outlet dentro del wrapper).
  - `docs/stack.md`: sección *Estilos* con versiones exactas 4.3.2/4.3.2 y la
    forma de configuración; retirado el "Aún no instalado".
- **Decisiones:**
  - **D1** — CSS global en `src/assets/main.css` (ubicación estándar Vue/Vite
    para assets de app; `features/`/`shared/`/`services/` contienen código).
    Futuro destino de `@reference` si algún día aplica la excepción de `@apply`.
  - **D2** — cero `@apply` en el repo, conforme a la política de
    `docs/conventions.md` → *Estilos / UI*.
  - Nota jsdom: los unit tests verifican presencia de clases (jsdom no computa
    estilos); el render visual se cubrió con el build (utilidades presentes en
    `dist/assets/index-*.css`) y smoke con `pnpm dev` (servidor parado después).
- **Verificación:** `./init.sh` → **exit 0** (Vitest **27/27** en verde);
  `pnpm type-check`, `pnpm lint` y `pnpm build` en verde. Preexistente y no
  bloqueante: peer-dep `eslint-plugin-oxlint@1.72.0` vs `oxlint 1.73.0`.
- **Cierre:** feature #3 `tailwind-setup` → **done**. Reviewer: **APPROVED**
  (`progress/reviews/tailwind-setup.md`); resumen humano en
  `progress/summaries/tailwind-setup.md`. Trazabilidad conservada en
  `progress/implementation/tailwind-setup.md`. No quedan features `pending` en
  `feature_list.json`.

## 2026-07-20 — Feature 4: design-tokens

- **Agente:** `implementer` (orquestado por `leader`) + `reviewer`. Flujo simple
  (no SDD): se trabajó a partir del `intent` + `acceptance`.
- **Plan:** cargar los tokens del design system **control·cuentas** y exponerlos
  como utilidades de Tailwind v4, con el enfoque **híbrido** decidido por el
  humano — copia literal de los CSS de tokens a `src/assets/styles/` (re-copiable
  si el design system se regenera) + una capa `@theme inline` encima en
  `src/assets/main.css` que los mapea a los namespaces de Tailwind. La carpeta de
  referencia se mueve fuera de `src/` y se conserva íntegra. Sin portar ningún
  componente de React ni maquetar pantallas. **Cero dependencias nuevas.**
- **Cambios:**
  - Movido `src/design-system-source/` → `design-system/` (raíz, 83 archivos,
    íntegra; estaba untracked → `mv`). Queda fuera del type-check
    (`tsconfig.app.json` incluye solo `src/**/*`), del lint (`eslint.config.ts`
    `globalIgnores` + `.oxlintrc.json` `ignorePatterns`), de Prettier
    (`.prettierignore`, nuevo) y del escaneo de Tailwind (`@source not`).
  - Creados: `src/assets/styles/fonts.css`, `src/assets/styles/tokens/`
    (`colors.css`, `typography.css`, `spacing.css`, `base.css`) — copias de la
    fuente sin alterar **ningún valor**; el único cambio son los 7 alias de color
    `--text-*` → `--ink-*` en `colors.css` y sus usos en `base.css`.
  - `src/assets/main.css`: `fonts.css` primero de todo, luego
    `@import 'tailwindcss'`, luego los tokens, y una capa `@theme inline` de 47
    entradas que mapea cada alias a `var(--token)` (nunca a un valor literal).
  - `src/App.vue`: `bg-gray-50 text-gray-900` → `bg-surface-app text-ink-body`.
  - Tests: `src/assets/__tests__/styles.spec.ts` (10 tests nuevos) y
    `src/__tests__/App.spec.ts` reescrito (afirma los tokens + aserción negativa
    contra el retorno de `bg-gray-50`).
  - Docs: `docs/stack.md` (sección *Design system y tokens*, tabla de
    equivalencias de los 7 renombrados, mapa de utilidades) y
    `docs/conventions.md` (*Estilos / UI*: se maqueta con los alias semánticos;
    la guía de CONTENIDO del design system **no** se adopta).
- **Decisiones:**
  - **D1** — bordes expuestos como `--color-line-*` → `border-line-subtle`, no
    `border-*`. Aplanar a `--color-strong` habría generado `text-strong` como
    color de *borde*, colisionando con `text-ink-strong` (color de *texto*).
    Aprobada por el reviewer. No toca la copia: los tokens siguen llamándose
    `--border-*`.
  - **D2** — copia con la estructura espejo de la fuente (`tokens/`), para que
    re-copiar sea un `cp -r` y comprobar un `diff -r`.
  - **D3** — `.prettierignore` nuevo: `pnpm format` reformateaba las copias y
    rompía la identidad byte a byte con la fuente.
  - **Hallazgo 1** — `--shadow-*` **no** encajaba solo: Tailwind incrusta sus
    propios valores de sombra e ignora el `:root`. Mapeadas las 7 explícitamente.
  - **Hallazgo 2** — las webfonts no se cargaban: un `@import` remoto solo
    sobrevive al build si no le precede nada → `fonts.css` va el primero.
  - **Cierre (2026-07-20)** — restaurado `vueDevTools()` en `vite.config.ts`.
    Arrastraba una eliminación sin commitear ajena a esta feature (nota 2 del
    reviewer); decisión del humano: revertir. `vite.config.ts` queda **sin diff
    contra HEAD**. Se deja la llamada desnuda a propósito: el botón flotante de
    las DevTools no tiene opción de plugin para ocultarse (verificado en la doc
    oficial); se alterna con `Alt+Shift+D` y existe la ventana aparte en
    `/__devtools__/`. Es preferencia de runtime, no configuración.
- **Verificación:** gate completo re-ejecutado en el cierre, los cuatro en verde:
  `./init.sh` → **exit 0** (type-check OK, Vitest **37/37**, 5 archivos);
  `pnpm type-check` → exit 0; `pnpm lint` → exit 0 (oxlint + eslint, y `--fix` no
  cambia nada); `pnpm build` → exit 0 (`dist/assets/index-DkEZ2Yoc.css` 15.76 kB
  │ gzip 4.27 kB). Tests: 27 → **37**. La prueba real de una feature de CSS no la
  dan los unit tests (jsdom no computa Tailwind) sino el navegador: verificado
  por el implementer **y reproducido por el reviewer** en Chromium sobre estilos
  computados — `body` con `--surface-app` (`rgb(247,249,251)`), `--font-sans`
  (Hanken Grotesk) y 14px; `shadow-sm` con la sombra del diseño; `bg-brand`
  `#0A8F5F`; las 3 webfonts en `document.fonts`.
- **Deuda técnica pendiente (detectada por el reviewer, NO arreglada aquí):**
  el CSS de producción sale en **15.76 kB en vez de los 9.79 kB** que medía el
  implementer a mitad de feature. No es un fallo del cableado: es la detección
  automática de fuentes de Tailwind v4. Al excluir `design-system/` (acertado) se
  pasó por alto que Tailwind **también escanea los `.md` del arnés**, y esta
  feature llenó `docs/stack.md` de tablas que enumeran todas las utilidades.
  Comprobado en `dist/assets/index-*.css`: se emiten `.bg-chart-3`,
  `.fill-chart-3`, `.text-positive`, `.bg-negative-subtle`, `.border-line-subtle`,
  `.rounded-pill`, `.text-ink-muted`, `.container` (×6), `.flex`, `.grid`,
  `.text-red-500` y `.text-gray-900` — **ninguna** se usa en `src/`;
  `text-red-500` y `bg-gray-50` vienen literalmente de los ejemplos de
  `docs/conventions.md` y de `App.spec.ts`. No afecta a lo que pinta la app y no
  estaba en el `acceptance`, pero **crece con cada documento que se escriba**.
  **La solución pasa por acotar `@source` en `src/assets/main.css`**: limitarlo a
  `src/`, o añadir `@source not` para `docs/`, `progress/` y `specs/`; después
  comprobar que el bundle vuelve a la zona de los 10 kB. Merece su propia tarea
  de mantenimiento.
  > **RESUELTA por la feature #5 `tailwind-source-whitelist` (2026-07-21).** No la
  > retomes: el escaneo ya está acotado a `src/` con `source('../')` y el bundle
  > bajó a 9.67 kB. Anotación añadida al cerrar la #5; el texto original de esta
  > entrada no se ha modificado. Ver la entrada de la #5 más abajo.
- **Otra deuda anotada (preexistente, ajena a esta feature):** `e2e/vue.spec.ts`
  sigue siendo el scaffold y espera un `<h1>You did it!</h1>` inexistente desde
  la #1 (no entra en el gate: `init.sh` no corre E2E); `pnpm preview` no monta la
  app por falta de `.env.production` (fail-fast correcto de la #2); webfonts por
  CDN sin build offline; iconos Lucide sin instalar; formato de moneda/fechas por
  decidir.
- **Cierre:** feature #4 `design-tokens` → **done**. Reviewer: **APPROVED**, sin
  cambios requeridos (`progress/reviews/design-tokens.md`); resumen humano en
  `progress/summaries/design-tokens.md`. Trazabilidad conservada en
  `progress/implementation/design-tokens.md`. No quedan features `pending` en
  `feature_list.json`.

## 2026-07-21 — Feature 5: tailwind-source-whitelist

- **Agente:** `implementer` (orquestado por `leader`) + `reviewer`. Flujo simple
  (no SDD): se trabajó a partir del `intent` + los 8 criterios de `acceptance`.
- **Plan:** invertir el enfoque del escaneo de Tailwind v4 — de ir excluyendo
  carpetas una a una (juego de topos) a **declarar dónde vive el código**. Base
  del escaneo reanclada a `src/` con `source()` en el `@import`, más `index.html`
  declarado a mano; la exclusión de `design-system/` desaparece por redundante.
  Cero cambios visuales, cero dependencias nuevas, ningún token tocado.
- **Cambios:**
  - `src/assets/main.css`: `@import 'tailwindcss' source('../')` (el fichero vive
    en `src/assets/`, luego `'../'` = `src/`) + `@source '../../index.html'`;
    eliminado `@source not '../../design-system'` y su comentario. Diff acotado a
    las líneas 10-20, el bloque del `@import`; `@theme inline` y
    `src/assets/styles/**` intactos.
  - Creado `src/assets/__tests__/tailwind-sources.spec.ts` (12 tests): compila el
    bundle de producción **real** con la API de Vite (`build({ write: false })`) y
    asevera sobre el CSS emitido, no sobre la configuración.
  - `docs/stack.md`: nueva sección *Qué ficheros escanea Tailwind (lista blanca)*
    (mecánica, porqué, la trampa práctica y el aviso de que `src/` se escanea
    entero, tests incluidos); nota 4 reescrita para no dejar colgando el
    `@source not` eliminado.
  - `feature_list.json`: `pending` → `in_progress` → `done`.
- **Decisiones:**
  - **D-a** — test de **efecto**, no de configuración. Un `grep` de `source('../')`
    en `main.css` seguiría verde si el escaneo se ensanchara por otra vía (un
    `@source` nuevo, un plugin), que es justo el fallo silencioso que la feature
    evita. Coste medido: ~1 s; la suite entera sigue en 1,7 s.
  - **D-b** — los nombres de clase del test se **componen en runtime**
    (`probe('bg-', 'chart-3')`). Escritos literales, Tailwind los emitiría desde
    el propio spec (que ahora está dentro de la lista blanca) y la aserción «no
    está en el bundle» no podría fallar nunca.
  - **D-c** — el test **se autovigila**: cada sonda se valida antes de usarse
    (sigue citada fuera de `src/`, no se usa dentro), para que no degrade a verde
    trivial si la documentación deja de nombrarla.
  - **D-d** — `index.html` **declarado explícitamente**, no solo documentado.
    Verificado con evidencia: sin la línea, una clase puesta en `<body>` se cae
    del CSS **sin ningún error de build**. Es una inclusión fija y conocida, no
    una exclusión reactiva, así que no reabre el juego de topos.
- **Verificación:** gate completo, ejecutado por el implementer, **reproducido
  por el reviewer** y re-ejecutado en el cierre; los cuatro en verde: `./init.sh`
  → **exit 0** (6 test files, **49/49**), `pnpm type-check` → exit 0,
  `pnpm lint` → exit 0, `pnpm build` → exit 0. Tests: 37 → **49**.
  **Control negativo ejecutado por las dos partes:** quitando solo `source('../')`
  de `main.css`, la suite del fichero da 5 fallos (`container leaked into the
  bundle: the scan widened`). CSS de producción **15.81 kB → 9.67 kB** (gzip
  4.29 → 3.19) y de **35 a 13 selectores de clase** con el extractor estricto del
  reviewer (el informe cita 56 → 15 con un contador más laxo que incluye
  artefactos `.com`/`.googleapis` del `@import` de Google Fonts: mismo hecho,
  distinto método de conteo). Que la app se ve igual no se dio por bueno con «las
  4 clases están»: el reviewer comparó los dos bundles capa por capa —`@layer
  base` **byte-idéntico** (3589 B), todo lo que hay fuera de `@layer`
  **byte-idéntico** (4967 B), ninguna variable de theme cambia de valor y no queda
  ni un `var()` roto—; solo desaparece CSS muerto. Capturas de Chromium
  antes/después con el mismo sha256.
- **Deuda técnica pendiente (NO arreglada aquí):**
  - **D1 — `bg-gray-50` sigue viajando a producción.**
    `src/__tests__/App.spec.ts:30` contiene la cadena literal en la aserción
    `expect(wrapper.classes()).not.toContain('bg-gray-50')`. Ese fichero vive
    dentro de `src/`, luego entra en la lista blanca, y Tailwind lo lee como una
    mención más: **la clase se emite al CSS precisamente porque un test afirma que
    NO se usa**. Verificado por el reviewer: **1 aparición** de `.bg-gray-50` en
    el bundle y **ningún componente la usa**; es además el único de los nombres
    examinados que aparece citado dentro de `src/`. Es una clase de la paleta por
    defecto que `docs/conventions.md` prohíbe expresamente. **No compromete ningún
    criterio de la #5** (dictamen del reviewer): el criterio 3 nombra otras cuatro
    clases y las cuatro han desaparecido, y un test **es** código de aplicación,
    así que esto es un límite legítimo del enfoque, no un defecto. No se tocó
    porque `App.spec.ts` es de la feature #4 (AGENTS.md §3: fuera de scope se
    anota, no se aplica). **Arreglos posibles y coste:**
    1. Partir el nombre en runtime como hace el spec nuevo (`probe('bg-',
       'gray-50')`) — **una línea**, mismo valor de test.
    2. Afirmar sobre las clases **presentes** en vez de sobre una ausente — una
       línea; además el test deja de depender de un nombre que ya no importa.
    3. (Del reviewer, más ambiciosa) acotar el escaneo a `src/` **excluyendo los
       `__tests__/`**: ningún test aporta clases que la app necesite, porque los
       componentes se escanean solos. Reintroduce una exclusión, así que **merece
       su propia discusión con el humano**. Las opciones 1 o 2 bastan para saldar
       D1.
  - **D2 — fragilidad conocida del test nuevo.**
    `src/assets/__tests__/tailwind-sources.spec.ts:120` lee **el primer**
    `class="…"` de `App.vue` para comprobar que sus utilidades siguen en el CSS.
    Hoy es exacto —el SFC tiene un único atributo `class`— y el
    `toBeGreaterThan(0)` impide que pase en vacío, pero se queda corto en cuanto
    el shell crezca (más de un elemento con clases) o use clases dinámicas
    (`:class`): el positivo cubriría menos de lo que aparenta. **No es un fallo
    actual, es una caducidad conocida**: ampliar el regex o dejar constancia en un
    comentario el día que `App.vue` cambie.
- **Deudas preexistentes, sin cambios:** los selectores `.com` / `.googleapis` del
  CSS no vienen del escaneo sino del `@import` remoto a Google Fonts (se irán con
  las webfonts locales, ya anotado en `docs/stack.md`); `e2e/vue.spec.ts` sigue
  siendo el scaffold; `pnpm preview` no arranca por falta de `.env.production`
  (fail-fast correcto de la #2), por eso la comprobación de navegador se hizo
  contra `pnpm dev`.
- **Cierre:** feature #5 `tailwind-source-whitelist` → **done**. Reviewer:
  **APPROVED**, sin cambios requeridos (`progress/reviews/tailwind-source-whitelist.md`);
  resumen humano en `progress/summaries/tailwind-source-whitelist.md`.
  Trazabilidad conservada en
  `progress/implementation/tailwind-source-whitelist.md` (corregida al cerrar la
  imprecisión de estado: el diff real es `pending` → `in_progress`). **Salda la
  deuda del escaneo de Tailwind anotada en la entrada de la #4**, marcada allí
  como resuelta. No quedan features `pending` ni `in_progress` en
  `feature_list.json`.

## 2026-08-03 — Mantenimiento: actualización de dependencias

> No es una feature: no entra en `feature_list.json` ni pasa por
> implementer/reviewer. El trabajo es de configuración (`package.json`,
> tsconfig, docs), no de código de aplicación.

- **Agente:** `leader` en solitario. Sin subagentes: el cambio cae en la
  excepción de `CLAUDE.md` («cambios fuera del código de aplicación»). **No se
  tocó ni un fichero de `src/` ni de `e2e/`.**
- **Plan:** `ncu` reportaba 21 paquetes desatendidos. Se subieron **por fases**,
  verificando entre cada una, para poder aislar el culpable si algo rompía:
  línea base verde → los 18 minor/patch juntos → cada major **uno a uno** →
  verificación final. Se comprobó que `./init.sh` **no cubre** lint, build ni
  e2e (solo type-check y Vitest), así que esos se lanzaron a mano.
- **Cambios:**
  - `package.json`: 20 de 21 paquetes subidos. Majors: `jsdom` 29 → **30.0.1** y
    `pinia` 3 → **4.0.2**. Minors destacados: Vite 8.2.0, ESLint 10.8.0, oxlint
    1.77.0, Tailwind 4.3.3, Vue 3.5.40, vue-router 5.2.0, Playwright 1.62.1.
  - **Nueva dependencia de runtime: `@vue/devtools-api` `^8.2.1`.** Pinia 4 la
    convierte en peer **no opcional de instalación manual**. Ningún `import` de
    `src/` la nombra, así que parece borrable y no lo es; avisado en
    `docs/stack.md`.
  - `package.json` → `engines`: `^22.18.0 || >=24.12.0` → **`^22.22.2 ||
    ^24.15.0 || >=26.0.0`**. Decisión del humano, tras detectar que jsdom 30
    exige más Node del que el proyecto declaraba soportar: se sube el suelo para
    que quien esté por debajo falle al instalar con un mensaje claro, en vez de
    reventar a mitad de los tests.
  - `vitest.config.ts` + `tsconfig.node.json`: Vite 8.2 avisa de que su futuro
    `configLoader: 'native'` no resolverá `import … from './vite.config'` sin
    extensión. Añadida la extensión `.ts` y `allowImportingTsExtensions: true`
    (seguro: ese proyecto es `noEmit`). Aviso silenciado.
  - `docs/stack.md`: versiones al día y sección nueva ***Mantenimiento de
    dependencias*** — el procedimiento por fases, por qué TS 7 no entra y las
    trampas conocidas (peers que aparecen solas, `pnpm-workspace.yaml` que crece
    solo, el e2e roto de fábrica).
- **Descartado con evidencia: TypeScript 7.** No por prudencia — se instaló y se
  probó. La **config del proyecto sí es compatible** (no usa nada de lo que la 7
  elimina: `baseUrl`, `outFile`, `target: ES5`, `moduleResolution: node10`,
  verificado con `tsc --showConfig`). Lo que lo bloquea es el tooling:
  1. **`vue-tsc` 3.3.9 ni arranca:** TS 7 reestructuró los `exports` de su
     `package.json` y vue-tsc sigue resolviendo `typescript/lib/tsc` →
     `ERR_PACKAGE_PATH_NOT_EXPORTED`. Tumba `pnpm type-check` y con él
     `pnpm build`. Fallo duro, no un aviso.
  2. **`typescript-eslint` declara peer `>=4.8.4 <6.1.0`** y sigue igual en su
     última publicada (8.66.0); entra vía `@vue/eslint-config-typescript`, así
     que no se arregla subiendo nada.

  Revertido a `~6.0.3`. **`ncu` seguirá ofreciendo la 7: es esperado.** Las dos
  condiciones para reintentarlo quedan escritas en `docs/stack.md`.
- **Verificación:** `./init.sh` verde (49 tests, 6 ficheros), `pnpm build`
  verde, `oxlint` y `eslint` sin hallazgos, `prettier --check src/` limpio,
  `pnpm peers check` sin incidencias. **El CSS de producción conserva el mismo
  hash que antes de la actualización (`index-C9zTJsPb.css`, 9.82 kB)**: ni los
  tokens ni la capa de estilos se han movido, pese a subir Tailwind.
- **Fuera de scope (anotado, NO aplicado — AGENTS.md §3):**
  - **`e2e/vue.spec.ts` lleva roto desde la feature #1**, y no lo rompió esta
    actualización: espera `<h1>You did it!</h1>` del scaffold de Vue, y `App.vue`
    solo pinta `<RouterView />` con el router en `routes: []`. Falla en chromium,
    firefox y webkit. **Nadie se entera porque `./init.sh` solo ejecuta Vitest.**
    Ya venía anotado como deuda preexistente en la entrada de la #5; sigue
    mereciendo su propia tarea (reescribirlo contra la app real o borrarlo hasta
    que haya pantalla). Al subir Playwright hay que refrescar los binarios con
    `npx playwright install`.
  - **`@types/jsdom` (^28.0.3) va por detrás de `jsdom` (30.0.1)**, pero es la
    última publicada y ningún fichero de `src/` importa tipos de jsdom: hoy no
    molesta.
- **Cierre:** mantenimiento terminado, repo verde y commiteado por el humano
  (`c703169`). `feature_list.json` **sin cambios**: sigue sin features `pending`
  ni `in_progress`.

## 2026-08-10 — Feature #6 `e2e-smoke`

> El e2e del scaffold llevaba roto desde la #1 (`<h1>You did it!</h1>` ya no lo
> pinta `App.vue`) y nadie se entera: `./init.sh` no lo ejecutaba. Además el
> build de producción no montaba (no existía `.env.production` y `VITE_API_URL`
> se quedaba fuera del bundle), así que el modo CI del e2e daba página en
> blanco. Esta feature lo convierte en una puerta de humo real ejecutada por
> `./init.sh`.

- **Agente:** implementer (flujo simple, sin `sdd`).
- **Cambios:**
  - `.env.production` (nuevo, commiteado, sin secretos): `VITE_API_URL` se
    hornea en el bundle de producción, así el build monta bajo `vite preview`
    (modo CI) **sin relajar el fail-fast** de `src/shared/config.ts`.
  - `e2e/vue.spec.ts` → **`e2e/app-boot.spec.ts`**: prueba de humo real. Verifica
    que la app monta (`#app > div` presente), que el shell aplica el fondo del
    design system (compara `background-color` computado contra el token
    `--surface-app` de `:root`) y la tipografía (`--font-sans` → Hanken
    Grotesk), y que no hay errores de consola ni `pageerror`. Las comprobaciones
    de estilos son **por valor, no por nombre de clase literal** (aprendizaje de
    la #5: una clase escrita en un fichero escaneado acaba en el CSS). El
    `readCssVar` vive dentro del `evaluate()` para no rezagarlo a Node.
  - `playwright.config.ts`: headless por defecto (`HEADED=1` para verlas, así
    `./init.sh` no abre ventanas); puerto de preview sobreescribible con
    `E2E_PREVIEW_PORT` (el 4173 cae en el rango de puertos excluidos 4151–4250
    de Windows en esta máquina, `EACCES`).
  - `init.sh`: la detección de test runner ahora soporta `test:unit` (el script
    `test` ya no existe, solo `test:unit` de Vitest); nueva sección 6 que
    ejecuta `pnpm test:e2e --project=chromium` y **degrada con aviso claro** si
    faltan los navegadores de Playwright (grep de "Executable doesn't exist")
    en vez de fallar críptico. Resumen renumerado a sección 7.
  - `docs/stack.md` (E2E por modo, puerta de `init.sh`, `.env.production`,
    cobertura de `./init.sh`, trampa obsoleta del e2e del scaffold) y
    `docs/verification.md` (Nivel 2 y bloque de tests de `init.sh`).
- **Verificación:** `pnpm test:e2e` (local, dev server 5173) → 3/3 (chromium,
  firefox, webkit) en 6.5s. Modo CI (`pnpm build` + `CI=true pnpm test:e2e`) →
  3/3 en 7.5s (con `E2E_PREVIEW_PORT=8099` por el rango excluido local). `./init.sh`
  verde con el gate chromium ejecutándose; degradación probada con
  `PLAYWRIGHT_BROWSERS_PATH` vacío → aviso claro, no falla. `pnpm type-check`,
  `pnpm lint` y `pnpm build` en verde.
- **Fuera de scope (anotado, NO aplicado):** el build con el placeholder de
  producción seguirá llevando `http://localhost:3000` hasta que el primer
  endpoint real fije la URL; el puerto 4173 bloqueado en esta máquina es un
  problema del SO, no del repo (default en CI real es correcto).
- **Cierre:** feature #6 `e2e-smoke` → **done**. `./init.sh` ahora es una puerta
  que vigila el arranque de la app a diario. No quedan features `pending` ni
  `in_progress` en `feature_list.json`.

## 2026-09-12 — Parte 3 del handoff + features 7, 8 y 9

- **Agente:** `leader` (Claude Code) orquestando `implementer`, `reviewer` y un
  agente general con el rol de `spec_author` (el tipo no estaba registrado en la
  sesión). Punto de partida: `../docs/handoff-primera-vista-frontend.md`.
- **Plan:** revisar y corregir las features 7-9 redactadas en una sesión previa
  contra el handoff y el contrato real; después implementarlas en orden 7 → 8 → 9,
  con puerta humana en cada intent y en el spec de la 9.
- **Revisión de features:** choque proxy ↔ `appConfig.apiUrl` explicitado (F7),
  tipado reducido a `GET /api/net-worth` (F7), importes como string decimal
  (F7/F9), rutas en inglés y Lucide obligatorio (F8), total leído de la API y
  partición del bloque B llevada a `decisions.md` (F9).
- **Feature 7 `api-types-and-net-worth-client` → done** (commit `0a3e9cb`).
  Tipos y `getNetWorth()` con validación en frontera en `src/features/net-worth/`;
  proxy `/api`; `VITE_API_URL=/` con base relativa en `loadConfig`. Anomalía de
  orden (cierre antes del reviewer) anotada en la bitácora de la sesión.
  Resumen: `progress/summaries/api-types-and-net-worth-client.md`.
- **Feature 8 `app-shell` → done** (commit `f3a8ebc`). Shell en
  `src/shared/components/`, cinco rutas en inglés con `meta.label`/`meta.icon`,
  `@lucide/vue` 1.45.0. Resumen: `progress/summaries/app-shell.md`.
- **Feature 9 `net-worth-view` → done** (SDD). Humano aprobó cifras es-ES,
  fechas en-GB y 🔴2–🔴6 con la propuesta. Vista de Patrimonio (bloques A, B, E
  y avisos), `src/shared/money.ts` en céntimos exactos, store de patrimonio; el
  smoke e2e responde `/api/net-worth` con una muestra (🔴6, aprobado).
  Resumen: `progress/summaries/net-worth-view.md`.
- **Verificación:** `./init.sh` verde en cada cierre; al final 16 archivos /
  158 tests unitarios, build y e2e de humo (también sin backend, en modo CI).
  Contra el backend real: `/net-worth` muestra `88.850,64 €` = `curl` `"88850.64"`.
- **Pendiente del humano / backend:** confirmar el nombre de marca
  `control·accounts`; provocar un aviso real en pantalla; en el backend, fecha del
  primer dato por producto (cabo 4) y corregir el ejemplo del contrato (cabo 5).
  No bloqueantes de los reviewers: test de clic en la sidebar, ampliar
  `tailwind-sources.spec.ts`, página 404, `./init.sh` reutiliza el dev server de
  :5173 y no detectaría una dependencia del backend.
- **Cierre:** features 1-9 `done`. Siguiente etapa del roadmap: E5 (ingesta).

## 2026-09-13 — Feature 10: dark-theme

- **Agente:** `leader` (Claude Code) orquestando `implementer` y `reviewer`.
  Flujo simple (sin SDD).
- **Plan:** el humano vio la vista de Patrimonio y pidió toda la UI en tono
  oscuro, sin fondos claros, sin perder contraste y como regla para las vistas
  futuras. Se implementa redefiniendo los tokens semánticos a nivel global, sin
  tocar componentes ni las copias del design system.
- **Cambios:** `src/assets/theme-dark.css` (tema, cargado desde
  `src/assets/main.css` después de los tokens); `src/assets/__tests__/theme-dark.spec.ts`
  (61 pares de contraste leídos del propio tema, fondos oscuros, ningún color
  crudo en `.vue`); `docs/conventions.md` (la app es solo oscura, excepción
  acotada de contraste para texto `aria-hidden` y redundante) y `docs/stack.md`.
  Ningún `.vue` modificado. Capturas antes/después en
  `progress/implementation/dark-theme/`.
- **Decisiones:** sidebar `#0B1116`, zona central y topbar `#232C36`, tarjetas
  `#141B22`; negativos a coral y enlaces/info a azul claro para llegar a 4.5:1.
  La inicial de la ficha de banco se mide a 3:1 (decorativa y redundante), no
  hay tinta de la paleta que llegue a 4.5:1 con todos los colores de gráfico.
- **Revisión:** primera ronda CHANGES_REQUESTED solo por comentarios y
  documentación de esa excepción; segunda ronda APPROVED (la primera
  re-revisión se colgó y se relanzó).
- **Verificación:** `pnpm lint`, `pnpm type-check`, `pnpm build`,
  `pnpm test:unit` (17 archivos / 249 tests) y `./init.sh` con el e2e de humo
  sin cambios, en verde.
- **Cierre:** feature 10 → **done**. Siguiente etapa del roadmap: E5 (ingesta).

## 2026-09-13 — Feature 11: app-title-and-favicon

- **Agente:** `leader` (Claude Code) orquestando `implementer` y `reviewer`.
  Flujo simple (sin SDD).
- **Plan:** título de la pestaña `Control Accounts` y favicon propio en lugar del
  de Vue, a partir del logo del design system.
- **Cambios:** `index.html` (título y enlaces a iconos); `public/` con el SVG
  verde derivado de `design-system/assets/logo-mark.svg` (aria-label en inglés),
  PNG de 32 px y `apple-touch-icon` de 180 px rasterizados con Playwright; se
  borra el `favicon.ico` de Vue; test nuevo `src/__tests__/index-html.spec.ts`.
- **Decisiones:** variante verde, porque la casi negra se pierde en pestañas
  oscuras (1,18:1); la verde queda entre 2,9:1 y 4,1:1 en las cuatro barras
  probadas. Sin `.ico` ni dependencias nuevas.
- **Verificación:** type-check, lint, 254 tests, build, `./init.sh` y e2e de humo
  contra el build en chromium, firefox y webkit, sin errores de consola por el
  404 de `/favicon.ico`.
- **Cierre:** feature 11 → **done**. El nombre de la sidebar sigue siendo
  `control·accounts` (no se pidió cambiarlo).

## 2026-09-14 — Feature 12: dependency-cleanup-and-upgrade

- **Agente:** `leader` (Claude Code) orquestando `implementer` y `reviewer`.
  Flujo simple (sin SDD).
- **Plan:** auditar las dependencias, quitar las que no se usan, simplificar y
  actualizar. Decisiones del humano: quitar `vite-plugin-vue-devtools`, lint solo
  con oxlint, mantener `npm-run-all2`.
- **Cambios:** de 32 a 20 dependencias. Fuera `@vue/devtools-api` (directa),
  `@types/jsdom`, `vite-plugin-vue-devtools`, `jiti` y 8 paquetes de ESLint
  (con `eslint.config.ts`, `lint:eslint` y `.eslintcache`). `.oxlintrc.json`
  ampliado (categoría `suspicious`, overrides). `tsconfig.vitest.json` declara DOM
  en `lib` (lo aportaba `@types/jsdom`). Borrado `pnpm-workspace.yaml` (solo tenía
  exclusiones obsoletas de antigüedad mínima). Todo lo demás a su última versión,
  Vitest 5 incluido sin cambios de config ni tests. Docs, `.claude/agents/` y
  `.vscode/` sin referencias a ESLint ni DevTools.
- **No actualizado:** TypeScript sigue en 6.0.3. El bloqueo no era ESLint sino
  `vue-tsc`: el leader lo reprobó el 2026-09-14 con `typescript@7.0.2` y
  `vue-tsc@3.3.11` (la última) → `ERR_PACKAGE_PATH_NOT_EXPORTED` (`./lib/tsc`),
  porque TS 7 aún no publica su API programática. `@vue/devtools-api` sigue en
  `node_modules` porque es peer obligatorio de Pinia 4 y dependencia de
  vue-router 5; no está en `package.json`.
- **Cobertura de lint perdida:** reglas de `<template>` de Vue (~56) y reglas de
  Playwright (mitigado solo en CI con `forbidOnly`). `unicorn/no-array-sort`
  desactivada por falsos positivos.
- **Verificación:** `pnpm install --frozen-lockfile`, type-check, lint, 254 tests
  con Vitest 5, build y e2e contra servidor nuevo y build. `./init.sh` salió rojo
  por un dev server viejo (12/09) en :5173 con la config antigua; el leader lo
  paró con autorización del humano y `./init.sh` quedó en verde.
- **Cierre:** feature 12 → **done**.

## 2026-09-15 — Harness: carpetas de specs con número

- **Agente:** `leader` (Claude Code).
- **Qué:** el humano pidió que las carpetas de specs lleven el id delante. La regla
  existía solo en el backend (`specs/<nn>-<name>/`, desde el 2026-09-02). Se trae
  aquí: carpetas renombradas (`02-fundamentos`, `09-net-worth-view`,
  `13-import-dialog`, `14-import-report-details`), `docs/specs.md`,
  `specs/README.md`, `AGENTS.md`, `CLAUDE.md`, `CHECKPOINTS.md`, plantillas de
  `docs/` y `.claude/agents/*` actualizados, e `init.sh` exige el nombre con número.
  Las entradas anteriores de este historial conservan las rutas antiguas.

## 2026-09-15 — Feature 13: import-dialog

- **Agente:** `leader` (Claude Code) orquestando `spec_author` (agente general con
  su rol), `implementer` y `reviewer`. Flujo SDD; plan de diseño aprobado por el
  humano (progreso por fases sin tocar backend, botón en la barra, aviso incluido).
- **Spec:** `specs/13-import-dialog/`, 15 requirements. Corrección del humano al
  🔴2: todos los bancos tienen parser y no hay PDFs, así que el aviso baja a 0
  (cabo suelto 6 del roadmap retirado).
- **Cambios:** botón Import y aviso «N new files» en `AppTopBar` (slot `actions`)
  montados desde `AppShell`; `/import` y su entrada de sidebar retiradas; feature
  `src/features/import/` (types, service con `getPendingFiles`/`runImport` y parseo
  completo del informe, store con máquina de estados, lógica pura y componentes);
  compartidos nuevos `BaseButton`, `BaseSpinner`, `BaseDialog` (accesible, no
  cerrable mientras importa), `src/shared/validation.ts` y `src/shared/banks.ts`
  (con Revolut); `ApiError.apiCode`; un 200 no JSON pasa a `ValidationError`;
  líneas `contrast:` nuevas; e2e de humo y `e2e/import-dialog.spec.ts` con toda
  `/api` simulada.
- **Revisión:** APROBADO condicionado a la prueba real (C7); antes de ella se
  corrigieron tres notas (texto libre vacío tolerado, Revolut, 200 no JSON).
- **C7 (leader, con autorización del humano):** con 0 pendientes, «You're up to
  date». Con `revolut/2025/revolut_2026-09-15.csv` devuelto desde `procesados/`:
  POST sin body ni `Content-Type` → 200 en ~5,4 s, 35 duplicados, archivo movido,
  1 conflicto de categorización en la BD (titular «with a few things to check»,
  detalle en la F14), aviso a 0 y Patrimonio recargado, sin errores de consola.
- **Verificación:** type-check, lint, 443 tests, build, e2e y `./init.sh` en verde.
- **Cierre:** feature 13 → **done**. Siguiente: F14, spec en `spec_ready`.

## 2026-09-15 — Feature 14: import-report-details

- **Agente:** `leader` (Claude Code) orquestando `spec_author` (agente general con
  su rol), `implementer` y `reviewer`. Flujo SDD; el humano aprobó las 6
  decisiones de `specs/14-import-report-details/decisions.md` sin cambios.
- **Spec:** escrito antes de implementar la F13; el implementer lo adaptó al código
  real (12 adaptaciones, ninguna contradice decisiones del humano). Acceptance
  copiado por el leader desde la sección propuesta de `requirements.md`.
- **Cambios:** debajo de «Needs attention», avisos de fallo de pasadas finales
  (siempre visibles, «Your imported movements are safe.») y cinco secciones
  plegables cerradas con recuento: descuadres (tres cifras en columna), líneas no
  leídas (máx. 5 por archivo), traspasos por emparejar y conflictos de reglas
  (máx. 10), y archivos importados con cuenta o producto nuevo. Solo lectura.
  `details.ts` y componentes nuevos en `src/features/import/components/`;
  `BaseDialog` limitado a la altura de la ventana con cuerpo con scroll. Sin
  cambios en tipos, service ni store de la F13; sin dependencias nuevas.
- **Docs:** `docs/architecture.md` lista las piezas nuevas y la segunda
  dependencia `import` → `net-worth` (`holdingTypeLabel`); roadmap E5 ✅.
- **Revisión:** APROBADO sin cambios. Notas no bloqueantes: sección con recuento
  y lista vacía si el backend violara el contrato; contorno de foco que puede
  recortarse en el borde del scroll; separadores para lector de pantalla.
- **Verificación:** type-check, lint, 529 tests, build, 4 e2e y `./init.sh` en
  verde (e2e en modo CI). Sin prueba con un informe real del backend: pendiente de
  la próxima importación real del humano.
- **Cierre:** feature 14 → **done**. E5 completa. Siguiente etapa: E6 (revisar
  antes de confirmar).

## 2026-09-20 — Feature 15: review-queue

- **Agente:** `leader` (Claude Code) orquestando `spec_author`, `implementer` y
  `reviewer`. Flujo SDD. La parte 1 del traspaso
  (`../docs/handoff-pantalla-revision.md`) la cerró el backend con su feature 47.
- **Spec:** `specs/15-review-queue/`, 14 requirements. El humano aprobó las 6
  decisiones tal cual: ruta `/review` (Movements se queda para la E7), solo
  `pending_review` sin filtro de estado, filtros y página en la URL, búsqueda con
  espera de 350 ms, 100 por página y contador en la sidebar que se oculta si su
  consulta falla.
- **Cambios:** `src/features/review/` (types, service, filters, store, lógica pura
  y componentes), compartidos nuevos `BaseInput`, `BaseSelect` y `BaseCheckbox`,
  ruta `/review` y entrada en la sidebar con contador, y dos líneas en
  `import/store.ts` para refrescar ese contador tras importar. Solo lectura: ni un
  `PATCH`. Sin dependencias nuevas.
- **Incidencia:** el implementer se cortó a mitad por un límite de uso de la API y
  se retomó desde T10 sin perder trabajo.
- **Revisión:** APROBADO condicionado a C7. Notas no bloqueantes: un `data-test`
  citado en el spec que no existe, `?q=a` de una letra que se queda en la URL sin
  buscar, y falta la línea `contrast:` del punto de color de categoría.
- **C7 (leader, con el backend real):** contador 1.607 = API, totales idénticos,
  «Page 1 of 17» con 100 filas, `cafeteria` y `CAFETERÍA` → 3 y 3, sin categoría
  1.379, filtros conservados tras recargar, cero escrituras y cero errores de
  consola.
- **Verificación:** type-check, lint, 691 tests (51 ficheros), build, 8 e2e y
  `./init.sh` en verde.
- **Cierre:** feature 15 → **done**. Siguiente: F16 `review-actions`.

## 2026-09-22 — Features 16 y 17: review-actions y category-rules

- **Agente:** `leader` (Claude Code) orquestando `implementer` y `reviewer` (la F17
  además con `spec_author`). Flujo SDD en las dos.
- **F16 `review-actions`** (implementada el 2026-09-20, cerrada hoy): categorizar y
  confirmar desde `/review`, uno a uno y en bloque hasta la página entera, con
  `Undo` de la última acción. Primera pantalla de la web que escribe en la base de
  datos. Aprobada por el reviewer sin cambios.
- **T21, prueba contra el backend real** (con el visto bueno del humano): sobre el
  movimiento 42368 (IBERDROLA, 96,29 €, pendiente, Suministros), pulsando en la
  interfaz. Categorizar a Vivienda → `Undo` → vuelve a Suministros; `Confirm` → sale
  de la cola y el contador baja de 1.607 a 1.606 → `Undo` → vuelve a pendiente y a
  1.607. Antes y después idénticos salvo `updatedAt`; cuatro `PATCH` con solo
  `ids`/`categoryId`/`status`; cero errores de consola.
- **Commit único para F15 y F16** (`f427175`): la F16 amplió sin commitear los
  mismos archivos que creó la F15, así que un commit «solo F15» no habría
  correspondido a ningún estado compilado y probado. Queda explicado en el mensaje.
- **F17 `category-rules`** (alta, spec y cierre el mismo día): crear una regla desde
  una fila de Review, pantalla propia `Rules` para verlas, cambiarlas y borrarlas, y
  aplicarlas bajo demanda viendo cuántos se categorizaron, cuántos no casan y qué
  movimientos chocan. El humano aprobó las 6 decisiones tal cual: pantalla propia,
  texto propuesto por la primera palabra con sentido, aplicar como gesto aparte y
  con confirmación previa, no categorizar el movimiento de origen y enseñar todos
  los conflictos. Aprobada por el reviewer sin cambios.
- **T22, prueba contra el backend real** (con el visto bueno del humano, que eligió
  «aplicar y dejar lo que salga»): regla `tulotero` → Ocio creada desde Review y
  aplicada desde el aviso. La pantalla dijo «5 movements categorized · 1372 still
  without a matching rule · 1 conflict» y la API confirmó esos mismos cinco ids
  (21750, 33099, 33260, 33371, 42521). Solo dos escrituras: `POST
  /api/category-rules` y `POST /api/category-rules/apply` sin cuerpo.
- **Dos cosas que salieron de esa prueba y se corrigieron después:** el texto
  propuesto podía quedar demasiado corto (`mega` casaba también con «ACADEMIA OMEGA
  SL»; ahora crece hasta `MIN_PROPOSAL_LENGTH`), y el `data-test` de `BaseDialog` se
  perdía en la raíz `Teleport`, lo que dejaba pasando siempre un test de
  `RulesView.spec.ts`; ahora se traslada al panel y el test prueba las dos caras.
- **Rastro en los datos reales:** 63 reglas (nuevas `mega deportes` → Salud y deporte
  y `tulotero` → Ocio) y seis movimientos categorizados; 1.373 pendientes sin
  categoría.
- **Verificación:** type-check, lint, 905 tests (64 ficheros), build, 16 e2e y
  `./init.sh` en verde, ejecutado por el leader al final.
- **Cierre:** features 16 y 17 → **done**. E6 completa. Siguiente etapa: E7 (el
  extracto).

## 2026-09-24 — Feature 18: rule-match-preview

- **Agente:** `leader` (Claude Code) orquestando `spec_author`, `implementer` y
  `reviewer`. Flujo SDD. Salió de la prueba real de la F17: `mega` casaba también
  con «ACADEMIA OMEGA SL» y no había forma de verlo antes de aplicar.
- **Spec:** `specs/18-rule-match-preview/`, 15 requisitos. El humano aprobó las 5
  decisiones tal cual: aviso por encima de 50 movimientos sin bloquear el guardado,
  5 ejemplos recientes dentro del diálogo, 350 ms desde la última tecla, propuesta
  de texto que crece ante palabras genéricas y salta las de canal, y fallo del
  recuento que avisa y deja guardar igual. Sus dos respuestas previas: el recuento
  cuenta solo pendientes sin categoría, y los ejemplos se ven en el propio diálogo.
- **Cambios:** previsualización en el diálogo de la regla (recuento y ejemplos) con
  una sola lectura de `GET /api/movements` por texto —pendiente, sin categoría y del
  tipo del movimiento—, `src/shared/movements.ts` con la lectura que ahora comparten
  Review y las reglas, y mejora de `proposeMatchText`. Solo lectura: ni una
  escritura en todo el camino. Sin dependencias nuevas.
- **Revisión:** APROBADO sin cambios. El reviewer repitió la puerta entera y validó
  que nada escribe, que la consulta es la del spec, que la tabla de propuestas está
  fijada en tests y que la desviación declarada (medir por método en vez de por
  ruta, porque ahora el diálogo lee movimientos) no debilita lo que protegía.
- **T18, comprobación con el humano delante** (solo lectura): 14 conceptos reales en
  el diálogo. Lo que dice la pantalla coincide con la API en los 14; el filtro por
  tipo explica que `juan jose romero` dé 40 como ingreso y 8 como gasto. El aviso
  salta donde debía (`servicios selecta` → 355). Los ceros de `tulotero`,
  `mega deportes` e `iberdrola` son correctos: ya están categorizados. Cero
  escrituras y cero errores de consola.
- **Deuda que el humano deja para más adelante:** la propuesta arrastra papeleo y
  puntuación en «ANUL. /VivaGym» (`anul. /vivagym` en vez de `vivagym`) y sigue floja
  con nombres de canal («TRANS INM/ N26» → `trans inm`, que pesca también Openbank;
  «TPV VIRTUAL» → `tpv virtual`). El texto es editable y el recuento avisa, así que
  no rompe nada.
- **Verificación:** type-check, lint, 973 tests (67 ficheros), build, 17 e2e y
  `./init.sh` en verde.
- **Cierre:** feature 18 → **done**. Siguiente etapa: E7 (el extracto).

## 2026-09-26 — Feature 19: statement-by-month (y el encargo de las sumas honestas)

- **Agente:** `leader` (Claude Code) orquestando dos exploraciones en paralelo,
  `spec_author`, `implementer` y `reviewer`. Flujo SDD. Primera feature de la E7.
- **Antes del spec, dos exploraciones de solo lectura** (`progress/exploration/`),
  porque el humano pidió revisar el ruido que iba a ensuciar también los dashboards:
  - `ruido-traspasos-backend.md`: los `totals` del backend **ya excluyen** los
    movimientos con `transferId`, los `neutral` y los que tengan `productId`
    (`computeTotals`, `movements.service.ts:456-471`), y `GET /api/overview` usa esa
    misma función. Pero **`productId` no tiene escritor** y los únicos campos
    escribibles de un movimiento son `categoryId` y `status`: no hay forma de marcar
    «esto no cuenta» desde el frontend.
  - `ruido-traspasos-datos.md`: los 29 apuntes de depósito de myinvestor valen
    285.000 € de gasto y 275.652 € de ingreso, el 58 % de la base; 17 traspasos
    propios quedaron sin emparejar y 16 no tienen espejo importado; y **2 de las 40
    parejas detectadas son falsas** (dos multas casadas con Bizums de otra persona
    que le devolvía su parte), hoy fuera de las sumas sin motivo.
- **Encargo al backend:** `../docs/handoff-sumas-honestas.md`, con tres piezas
  (marcar un movimiento como que no cuenta, poder corregir emparejamientos y no perder
  los dudosos, y un filtro por traspaso) y una 🔴 para el humano: el vencimiento de un
  depósito trae principal e intereses juntos, así que excluirlo entero pierde ~900 €
  de ingreso real.
- **Spec:** `specs/19-statement-by-month/`, 15 requisitos. El humano aprobó las 6
  decisiones tal cual: flechas más selector de mes, sumas con etiquetas `Money in` /
  `Money out` / `Difference` y **nota permanente, sin botón de cerrar**, sobre por qué
  están infladas, lista continua con cabecera por día, un mes en una sola petición de
  200 con `Load more` de reserva, marca `Transfer` en los emparejados (se ven pero no
  suman) y el mes solo en la URL.
- **Cambios:** `src/features/statement/` (vista, store, componentes y lógica pura de
  meses), `/movements` deja de ser placeholder. Solo lectura: ni una escritura.
- **Revisión:** APROBADO sin cambios. El reviewer repitió la puerta, verificó que la
  nota no se puede cerrar ni esconder y que su texto coincide palabra por palabra con
  el diseño, que las cifras se pintan tal cual llegan (hay test que falla si alguien
  las sustituye por una suma local), y aceptó una a una las 7 desviaciones declaradas.
- **T18, comprobación con el humano delante** (solo lectura): seis meses contra la API
  —2026-09, 2026-07, 2026-03, 2025-12, 2024-01 y 2023-05, este vacío— con las tres
  cifras y el número de movimientos **coincidiendo al céntimo** en los seis. Mes vacío
  con su mensaje, `Next` apagado en el mes en curso, `2026-13` cayendo al mes actual y
  11 marcas `Transfer` que son los 11 `transferId` de la API. Cero escrituras.
- **Verificación:** type-check, lint, 1.060 tests (74 ficheros), build, 21 e2e y
  `./init.sh` en verde.
- **Cierre:** feature 19 → **done**. E7 a medias: quedan filtros y búsqueda, el
  interruptor del ruido (depende de la parte 1 del handoff) y corregir categorías
  desde el extracto.

## 2026-09-27 — Feature 20: statement-filters

- **Agente:** `leader` (Claude Code) orquestando `spec_author`, `implementer` y
  `reviewer`. Flujo SDD. Segunda rodaja de la E7.
- **Decisión de producto previa del humano:** los filtros **afinan el mes**; se
  conserva la navegación por meses y el rango libre de fechas no entra (se le
  ofrecieron las tres opciones con maqueta).
- **Spec:** `specs/20-statement-filters/`, 15 requisitos. El humano aprobó las 5
  decisiones tal cual: la barra de la cola de revisión se **parte** (la lógica pura a
  `src/shared/movement-filters.ts`, que `review/filters.ts` re-exporta; el componente
  se copia con cuatro controles: búsqueda, cuenta, categoría y sin categoría), línea de
  alcance con el recuento del propio filtro sin pedir el mes sin filtrar, mes y filtros
  en la URL con las claves de la cola, desplegables completos con `GET /api/accounts` y
  `GET /api/categories`, y «sin categoría» apagado al entrar.
- **La combinación que el contrato rechaza** (`categoryId` junto a `uncategorized`) se
  corrige en el cliente antes de que salga la petición: el 400 no puede verse.
- **Revisión:** APROBADO sin cambios. El reviewer comprobó con `git diff` que **ningún
  test de las features 15 a 18 cambió**, que la lógica mudada es idéntica carácter a
  carácter, y que las dos desviaciones sobre tests existentes **refuerzan** lo que
  protegían (el conjunto exacto de paths en vez de un `every`, y el test antifiltración
  de mensajes ampliado a 8 combinaciones).
- **T17, comprobación con el humano delante** (solo lectura): 8 combinaciones contra la
  API real —mes entero, una cuenta, la de inversión, una categoría, sin categoría,
  búsqueda, cuenta + sin categoría y búsqueda sin resultados—, con las cifras y el
  recuento cuadrando en las 8. La URL imposible manda una sola petición sin
  `categoryId` y sin error visible. Cero escrituras y cero errores de consola.
- **Hallazgo de producto:** julio de 2026 en n26 son **221,45 € de entrada y 1.038,07 €
  de salida**, frente a los 57.948 € y 59.096 € del mes entero; filtrando por
  myinvestor salen 55.169 € y 55.357 €, que es el depósito rodando. Hasta que llegue la
  marca del backend (parte 1 de `../docs/handoff-sumas-honestas.md`), **filtrar por
  cuenta es la única forma de ver el gasto real**.
- **Verificación:** type-check, lint, 1.135 tests (78 ficheros), build, 23 e2e y
  `./init.sh` en verde. Se instalaron los binarios de Playwright que faltaban en la
  máquina (no es dependencia nueva).
- **Cierre:** feature 20 → **done**. E7 sigue 🟡: quedan el interruptor del ruido
  (depende del backend) y corregir categorías desde el extracto.

## 2026-09-27 — Feature 21: statement-fix-category

- **Agente:** `leader` (Claude Code) orquestando `spec_author`, `implementer` y
  `reviewer`. Flujo SDD. Tercera rodaja de la E7 y **la primera vez que el extracto
  escribe**. Se eligió esta feature porque era la única de la etapa que no dependía de
  la sesión del backend, que estaba con su parte del handoff.
- **Intención del humano** a partir de un borrador razonado (`docs/intent-f21-draft.md`,
  ya borrado), con sus cuatro respuestas: solo la categoría (el estado no se toca), de
  uno en uno, sí crear reglas desde el extracto, y la línea desaparece al momento si el
  cambio la deja fuera del filtro.
- **Spec:** `specs/21-statement-fix-category/`, 17 requisitos (dos por encima del tope
  blando, con el motivo escrito). El humano aprobó las 5 decisiones tal cual: selector
  **escondido** (la etiqueta de categoría de la línea se vuelve editor en su sitio, una
  línea a la vez, para no convertir el extracto en otra cola), `Create rule` colgando de
  ese editor y **sin** categorizar el movimiento de origen (coherente con la F17), la
  línea desaparece también filtrando por una categoría concreta, deshacer sin cuenta
  atrás, y las cifras solo se repiden si hay filtro de categoría puesto.
- **La protección clave:** el cuerpo del PATCH se construye en un único sitio y lleva
  **solo `categoryId`**. La pantalla enseña también movimientos confirmados, así que un
  `status` colado los habría devuelto a pendiente en silencio.
- **Revisión:** APROBADO sin cambios. El reviewer verificó las dos barreras del cuerpo,
  que el e2e lo ejercita sobre un movimiento **confirmado**, y que el origen de jsdom
  coincide con el del backend real (de ahí que importe tanto que todo esté mockeado).
  Aceptó las 6 desviaciones, incluida la T3 que el implementer decidió no hacer.
- **T22, prueba contra el backend real** con visto bueno explícito del humano
  («cambiar y deshacer»): movimiento 32428 (RECIB /IBERDROLA, 53,18 €, 24 de marzo,
  Suministros). El editor ofreció 14 categorías, todas de gasto; cambio a Vivienda y
  deshacer devolvió Suministros. Dos PATCH, los dos con solo `categoryId`. Antes y
  después idénticos salvo `updatedAt`. Cero errores de consola.
- **Hallazgo de la prueba:** el backend **ya entregó su feature 49**. Las respuestas
  traen `excludedFromTotals` y el contrato documenta los filtros `transfer=only|none` y
  `excluded=only|none`, además de poder escribir esa marca en los dos PATCH. La parte 2
  del handoff (el interruptor del ruido) **queda desbloqueada**.
- **Verificación:** type-check, lint, 1.212 tests (82 ficheros), build, 28 e2e y
  `./init.sh` en verde.
- **Cierre:** feature 21 → **done**. De la E7 queda solo el interruptor del ruido, que
  ya es posible.

## 2026-09-29 — Feature 22: statement-exclude-from-totals

- **Agente:** `leader` (Claude Code) orquestando `spec_author`, `implementer` y
  `reviewer`. Flujo SDD. Cuarta rodaja de la E7 y la que hace que las sumas dejen de
  mentir.
- **Contexto:** el backend cerró su parte del traspaso `../docs/handoff-sumas-honestas.md`
  con las features **49** (`7711063`) y **50** (`a6195be`): `excludedFromTotals`
  escribible uno a uno y en bloque, filtros `excluded` y `transfer`,
  `GET /api/transfers`, `GET /api/transfers/ambiguous` y `GET /api/investments/deposits`.
- **Se repasaron con el humano tres borradores de intención** (`docs/intent-ruido-drafts.md`):
  marcar, el interruptor y revisar parejas. De sus respuestas salió esta feature y quedó
  acordado algo que no es código: **nada de marcar automáticamente por regla**; la marca
  la escribe siempre el humano.
- **Spec:** `specs/22-statement-exclude-from-totals/`, 16 requisitos. El humano aprobó
  las 5 decisiones tal cual: modo `Select movements` (las casillas solo cuando se piden,
  y entonces el editor de categoría de la F21 se apaga, para que el extracto siga siendo
  para leer), marcado con etiqueta gris y el importe atenuado en vez de fila coloreada
  (en myinvestor casi todo el mes irá marcado), confirmación a partir de 20 como en la
  F16, `Undo` sin cuenta atrás, y **un único camino de escritura** por
  `PATCH /api/movements` aunque sea un solo movimiento.
- **Esa última contradice a propósito el `acceptance`** que había derivado el leader, que
  hablaba de usar los dos endpoints. Se aceptó porque un solo camino es un solo sitio
  donde puede colarse un campo que no debe viajar.
- **Revisión:** APROBADO sin cambios. El reviewer verificó que un valor no booleano ni
  sale del frontend, las tres capas contra el tope de 200 y los ids repetidos, que
  `MonthTotals` no tiene diff (con `git`, no leyendo), y que tras cada acción se pide el
  mes una sola vez sin calcular nada en cliente. Dejó tres correcciones de documentación
  que hizo el leader, una ajena a la feature: `docs/verification.md` recomendaba
  `pnpm test:unit run`, que con `vitest run` como script sale con error.
- **Hallazgo al preparar la prueba: los 29 apuntes de depósito ya estaban marcados**,
  por la sesión del backend al probar su feature 49 contra datos reales. Efecto medido:
  el histórico pasa de 446.014/439.372 € a **170.512/154.522 €**, y julio de 2026 de
  57.948/59.096 € a **2.785,90/4.096,05 €**. Se avisó al humano de que otra sesión había
  escrito en sus datos.
- **T23, prueba con visto bueno explícito** («marcar y desmarcar»), sobre un movimiento
  sin marcar: 42373 (TRANS INM/ <persona>, 350 €, 31 de agosto). Al marcarlo la
  entrada del mes baja de 2.590,26 € a 2.240,26 € —exactamente 350— y al deshacer vuelve.
  Con el modo selección encendido la categoría deja de ser pulsable y la fila marcada se
  distingue. Dos PATCH con solo `ids` y `excludedFromTotals`. Antes y después idénticos
  salvo `updatedAt`. Cero errores de consola.
- **Verificación:** type-check, lint, 1.292 tests (84 ficheros), build, 34 e2e y
  `./init.sh` en verde.
- **Cierre:** feature 22 → **done**. De la E7 quedan dos: el interruptor del ruido y
  revisar las parejas de traspaso, las dos ya en borrador. Y queda sin usar en el
  frontend `GET /api/investments/deposits` (feature 50 del backend), que encaja en la E8.

## 2026-09-30 — Feature 23: statement-noise-toggle

- **Agente:** `leader` (Claude Code) orquestando `spec_author`, `implementer` y
  `reviewer`. Flujo SDD. Quinta rodaja de la E7.
- **Lo que de verdad hacía esta feature no era el interruptor, sino la nota.** La
  pantalla llevaba desde la F19 diciendo que las sumas estaban infladas sin remedio, con
  julio de 2026 como ejemplo (57.948/59.096 €). Tras la F22 eso era falso: julio lee
  2.785,90/4.096,05 €.
- **La nota y los números clavados.** El primer borrador del spec traía «17 traspasos sin
  pareja», «2 parejas falsas» y «150 €». El leader lo objetó: son literales que caducan
  igual que caducó la nota anterior. El humano pidió calcularlos, y entonces apareció el
  matiz importante: **no todo es calculable**. El «17» salió de una búsqueda por
  conceptos con falsos positivos posibles y el «2» de mirar dos multas entre el humano y
  el agente; ninguno de los dos lo sabe el programa. Resultado aprobado: la nota lleva
  **una sola cifra viva** (`ambiguousCount` de `GET /api/transfers/ambiguous`, una
  petición por sesión) y dice **en palabras, sin cifrar**, lo que es juicio del humano.
- **Spec:** `specs/23-statement-noise-toggle/`, 15 requisitos. Las otras decisiones: un
  solo interruptor que manda `excluded=none` y `transfer=none`, empezando apagado y
  viviendo en la URL; se dice cuántos movimientos esconde pero **nunca el importe**,
  porque la API devuelve las sumas a cero cuando se le pide solo lo apartado; la nota
  pasa de alarma ámbar a nota gris; interruptor y filtros se aplican los dos.
- **Revisión: CAMBIOS PEDIDOS y luego APROBADO.** El reviewer encontró `pnpm lint` en
  rojo (`no-underscore-dangle` por un `page_` en el e2e nuevo). **El hallazgo de fondo:
  `./init.sh` no ejecuta oxlint**, solo type-check, tests y e2e, así que salió «Entorno
  listo» con el lint roto — y el leader llevaba features reportando esa puerta como
  completa sin serlo. Queda pendiente de decisión del humano si se añaden lint y formato
  a `init.sh`.
- **El implementer aplicó la corrección y se quedó colgado** justo después. El leader
  verificó la puerta entera con el lint incluido y corrigió la tabla del informe, que
  declaraba el lint en verde cuando se había medido en rojo.
- **T20, comprobación con el humano delante** (solo lectura): cinco vistas contra la API
  —julio y diciembre con y sin interruptor, agosto filtrado por n26— cuadrando en las
  cinco. Al esconder el ruido **bajan las filas y no las sumas**, que es lo correcto:
  julio de 93 a 79, diciembre de 49 a 36. La nota sale **sin un solo dígito** y sin botón
  de cerrar. El recuento de dudosos es **una petición por sesión**, medido navegando tres
  meses y accionando el interruptor. La pega anotada por el reviewer (un mes vacío
  culpando al interruptor) se dio entonces por no reproducida. **Era falso** (corregido
  el 2026-10-05): el leader la probó con un parámetro de URL que no existe (`hideNoise`;
  el real es `hide`). Con el correcto sí ocurre: cabo suelto 11 del roadmap. Cero
  escrituras, cero errores.
- **Se cierra con un punto del humano a medias, a la vista:** pidió saber cuántos
  movimientos quedan fuera **y por cuánto**; el «cuántos» está, el «por cuánto» no puede
  estar, y está explicado en su resumen.
- **Verificación:** type-check, lint, 1.360 tests (86 ficheros), build, 39 e2e e
  `./init.sh`, todo en verde y repetido por el leader.
- **Cierre:** feature 23 → **done**. De la E7 queda una: revisar las parejas de traspaso.

## 2026-10-02 — Feature 24: transfer-pairs-review (y cierre de la E7)

- **Agente:** `leader` (Claude Code) orquestando `spec_author`, `implementer` y
  `reviewer`. Flujo SDD. Última feature de la E7.
- **Antes, higiene de la puerta** (`f0a1661`): `init.sh` no ejecutaba el lint ni
  comprobaba el formato, y por eso se había colado un lint rojo en la F23. Ahora son
  nueve pasos, con variantes de solo comprobación (`lint:oxlint:check`, `format:check`).
- **Intención del humano** del tercer borrador revisado con él: pantalla propia junto a
  Rules, ver todas las parejas para juzgarlas, y emparejar dudosos dentro.
- **Spec:** `specs/24-transfer-pairs-review/`, 15 requisitos. Pantalla `Transfers` en
  `/transfers`: arriba los grupos dudosos en dos columnas (`Money out` / `Money in`),
  eligiendo uno de cada; debajo las parejas enlazadas. Deshacer pide confirmación y deja
  un `Undo` que vuelve a enlazar. Etiqueta `Bizum` donde alguna pata lo mencione: dice
  un hecho, no una sospecha, y no esconde ni reordena.
- **Lo que el leader verificó contra el backend real antes de implementar** (solo
  lectura): las dos multas mal casadas **ya estaban deshechas** desde el 2026-09-28, por
  la sesión del backend; hay 38 parejas y 0 grupos dudosos. Y **corrigió el spec**, que
  llamaba «duplicados por una reimportación» a tres parejas iguales del 2026-07-24: cada
  lado entró en una sola importación con `daySequence` distinto y lo traen dos bancos por
  separado, así que lo más probable son tres transferencias reales.
- **Fallo del backend encontrado de paso, y encargado** en
  `../docs/handoff-paginacion-estable.md`: `GET /api/movements` con `pageSize=100`
  devuelve **1.605 movimientos distintos de 1.607**. Dos no aparecen nunca (uno es un
  vencimiento de depósito de 25.000 €) y dos salen dos veces, siempre en una frontera de
  página. El orden empata entre cuentas distintas con la misma fecha y el mismo
  `daySequence`, sin desempate único. Es determinista. **Afecta a la cola de revisión**,
  que pagina de 100 en 100; el extracto no, porque pide el mes de una vez.
- **Revisión: CAMBIOS PEDIDOS y luego APROBADO.** Tres arreglos: nombres de terceros en
  las fixtures; el aviso tras deshacer salía de una constante y era falso con una pata
  marcada como que no cuenta (**defecto del spec**, enmendado en R6 con tres frases); y
  una aserción del e2e que miraba el puerto 3000 y no podía fallar nunca.
- **Nombres de terceros en el repositorio.** Los había introducido el propio leader al
  copiar conceptos reales en un handoff y en el análisis de datos. Se anonimizaron
  documentos, spec, fixtures y e2e. La primera pasada del leader fue incompleta —buscó
  tres nombres y había más— y el reviewer lo señaló; se cerró con un barrido amplio.
  **El humano decidió dejar el historial como está**: los nombres siguen en dos commits
  antiguos, sin subir todavía.
- **T22, prueba con visto bueno explícito.** El spec proponía volver a enlazar la multa
  de 100 € para deshacerla; el leader lo objetó (recrear un error ya arreglado) y el
  humano eligió deshacer y rehacer una **pareja buena**: 42369/42519, 1.000 € de
  bankinter a n26, 9 de septiembre. Al deshacer, septiembre pasa de 161,82/966,84 € a
  1.161,82/1.966,84 € y quedan 37 parejas; al pulsar `Undo` vuelve a 161,82/966,84 € y a
  38. Solo cambian `transferId` (uno nuevo) y `updatedAt`. Dos escrituras. Cero errores.
- **Lo que la prueba no cubre:** emparejar dudosos solo está probado con datos
  fabricados, porque no hay ninguno real.
- **Verificación:** `./init.sh` de nueve pasos en verde: 1.452 tests (94 ficheros), e2e
  chromium, lint y formato; `pnpm build` en verde.
- **Cierre:** feature 24 → **done**. **E7 cerrada** (F19 a F24).

## 2026-10-02 — Feature 25: month-at-a-glance (arranca la E8)

- **Agente:** `leader` (Claude Code) orquestando `spec_author`, `implementer` y
  `reviewer`. Flujo SDD. Primera feature de la E8, los dashboards.
- **Plan de la etapa, aprobado por el humano** a partir de un borrador razonado con sus
  datos (`docs/intent-e8-draft.md`) y de lo que él mismo dejó decidido en `ideas.md` el
  2026-08-22: A el mes de un vistazo, B la tira del año, C recurrentes, D por categoría,
  y una pequeña con lo que ganó cada depósito. Sus respuestas: «mes normal» contra los
  doce anteriores, mes y año en una sola pantalla, y Patrimonio sigue siendo el inicio.
- **Lo que decidieron los datos:** solo el **6,9 %** de su gasto tiene categoría (10.625
  de 154.523 €), así que **D se aplaza**: un reparto por categoría sería hoy un gráfico
  que finge saber. Y los recurrentes existen sin categorías —24 conceptos que se repiten
  en seis meses o más—, pero **se le piden al backend** (`../docs/handoff-recurrentes.md`)
  en vez de calcularlos en el navegador.
- **Spec:** `specs/25-month-at-a-glance/`, 15 requisitos. La entrada `Overview` deja de
  ser un placeholder: una frase interpretada, las cuatro cifras, si fue un mes normal, y
  la línea de honestidad con el gasto sin categoría. Un mes está incompleto si el
  movimiento más reciente de la base es anterior a su último día, sin mirar el reloj.
- **Media → mediana, con un diagnóstico equivocado del leader.** El spec encontró que la
  media de doce meses estaba inflada. El leader propuso la mediana creyendo que eran
  picos sueltos y el humano la aprobó. Medido, **no arregla el caso que la motivó**:
  enero de 2026 sigue saliendo «53,5 % menos de lo habitual», porque entre octubre de
  2024 y septiembre de 2025 siete de doce meses pasan de 5.000 € de gasto por traspasos a
  cuentas propias de inversión sin marcar. La mediana resiste excepciones, no limpia
  datos. Se le enseñó la tabla y decidió seguir: es mejor que la media, y la comparación
  se corregirá sola cuando marque esos traspasos. **No se ajustó la fórmula** para que
  las etiquetas salieran bien sobre datos sucios.
- **Revisión:** APROBADO sin cambios de código. El reviewer verificó la mediana a mano,
  que es la única cifra que calcula el cliente, los textos carácter a carácter, y que las
  fixtures solo llevan totales y recuentos, sin conceptos ni nombres. El leader cerró tres
  cabos de texto: el borde del 25 % (el spec decía «un céntimo más» y el diseño y el
  código lo deciden a la décima), `feature_list.json` (seguía diciendo «media») y un paso
  de la T19 con un texto distinto del de R11.
- **T19, comprobación con el humano delante** (solo lectura): siete meses contra la API,
  con las cifras, la mediana y el gasto sin categoría coincidiendo en los siete. Agosto
  de 2026 lee «In August 2026, 2.590 € came in and 4.004 € went out: you spent 1.414 €
  more than came in», con la salida `More than usual` (34,9 % sobre 2.967,58 €).
  Septiembre sale como incompleto, sin tasa ni comparación. Las tres cifras de agosto son
  las del extracto. Patrimonio sigue siendo el inicio. Cero escrituras.
- **Verificación:** `./init.sh` de nueve pasos en verde: 1.575 tests (99 ficheros), e2e
  chromium, lint y formato; `pnpm build` en verde.
- **Cierre:** feature 25 → **done**. E8 a medias.

- 2026-10-04 — **F26 `overview-previous-months`**: en `Overview`, debajo del mes, los veinticuatro meses que acaban en el del último dato, con lo que entró y salió en cada uno y lo ahorrado en el periodo (pedido al backend en una sola petición). Se perdieron y se repusieron 44 tests por dos archivos del spec que solo se distinguían en una mayúscula. → [`summaries/overview-previous-months.md`](summaries/overview-previous-months.md)

- 2026-10-04 — **Higiene: `init.local.sh` falla si un `tasks.md` declara dos rutas que solo se distinguen en mayúsculas**, en sus cabeceras `Archivos:`. Sale del incidente de la F26. → [`summaries/init-local-rutas-mayusculas.md`](summaries/init-local-rutas-mayusculas.md)

- 2026-10-04 — **Mantenimiento: dependencias al día.** Once subidas menores y de parche (`vue` 3.5.43, `vite` 8.3.2, `vitest` 5.0.3, `jsdom` 30.1.1, `oxlint` 1.86.0, `prettier` 3.9.9 y otras cinco). TypeScript 7 probada con `vue-tsc` 3.3.12 y sigue sin poder entrar; se queda en 6.0.3. → [`summaries/dependency-upgrade-2026-10.md`](summaries/dependency-upgrade-2026-10.md)

- 2026-10-04 — **Higiene: `./init.sh` ejecuta `pnpm type-check`** desde `init.local.sh`. El paso 4 de `init.sh` (`npx tsc --noEmit --incremental`) no comprueba ningún archivo en este proyecto: `tsconfig.json` tiene `"files": []`. `./init.sh --fast` sigue sin comprobar tipos. → [`summaries/init-local-type-check.md`](summaries/init-local-type-check.md)

- 2026-10-11 — **F27 `action-notice-in-view`**: en `Review`, `Movements` y `Transfers`, la línea que dice lo último que hiciste, con su botón `Undo` o la frase de un fallo, se queda justo debajo de la barra de arriba al bajar por la página (también la línea verde de `Review` con `Apply rules now`). El botón `Undo` pierde la flecha curva y queda como la palabra `Undo` con fondo y borde; si la fila recién cambiada queda detrás de esa línea, la página sube lo justo para que se vea entera. → [`summaries/action-notice-in-view.md`](summaries/action-notice-in-view.md)

- 2026-10-12 — **F28 `repeated-labels`**: cada cuenta se lee una sola vez, como el banco y sus cuatro últimos dígitos (`Bankinter ···6182`), igual en `Movements`, `Review`, `Transfers`, `Net Worth` y en la cuenta que acaba de crear una importación; en `Net Worth` los dígitos ya no salen una segunda vez debajo. En los seis desplegables de categoría, cada categoría sin subcategorías sale una sola vez, como opción suelta. → [`summaries/repeated-labels.md`](summaries/repeated-labels.md)

- 2026-10-12 — **F29 `statement-readable`**: en `Movements`, un movimiento que no cuenta en las sumas (marcado, o uno de los dos de un traspaso) sale con el importe tachado y en gris, y `Transfer` y `Not counted` pasan a ser palabras bajo el concepto, junto a la cuenta. Las etiquetas de categoría son todas grises y `Uncategorized` lleva borde a rayas y no tiene fondo. La explicación de debajo de las cifras es una frase, con el resto plegado bajo `More about what counts`. Un mes sin movimientos con la casilla `Hide what does not count` puesta dice que no tiene movimientos, en vez de que están escondidos. → [`summaries/statement-readable.md`](summaries/statement-readable.md)

- 2026-10-14 — **F30 `rules-applied-result`**: tras aplicar las reglas, en `Rules` y en `Review` queda un recuadro con la hora y cuántos movimientos se han categorizado, y con `Show the N movements` se ve la lista de cada uno con el texto de la regla que casó y la categoría que se le puso; el recuadro se va con `Dismiss`, al recargar o al aplicar otra vez. En `Review`, sin aplicar nada, una frase bajo las cifras dice cuántos pendientes siguen sin categoría. → [`summaries/rules-applied-result.md`](summaries/rules-applied-result.md)

- 2026-10-16 — **F31 `deposit-counted-amount`**: en `Movements` y en `Review`, cada movimiento de depósito dice cuánto cuenta en las sumas: las aperturas y cancelaciones salen tachadas y en gris bajo `Deposit opening` / `Deposit cancellation`; un vencimiento conserva el importe del banco y debajo dice `Counts <interés>`; un depósito dudoso sale tachado con el motivo en ámbar y que de momento no cuenta. La frase bajo las cifras dice que de un depósito solo cuentan los intereses, y `Hide what does not count` esconde también aperturas y cancelaciones, pero no vencimientos ni dudosos. → [`summaries/deposit-counted-amount.md`](summaries/deposit-counted-amount.md)

- 2026-10-16 — revisión del humano con Claude, sin feature: **seis arreglos y un botón nuevo**. Importar vuelve a pedir la lista que tienes delante (`Review`, `Movements`, `Transfers` y las cuentas del desplegable). Un fallo de red al escribir recarga en vez de dar por hecho que no se escribió (`needsReload`, cabo 9). Las peticiones tienen un tiempo límite de 30 s, salvo la importación. Una dirección desconocida va a `Net Worth`. La barra lateral se queda con los iconos en pantallas pequeñas. Y `Review` tiene `Close everything pending…`: una categoría a todo lo que no la tiene y confirmado a todo lo pendiente, con `POST /api/movements/confirm-all`. Suite: 109 archivos, 1.850 tests (más los dos de la vista: 1.852).

- 2026-10-16 — tres cabos del roadmap, sin feature: **37(a), 8 y 36**. En `Movements`, tras una escritura en un mes de más de una página, `Load more` ya no vuelve a traer filas que están en pantalla (`refreshQuietly` conserva la página alcanzada y `loadMore` descarta los ids repetidos; test nuevo en `store.spec.ts`). La propuesta de texto de una regla salta también `anul`, `trans`, `inm` y `concepto` («ANUL. /VivaGym» propone `vivagym`). Y dos pasajes de `docs/guia-de-uso.md` (`Transfers` y el apartado A de «El trabajo que solo puedes hacer tú») describen lo que no cuenta como lo hace la sección `Movements` desde la F29.

- 2026-10-16 — el contrato del backend cambia (commit `c76438d`) y el frontend lo sigue, sin feature: **cabos 33 y 13, y el cierre tras importar**. Los grupos dudosos de `Transfers` y las dos listas del informe de importación (saldos que no cuadran y traspasos por emparejar) nombran la cuenta como `Banco ···dígitos` con `accountBank` y `accountIban` (cabo 33). `Net Worth` dice `Data up to <fecha>` con `lastDataDate`, la fecha del último dato, en la frase de arriba y en cada cuenta; `As of today` si no hay datos (cabo 13). El informe de importación lee `closing` y `closingError`: una línea al final del detalle (`Closed: 41 movements confirmed, 5 given a category.`, o `Pending movements were not closed: the two generic categories are missing.`) y un fallo del cierre sale como los de traspasos y categorización. En el roadmap se cierran con el humano los cabos 10, 14, 15, 21, 28 y 31, y nace el 38 (depósito vencido sin archivo de producto). Suite: 109 archivos, 1.875 tests.

- 2026-10-17 — **F32 `monthly-cost`**: entrada nueva en el menú, `Monthly cost`, bajo `Overview`, que dice cuánto cuesta un mes de media con los 12 meses completos anteriores al actual. Arriba la cifra, el periodo y cuántos recibos han subido; debajo `Bills` (cada recibo con su periodicidad, lo que se cobra cada vez, el último cargo, la subida en rojo con lo que se cobraba antes y lo que cuesta al mes), `Sent to people` (transferencias y Bizum a personas, sumados) y `Variable spending` (una fila por categoría), con subtotales que suman la cifra de arriba. `Show charges` abre los cargos de cada fila. Solo lee. → [`summaries/monthly-cost.md`](summaries/monthly-cost.md)

- 2026-10-18 — **F33 `suggested-rules`**: `Rules` muestra arriba las reglas propuestas por el backend, de la que más movimientos recoge a la que menos; en cada una se elige categoría y `Create rule` la crea, mueve sus movimientos en el acto y la propuesta desaparece. Crear o cambiar cualquier regla ya mueve los movimientos al momento, así que `Apply rules now` desaparece y `Review` y `Movements` se ponen al día solos. → [`summaries/suggested-rules.md`](summaries/suggested-rules.md)

- 2026-10-18 — **F34 `manual-category-offers-rule`**: al cambiar a mano la categoría de un movimiento en `Movements` o en `Review`, bajo la línea verde sale una pregunta con un texto ya escrito (editable): si se pone esa categoría también en los demás movimientos que lo contienen, cuántos se moverían y, con `Show the N movements`, cuáles. `Create rule` crea la regla y dice cuántos movió; `No, only this one` no envía nada. Un movimiento cuya categoría puso el cierre de la importación lo dice en gris: `Set when the import was closed`. → [`summaries/manual-category-offers-rule.md`](summaries/manual-category-offers-rule.md)

- 2026-10-21 — **F35 `doubtful-own-money`**: `Transfers` muestra arriba los movimientos dudosos (los que podrían ser dinero entre tus cuentas) con `It's mine` / `Not mine` y `Undo`; el menú cuenta los que quedan junto a `Transfers` y el informe de importación avisa de los nuevos. En `Movements`, lo que es dinero entre tus cuentas sale tachado con `Between your accounts` y la casilla `Hide what does not count` lo esconde; un dudoso sale en ámbar y sigue contando. → [`summaries/doubtful-own-money.md`](summaries/doubtful-own-money.md)

- 2026-10-21 — **F36 `own-accounts-table`**: hay una entrada nueva en el menú, `My accounts`, bajo `Transfers`, con la tabla de tus cuentas y productos (nombre, banco, número, tipo, apertura, cierre y textos con los que aparecen) y, encima, las formas de tu nombre. Se puede dar de alta una cuenta con `Add account`, cambiar una existente con `Edit` y cambiar la lista de formas de tu nombre; la ventana no deja guardar lo que el backend rechazaría y dice por qué. → [`summaries/own-accounts-table.md`](summaries/own-accounts-table.md)

- 2026-10-25 — **F37 `expenses-by-category`**: hay una pantalla nueva, `Expenses by category`, bajo `Overview` en el menú, con lo gastado en un mes o en un año natural categoría por categoría, separado en gasto fijo y variable y comparado con el periodo anterior (en un mes, también con el mismo mes del año pasado); cada categoría se abre para ver sus movimientos. `Monthly cost` desaparece del menú y del código, y su dirección lleva a `Net Worth`. → [`summaries/expenses-by-category.md`](summaries/expenses-by-category.md)

- 2026-11-02 — **F38 `deposit-earnings`**: `Net Worth` tiene debajo de `Details` una tarjeta `Deposits` con todos tus depósitos (vivos, vencidos, cancelados y dudosos): lo que metiste, cuándo lo abriste, cuándo vence o venció, lo que esperabas y lo que ganó cada vencido, y arriba el total ganado; ese total no se suma al patrimonio. → [`summaries/deposit-earnings.md`](summaries/deposit-earnings.md)

- 2026-11-03 — **F39 `deposits-to-investments`**: la tarjeta `Deposits` (lo que ganó cada depósito y el total) sale ahora en `Investments`, que deja de ser una pantalla vacía; `Net Worth` vuelve a como estaba antes de la F38 y ya no pide los depósitos. → [`summaries/deposits-to-investments.md`](summaries/deposits-to-investments.md)

- 2026-11-04 — **F40 `investments-gains`**: `Investments` enseña lo que gana o pierde cada inversión (fondos, ETF, carteras y depósitos), ordenadas de la que más gana a la que más pierde con una barra, el total de las vivas arriba en € y % y las cerradas aparte en gris; la tarjeta `Deposits` desaparece. → [`summaries/investments-gains.md`](summaries/investments-gains.md)
- 2026-11-04 — **Arreglo del cabo 41**: la prueba `e2e/category-rules.spec.ts:793` (antes `:779`) ya no falla a veces. Daba el bloque por quieto con dos lecturas del mismo fotograma, mientras el botón aún cambiaba de color. Solo cambia la prueba; 120 de 120 en chromium. → [`reviews/e2e-category-rules-779.md`](reviews/e2e-category-rules-779.md)
- 2026-11-04 — **Arreglo del cabo 44**: las pruebas de navegador pasan en Firefox y WebKit (252 de 252). `Jump to month` lleva la pista `YYYY-MM` donde el navegador no tiene selector de mes; WebKit en Windows al 175 % se lanza con `__COMPAT_LAYER=DpiUnaware`; una prueba redondea el desplazamiento. → [`summaries/e2e-firefox-webkit.md`](summaries/e2e-firefox-webkit.md)
- 2026-11-04 — **Arreglo del cabo 9**: ningún test unitario puede llegar a la red. Una petición que no conteste un mock hace fallar el test y dice método y ruta (`src/__tests__/no-network.ts`, cargado desde `vitest.config.ts`). Antes, con el origen de jsdom en `localhost:3000`, salía al backend real. → [`reviews/unit-tests-no-network.md`](reviews/unit-tests-no-network.md)
- 2026-11-04 — **Arreglo del cabo 30**: la página ya no salta al pulsar `Undo` ni al abrir `Create rule` en una fila tapada a medias por el aviso, en `Movements` y `Review`. Primera revisión rechazada: el arreglo abría un salto nuevo al fallar al guardar una regla; corregido. → [`summaries/notice-page-jump.md`](summaries/notice-page-jump.md)
- 2026-11-05 — **Arreglo del cabo 34 (a)**: en `Movements`, la etiqueta de categoría lleva un fondo gris más claro y se distingue de la línea con y sin el ratón encima. (b), el gris del importe que no cuenta, se queda como estaba por decisión del humano; (c) descartado. → [`summaries/statement-category-badge.md`](summaries/statement-category-badge.md)
- 2026-11-06 — **Cabo 46 cerrado sin cambios**: el aviso en una ventana baja hace lo que pide la F27; la prueba tocaba una fila fuera de la ventana. → [`implementations/notice-low-window.md`](implementations/notice-low-window.md)
- 2026-11-06 — **Arreglo del cabo 47**: en `Movements`, un `Undo` que falla ya no devuelve la página arriba; la lista sigue pintada durante la recarga y `Load more` espera. Primera revisión rechazada (pérdida de filas con `Load more`, prueba floja en WebKit); corregido. → [`summaries/failed-undo-scroll.md`](summaries/failed-undo-scroll.md)
- 2026-11-06 — **Arreglo del cabo 37 (b)**: la casilla `Hide what does not count` de `Movements` manda `hideNotCounted=true` (feature 68 del backend) y ya no esconde un vencimiento de depósito que suma su interés. Primera revisión rechazada: al marcar ese vencimiento desde la pantalla, el navegador lo quitaba de la lista; corregido. → [`reviews/hide-not-counted-param.md`](reviews/hide-not-counted-param.md)
- 2026-11-08 — **F41 sidebar-groups**: el menú lateral en dos grupos: arriba las cinco pantallas de datos; abajo, tras una línea y con el título `Manage`, Review, Transfers, My accounts y Rules. Orden de Manage corregido por el humano para respetar la F36; primera revisión rechazada por una frase vieja en `docs/architecture.md`, corregida. → [`summaries/sidebar-groups.md`](summaries/sidebar-groups.md)
- 2026-11-09 — **F42 last-imports-popover**: junto a `Import`, una ventana emergente con hasta cuándo hay datos de cada cuenta y producto vivo, el día de su última importación y sus huecos (backend F69, `GET /api/last-imports`). Primera revisión rechazada por un test que faltaba (orden de las cuentas dentro de un banco); corregido. → [`summaries/last-imports-popover.md`](summaries/last-imports-popover.md)
- 2026-12-05 — **F43 needs-attention**: una pantalla nueva, `Needs attention` (primera del grupo `Manage`), con todo lo pendiente de mirar en los siete tipos del backend (feature 72, `GET /api/needs-attention`); los descuadres de saldo y las líneas sin leer se marcan como revisados desde ahí, y el informe de cada importación tiene un apartado `Needs attention` con lo nuevo, el total pendiente y un enlace a la pantalla. Sustituye a la línea de dudosos de la F35 en ese informe. → [`summaries/needs-attention.md`](summaries/needs-attention.md)
- 2026-12-08 — **F44 needs-attention-looked-at**: en `Needs attention`, las compras de MyInvestor sin certeza, los movimientos de depósito dudosos y los tramos sin datos se pueden dar por mirados con una nota opcional (`Mark as looked at`); salen de lo pendiente y del total y pasan al apartado `Already looked at`, desde donde `Remove mark` los devuelve (backend F73, `POST` y `DELETE /api/needs-attention/checks`). → [`summaries/needs-attention-looked-at.md`](summaries/needs-attention-looked-at.md)
- 2026-12-16 — **F45 categorize-similar**: al poner la categoría a un movimiento en `Movements` o en `Review`, la app enseña los otros movimientos que contienen el mismo texto, con una casilla cada uno, y con `Change N movements` les pone esa categoría a los marcados, sin crear ninguna regla (backend F74, `GET /api/movements/:id/similar`). Sustituye a la pregunta de la F34. → [`summaries/categorize-similar.md`](summaries/categorize-similar.md)
- 2026-12-16 — **F46 net-worth-account-dates**: en `Net Worth`, cada cuenta enseña la fecha de su propio último movimiento (`Data up to …`, de `GET /api/last-imports`) en vez de la fecha de toda la aplicación; `No data yet` si no tiene movimientos y `Date not available` si esa fecha no se puede leer. La frase de arriba sigue con la fecha global. → [`summaries/net-worth-account-dates.md`](summaries/net-worth-account-dates.md)
- 2026-12-17 — **Arreglo de los cabos 54 a 59**, hallados en una revisión general: `Undo` con filtro de categoría, compras de MyInvestor tachadas en `Movements`, aviso falso tras importar, lista parada en «Loading…» y frases que aseguraban lo que no se sabía. Aprobado en la primera revisión. → [`summaries/fixes-2026-12-17.md`](summaries/fixes-2026-12-17.md)
- 2026-12-17 — **F47 search-all-months**: en `Movements`, la casilla `Search all months` busca el texto en todos los meses, del más reciente al más antiguo, con las cifras de todos los encontrados; al quitarla se vuelve al mes. De paso, cabos 48 y 61: `Load more` vuelve a responder si algo se cruza, y un `Undo` con varias páginas cargadas no quita otra línea. → [`summaries/search-all-months.md`](summaries/search-all-months.md)
- 2026-12-17 — **F48 explain-categories-rules**: en `Rules`, debajo de la frase de arriba, una línea plegada, `What are categories and rules?`, explica al pulsarla qué es una categoría, qué es una regla y, en cinco frases, cómo se relacionan. → [`summaries/explain-categories-rules.md`](summaries/explain-categories-rules.md)
