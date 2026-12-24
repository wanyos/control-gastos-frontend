# Resumen — tarea de mantenimiento `dependency-upgrade-2026-12-17`

Fecha de revisión: 2026-12-17 (pendiente de tu aprobación)
Intención original: no es una feature; actualización de librerías que pediste el 2026-12-17.

## Qué cambia

La aplicación hace lo mismo que antes. Suben doce librerías, incluida `vue-router`
(5.4.0 → 5.7.2), que llevaba dos actualizaciones parada. TypeScript se queda en la 6.0.3.
Los avisos de seguridad bajan de 12 a 4, y ninguno llega a la aplicación publicada.

**Reinicia tu `pnpm dev`:** el que tienes abierto sigue con el Vite anterior.

## Por dónde se toca (puntos de entrada)

| Qué | Dónde |
| --- | --- |
| Las versiones | [package.json:20](../../package.json#L20) |
| La única clave del navegador que la prueba deja fuera | [category-rules.spec.ts:784](../../e2e/category-rules.spec.ts#L784) |
| Cómo se hace una actualización | [stack.md:727](../../docs/stack.md#L727) |

## Dónde está cada cosa

| Qué | Dónde |
| --- | --- |
| Versiones exactas, también las indirectas | [pnpm-lock.yaml](../../pnpm-lock.yaml) |
| La prueba de que la aplicación no guarda nada suyo en el navegador | [category-rules.spec.ts](../../e2e/category-rules.spec.ts) → `storedInBrowser`, `ROUTER_SCROLL_KEY` |
| Versiones, avisos que quedan, TypeScript 7 y `vue-router` | [stack.md](../../docs/stack.md) → «Mantenimiento de dependencias» |
| La versión de Prettier | [conventions.md](../../docs/conventions.md) → «Formatter» |

## Cumplimiento de lo pedido

- ✅ Actualizar sin romper nada: `./init.sh` y `pnpm build` salen con 0; 2444 tests y 100
  pruebas de navegador en verde, estas también con las versiones nuevas en un servidor aparte.
- ✅ Subir `vue-router` dejando fuera solo su clave exacta: con otra clave parecida, la prueba falla.
- ✅ TypeScript 7: probado, falla con `vue-tsc`, sigue en la 6.0.3. La 7.1.2 estable salió
  esa misma noche, minutos después del informe: también falla.
- ✅ Avisos sin `overrides`: de 12 a 4. Los que quedan dependen de que se actualice `js-beautify`.
- ✅ Ninguna librería añadida ni quitada, y `src/` sin cambios.

## Cómo fue la revisión

Rondas: 1. Riesgo: alto (`package.json`, `pnpm-lock.yaml`), pendiente de tu aprobación.
Importantes: 0. Menores sin arreglar: 2 (dos líneas de `docs/stack.md`).
Preexistentes para el roadmap: 1 (una prueba de navegador que falla a veces por la carga de la
letra; también falla con las versiones de antes).

## Qué NO comprueban las pruebas

- Firefox y Safari: solo se ha probado Chromium. Para comprobarlo: `npx playwright install` y
  `pnpm test:e2e`.
- El aspecto de los iconos: dos (`CalendarClock` y `EyeOff`) cambian en su archivo; según el
  informe, la diferencia es mínima. Para comprobarlo: mirarlos en la aplicación.
- La aplicación con tus datos reales: las pruebas de navegador usan respuestas inventadas. Para
  comprobarlo: reiniciar `pnpm dev` y recorrer las pantallas.

## Cómo se deshace

- Antes del commit: `git checkout -- package.json pnpm-lock.yaml e2e/category-rules.spec.ts
  docs/stack.md docs/conventions.md`. Después del commit: revertirlo.
- En los dos casos, `pnpm install --frozen-lockfile` y reiniciar `pnpm dev`.
- Fuera del repositorio solo queda el Chromium nuevo de Playwright, que no molesta.

## Qué NO se tocó / quedó fuera

- TypeScript 7 y los cuatro avisos de `glob` y `minimatch`.
