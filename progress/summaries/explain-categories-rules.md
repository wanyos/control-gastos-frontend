# Resumen — feature 48 `explain-categories-rules`

Fecha de cierre: 2026-12-17
Intención original: `feature_list.json` → feature `explain-categories-rules`, bloque `intent`

## Qué hace ahora la app que antes no

En `Rules`, debajo de la frase de arriba, hay una línea plegada, `What are categories and rules?`. Al
pulsarla explica qué es una categoría, qué es una regla y, en cinco frases, cómo se relacionan.

## Por dónde se toca (puntos de entrada)

| Cómo se usa | Código |
| --- | --- |
| Dónde sale en la pantalla | [RulesView.vue:15](../../src/features/category-rules/views/RulesView.vue#L15) |
| La línea que se pulsa | [rules.ts:446](../../src/features/category-rules/rules.ts#L446) |
| Las cinco frases | [rules.ts:462](../../src/features/category-rules/rules.ts#L462) |

## Dónde está el código

| Qué hace | Dónde |
| --- | --- |
| Pinta el bloque plegable | [RulesExplanation.vue](../../src/features/category-rules/components/RulesExplanation.vue) → `RulesExplanation` |
| Lo coloca en la pantalla | [RulesView.vue](../../src/features/category-rules/views/RulesView.vue) → `RulesExplanation` |
| Los textos | [rules.ts](../../src/features/category-rules/rules.ts) → `EXPLANATION_SUMMARY`, `EXPLANATION_TERMS`, `EXPLANATION_TOGETHER_TITLE`, `EXPLANATION_TOGETHER_LINES` |
| Tests del sitio, el plegado, los estados y el texto | [RulesView.spec.ts](../../src/features/category-rules/__tests__/RulesView.spec.ts) → `the explanation of categories and rules (feature 48)` |
| Test en navegador: ratón, teclado y cerrada al volver | [category-rules.spec.ts](../../e2e/category-rules.spec.ts) → `the explanation of Rules opens and closes…` |

Documentos: [guia-de-uso.md](../../docs/guia-de-uso.md) (sección 6, paso 1) y
[architecture.md](../../docs/architecture.md) (componentes de `category-rules`).

## Cumplimiento de la intención

Checks: resultado real de `./init.sh --checks`, 4 de 4 en verde.

- ✅ «Debajo de la frase de arriba y encima de las reglas propuestas» →
  `shows the explanation between the intro and the suggested rules`. Check 1: ✅
- ✅ «Al entrar está plegada; se abre y se cierra al pulsarla» →
  `keeps the explanation folded until it is asked for` y el test en navegador. Check 2: ✅
- ✅ «Se puede leer aunque las reglas no hayan cargado o no haya ninguna» →
  `shows the explanation while loading, after a failure and without rules`. Check 3: ✅
- ✅ «Dice el texto aprobado» → `says the approved explanation word by word`. Check 4: ✅

## Cómo fue la revisión

Rondas: 2. Riesgo: normal.
Importantes: 1, con dos partes: una arreglada (las transferencias enlazadas sí pueden tener categoría;
tú aprobaste la frase nueva) y otra aceptada como `falso` (las inversiones), que desmontó el leader.
El `refuter` no se lanzó. Menores sin arreglar: 0. Preexistentes llevados al roadmap: 1 (cabo 68).

## Qué NO comprueban las pruebas

- **Que el texto siga siendo verdad.** Si el backend cambia cómo se aplican las reglas, o empieza a
  apuntar qué movimientos son de una inversión (hoy no lo hace, y esos se quedarían sin categoría),
  ninguna prueba avisa. Para comprobarlo: releer las frases con `api-contract.md` delante.
- **Que tengas una categoría `Gasolina`.** Es un ejemplo del texto y no está entre las categorías de
  serie del backend. Para comprobarlo: mirar el desplegable de categorías.
- **Cómo se ve, y Firefox y WebKit:** solo se ha pasado Chromium. Para comprobarlo: abrirla en `Rules`.

## Cómo se deshace

Revirtiendo el commit de la feature. No deja nada fuera del repositorio.

## Decisiones que se tomaron por ti

- (delegado, por el leader) La frase de crear o cambiar una regla acaba en `an import left in Otros
  gastos or Otros ingresos.`, en vez de `an import left there.`.
- (delegado) Va también encima de los avisos de la pantalla, no solo de las reglas propuestas.

## Qué NO se tocó / quedó fuera

- El backend, cómo funcionan las reglas y la frase que ya había arriba.
- No recuerda si la dejaste abierta.
