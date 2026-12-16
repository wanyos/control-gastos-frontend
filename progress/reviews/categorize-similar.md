# Review — F45 `categorize-similar`

## Review (2026-12-16)

**Veredicto:** APPROVED
Comprobado: acceptance/requirements ↔ tests, arquitectura, convenciones,
verificación, CHECKPOINTS C1-C8. Checks: 18 de 18 en verde.
Sin hallazgos.
Resumen de cierre: `progress/summaries/categorize-similar.md`.

### Lo ejecutado y lo que salió

- `./init.sh`: la primera pasada salió con **exit 1**. Lo que falló fueron las pruebas de
  navegador: unas 60 de 98 dieron `net::ERR_CONNECTION_REFUSED at http://localhost:5173/`,
  de todos los archivos `e2e/` (`import-dialog`, `overview`, `own-accounts-table`…), no solo
  de los de esta feature. El servidor de desarrollo dejó de responder a mitad de la pasada.
  La repetí sin cambiar nada: **exit 0**, `Test Files 146 passed (146)`,
  `Tests 2308 passed | 1 expected fail (2309)`, `[OK] E2E smoke verde (chromium)`. El check 13
  de la F45 lanza otro `./init.sh` completo, que también salió en verde. La causa del primer
  rojo no la he comprobado.
- `./init.sh --checks 45` → exit 0, `Checks: 18 de 18 en verde`. En `/tmp/harness_check_<n>.log`,
  cada check ejecutó al menos un test filtrado por nombre (`Tests 1 passed | N skipped` en
  vitest, `1 passed` en Playwright), y el 13, la suite entera. Los checks coinciden uno a uno
  con la tabla 🧪 de `decisions.md`, incluidos los 5 de más.
- `./init.sh --checks` de las demás features → F34 `1 de 1`, F27 `12 de 12`, F29 `11 de 11`,
  F30 `9 de 9`, F31 `10 de 10`, F33 `11 de 11`, F35 `12 de 12`, todas con exit 0. F17 y F21:
  `La feature no tiene checks`. Repetí las de F27 a F34 mirando cada log: todos los checks
  ejecutaron algún test y ninguno salió con 0 tests.
- Con el backend real, solo `GET`: `GET /api/movements/<id de la entrada del intent>/similar`
  → claves `matchText`, `movementId` y `movements`; 24 elementos, los 24 con las mismas ocho
  claves del contrato, una sola categoría, `categorySource` `rule` en los 24, y ningún campo
  con un formato que no cumpla el contrato. Un id que no existe → 404. Es lo que dice el
  intent.
- Abrí la app con el backend real, con todas las peticiones que no eran `GET` abortadas (no
  hubo ninguna):
  - En `Rules` salen `Suggested rules` y `Your rules`.
  - En `Movements` (noviembre, 17 líneas), `Create rule` abre su ventana con la categoría,
    `Save` y `Cancel`.
  - La pregunta de la F34 (`other-movements-question`) no sale en ninguna pantalla, y no hubo
    ninguna petición a `/api/category-rules/preview`.
  - `Review` está hoy vacío.
  - Que `Create rule` siga funcionando lo comprueban además las pruebas de navegador de
    `e2e/category-rules.spec.ts`, en verde dentro de `./init.sh`.

### Comprobado sin hallazgos

- **R1-R15 ↔ tests.** Cada `R<n>` tiene al menos un test que comprueba valores concretos
  (cuerpos exactos de las peticiones, textos, orden en el DOM, botones desactivados).
- **Se mandan solo los marcados, sin crear reglas.**
  - Solo viajan los marcados, con cuerpo `{ ids, categoryId }` y nada más; el movimiento
    tocado nunca se manda (store, ReviewView, StatementView y e2e).
  - Los `manual` salen sin marcar: `initiallyTicked`, y `Change 2 movements` con un `manual`
    entre 3.
  - Los que ya tienen la categoría elegida no salen: `withoutChosenCategory`, y en el store la
    lista queda vacía si se elige `Supermercado` en la respuesta de 24.
  - Van en trozos de 200 (`[200, 5]` en el store y `200 + 4` en el e2e).
  - Si una petición falla, no se mandan las que faltan: en el store, con 450 ids, la segunda
    falla y solo viajan 2 peticiones de 3, con `{ changed: 200, total: 450 }`. La frase
    `Changed 200 of 205 movements to Ocio. Couldn't change the other 5.` sale en el e2e, y
    con 370 en `texts.spec.ts` y `SimilarQuestion.spec.ts`.
  - Ninguna llamada a `/api/category-rules`, se diga que sí o que no.
  - Con varias filas a la vez, ningún `GET …/similar`.
  - `tasks.md`: T1-T11 en `[x]`.
- **Spec.** `decisions.md` cabe en una página, tiene los bloques de la plantilla y 6 puntos 🔴,
  cada uno con su alternativa. 15 requirements. La procedencia clasifica los 15.
- **Arquitectura y convenciones.** `categorize-similar/` solo importa de `shared/` y
  `services/`; `review` y `statement` dependen de ella, y no al revés. Imports en el orden
  de las convenciones, `import type`, comentarios en inglés, sin `console.log` ni `TODO`.
- **Documentos.** `git grep` de los nombres retirados (`OtherMovementsQuestion`, `offerRule`,
  `dismissQuestion`, `getRulePreview`, `suggestionTextOf`, `category-rules/preview`,
  `manual-category-offers-rule`, `Text to look for`, `Show the N movements`): solo quedan
  frases que dicen que la #45 los quitó, dos aserciones de que la pregunta vieja no sale, y
  usos de `Create rule` y de su informe, que no cambian. `docs/architecture.md`,
  `docs/guia-de-uso.md` y `docs/stack.md` describen lo nuevo.
- **Datos reales.**
  - En el código, los tests, los e2e y los documentos tocados solo hay datos inventados. El
    IBAN del e2e no es de ninguna cuenta de `GET /api/accounts`.
  - El texto y el id reales de la entrada del intent están en `feature_list.json`, porque los
    escribió el humano en su intent. También están en `specs/45-…/requirements.md`,
    `decisions.md`, `design.md` y `tasks.md`, que el humano aprobó con ellos.
  - Ya hay specs anteriores ya en git con conceptos e ids reales (`specs/17`, `specs/18`,
    `specs/22`). Por eso no lo cuento como hallazgo del implementer. Si el humano lo quiere
    fuera de los specs, es un cambio de `specs/` que puede hacer el leader.
- **Vocabulario.** «La pregunta» y «los de lo mismo» son palabras del humano, como dice
  `requirements.md`. No hay términos nuevos sin aprobar.
- **CHECKPOINTS.**
  - C1-C4: en verde con lo de arriba.
  - C4 bis: el dato real pasó por `parseSimilar` (informe del implementer, `## Prueba real`) y
    repetí yo la forma con el `GET`.
  - C5: no hay archivos sin trackear sospechosos. El cierre (historial, `current.md`, estado)
    es del leader.
  - C6: no hay cambio de contrato; el frontend consume la ruta de la feature 74 del backend.
  - C7: 4 archivos en el spec.
  - C8: resumen escrito.
