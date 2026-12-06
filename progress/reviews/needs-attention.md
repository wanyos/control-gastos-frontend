# Revisión — F43 `needs-attention`

## Review (2026-12-05)

**Veredicto:** CHANGES_REQUESTED

Los dos cambios son del leader y solo tocan `docs/roadmap.md`: **ninguno pide tocar
código ni tests.** Los dos se pueden cerrar sin `implementer` ni `reviewer`
(carril rápido: el diff no sale de `docs/`).

### Cambios requeridos

1. `docs/roadmap.md:489` (cabo 42, «Prueba con sus datos reales de la F35») sigue
   pidiendo al humano «ver la línea del informe de la importación». Esa línea la
   quita esta feature (punto 4 de la hoja aprobada, R5): ya no sale y el humano no
   la puede ver. Qué hacer: cambiar esa parte del cabo por lo que la sustituye (los
   dudosos de dinero propio nuevos salen en el bloque `Needs attention` del informe,
   grupo `Doubtful: between your accounts?`).
2. `CHECKPOINTS.md` C4 bis — la lectura nueva del lote B (el bloque `needsAttention`
   de la respuesta de `POST /api/import`) no se ha pasado por un dato real. El
   informe dice por qué (solo sale importando de verdad, y estaba prohibido), pero en
   `docs/roadmap.md` no hay ninguna línea que se lo apunte al humano como deber
   (`git diff --stat docs/roadmap.md` sale vacío; `grep -n -i "needs attention\|needs-attention\|#43\|F43" docs/roadmap.md` no encuentra nada).
   Estar en el bloque 📌 de `decisions.md` no basta (mismo criterio que en
   `progress/reviews/deposit-earnings.md`, hallazgo 2). Qué hacer: una fila en
   `docs/roadmap.md` con «en la próxima importación real, mirar qué dice el bloque
   `Needs attention` del informe».

### Comprobado sin hallazgos

- **R1-R16 ↔ tests.** Cada `R<n>` tiene al menos un test que existe y pasa, con salida
  concreta (textos exactos, clases `text-warning` / `text-negative`, `href`, ruta
  final, método, ruta y cuerpo de cada petición, número de lecturas) y caminos de
  error: R1-R4 en `ImportNeedsAttention.spec.ts`, `import/__tests__/service.spec.ts`
  (nueve formas de bloque roto) e `ImportDialog.spec.ts`; R5 en `ImportDialog.spec.ts`
  y `import/__tests__/store.spec.ts`; R6 en `router.spec.ts`, `AppSidebar.spec.ts` y
  `e2e/needs-attention.spec.ts`; R7-R16 en `NeedsAttentionView.spec.ts`,
  `needs-attention/__tests__/store.spec.ts`, `service.spec.ts` y `texts.spec.ts`.
- **Lo que dice la hoja.** `Transfers` no cambia: `git status --porcelain -- src/features/transfers src/features/statement src/shared/components/AppSidebar.vue package.json pnpm-lock.yaml` sale vacío.
  Nada se marca como revisado sin un clic: los dos `PATCH` solo se llaman desde
  `markReviewed` del store, y este solo desde el evento `mark` de
  `NeedsAttentionView.vue:44`; el test «asks only once on opening and never marks
  anything without a click» lo comprueba (un `GET`, ningún `PATCH`, tampoco al seguir
  un enlace). Puntos 🔴 1-6 y técnicas 1-5 respetados en el código: primera del grupo
  `Manage` y sin número (también con datos reales, abajo); 10 por tipo y `and N more`
  sin botones en el informe; la línea de la feature 35 ya no se pinta ni se calcula;
  marcar sin preguntar ni deshacer, quitado sin volver a pedir la lista;
  `Open Transfers` → `/transfers`.
- **Archivos tocados:** solo los de las cabeceras `Archivos:` de los lotes A y B, más
  `feature_list.json`, `progress/current.md`, `progress/implementations/`,
  `progress/explorations/` y `specs/43-needs-attention/`.
- **Arquitectura y convenciones:** vista → store → service; ningún `fetch` en un
  `.vue`; tipos propios; `needs-attention` no importa nada de `import` ni de
  `transfers` (solo lo nombra un comentario de `src/shared/balance-checks.ts`);
  `checkLabel` movida a `shared/` y re-exportada; colores con alias del tema;
  ningún `console.log`, `TODO` ni `debugger`; sin dependencias nuevas.
- **Datos de prueba:** inventados («inventado» en conceptos y nombres, IBAN a ceros
  salvo los cuatro últimos); los tests simulan `fetch` y el e2e corta toda `/api`
  no prevista. Ningún dato real en archivos nuevos.
- **Documentos:** `docs/architecture.md`, `docs/guia-de-uso.md` y `docs/stack.md` al
  día; `git grep` de `newDoubtful|readDoubtfulIds|DOUBTFUL_READ|import-new-doubtful|nine routes|Review, Transfers, My accounts` fuera de `progress/` y `specs/` solo deja
  historia verdadera, los tests que comprueban que la línea ya no sale y el nombre del
  test de la feature 41 que la hoja manda conservar. Lo falso queda en
  `docs/roadmap.md` (hallazgo 1).
- **SDD:** `decisions.md` cabe en una página, 🔴 con 6 puntos y su alternativa cada
  uno; 16 requirements, y la razón está dicha (⚙️ 4); procedencia con R1-R16
  clasificados; T1-T14 en `[x]`; los 33 `checks` coinciden con la tabla 🧪 (más las
  3 añadidas que la hoja anuncia).
- **CHECKPOINTS** C1, C2, C3, C4, C5 (sin archivos temporales sin trackear), C6 (las
  rutas existen en `../gastos-backend/docs/api-contract.md`: `GET /api/needs-attention`
  l. 3227, los dos `PATCH` l. 4228 y 4268, el bloque `needsAttention` l. 3962), C7. C4 bis:
  lote A sí (repetido abajo); lote B, hallazgo 2.

### Comandos ejecutados y lo que salió

Puerto 5173 antes de cada pasada: la primera vez lo ocupaba el PID 36776, que ya no
existía al ir a identificarlo (`Get-Process -Id 36776` → no encontrado) y el puerto
quedó libre sin que yo parara nada; después, libre siempre (`netstat … | grep ":5173\b"` → exit 1).
Rango reservado por Windows: solo 50000-50059.

**`./init.sh`** → exit 0
```
[OK]    feature_list.json válido (43 features)
[OK]    Type check OK (tsc sin errores)
[OK]    OK: pnpm lint:oxlint:check
[OK]    OK: pnpm format:check
 Test Files  143 passed (143)
      Tests  2259 passed | 1 expected fail (2260)
[OK]    OK: pnpm type-check (vue-tsc --build, incluye los .vue)
[OK]    E2E smoke verde (chromium)
[OK]    Entorno listo. Puedes empezar a trabajar.
```

**`./init.sh --checks 43`** → exit 0, **`Checks: 33 de 33 en verde.`** Los dos de
navegador (3 y 21) dicen `1 passed`. El 30 termina en `Entorno listo`. Los 30 con
filtro de `vitest`, relanzados uno a uno por mí: los 30 dan `Tests  1 passed | N skipped`.

**`./init.sh --checks 35`** → exit 1, `Checks: 11 de 12 en verde`. Solo falla el 5. Sus
tres primeras partes pasan (el test del número junto a `Transfers`, `AppShell.spec.ts`
y el e2e, `1 passed`); fallan exactamente los dos `grep -qF` que la hoja (punto 4)
manda quitar: «counts the doubtful movements that were not there before the import»
en `import/__tests__/store.spec.ts` → exit 1, y «says how many new doubtful movements
the import brought» en `ImportDialog.spec.ts` → exit 1 (los dos estaban en `HEAD`).
Es lo ya sabido; lo resuelve el leader al cerrar.

**Con datos reales, solo `GET`.** `curl http://localhost:3000/api/needs-attention` →
200, las siete claves, `total` 14 = `uncertainPurchases` 9 + `gaps` 5, el resto 0.
Con `vite` levantado por mí y Chromium con todo lo que no fuera `GET` abortado
(script fuera del repositorio): `/needs-attention` pinta `14 things to look at`, dos
grupos, `uncertainPurchases` (número 9, 9 elementos, 9 `Can't be resolved…`, 0
botones, 0 enlaces) y `gaps` (5, 5, 5, 0, 0); la entrada del menú dice solo
`Needs attention`; 195 `GET`, 0 abortadas, 0 errores de página. Paré el `vite`
(PID 12344); puerto 5173 libre después.

## Re-review (2026-12-05)

**Veredicto:** APPROVED
Comprobado: los dos cambios pedidos, en `docs/roadmap.md` y solo ahí (`git diff docs/roadmap.md`:
el cabo 42 ya no pide ver la línea de la F35, sino el grupo `Doubtful: between your accounts?`
del apartado `Needs attention` del informe; el cabo 50 nuevo apunta al humano la prueba con datos
reales de ese apartado en la próxima importación real). Ningún archivo de `src/`, `e2e/`,
`specs/` ni `feature_list.json` cambió después de mi pasada (`find … -newer` de este informe: nada;
`git diff --stat` fuera de `docs/` y `progress/` igual que antes), así que valen el `./init.sh`
(exit 0) y el `./init.sh --checks 43` (33 de 33 en verde) de la revisión anterior.
acceptance/requirements ↔ tests, arquitectura, convenciones, verificación, CHECKPOINTS C1-C8.
Checks: 33 de 33 en verde. Sin hallazgos.
Pendiente del leader al cerrar, ya sabido: el check 5 de la F35 (`./init.sh --checks 35` → 11 de 12).
Resumen de cierre: `progress/summaries/needs-attention.md`.
