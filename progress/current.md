# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** ninguna. F40 `investments-gains` cerrada el 2026-11-04. Al cerrarla se vaciaron los `checks` de F38 y F39 (comprobaban la tarjeta Deposits, que la F40 borra; lo decía la hoja aprobada): fallaban 11 de 13 y 4 de 7.
- **Feature en curso (implementer):** 41 — `sidebar-groups`. Plan:
  - Reordenar las rutas de `src/router/index.ts` (primero las cinco de ver datos, luego Review, Transfers, Rules, My accounts) y marcar esas cuatro con `meta.inManageGroup`.
  - `AppSidebar.vue`: dos grupos; el de abajo con una línea y el título «Manage», que se oculta con la barra estrecha.
  - Línea de contraste nueva en `src/assets/theme-dark.css` para la línea divisoria.
  - Tests nuevos en `src/shared/components/__tests__/AppSidebar.spec.ts`; ajustar `router.spec.ts` y los e2e que cuentan posiciones del menú.
- **Cambio en curso (fuera de `feature_list.json`):** parte del frontend del cabo 37 (b): la casilla `Hide what does not count` manda `hideNotCounted=true` en vez de `excluded=none&transfer=none`. Implementado, pendiente de reviewer; informe en `progress/implementations/hide-not-counted-param.md`.
- **Feature en curso (implementer):** 42 — `last-imports-popover`, lote A (único). Plan: T1 tipos y datos inventados; T2 service; T3 `lastImports.ts`; T4 store; T5 línea y panel; T6 botón; T7 `AppShell.vue`; T8 e2e; T9 `docs/architecture.md` y `docs/guia-de-uso.md`; T10 verificación.
- **Nivel de consumo:** medio (todos los subagentes en `opus`).

Lo que sigue vivo está en `docs/roadmap.md` (tabla «Cabos sueltos con dueño») y, para las
ideas de mejora de la aplicación, en `../docs/ideas-de-mejora.md`.

## Correcciones del humano

## Cambios pendientes en proyecto hermano `gastos-backend`

Ninguno. (El del cabo 37 (b) lo hizo el backend en su feature 68 el 2026-11-06. Los cabos 3 y 4 los cerró el humano el 2026-11-07 sin pedir nada al backend.)
