# Limpieza de `progress/`, `specs/` y `docs/` (2026-11-30)

Solo investigación: no se ha borrado, movido ni editado nada. Todo lo de abajo sale de
comandos ejecutados en esta sesión (`ls`, `du`, `git grep --untracked`, `md5sum`,
lectura de `feature_list.json` con `node`).

Tamaños: `progress/implementations` 2.0M (70 archivos), `progress/reviews` 700K (55),
`progress/explorations` 444K (13), `progress/summaries` 492K, `specs` 1.6M, `docs` 400K.
Los PNG de `progress/` suman 1204K (`find progress -name "*.png" | xargs du -ck`).

## Sobra seguro

Solo líneas de `progress/current.md` (AGENTS.md §5.5: se vacía al cerrar). No hay ningún
archivo que el harness diga que no debería existir.

| Línea de `current.md` | Por qué está cerrada |
|---|---|
| «Feature en curso: ninguna. F40 … cerrada el 2026-11-04 …» | F40 `done` en `feature_list.json` |
| «Feature en curso (implementer): 41 — `sidebar-groups` …» | F41 `done`; `reviews/sidebar-groups.md:56` **APPROVED**; commit `d18468f`; línea en `history.md:1097` |
| «Cambio en curso … `hideNotCounted=true` … pendiente de reviewer» | `reviews/hide-not-counted-param.md:83` **APPROVED**; commit `0c3da40`; línea en `history.md:1096` |
| «Feature en curso (implementer): 42 — `last-imports-popover` …» | F42 `done`; `reviews/last-imports-popover.md:114` **APPROVED**; commit `86a66c0`; línea en `history.md:1098` |

Las dos pasadas de dependencias **no** van aquí: ver la tabla siguiente.

## Lo decide el humano

| Qué | Dato |
|---|---|
| Líneas de las pasadas de dependencias del 2026-11-21 y 2026-11-30 en `current.md` | Las dos **APPROVED** (`reviews/dependency-upgrade-2026-11-21.md:5`, `…-11-30.md:5`), pero **sin commit** (`git status`: `package.json`, `pnpm-lock.yaml`, `docs/*.md` modificados; los 4 informes sin seguimiento) y **sin línea en `history.md`**. Salen de `current.md` cuando se cierren según §5 |
| Informes de implementación y revisión de features `done` y tareas cerradas | Todos son de cosas cerradas. El harness no dice si se conservan. **Ningún archivo los enlaza** (buscando `implementations?/<nombre>` y `reviews?/<nombre>`, fuera de sí mismos): 21 de implementaciones (`action-notice-in-view`, `app-title-and-favicon`, `deposit-counted-amount`, `deposit-earnings`, `deposits-to-investments`, `doubtful-own-money`, `expenses-by-category`, `failed-undo-scroll`, `init-local-rutas-mayusculas`, `init-local-type-check`, `investments-gains`, `last-imports-popover`, `manual-category-offers-rule`, `monthly-cost`, `own-accounts-table`, `repeated-labels`, `rules-applied-result`, `sidebar-groups`, `statement-readable`, `suggested-rules`, `unit-tests-no-network`; ~470K) y 21 de revisiones (`api-types-and-net-worth-client`, `app-shell`, `app-title-and-favicon`, `dependency-cleanup-and-upgrade`, `deposit-counted-amount`, `deposits-to-investments`, `doubtful-own-money`, `import-report-details`, `manual-category-offers-rule`, `month-at-a-glance`, `monthly-cost`, `net-worth-view`, `review-actions`, `rule-match-preview`, `rules-applied-result`, `sidebar-groups`, `statement-fix-category`, `statement-noise-toggle`, `statement-readable`, `suggested-rules`, `transfer-pairs-review`; ~270K). El resto sí lo enlaza alguien (summaries, `history.md`, `docs/roadmap.md`, `docs/stack.md`, `tasks.md` de specs) |
| Capturas `progress/implementations/dark-theme/` (10 PNG, 804K) y `progress/implementations/app-title-and-favicon/` (2 PNG + script, 48K) | Las citan `implementations/dark-theme.md`, `reviews/dark-theme.md`, `history.md:510`, `reviews/` y `summaries/app-title-and-favicon.md`, pero con la ruta vieja en singular `progress/implementation/…`: esos enlaces ya no llevan a ningún sitio. Son lo más pesado de `progress/` |
| `progress/explorations/cabo-34/` (6 PNG + `propuesta.md`, 384K) | Lo enlazan `docs/roadmap.md` y `summaries/statement-category-badge.md` |
| `progress/explorations/ruido-traspasos-backend.md` (8K) y `ruido-traspasos-datos.md` (24K) | Solo los citan `history.md:749,755`, `reviews/` y `summaries/transfer-pairs-review.md`, con la ruta vieja `progress/exploration/…` |
| `progress/backend-hide-not-counted.md` y `progress/backend-investments-gains.md` (encargos al backend) | Fuera de las carpetas del mapa de AGENTS.md §2. Los dos encargos están cumplidos (backend F68; F40 `done`). El primero lo enlaza `docs/roadmap.md:457`; el segundo no lo enlaza nadie y apunta a `progress/spec_investments-gains.md`, que no existe |
| `summaries/` sin línea propia en `history.md` (16) | `app-title-and-favicon`, `category-rules`, `dark-theme`, `dependency-cleanup-and-upgrade`, `import-dialog`, `import-report-details`, `month-at-a-glance`, `review-actions`, `review-queue`, `rule-match-preview`, `statement-by-month`, `statement-exclude-from-totals`, `statement-filters`, `statement-fix-category`, `statement-noise-toggle`, `transfer-pairs-review`. Esas features sí tienen entrada en `history.md`, pero en el formato largo antiguo, sin enlace al summary. No sobran: lo que falta es el enlace |
| `progress/history.md` (88K, 1098 líneas) | Solo 32 líneas enlazan un summary; el resto son entradas largas antiguas (las features 1–40 aprox.). AGENTS.md §2 lo describe como «una línea por feature» |

## Se conserva (y por qué)

- `progress/summaries/*.md` (48) y `specs/*/decisions.md`: **del humano** (AGENTS.md §2).
- `specs/`: 29 carpetas, una por cada feature con `"sdd": true`, y todas `done`. Ninguna
  huérfana ni retirada. `specs/02-fundamentos/` no tiene `decisions.md` (anterior a la plantilla).
- `specs/README.md`, `docs/specs.md`, `docs/decisions-template.md`, `docs/intent-template.md`,
  `docs/summary-template.md`: motor del harness (`.harness-manifest`).
- Resto de `docs/`: los 13 archivos los enlaza al menos otro archivo (de 6 a 171). Todas las
  rutas `src/…`, `e2e/…` y `public/…` que citan existen salvo `src/stores/counter.ts`,
  `src/stores/` y `e2e/vue.spec.ts`, y esas tres solo aparecen para contar que se retiraron
  (`architecture.md:333,667`, `stack.md:50,660,993`): no describen nada que no exista.
- Duplicados: ninguno (`md5sum` de todo `progress/`, `specs/` y `docs/`, sin hashes repetidos).
- Informes que sí enlaza alguien, y `progress/explorations/fiabilidad-de-los-datos.md` y
  `real-data-tests-2026-10-29.md` (los enlaza `docs/roadmap.md`).
- Feature 6 `e2e-smoke`: es la única `done` sin summary; solo es un dato, no hay nada que borrar.
