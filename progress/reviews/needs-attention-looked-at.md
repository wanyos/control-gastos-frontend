# Review — F44 `needs-attention-looked-at`

## Review (2026-12-08)

**Veredicto:** APPROVED
Comprobado: requirements R1-R15 ↔ tests, arquitectura, convenciones, verificación,
CHECKPOINTS C1-C8 (C4 bis y C7 incluidos). Checks: 24 de 24 en verde.
Sin hallazgos.
Resumen de cierre: `progress/summaries/needs-attention-looked-at.md`.

### Lo que ejecuté y qué salió

- Puerto 5173 libre antes de cada pasada (`netstat -ano | grep LISTENING | grep -E ":5173\b"`
  sin coincidencias); no hubo que parar nada.
- `./init.sh` → **exit 0**: `Test Files 143 passed (143)`,
  `Tests 2286 passed | 1 expected fail (2287)`, `OK: pnpm type-check (vue-tsc --build…)`,
  `E2E smoke verde (chromium)`, `Entorno listo.` El fallo conocido de
  `e2e/category-rules.spec.ts:793` no salió.
- `./init.sh --checks 44` → **exit 0**, `Checks: 24 de 24 en verde.` (el check 23 vuelve a
  lanzar `./init.sh` completo: verde; el 7, `1 passed` del e2e nuevo).
- Los 21 filtros `vitest -t` distintos de los checks, relanzados uno a uno: cada uno
  ejecuta exactamente 1 test (`Tests 1 passed | N skipped`). Ninguno sale verde sin
  ejecutar nada.
- Checks ↔ tabla 🧪 de `decisions.md`: cada fila tiene su check, más el (añadido) R1; ninguno
  falta ni está aflojado.
- Con el backend real, **solo `GET`** (script de Playwright en el scratchpad contra un `vite`
  mío en 5173; toda petición `/api` que no fuera `GET` se abortaba y apuntaba):
  `{"total":"14 things to look at","failed":false,"groups":[["uncertainPurchases",9,9],["gaps",5,5]],"markButtons":14,"buttonTexts":["Mark as looked at"],"lookedAtSection":false,"openForms":0,"needsAttentionReads":1,"blocked":[],"consoleErrors":0,…}`.
  `curl` de `GET /api/needs-attention` (solo recuentos): `checked` con sus tres listas a 0 y
  `total` 0. Ningún `POST` ni `DELETE` intentado. `vite` parado después (PID 30304 y su padre
  ya no existen) y 5173 libre; ningún proceso mío en marcha.
- `BaseInput.vue`: ningún otro uso pasa `maxlength` (`grep`); en el navegador, los `input`
  de `/review` (4) y `/movements` (4) no llevan el atributo `maxlength`.
- Fixtures: los finales de cuenta (`···4417`, `···1893`) y las descripciones nuevas no
  coinciden con ninguna cuenta ni compra de `GET /api/accounts` / `GET /api/needs-attention`.

### Comprobado sin hallazgos

R1-R15 ↔ tests (cada `R<n>` con test concreto que pasa; caminos de error 404/409/500/red y
relectura fallida cubiertos); `tasks.md` T1-T10 en `[x]`; solo se tocaron los archivos de la
cabecera `Archivos:` del lote A más `feature_list.json`, `progress/` y `specs/44-…`;
`src/features/import/__tests__/ImportNeedsAttention.spec.ts` sin tocar y en verde (el
informe de la importación no cambia); los otros cuatro tipos sin botón nuevo y con lo de la
F43; nada se marca ni se desmarca al abrir, con `Try again` ni tras importar; los cinco puntos
🔴 de la hoja, tal como se aprobaron; la palabra `checks` solo aparece en la ruta del backend
(`git diff | grep '^+' | grep -i checks`); cuerpo del `POST` y respuestas iguales a
`../gastos-backend/docs/api-contract.md`; arquitectura y convenciones; documentos
(`docs/architecture.md`, `docs/guia-de-uso.md`, `docs/stack.md`) al día y sin líneas que la
feature haya vuelto falsas fuera de lo ya dicho en la hoja; ningún dato real en archivos de
git; hoja de una página, 🔴 con 5 puntos y sus alternativas, 15 requisitos con la razón dicha;
procedencia de R1-R15 clasificada; C1-C8.

Ya dicho en la hoja (§Incoherencias conocidas), no es hallazgo: el check 22 de la F43
(`feature_list.json:2583`) busca el nombre viejo `"… cannot be resolved from the app yet, with
no button"`, que ya no existe en `NeedsAttentionView.spec.ts` (`grep -c` → 0). Lo reescribe el
leader al cerrar.
