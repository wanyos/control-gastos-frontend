# dependency-upgrade-2026-12-17 — implementación

Tarea de mantenimiento (no es una feature), sobre `90be1d6`. Sin commit.

**Resumen.** Suben doce paquetes menores y de parche, incluido `vue-router`.
TypeScript se queda en `~6.0.3`: con la 7.0.2, `vue-tsc` no arranca. `pnpm audit`
pasa de 12 avisos a 4, todos de herramientas de test. `./init.sh` y `pnpm build`
terminan con exit 0.

**Hay que reiniciar el `pnpm dev` del humano.** En el puerto 5173 hay un servidor
de este proyecto abierto por él desde las 19:18, con Vite 8.4.0 en memoria. No lo he
parado. Sigue respondiendo, pero no usa las versiones nuevas hasta reiniciarlo.

## Versiones

| Paquete | Antes | Ahora | Rango |
|---|---|---|---|
| `vue` | 3.5.46 | 3.5.47 | `^` |
| `vue-router` | 5.4.0 | **5.7.2** | `^` |
| `pinia` | 4.1.0 | 4.1.1 | `^` |
| `@lucide/vue` | 1.83.0 | 1.93.0 | `^` |
| `vite` | 8.4.0 | 8.4.4 | `^` |
| `@vitejs/plugin-vue` | 6.0.11 | 6.1.1 | `^` |
| `@types/node` | 26.6.11 | 26.6.12 | `^` |
| `jsdom` | 31.0.1 | 31.3.0 | `^` |
| `oxlint` | 1.95.0 | 1.98.0 | `~` |
| `prettier` | 3.10.1 | 3.10.3 | fija |
| `vue-tsc` | 3.3.14 | 3.4.2 | `^` |
| `@playwright/test` | 1.65.1 | 1.66.0 | `^` |
| `typescript` | 6.0.3 | 6.0.3 (no sube) | `~` |

Se conserva el tipo de rango de cada una. Ninguna librería añadida ni quitada.

## Archivos modificados / creados

- `package.json`, `pnpm-lock.yaml`
- `e2e/category-rules.spec.ts` (la comprobación de `sessionStorage`)
- `docs/stack.md`, `docs/conventions.md` (versión de Prettier)
- este informe

`src/` y la configuración, sin cambios. `progress/current.md` ya venía modificado.

## Qué se hizo, por grupos

| Paso | Resultado |
|---|---|
| Línea base | `./init.sh` exit 0 (2444 tests pasan, 1 fallo esperado; e2e verde), `pnpm build` exit 0 (JS 428,86 kB), 12 avisos |
| 1. `vue`, `pinia`, `@lucide/vue`, `vite`, `@vitejs/plugin-vue`, `@types/node` | build y 2444 tests en verde |
| 2. `jsdom`, `oxlint`, `vue-tsc`, `@playwright/test`, `prettier` | build, lint, formato y 2444 tests en verde. Chromium nuevo instalado (`chromium-1259`) |
| 3. TypeScript 7.0.2 | falla; deshecho |
| 4. `vue-router` | build en verde |
| 5. Lockfile por seguridad | e2e de chromium con todo lo nuevo: 100 de 100 |

El e2e se lanzó una vez con todos los grupos puestos, no después de cada uno.

Notas de versión leídas: `vue-router` 5.5.0 a 5.7.2, `vue-tsc` 3.4, `vite` 8.4.1 a
8.4.4, `@vitejs/plugin-vue` 6.1, `jsdom` 31.1 a 31.3, `oxlint` 1.96 a 1.98 y
Playwright 1.66. Los cambios incompatibles de `vue-router` son de su parte
experimental, de sus cargadores de datos y de su plugin de rutas por archivos, que
la aplicación no usa.

`@lucide/vue`: de sus notas no leí nada; comparé los archivos de los 27 iconos que
importa la aplicación. 24 iguales. `CalendarClock` solo cambia la escritura del mismo
trazo; `EyeOff`, una curva de 10.747 a 10.8 (sobre un dibujo de 24); `Link2` tiene el
mismo dibujo y pasa a llamarse `link-horizontal`, con el nombre viejo como alias.

## `vue-router` y `sessionStorage` (cabo 49)

- La clave es exactamente `vue-router:scroll` (leída en su `dist/` y vista en el
  navegador).
- La prueba pasa de contar claves a exigir que la lista de claves, sin esa, esté
  vacía. `localStorage`, la búsqueda y el hash se comprueban igual que antes.
- Comprobado que sigue detectando: en una copia temporal, ya borrada, guardé
  `vue-router:scroll-x` y la prueba falló con `"session": ["vue-router:scroll-x"]`.
- **No cambia nada visible al navegar.** El router solo guarda posiciones con
  `history.scrollRestoration` en `manual`, y solo lo pone así si hay
  `scrollBehavior`, que esta aplicación no tiene. Medido en chromium con la 5.4.0 y
  la 5.7.2, con páginas alargadas a propósito y la API simulada:

| Acción | 5.4.0 | 5.7.2 |
|---|---|---|
| Bajar a 900 en Net Worth e ir a Rules | 900 | 900 |
| Bajar a 300 en Rules y volver atrás | 900 | 900 |
| Adelante | 300 | 300 |
| Recargar | 300 | 300 |
| Guardado en `sessionStorage` | nada | `vue-router:scroll` = `{}` |

## TypeScript 7.0.2 con `vue-tsc` 3.4.2: no arranca

`pnpm peers check` sale con 1 (`@volar/typescript` y `@volar/language-service`
2.4.33 piden `<7`) y `pnpm type-check --force` sale con 1:

```
Error [ERR_PACKAGE_PATH_NOT_EXPORTED]: Package subpath './lib/tsc' is not defined by "exports" in …\node_modules\typescript\package.json
    at resolveTscPath (…\vue-tsc\index.js:100:43)
```

Es el mismo error de las pasadas anteriores. Sigue sin haber una 7.1 estable (hay
`7.1.1-rc`) y `@vue/content-mapper` sigue en alfa (`4.0.0-alpha.13`).

## Avisos de `pnpm audit`

| | Crítico | Alto | Moderado | Total |
|---|---|---|---|---|
| Antes | 1 | 4 | 7 | 12 |
| Después | 0 | 0 | 4 | 4 |

`pnpm update --depth 10 cross-spawn brace-expansion semver minimatch glob js-beautify
editorconfig`, sin `overrides` y sin cambiar `package.json`: `cross-spawn` 7.0.6 →
7.1.2, `brace-expansion` 5.0.9 → 5.1.5, `semver` 7.8.5 → 7.8.6, `glob` 13.0.6 →
13.0.7.

Los cuatro que quedan:

| Paquete | Avisos | Se arregla en | Camino | Por qué no se puede |
|---|---|---|---|---|
| `glob` 13.0.7 | GHSA-qxr8-q827-836c, GHSA-c6wh-w8c3-cv3g | 14.0.6 | `@vue/test-utils` > `js-beautify` | `js-beautify` 2.0.3 (la última) pide `^13.0.6` |
| `minimatch` 10.2.6 | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | 11.0.8 | `@vue/test-utils` > `js-beautify` > `editorconfig` y `glob` | `editorconfig` 3.0.2 pide `~10.2.4`; `glob` 13, `^10.2.2` |

**Ninguno llega a la aplicación publicada**: `@vue/test-utils` solo se usa en los
tests, y `pnpm audit --prod` responde `No known vulnerabilities found`.

## Documentos actualizados

`git grep` de las versiones viejas fuera de `progress/` y `specs/`: corregidas las de
`docs/stack.md` y la de Prettier en `docs/conventions.md:68`. En `docs/stack.md`,
además, la última pasada, las dependencias indirectas, la prueba de TypeScript 7, el
punto de `vue-router` y el aviso del servidor ya abierto en el 5173.

**Para el leader:** la fila 49 de `docs/roadmap.md` ya no es cierta (dice que
`vue-router` se queda en 5.4.0). No la he tocado, como pedía el encargo.

## Último ./init.sh y comprobaciones finales

| Comando | Resultado |
|---|---|
| `./init.sh` | **exit 0**: tipos, lint y formato OK; 148 archivos, 2444 tests pasan y 1 fallo esperado; `E2E smoke verde (chromium)` |
| `pnpm build` | **exit 0**: JS 428,24 kB (127,09 gzip), CSS 36,11 kB |
| `pnpm peers check` | sin problemas |
| `pnpm outdated` | solo `typescript` 6.0.3 → 7.0.2 |
| `pnpm audit` | 4 moderados |

El e2e de `./init.sh` usó el servidor que el humano tiene abierto en el 5173, con el
Vite anterior. Por eso el e2e del paso 5 se lanzó contra otro servidor, en el puerto
5199, con Vite 8.4.4 y todas las versiones nuevas: `100 passed (41.3s)`. Firefox y
WebKit no se lanzaron.

## Prueba real

No aplica: la tarea no lee datos de fuera del código.

## Cómo se deshace

Sin commit todavía:

```
git checkout -- package.json pnpm-lock.yaml e2e/category-rules.spec.ts docs/stack.md docs/conventions.md
pnpm install --frozen-lockfile
```

El Chromium de Playwright 1.65.1 (`chromium-1255`) sigue instalado. Después, reiniciar
`pnpm dev`.
