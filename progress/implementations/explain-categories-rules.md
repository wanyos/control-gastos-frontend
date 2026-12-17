# explain-categories-rules — implementación

## Archivos modificados / creados

- `src/features/category-rules/components/RulesExplanation.vue` (nuevo): el `<details>` nativo con la explicación.
- `src/features/category-rules/rules.ts`: los textos (`EXPLANATION_SUMMARY`, `EXPLANATION_TERMS`, `EXPLANATION_TOGETHER_TITLE`, `EXPLANATION_TOGETHER_LINES`).
- `src/features/category-rules/views/RulesView.vue`: pinta `RulesExplanation` justo debajo de la cabecera.
- `src/features/category-rules/__tests__/RulesView.spec.ts`: los cuatro tests de los `checks`.
- `e2e/category-rules.spec.ts`: un test en navegador: ratón, teclado (Enter y Espacio) y cerrada al volver a entrar.
- `docs/guia-de-uso.md` y `docs/architecture.md`.

## Decisiones tomadas

- Va encima de los avisos (resultado de la última aplicación y regla creada), no solo de las reglas propuestas, como pide el `acceptance`.
- `Category.` y `Rule.` llevan el punto final del borrador; `How they work together` no lo lleva.
- Los nombres de categoría salen sin comillas invertidas.
- No depende del store: se pinta igual cargando, con error o sin reglas.
- Cambio aprobado por el humano a mitad del trabajo: la frase `Linked transfers between your accounts stay without one.`, detrás de la de `Otros gastos`. La ronda 1 de revisión la juntó después con esa otra (ver «Respuesta a la revisión»): el texto final tiene cinco frases.
- Dos retoques de texto **decididos por el leader**, no por el humano, que los verá al cierre:
  1. La frase de crear o cambiar una regla (tercera de las cinco del texto final) acaba ahora en `an import left in Otros gastos or Otros ingresos.` en vez de `an import left there.`: detrás de la de las transferencias no se entendía dónde.
  2. El título es `How they work together`, sin punto final, como lo vio el humano y como dice el `acceptance`.

  Están en el código y en el test «palabra por palabra»; la guía solo cita el título, y el e2e no cita ninguno de los dos.

## Documentos actualizados

`git grep -n "RULES_INTRO\|RulesView\|/rules\b"` y `git grep -n -i "qué es una regla\|qué es una categoría\|entre el título y\|bajo el título de .Rules\|no lo explica" -- docs src`: ninguna línea existente ha quedado falsa. Añadidos:

- `docs/guia-de-uso.md`, sección 6, paso 1: qué es la línea nueva y qué debe verse.
- `docs/architecture.md`, componentes de `category-rules/`: `RulesExplanation`.

## Prueba real (si la feature lee datos de fuera)

No aplica: texto fijo, sin peticiones. Vista además en una captura de Chromium con todas las peticiones a `/api/` cortadas, hecha con la primera versión del texto: se lee aunque fallen las dos cargas.

## Último ./init.sh

Lanzado después del arreglo de la ronda 1. Código de salida: 0. Desde el paso 3:

```
── 3. Validando feature_list.json ──────────────────────
[OK]    feature_list.json válido (48 features)
[OK]    Specs presentes para features sdd con estado no-pending

── 4. Type checking ────────────────────────────────────
[INFO]  Ejecutando: npx vue-tsc -b
[OK]    Type check OK (vue-tsc sin errores)

── 5. Lint y formato ───────────────────────────────────
[INFO]  Ejecutando: pnpm lint:oxlint:check
$ oxlint .
[OK]    OK: pnpm lint:oxlint:check
[INFO]  Ejecutando: pnpm format:check
$ prettier --check --experimental-cli src/ e2e/ "*.config.ts" env.d.ts index.html "tsconfig*.json" .oxlintrc.json package.json
Checking formatting...
All matched files use Prettier code style!
[OK]    OK: pnpm format:check

── 6. Ejecutando tests ─────────────────────────────────
[INFO]  Ejecutando: pnpm test:unit
$ vitest run

 RUN  v5.1.2 C:/Users/roybe/Escritorio/proyectos/control-gastos/gastos-frontend


 Test Files  148 passed (148)
      Tests  2444 passed | 1 expected fail (2445)
   Start at  21:05:55
   Duration  35.39s (environment 76%, tests 12%, import 10%, transform 1%, setup 1%, worker 1%)

Environment  jsdom was created 148 times · 260.46s total, 76% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments

[OK]    Todos los tests pasan

── 6b. Pasos propios del proyecto (init.local.sh) ──────
[OK]    Cabeceras Archivos: de 32 tasks.md: ninguna declara dos rutas que solo se distingan en mayúsculas y minúsculas
[INFO]  Ejecutando: pnpm test:e2e --project=chromium
[OK]    E2E smoke verde (chromium)

── 7. Resumen ──────────────────────────────────────────
[OK]    Entorno listo. Puedes empezar a trabajar.
```

`pnpm build`: código de salida 0.

## Último ./init.sh --checks (si la feature tiene checks)

Código de salida: 0.

```
── Checks de la feature ───────────────────────────────
[INFO]  Feature: F48 explain-categories-rules

[INFO]  [1] La línea está en Rules, entre la frase de arriba y las reglas propuestas.
[INFO]      $ grep -qF "shows the explanation between the intro and the suggested rules" src/features/category-rules/__tests__/RulesView.spec.ts && pnpm exec vitest run src/features/category-rules/__tests__/RulesView.spec.ts -t "shows the explanation between the intro and the suggested rules"
[OK]        exit 0
             Start at  21:07:13
             Duration  1.89s (environment 67%, import 18%, tests 8%, transform 6%, setup 1%)


[INFO]  [2] Al entrar está plegada, y se abre y se cierra al pulsarla.
[INFO]      $ grep -qF "keeps the explanation folded until it is asked for" src/features/category-rules/__tests__/RulesView.spec.ts && pnpm exec vitest run src/features/category-rules/__tests__/RulesView.spec.ts -t "keeps the explanation folded until it is asked for"
[OK]        exit 0
             Start at  21:07:16
             Duration  1.64s (environment 70%, import 19%, transform 6%, tests 4%, setup 1%)


[INFO]  [3] Se puede leer aunque las reglas no hayan cargado o no haya ninguna.
[INFO]      $ grep -qF "shows the explanation while loading, after a failure and without rules" src/features/category-rules/__tests__/RulesView.spec.ts && pnpm exec vitest run src/features/category-rules/__tests__/RulesView.spec.ts -t "shows the explanation while loading, after a failure and without rules"
[OK]        exit 0
             Start at  21:07:19
             Duration  1.83s (environment 63%, import 25%, transform 6%, tests 5%, setup 1%)


[INFO]  [4] Dice el texto aprobado, palabra por palabra.
[INFO]      $ grep -qF "says the approved explanation word by word" src/features/category-rules/__tests__/RulesView.spec.ts && pnpm exec vitest run src/features/category-rules/__tests__/RulesView.spec.ts -t "says the approved explanation word by word"
[OK]        exit 0
             Start at  21:07:23
             Duration  1.70s (environment 70%, import 19%, transform 6%, tests 4%, setup 1%)


[OK]    Checks: 4 de 4 en verde.
```

## Sugerencias fuera de scope (NO aplicadas)

Ninguna.

## Respuesta a la revisión (ronda 1)

1. Dos partes:
   - **(a) arreglado** — las dos frases (la de `Otros gastos` y la de las transferencias) son ahora una, con la redacción aprobada por el humano: `If no rule matches, or two rules disagree, the import puts the movement in Otros gastos or Otros ingresos, unless it is already a linked transfer.` Cambiada en los dos sitios donde estaba, `rules.ts` y el test «palabra por palabra»; la guía dice «cinco frases». `git grep` de las dos frases viejas en `src`, `e2e` y `docs`: ninguna aparición.
   - **(b) falso** a día de hoy — la prueba es la «Comprobación del leader (ronda 1)» de `progress/reviews/explain-categories-rules.md`, que yo no he repetido: solo se queda sin categoría un movimiento con `productId`, nada lo escribe (`import.service.ts:161` lo crea a `null`; `movements.service.ts:739`) y 0 movimientos lo tienen. Por eso la frase no nombra las inversiones.
