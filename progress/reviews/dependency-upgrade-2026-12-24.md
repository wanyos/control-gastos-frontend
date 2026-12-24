# Revisión — dependency-upgrade-2026-12-24

Tarea de mantenimiento (no es una feature). Riesgo alto: `package.json` y `pnpm-lock.yaml`.

## Review — ronda 1 — 2026-12-24

**Veredicto:** CHANGES_REQUESTED
Foto: 072b364dd5b80e1e046fb3cdcfb492db27c9c872   Revisado: cambio entero (4 archivos con seguimiento + 2 sin seguimiento)

### Importantes (bloquean)
1. `docs/stack.md:1045` — la pasada ha dejado falsa esta línea: «Desde el **2026-12-17** está
   en 5.7.2 y esa prueba exige…». Habla de la versión que hay ahora, y ahora es la 5.7.6. El
   informe dice que las versiones viejas que quedan «describen pasadas con fecha», pero esta
   describe el estado actual. Hay que poner la 5.7.6 (o «desde el 2026-12-17 ya no está en la
   5.4.0; hoy, 5.7.6»). Lo que cuenta la línea sigue siendo cierto con la 5.7.6: lo he medido
   (ver «Comprobado sin hallazgos»), así que basta con cambiar el número y, si se quiere,
   añadir que se repitió el 2026-12-24.
   Prueba: `git grep -n "5\.7\.2" -- docs/stack.md` → `:1045 … está en 5.7.2`;
   `pnpm ls --depth 0` → `vue-router@5.7.6`. Incumple el punto 3c de lo que compruebo
   (un documento que la feature ha dejado falso).

### Riesgo alto
1. **Entrada externa nueva:** ninguna. `git diff HEAD -- src e2e '*.config.ts' | wc -l` → 0.
   Las librerías llegan del registro. El lockfile pasa de 253 a 252 entradas y todas llevan
   `integrity: sha512`. Ninguna usa `tarball`, `git+` ni `requiresBuild` (lo comprobé con un
   script en la carpeta temporal).
2. **Secretos:** ninguno. Leí entero el diff de `package.json`, `docs/stack.md` y
   `progress/current.md`. El lockfile lo comparé por claves: solo cambian versiones de
   paquetes que ya estaban.
3. **Shell o SQL:** nada nuevo. Los `scripts` de `package.json` no cambian: el diff solo
   toca `dependencies` y `devDependencies`.
4. **Borrados o escrituras sobre datos del humano:** ninguno. No había nada escuchando en el
   3000 ni en el 5173 (`netstat`). En mi prueba de navegador, todo `/api/**` se respondía
   en el propio navegador con un 503, sin salir de él.
5. **Cómo se deshace:** `git checkout -- package.json pnpm-lock.yaml docs/stack.md` y
   `pnpm install --frozen-lockfile`. Fuera del repo quedan `chromium-1260` y
   `chromium_headless_shell-1260` en la carpeta de Playwright, junto a los anteriores
   (1254, 1255 y 1259). No hay migraciones ni datos escritos.

### Pasada de seguridad
Sin hallazgos en el archivo, que es una lectura del leader y no `/security-review` (lo
dice). Repetí sus recuentos: 234 → 234 nombres de paquete (no entra ni sale ninguno),
252 `integrity`, `pnpm install --frozen-lockfile --offline` → `Already up to date`,
`pnpm audit --prod` → `No known vulnerabilities found`.

### Comprobado sin hallazgos
- `./init.sh` → exit 0 y sin `[WARN]`: tipos, lint y formato OK; 148 archivos, 2444 tests
  y 1 fallo esperado; `E2E smoke verde (chromium)`, 100 pruebas (`playwright test --list`).
  Nada escuchaba en el 5173, así que el e2e se lanzó contra su propio servidor, con las
  versiones nuevas.
- `vite build` (a una carpeta temporal) → exit 0: JS 428,52 kB (127,21 gzip) y CSS
  36,11 kB, lo mismo que dice el informe.
- Versiones instaladas (`pnpm ls --depth 0`): coinciden con la tabla del informe. Ocho
  rangos suben y cada uno conserva su tipo (`^` o `~`). No se añade ni se quita ninguna
  librería y no hay `overrides`. `pnpm peers check` sale limpio y `pnpm outdated` solo
  enseña `typescript` 6.0.3 → 7.1.2.
- Dependencias indirectas: lo que sale y lo que entra coincide con «Dependencias
  indirectas» del informe y con la sección nueva de `docs/stack.md` (`@volar/*` 2.4.35, sale
  `muggle-string` 1.0.6, `@vue/*` en una sola versión 3.5.48, `brace-expansion` 5.1.6).
- `pnpm audit`: 3 moderados, todos por `@vue/test-utils` > `js-beautify`. Confirmé con
  `pnpm view` que no se pueden quitar sin `overrides`: `js-beautify` 2.0.3 es la última
  y pide `glob ^13.0.6` y `editorconfig ^3.0.2`; la última `glob` 13 es la 13.0.7 y la
  última `minimatch` 10, la 10.2.6. `@vue/test-utils` sigue en 2.6.0.
- `vue-router` 5.7.6 en el navegador, con un servidor mío en el 5199 que ya está parado:
  entré, cambié de página, fui atrás, adelante y recargué. `sessionStorage` solo tiene
  `vue-router:scroll`, con `{}`, y `history.scrollRestoration` sigue en `auto`. Es lo que
  dice `docs/stack.md:1041-1051`, salvo el número de versión.
- Documentos: repetí el `git grep` de las versiones viejas fuera de `progress/` y
  `specs/`. Las demás que quedan describen pasadas con fecha. `docs/roadmap.md:509` es una
  fila ya cerrada.
- Arquitectura, convenciones, lecciones activas, vocabulario y CHECKPOINTS C1-C5. Checks:
  no hay, porque no es una feature. El árbol queda como estaba (`git status --short`
  igual al principio y al final, salvo este archivo).

### No comprobado
- TypeScript 7.1.2 con `vue-tsc` 3.4.4: no lo instalé, y me fío de la salida que pega el
  informe. Para comprobarlo habría que hacerlo en una copia fuera del repo.
- La comparación de los 27 iconos entre `@lucide/vue` 1.93.0 y 1.96.0. El build y el e2e
  pasan.
- Firefox y WebKit.
- El código interno de las versiones nuevas.

## Review — ronda 2 — 2026-12-24

**Veredicto:** APPROVED
Foto: aa71d10b576f3b98b4a3d7a2e1cea6c8ec611001   Revisado: diff desde la ronda 1 (1 archivo de código o documentos: `docs/stack.md`, una línea) + hallazgo abierto
Comprobado: ronda 1, #1 arreglado. `docs/stack.md:1045` ya no da la 5.7.2 como versión
actual: dice «hoy, 5.7.6; repetido el 2026-12-24», que coincide con `pnpm ls` y con mi
medición de la ronda 1. `git diff <foto 1> <foto 2>` solo cambia esa línea (y este
veredicto). `./init.sh` → exit 0: 148 archivos, 2444 tests y 1 fallo esperado,
`E2E smoke verde (chromium)`. Riesgo alto: los cinco puntos de la ronda 1 siguen
valiendo, porque `package.json` y `pnpm-lock.yaml` no han cambiado. CHECKPOINTS C1-C5
y C8. Checks: sin checks (no es una feature).
Sin hallazgos.
Resumen de cierre: `progress/summaries/dependency-upgrade-2026-12-24.md`.

Aprobado por el humano (riesgo alto): 2026-12-24
