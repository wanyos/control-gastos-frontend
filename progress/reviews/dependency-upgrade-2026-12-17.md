# Review: dependency-upgrade-2026-12-17 (tarea de mantenimiento, sin commit)

## Review — ronda 1 — 2026-12-17

**Veredicto:** APPROVED
Foto: e2ecebb07915435a8700726405ce7bd4c7d92295   Revisado: cambio entero
Sin Importantes. Al ser riesgo alto, falta la aprobación del humano.
Resumen de cierre: `progress/summaries/dependency-upgrade-2026-12-17.md`.

### Menores (no bloquean)
1. `docs/stack.md:949-952` — dice que no hay ninguna TypeScript 7.1 estable. Era cierto al
   escribirlo (22:04), pero la **7.1.2 se publicó a las 22:07** (21:07:07 UTC). De las dos
   condiciones para reintentarlo se cumple ya una; `@vue/content-mapper` sigue en
   `4.0.0-alpha.13`. **No cambia el resultado:** con `typescript` 7.1.2, `vue-tsc` 3.4.2 da el
   mismo `ERR_PACKAGE_PATH_NOT_EXPORTED` (probado fuera del repo). Conviene corregir la línea.
2. `docs/stack.md:761` — la lista de versiones mayores indirectas no está completa. Con
   `vue-router` 5.7.2 entran también `local-pkg` 2.0.0, `muggle-string` 1.0.6 y `quansync`
   1.0.0, que conviven con las anteriores (`pnpm why`).

### Preexistentes (al roadmap)
1. `e2e/category-rules.spec.ts:829` y `:834` — la prueba «the result of applying looks the
   same…» falla a veces porque compara anchos y alturas mientras se carga la letra de Google
   Fonts. Repetida en paralelo: 3 fallos de 40 con las versiones nuevas y **2 de 120 con las de
   `HEAD`**, con las mismas medidas (`314.5` / `343.2`). Con la letra remota bloqueada, 80 de 80
   en verde. No es la línea de `sessionStorage`. Puede poner `./init.sh` en rojo sin motivo.

### Riesgo alto
1. **Entrada externa nueva:** ninguna. `src/` y la configuración no cambian (`git diff
   --name-only` → 0 archivos). Las librerías vienen del registro: 253 entradas, las 253 con
   `integrity: sha512`, ninguna por `tarball` ni `git+`.
2. **Secretos:** ninguno en el diff, leído entero salvo el lockfile, que comparé con un script.
3. **Shell o SQL:** nada nuevo; los `scripts` de `package.json` no cambian.
4. **Borrados o escrituras sobre datos del humano:** ninguno. En las 100 pruebas e2e, lanzadas
   con `/api` desviado a un servidor mío que apuntaba cada petición, llegaron 0.
5. **Cómo se deshace:** recuperar de git `package.json`, `pnpm-lock.yaml`,
   `e2e/category-rules.spec.ts`, `docs/stack.md` y `docs/conventions.md`,
   `pnpm install --frozen-lockfile` y reiniciar `pnpm dev`. Queda Chromium (`chromium-1259`) en la
   carpeta de Playwright; el anterior (`chromium-1255`) sigue ahí. Instalé `HEAD` en una carpeta
   aparte con su lockfile y arrancó con Vite 8.4.0.

### Pasada de seguridad
Sin hallazgos en el archivo. Es una lectura del leader, no `/security-review`, y lo dice.
Repetí sus recuentos: nombres 233 → 234 (entra `character-entities`, no sale ninguno),
253 `integrity`, 4 avisos, y ninguno con `--prod`.

### Comprobado sin hallazgos
- `./init.sh` → exit 0, sin avisos: 148 archivos, 2444 tests y 1 fallo esperado, e2e de
  chromium verde. Ese e2e usó el servidor del humano (5173).
- **E2e con las versiones nuevas:** servidor propio en el 5199, Vite 8.4.4 → `100 passed (40.1s)`.
- **Prueba de `sessionStorage`:** con `vue-router:scroll-x` guardada a propósito falla y la
  nombra. Con la prueba de `HEAD` y el router nuevo falla 5 de 5 (`"session": 1`). Lo guardado
  es `{}` y `history.scrollRestoration` sigue en `auto`.
- `pnpm build` (a una carpeta temporal) → exit 0, JS 428,24 kB, CSS 36,11 kB.
- `pnpm peers check` limpio. `pnpm outdated`: solo `typescript`. Lo instalado coincide con el
  lockfile (`node_modules/.pnpm/lock.yaml` idéntico).
- `package.json`: doce rangos subidos con su mismo tipo; nada añadido ni quitado, sin `overrides`.
- `pnpm audit`: 12 → 4 moderados, los cuatro por `@vue/test-utils` > `js-beautify`, cuya última
  versión (2.0.3) sigue pidiendo `glob ^13.0.6` y `editorconfig ^3.0.2`.
- TypeScript 7.0.2 con `vue-tsc` 3.4.2: falla como dice el informe (repetido fuera del repo).
- Documentos: las versiones viejas que quedan en `docs/stack.md` describen pasadas con fecha.
  La fila 49 de `docs/roadmap.md` ya no es cierta: el leader la cierra al cerrar la tarea.
- Arquitectura, convenciones, lecciones, vocabulario y CHECKPOINTS C1-C5. Checks: no hay, no es
  una feature.

### No comprobado
- Firefox y WebKit: no están instalados en la carpeta de Playwright.
- Las posiciones de desplazamiento del informe (5.4.0 frente a 5.7.2): no repetí la medición;
  comprobé la condición de la que dependen (`auto` y `{}`).
- El código interno de las versiones nuevas.

Aprobado por el humano (riesgo alto): 2026-12-24
