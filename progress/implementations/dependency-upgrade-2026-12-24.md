# dependency-upgrade-2026-12-24 — implementación

Tarea de mantenimiento (no es una feature), sobre `dcf6979`. Sin commit.
`feature_list.json` no se toca.

**Resumen.** Suben ocho paquetes de parche y menores. TypeScript se queda en `~6.0.3`:
con la 7.1.2, `vue-tsc` 3.4.4 no arranca. `pnpm audit` da 3 moderados antes y
después, todos de herramientas de test. `./init.sh` y `pnpm build` terminan con exit 0.

Ningún `pnpm dev` estaba escuchando en el 5173 al empezar ni en el `./init.sh` final:
el e2e de `./init.sh` levantó su propio servidor con las versiones nuevas.

## Versiones

| Paquete | Antes | Ahora | Rango | Tipo |
|---|---|---|---|---|
| `vue` | 3.5.47 | 3.5.48 | `^` | parche |
| `vue-router` | 5.7.2 | 5.7.6 | `^` | parche |
| `@lucide/vue` | 1.93.0 | 1.96.0 | `^` | menor |
| `vite` | 8.4.4 | 8.4.5 | `^` | parche |
| `@vitejs/plugin-vue` | 6.1.1 | 6.1.2 | `^` | parche |
| `vue-tsc` | 3.4.2 | 3.4.4 | `^` | parche |
| `oxlint` | 1.98.0 | 1.99.0 | `~` | menor |
| `@playwright/test` | 1.66.0 | 1.66.1 | `^` | parche |
| `typescript` | 6.0.3 | 6.0.3 (no sube) | `~` | mayor |

Se conserva el tipo de rango de cada una. Ninguna librería añadida ni quitada, sin
`overrides`. Todas las versiones tenían más de un día publicadas (la más reciente,
`@lucide/vue` 1.96.0, del 2026-12-23T06:14Z): no hizo falta `pnpm-workspace.yaml`.

## Archivos modificados

- `package.json`, `pnpm-lock.yaml`
- `docs/stack.md`
- este informe

`src/`, `e2e/` y la configuración, sin cambios. `progress/current.md` ya venía modificado.

## Qué se hizo, por grupos

| Paso | Resultado |
|---|---|
| Línea base | `./init.sh` exit 0 (148 archivos, 2444 tests pasan y 1 fallo esperado; e2e de chromium verde), `pnpm build` exit 0 (JS 428,24 kB), `pnpm audit` 3 moderados |
| 1. `vue`, `vue-router`, `@lucide/vue`, `vite`, `@vitejs/plugin-vue` | `pnpm build` exit 0, `pnpm test:unit` exit 0 |
| 2. `vue-tsc`, `oxlint`, `@playwright/test` | `pnpm peers check` limpio; `type-check`, `lint:oxlint:check` y `format:check` exit 0. Chromium nuevo instalado (`chromium-1260` y `chromium_headless_shell-1260`) |
| 3. TypeScript 7.1.2 | falla; deshecho (ver abajo) |
| 4. Lockfile dentro de los rangos | ver «Avisos» y «Dependencias indirectas» |
| 5. E2e con todo lo nuevo, servidor propio en el 5199 | `100 passed (1.3m)` en chromium; servidor parado al terminar |

**Notas de versión leídas:** oxlint 1.99.0 (sus tres «BREAKING» son de la API interna
en Rust del parser, no de la línea de órdenes ni de las reglas), `vue-router` 5.7.3 a
5.7.6 (lo incompatible es de su parte `experimental`, que la aplicación no usa),
Vue 3.5.48, Vite 8.4.5, `@vitejs/plugin-vue` 6.1.2, `vue-tsc` 3.4.3 y 3.4.4, y
Playwright 1.66.1 (Chromium 161.0.8219.4).

**`@lucide/vue`:** comparé el archivo de cada uno de los 27 iconos que importa la
aplicación en la 1.93.0 y en la 1.96.0 (quitando la línea de versión de la licencia):
**27 de 27 idénticos**, y cada nombre apunta al mismo archivo.

## TypeScript 7.1.2 con `vue-tsc` 3.4.4: no arranca

Es la primera 7.1 estable. `pnpm add -D typescript@~7.1.2` avisa de peers;
`pnpm peers check` sale con 1:

```
✕ unmet peer typescript
  Installed: 7.1.2
  Wanted:
    <7:
      @volar/typescript@2.4.35
      @volar/language-service@2.4.35
```

`pnpm type-check --force` sale con 1, antes de comprobar ningún archivo:

```
Error [ERR_PACKAGE_PATH_NOT_EXPORTED]: Package subpath './lib/tsc' is not defined by "exports" in …\node_modules\.pnpm\vue-tsc@3.4.4_typescript@7.1.2\node_modules\typescript\package.json
    at resolveTscPath (…\vue-tsc\index.js:100:43)
```

`pnpm build` sale con 1 (`ERROR: "type-check" exited with 1.`). Es el mismo error de
las pasadas anteriores: no es un ajuste de configuración, es que `vue-tsc` 3 necesita
una API que TypeScript 7 ya no publica. Se restauraron `package.json` y el lockfile y,
con `pnpm install --frozen-lockfile`, `tsc --version` vuelve a `6.0.3`, `peers check`
limpio y `type-check` exit 0. `@vue/content-mapper`, el camino para TypeScript 7, sigue
en alfa (`4.0.0-alpha.18`).

## Avisos de `pnpm audit`

| | Moderado | Total |
|---|---|---|
| Antes | 3 | 3 |
| Después | 3 | 3 |

`pnpm update --depth 10 glob minimatch editorconfig js-beautify brace-expansion`, sin
cambiar `package.json`: solo subió `brace-expansion` 5.1.5 → 5.1.6. Los tres siguen
porque las versiones del camino ya son las últimas que admiten los rangos:

| Paquete | Aviso | Se arregla en | Camino | Por qué no se puede |
|---|---|---|---|---|
| `minimatch` 10.2.6 | GHSA-g3hv-75wg-m249 | 11.0.1 | `@vue/test-utils` > `js-beautify` > `editorconfig` y > `glob` | `editorconfig` 3.0.2 (la última 3.x) pide `~10.2.4`; `glob` 13, `^10.2.2`. La 10.2.6 es la última 10.x |
| `minimatch` 10.2.6 | GHSA-c859-jr93-m5j4 | 11.0.8 | el mismo | el mismo |
| `glob` 13.0.7 | GHSA-qxr8-q827-836c | 14.0.6 | `@vue/test-utils` > `js-beautify` | `js-beautify` 2.0.3 (la última) pide `^13.0.6`; la 13.0.7 es la última 13.x |

`@vue/test-utils` 2.6.0 es su última versión y pide `js-beautify ^2.0.0`.
**Ninguno llega a la aplicación publicada**: `@vue/test-utils` solo se usa en los
tests, y `pnpm audit --prod` responde `No known vulnerabilities found`.

(La pasada del 2026-12-17 contó 4; hoy `pnpm audit` ya no lista GHSA-c6wh-w8c3-cv3g de
`glob`, sin que haya cambiado la versión instalada.)

## Dependencias indirectas

Claves de `packages:` del lockfile, **253 → 252**. Ninguna versión mayor:
`@volar/*` 2.4.33 → 2.4.35; sale `muggle-string` 1.0.6 (la pedía `vue-router` 5.7.2);
`brace-expansion` 5.1.6. Tras subir `vue` quedaban copias 3.5.47 de `@vue/compiler-*` y
`@vue/shared` (por `@vue-macros/common` y `@vue/test-utils`); con
`pnpm update --depth 10 @vue/compiler-sfc @vue/compiler-dom @vue/compiler-ssr
@vue/compiler-core @vue/shared` quedan todas en 3.5.48. `rolldown` sigue en 1.5.1.

## Documentos actualizados

`git grep -nE "3\.5\.47|5\.7\.2|1\.93\.0|8\.4\.4|6\.1\.1|3\.4\.2|1\.98|1\.66\.0|chromium-1259|2\.4\.33|alpha\.13"`
fuera de `progress/` y `specs/`. Corregidas en `docs/stack.md`: las líneas de versión
actual (Vue, Vue Router, `@lucide/vue`, Vite y `@vitejs/plugin-vue`, oxlint,
Playwright), la cabecera «Última pasada», una sección nueva «Lo que subió por debajo
en la pasada del 2026-12-24» y la prueba y el estado de TypeScript 7 del 2026-12-24.
Las versiones viejas que quedan describen pasadas con fecha. `docs/roadmap.md:509`
nombra 5.7.2 en una fila ya cerrada: no la he tocado.

## Último ./init.sh y comprobaciones finales

| Comando | Resultado |
|---|---|
| `./init.sh` | **exit 0**: tipos, lint y formato OK; 148 archivos, 2444 tests pasan y 1 fallo esperado; `E2E smoke verde (chromium)`; sin `[WARN]` |
| `./init.sh --fast` (tras editar `docs/stack.md`) | exit 0 |
| `pnpm build` | **exit 0**: JS 428,52 kB (127,21 gzip), CSS 36,11 kB (mismo hash) |
| `pnpm peers check` | sin problemas |
| `pnpm outdated` | solo `typescript` 6.0.3 → 7.1.2 |
| `pnpm audit` | 3 moderados; `--prod`, ninguno |

Firefox y WebKit no se lanzaron. No se hizo ninguna petición a `localhost:3000`
(nada escuchaba ahí; el e2e simula la API en el navegador).

## Prueba real

No aplica: la tarea no lee datos de fuera del código.

## Sugerencias fuera de scope (NO aplicadas)

Ninguna.

## Cómo se deshace

Sin commit todavía:

```
git checkout -- package.json pnpm-lock.yaml docs/stack.md
pnpm install --frozen-lockfile
```

El Chromium de Playwright 1.66.0 (`chromium-1259`) sigue instalado. Si hay un
`pnpm dev` abierto, reiniciarlo después.
