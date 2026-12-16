# Sesión actual

> Este archivo se vacía al cerrar cada sesión y se mueve a `history.md`.
> Mientras trabajas, **mantenlo actualizado en tiempo real**, no al final.

- **Feature en curso:** ninguna (F45 `categorize-similar` cerrada el 2026-12-16, sin commit).
- **Nivel de consumo:** medio (todos los subagentes en `opus`).
- **Lote B (implementer), plan:** T5 retirar la pregunta de la F34 de `category-rules`; T6 `review` y `statement` observan `changedRun`; T7 `ReviewView`; T8 `StatementView`; T9 e2e (`categorize-similar.spec.ts` nuevo, fuera `manual-category-offers-rule.spec.ts`, `/similar` en `action-notice-in-view` y `statement-fix-category`); T10 documentos; T11 verificación.
- **Lote A (implementer), plan:** T1 `types.ts` + `service.ts` + `fixtures.ts`; T2 `texts.ts`; T3 `store.ts`; T4 `SimilarQuestion.vue`; cada uno con su spec en `src/features/categorize-similar/__tests__/`.

Lo que sigue vivo está en `docs/roadmap.md` (tabla «Cabos sueltos con dueño») y, para las
ideas de mejora de la aplicación, en `../docs/ideas-de-mejora.md`.

## Correcciones del humano

## Cambios pendientes en proyecto hermano `gastos-backend`

Ninguno. (El del cabo 37 (b) lo hizo el backend en su feature 68 el 2026-11-06. Los cabos 3 y 4 los cerró el humano el 2026-11-07 sin pedir nada al backend.)
