# Resumen — tarea de mantenimiento `dependency-upgrade-2026-12-24`

Fecha de revisión: 2026-12-24 (pendiente de tu aprobación)
Intención original: no es una feature. Es la actualización de librerías que pediste el 2026-12-24.

## Qué cambia

La aplicación hace lo mismo que antes. Suben ocho librerías, todas con cambios de parche o
menores: Vue 3.5.48, `vue-router` 5.7.6, `@lucide/vue` 1.96.0, Vite 8.4.5,
`@vitejs/plugin-vue` 6.1.2, `vue-tsc` 3.4.4, oxlint 1.99.0 y Playwright 1.66.1.
TypeScript se queda en la 6.0.3. Los avisos de seguridad siguen siendo 3, y ninguno llega
a la aplicación publicada.

**Reinicia tu `pnpm dev`:** si tienes uno abierto, sigue con las versiones anteriores.

## Por dónde se toca (puntos de entrada)

| Qué | Dónde |
| --- | --- |
| Las versiones | [package.json:20](../../package.json#L20) |
| Cómo se hace una actualización | [stack.md:727](../../docs/stack.md#L727) |
| Qué subió por debajo en esta pasada | [stack.md:749](../../docs/stack.md#L749) |

## Dónde está cada cosa

| Qué | Dónde |
| --- | --- |
| Versiones exactas, también las que vienen por debajo | [pnpm-lock.yaml](../../pnpm-lock.yaml) |
| Versiones, avisos que quedan, TypeScript 7 y `vue-router` | [stack.md](../../docs/stack.md) → «Mantenimiento de dependencias» |

## Cumplimiento de lo pedido

- ✅ Actualizar sin romper nada: `./init.sh` y el build salen con 0. Pasan los 2444 tests
  y las 100 pruebas de navegador, que se ejecutaron con las versiones nuevas.
- ✅ TypeScript 7.1.2 con `vue-tsc` 3.4.4: se probó y no arranca (el mismo error de las
  otras veces), así que sigue en la 6.0.3.
- ✅ Avisos sin `overrides`: siguen los 3. Ninguno se puede quitar todavía, porque
  `js-beautify`, que usan solo los tests, aún pide las versiones afectadas. Lo comprobé con
  `pnpm view`.
- ✅ No se añade ni se quita ninguna librería, y `src/` no cambia.

## Cómo fue la revisión

Rondas: 2. Riesgo: alto (`package.json`, `pnpm-lock.yaml`), pendiente de tu aprobación.
Importantes: 1, arreglado. Era una línea de `docs/stack.md` que seguía dando la 5.7.2
como versión actual de `vue-router`; la corrigió el leader. Menores: 0. Preexistentes: 0.

## Qué NO comprueban las pruebas

- Firefox y Safari: solo se ha probado Chromium. Para comprobarlo: `npx playwright install`
  y `pnpm test:e2e`.
- El aspecto de los iconos: según el informe, los 27 que usa la aplicación tienen el mismo
  archivo en la versión nueva. No lo he repetido. Para comprobarlo: mirarlos en la aplicación.
- La aplicación con tus datos reales: las pruebas de navegador usan respuestas inventadas.
  Para comprobarlo: reinicia `pnpm dev` y recorre las pantallas.

## Cómo se deshace

- Antes del commit: `git checkout -- package.json pnpm-lock.yaml docs/stack.md`. Después
  del commit: revertirlo.
- En los dos casos, `pnpm install --frozen-lockfile` y reiniciar `pnpm dev`.
- Fuera del repositorio solo queda el Chromium nuevo de Playwright (`chromium-1260`), que
  no molesta.

## Qué NO se tocó / quedó fuera

- TypeScript 7 y los tres avisos de `glob` y `minimatch`.
