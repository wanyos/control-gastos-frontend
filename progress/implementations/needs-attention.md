# needs-attention — implementación

## Lote A — implementación

No se ha escrito nada en la base de datos ni en las carpetas de datos del humano. Contra el
backend real solo se ha hecho un `GET /api/needs-attention` (ver «Prueba real»); ningún `PATCH`.

### Archivos modificados / creados

Nuevos:
- `src/shared/balance-checks.ts` — `checkLabel`, movida sin cambios desde `import/details.ts`.
- `src/features/needs-attention/types.ts` — tipos de `design.md §3`, más `ReviewableKind`
  (`'balanceMismatches' | 'unparsedRows'`) y `NeedsAttentionEntry` (un elemento con su lista).
- `src/features/needs-attention/service.ts` — `NEEDS_ATTENTION_PATH`, `MISMATCH_REVIEW_PATH`,
  `UNREAD_LINE_REVIEW_PATH`, `parseNeedsAttentionLists(v, body, path)`, `parseNeedsAttention`,
  `getNeedsAttention`, `markMismatchReviewed`, `markUnreadLineReviewed`; además `LIST_KEYS` y
  `countOf(lists)`.
- `src/features/needs-attention/texts.ts` — constantes y funciones de `design.md §4`
  (incluidas las frases del informe: `reportCountLine`, `NOT_CHECKED`, `SEE_EVERYTHING`,
  `NOTHING_TO_LOOK_AT`, `moreLine`, para que el lote B las use), `GROUP_ORDER`, `groupsOf(lists, limit)`,
  `entryKey`, `markKey` y el contenido de cada tipo.
- `src/features/needs-attention/store.ts` — `useNeedsAttentionStore` (`design.md §5`).
- `src/features/needs-attention/components/NeedsAttentionItem.vue`,
  `components/NeedsAttentionGroups.vue` (props `lists`, `readOnly`, `limit`, `marking`,
  `markErrors`; evento `mark`), `views/NeedsAttentionView.vue`.
- `src/features/needs-attention/__tests__/{fixtures,service.spec,texts.spec,store.spec,NeedsAttentionView.spec}.ts`.
- `e2e/needs-attention.spec.ts`.

Modificados:
- `src/features/import/details.ts` — quita `checkLabel` y la re-exporta desde `@/shared/balance-checks`.
  `details.spec.ts` y `BalanceMismatchList.vue` no se han tocado y siguen pasando.
- `src/router/index.ts` — ruta `needs-attention` justo antes de `review`; comentario del array.
- `src/router/__tests__/router.spec.ts` — las nueve rutas pasan a diez (test renombrado a
  `declares the ten navigable routes with English paths`), test nuevo de la ruta.
- `src/shared/components/__tests__/AppSidebar.spec.ts` — `MANAGE_LABELS` y los `href` con
  `Needs attention` delante; el nombre del test de la feature 41 **no** cambia; test nuevo
  `shows no number next to Needs attention`.
- `e2e/own-accounts-table.spec.ts`, `e2e/transfer-pairs-review.spec.ts` — índices del menú +1.
- `specs/43-needs-attention/tasks.md` — `[x]` en T1-T8.

### Decisiones tomadas

- **Icono `CircleAlert`** como dice `design.md §7`. En la versión instalada de `@lucide/vue` es
  un alias exportado de `CircleExclamationPoint`; se importa por nombre, como los demás.
- **Cuándo se pinta `Loading…`:** siempre que hay una lectura en vuelo, aunque ya hubiera datos
  (R7 dice «mientras no llega la respuesta, `Loading…` y ningún grupo», también tras importar).
  Durante esa lectura no se enseña la frase del total.
- **Clave de cada elemento** (`data-key` en la pantalla): `kind:id` para los que tienen `id`; un
  grupo de traspasos usa los `id` de sus movimientos y un tramo, su dueño y su `from`. Las claves
  de `marking` / `markErrors` son `kind:id`, como dice el diseño.
- **Un segundo clic mientras el `PATCH` está en vuelo no manda nada** (el botón va `loading` y
  deshabilitado, y el store además ignora la clave si ya está en `marking`).
- **`parseNeedsAttentionLists(v, body, path)`** antepone `path` a cada campo que falla (`''` para
  ninguno), para que el lote B lo llame con su propio contexto (`needsAttention`).
- **`gaps` con los dos ids o con ninguno** se rechaza con el mensaje
  `gaps[i].accountId is not set when productId is null, and only then`.
- Los textos de §4.1 del informe están en `texts.ts` (T4 los pide ahí y cubre R1); el lote B
  solo tiene que pintarlos.

### Trazabilidad (solo SDD; lo que cubre este lote)

- R1 → `texts.spec.ts` «says what an import brought new and what is pending in total» (las tres
  frases, singular y plural). El bloque pintado es del lote B.
- R6 → `router.spec.ts` «mounts Needs attention on /needs-attention, first in the Manage group»;
  `AppSidebar.spec.ts` «lists Review, Transfers, My accounts and Rules under Manage, after a
  divider» y «shows no number next to Needs attention»; e2e «opens Needs attention from the menu,
  marks a balance mismatch as reviewed and it leaves the list».
- R7 → `store.spec.ts` «asks needs attention again each time the screen opens», «shows it is
  loading until the answer arrives», «asks again after an import only when it was already read»;
  `NeedsAttentionView.spec.ts` «shows Loading… and no group until the answer arrives», «asks only
  once on opening and never marks anything without a click». (La llamada desde `import` es del lote B.)
- R8 → `NeedsAttentionView.spec.ts` «shows the total and one group per type with something, in a
  fixed order», «shows no group for a type with nothing, and says the total in singular»;
  `texts.spec.ts` «orders the groups resolvable first and leaves out the empty ones»;
  `service.spec.ts` «maps every list of the needs attention contract example».
- R9 → `NeedsAttentionView.spec.ts` «paints what each movement is: when, where, what, why and how
  much», «paints what a group to match, a mismatch, an unread line and a stretch are»;
  `texts.spec.ts` «says what each movement is…», «says what a group to match, a mismatch, an
  unread line and a stretch are».
- R10 → `NeedsAttentionView.spec.ts` «links doubtful movements between your accounts and transfers
  to match to Transfers».
- R11 → `service.spec.ts` «sends only status reviewed to the balance mismatch and unread line
  routes»; `store.spec.ts` «marking a balance mismatch as reviewed sends reviewed and takes it off
  the list», «marking an unread line as reviewed sends reviewed and takes it off the list»;
  `NeedsAttentionView.spec.ts` «marks a mismatch and an unread line as reviewed and takes them off
  the screen», «takes the group off when its last element is marked»; e2e de R6.
- R12 → `store.spec.ts` «a failed mark keeps the item and says so»; `NeedsAttentionView.spec.ts`
  «says Couldn't mark it as reviewed. under the element and lets it be pressed again».
- R13 → `NeedsAttentionView.spec.ts` «says uncertain purchases, doubtful deposits and missing data
  cannot be resolved from the app yet, with no button».
- R14 → `NeedsAttentionView.spec.ts` «links a doubtful deposit movement to Movements in its month»;
  `texts.spec.ts` «opens Movements in the month of the doubtful deposit movement».
- R15 → `NeedsAttentionView.spec.ts` «says nothing needs your attention when the total is 0».
- R16 → `NeedsAttentionView.spec.ts` «says it could not load what needs your attention and offers
  Try again», «says it could not load when the answer does not match the contract»;
  `store.spec.ts` «Try again asks needs attention again», «reads an answer that does not match
  the contract as a failure»; `service.spec.ts` «rejects a needs attention response that does not
  match the contract».
- R2, R3, R4, R5: lote B.

Comprobación de que los tests de la pantalla miran lo que dicen: forcé `:read-only="true"` en
`NeedsAttentionGroups.vue`, lancé `NeedsAttentionView.spec.ts` y fallaron 7 de 15 (los de enlaces,
frase, botones y marcar); restauré el archivo y volvieron a pasar.

### Documentos actualizados

```
git grep -n -E "Review, Transfers, My accounts|checkLabel|nine (navigable )?routes|nueve rutas|grupo .?Manage|Manage.? group|cuatro (entradas|pantallas)" -- . ':!progress' ':!specs'
```

Corregido en este lote: los comentarios de `src/router/index.ts`, de `router.spec.ts`, de
`AppSidebar.spec.ts` («then the four entries» → cinco) y de los dos e2e.

Sin corregir, porque son del lote B (`T14`, archivos `docs/architecture.md`,
`docs/guia-de-uso.md`, `docs/stack.md`):
- `docs/architecture.md:56` y `:189` hablan del grupo `Manage` y de la carpeta de features sin
  `needs-attention/`, y no dicen que `checkLabel` vive en `src/shared/balance-checks.ts`.

No se corrigen (son historia aprobada): las líneas de la feature 41 en `feature_list.json`
(«las cuatro donde cambio o reviso cosas…») y el nombre del test de la feature 41, que su check
busca tal cual.

### Prueba real

Con el backend en marcha (`http://localhost:3000`), levanté `pnpm dev` y abrí
`/needs-attention` en Chromium con un script fuera del repositorio que **abortaba cualquier
petición que no fuera `GET`** (ninguna lo intentó: 0 abortadas). Resultado, solo recuentos:
- total pintado: `14 things to look at`; ningún fallo de lectura ni error de página;
- 2 grupos: `uncertainPurchases` con 9 (9 elementos pintados) y `gaps` con 5 (5 pintados);
- 14 frases `Can't be resolved from the app yet.` y 0 botones.

Antes, la respuesta real (`curl`) tenía las siete claves y `total` 14 = 0 + 9 + 0 + 0 + 0 + 0 + 5; los
tramos traen `accountId`, `productId`, `bank`, `name`, `from`, `to`, y los movimientos traen
`deposit`, `ownership` e `investmentPurchase`. Paré el `vite` que levanté (puerto 5173 libre después).

### Último ./init.sh

Puerto 5173 libre antes de lanzarlo (`netstat … | grep ":5173\b"` sin resultado; rango reservado
por Windows: solo 50000-50059). `./init.sh` → **exit 0**: tipos OK, `oxlint` OK, `prettier` OK,
`Test Files 142 passed (142)`, `Tests 2248 passed | 1 expected fail (2249)`, `pnpm type-check` OK,
`E2E smoke verde (chromium)`, «Entorno listo».

Antes, los tres e2e tocados por separado:
`pnpm exec playwright test e2e/needs-attention.spec.ts e2e/own-accounts-table.spec.ts e2e/transfer-pairs-review.spec.ts --project=chromium` → `11 passed`.

### Último ./init.sh --checks

`Checks: 20 de 33 en verde`. Todos los checks del lote A pasan (exit 0): 9, 10, 11, 12, 13,
16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30 (tipos, lint, formato, unitarios,
`build-only` y `./init.sh`) y 31.

Los 13 en rojo son todos del lote B y fallan porque sus tests aún no existen (exit 2: no existe
`src/features/import/__tests__/ImportNeedsAttention.spec.ts`; exit 1: el `grep` no encuentra el
nombre en `service.spec.ts`, `ImportDialog.spec.ts`, `store.spec.ts` de `import` ni en
`e2e/import-dialog.spec.ts`): checks 1, 2, 3, 4, 5, 6, 7, 8, 14, 15, 25, 32 y 33.

### Sugerencias fuera de scope (NO aplicadas)

- `e2e/transfer-pairs-review.spec.ts` (no tocado salvo los índices) tiene en un concepto un
  nombre y apellidos de persona (`'JUAN JOSE ROMERO RAMOS - INGRESO'`). No he comprobado si es
  real; si lo es, choca con la regla de no meter datos reales en git y habría que cambiarlo por
  uno inventado.

## Lote B — implementación

No se ha escrito nada en la base de datos ni en las carpetas de datos del humano. Contra el
backend real no se ha hecho ninguna petición en este lote: ninguna importación, ningún `PATCH`.

### Para el leader: un check de la feature 35 deja de pasar

El check 5 de la feature 35 (`doubtful-own-money`, `done`), «Me entero de que hay dudosos sin
tener que buscarlos. (el número junto a Transfers y la línea del informe de la importación)»,
busca con `grep -qF` dos tests que este lote quita porque lo piden T10 y T12 (R5, punto 4 de la
hoja aprobada): «counts the doubtful movements that were not there before the import» en
`src/features/import/__tests__/store.spec.ts` y «says how many new doubtful movements the import
brought» en `src/features/import/__tests__/ImportDialog.spec.ts`. Comprobado: los dos `grep -qF`
salen ahora con exit 1, así que `./init.sh --checks 35` ya no puede pasar. No he tocado
`feature_list.json` (los `checks` no son míos). Es el caso de la lección 3 de `docs/lessons.md`;
lo que haya que hacer con ese check lo decide el leader con el humano.

### Archivos modificados / creados

Nuevos:
- `src/features/import/components/ImportNeedsAttention.vue` — el bloque del informe (prop
  `block`, evento `go`).
- `src/features/import/__tests__/ImportNeedsAttention.spec.ts`.

Modificados:
- `src/features/import/types.ts` — `ReportNeedsAttention`; `ImportReport.needsAttention`.
- `src/features/import/service.ts` — `parseReportNeedsAttention(v, raw)` y su llamada en
  `parseImportReport`; fuera `readDoubtfulIds`, `DOUBTFUL_READ_SIZE` y el import de `getMovements`.
- `src/features/import/store.ts` — fuera `newDoubtfulCount` y las dos lecturas; en el `finally`
  de `start`, `useNeedsAttentionStore().refreshIfLoaded(client)`.
- `src/features/import/summary.ts` — fuera `newDoubtfulLine`.
- `src/features/import/components/ImportDialog.vue` — `<ImportNeedsAttention>` en lugar del
  `<p data-test="import-new-doubtful">`; `goToNeedsAttention`: `store.close()` y
  `router.push({ name: 'needs-attention' })`.
- `src/features/import/__tests__/fixtures.ts` — `reportNeedsAttention(lists, pendingTotal)`,
  `NEEDS_ATTENTION_NONE`, `_OLD_ONLY`, `_NEW`, `_EVERY_TYPE`, `_FAILED`; `FULL_REPORT` lleva
  `_NEW` y todos los informes hechos sobre `ZERO_TOTALS` llevan `_NONE`; `mockApi` gana la
  respuesta `needsAttention`. Los elementos salen de los fixtures del lote A (inventados).
- `src/features/import/__tests__/service.spec.ts`, `store.spec.ts`, `summary.spec.ts`,
  `ImportDialog.spec.ts` (ver «Trazabilidad»; los tests de la feature 35 que había que quitar,
  quitados).
- `e2e/import-dialog.spec.ts` — `needsAttention` en el informe de ejemplo y el test nuevo.
- `docs/architecture.md`, `docs/guia-de-uso.md`, `docs/stack.md`.
- `specs/43-needs-attention/tasks.md` — `[x]` en T9-T14.
- `progress/current.md` — el plan del lote.

### Decisiones tomadas

- **`parseReportNeedsAttention` nunca lanza un `ValidationError`.** Un bloque `null` o que no es
  un objeto también se lee como `notChecked`, igual que uno que falta (R3). Cualquier otro error
  sí se propaga.
- **El enlace `See everything that needs attention` es un `<a href="/needs-attention">`** con
  `@click.prevent` que emite `go`; el diálogo cierra y navega. Así el bloque no necesita router
  para pintarse y sigue siendo un enlace para el navegador y el lector de pantalla. La ruta se
  escribe en el componente (`NEEDS_ATTENTION_HREF`).
- **El tope de 10 por tipo usa `LIST_ITEMS_VISIBLE` de `details.ts`**, la misma constante de las
  listas del informe de la feature 14, en vez de otro 10.
- **El bloque va justo debajo de `ImportSummary`**, en el sitio de la línea de la feature 35.
- **En el e2e se mantiene la ruta de `ownership=doubtful`**: la sigue pidiendo el número junto a
  `Transfers` del menú (`pageSize=1`), que no cambia. Lo que se quita es responder las lecturas
  de antes y después de importar; el test nuevo comprueba que todas las lecturas de dudosos de
  la sesión son de `pageSize=1`. Los tests unitarios lo comprueban igual
  (`doubtfulQueries` = solo `ownership=doubtful&page=1&pageSize=1`, después del `POST`).
- `ImportDialog.spec.ts` monta ahora la barra con un router en memoria (dos rutas de relleno,
  `/` y `/needs-attention`) para poder comprobar la navegación. Comprobé que
  `ImportButton.spec.ts`, que monta el diálogo sin router, no saca ningún aviso de Vue
  (`pnpm exec vitest run src/features/import/__tests__/ImportButton.spec.ts`, sin líneas
  `stderr` ni `Vue warn`).

### Trazabilidad (lo que cubre este lote)

- R1 → `ImportNeedsAttention.spec.ts` «says how many new things to look at and how many are
  pending in total», «says nothing new to look at and how many are still pending from before»,
  «says there is nothing to look at when nothing is pending»; e2e «shows what is new to look at
  after an import and goes to Needs attention».
- R2 → `ImportNeedsAttention.spec.ts` «shows the new things grouped by type, read only, ten at
  most per type» (siete grupos en el orden de §4.2 con título y número; sin botones, enlaces ni
  `Can't be resolved…`; 12 → 10 y `and 2 more`; 10 → sin `and … more`); e2e de R1.
- R3 → `service.spec.ts` «reads a missing or broken needs attention block as not checked and
  keeps the report» (falta, `error`, `error` con `pendingTotal`, `pendingTotal: null`, sin una
  lista, `newCount` no entero, un descuadre sin `id`, no objeto, `null`; en todos, el resto del
  informe igual al leído con bloque); `ImportNeedsAttention.spec.ts` «says it could not check
  what needs attention, never that there is nothing»; `ImportDialog.spec.ts` «keeps the rest of
  the report when needs attention could not be checked» (texto del paso `finished` sin el bloque,
  idéntico con y sin bloque roto; también sin bloque).
- R4 → `ImportNeedsAttention.spec.ts` «offers the way to Needs attention unless nothing is
  pending»; `ImportDialog.spec.ts` «goes to Needs attention from the report and closes the
  import window»; e2e de R1.
- R5 → `ImportDialog.spec.ts` «no longer shows the separate new doubtful movements line»;
  `store.spec.ts` «reads no doubtful movements around an import».
- R7 (la parte de `import`) → `store.spec.ts` «asks needs attention again after an import when it
  was loaded» y «does not ask needs attention after an import when it was never read».

Comprobaciones de que los tests miran lo que dicen (cada cambio, deshecho después):
- con el `catch` de `parseReportNeedsAttention` relanzando todo, falla «reads a missing or broken
  needs attention block…» (1 de 24);
- sin la llamada a `refreshIfLoaded` en el store, falla «asks needs attention again after an
  import when it was loaded» (1 de 40);
- con `:read-only="false"` y `:limit="null"` en el bloque, fallan 3 de 6 de
  `ImportNeedsAttention.spec.ts`, entre ellos «shows the new things grouped by type, read only,
  ten at most per type».

### Documentos actualizados

```
git grep -n -E "newDoubtful|readDoubtfulIds|DOUBTFUL_READ|newDoubtfulLine|import-new-doubtful|nueve entradas|cuatro donde|diecisiete|new doubtful movement|antes y después de importar|ImportReport\b" -- . ':!progress' ':!specs' ':!feature_list.json'
git grep -n -i "antes y después\|justo antes\|ownership=doubtful\|dudosos.*import" -- docs README.md
```

Corregido:
- `docs/architecture.md`: el bloque de `import/` (componente nuevo, store, service, `summary.ts`
  y `details.ts` con `checkLabel` re-exportada); la carpeta `needs-attention/` nueva;
  `shared/balance-checks.ts`; un párrafo nuevo con el sentido `import` → `needs-attention` y lo
  que la #43 quitó de `import` de la #35.
- `docs/guia-de-uso.md`: el menú (diez entradas, cinco en `Manage`); la tabla del mapa (fila
  `Needs attention`, fila `Import`); sección nueva «4b. `Needs attention`»; en `Import`, el paso 7
  (el bloque en lugar de la línea de la feature 35), el paso 8 (el otro bloque también se titula
  `Needs attention`) y dos puntos de «Lo que no hace».
- `docs/stack.md`: los specs de `e2e/` con la red de seguridad pasan de diecisiete a diecinueve
  (comprobé que los 19 registran `**/api/**` con un `abort`); el test nuevo de
  `import-dialog.spec.ts` y `needs-attention.spec.ts`.

Lo que queda en esas búsquedas es historia que sigue siendo verdad («la #43 quitó…»), los tests
que comprueban que la línea ya no sale, y los `checks` de `feature_list.json` (ver arriba).

### Prueba real

No se ha podido. Lo que lee este lote es el bloque `needsAttention` de la respuesta de
`POST /api/import`, y esa respuesta solo existe lanzando una importación de verdad, que mueve
archivos en Drive y escribe en la base: está prohibido en este encargo. La forma se ha comprobado
contra el contrato (`../gastos-backend/docs/api-contract.md`, el ejemplo y la tabla del bloque); las
siete listas se leen con el mismo parser que el lote A sí probó contra el backend real
(`GET /api/needs-attention`). Queda para el humano en su próxima importación real (está en la hoja,
📌).

### Último ./init.sh

Puerto 5173 libre antes de lanzarlo (`netstat … | grep ":5173\b"` sin resultado; rango reservado
por Windows: solo 50000-50059).

Un primer `./init.sh` salió con exit 1 sin ningún test en rojo: `Test Files 123 passed (123)`,
`Tests 2059 passed`, y `Errors 20 errors`, todos
`[vitest-pool]: Failed to start forks worker … Timeout waiting for worker to respond`, en
archivos que no toca este lote (`money.spec.ts`, `categories.spec.ts`, `ReviewTotals.spec.ts`…).
La suite marcó `Duration 37014.02s` y la fecha del sistema pasó al día siguiente mientras
corría: el equipo estuvo suspendido. Lo relancé sin cambiar nada:

`./init.sh` → **exit 0**: tipos OK, `oxlint` OK, `prettier` OK, `Test Files 143 passed (143)`,
`Tests 2259 passed | 1 expected fail (2260)`, `pnpm type-check` OK, `E2E smoke verde (chromium)`,
«Entorno listo».

Antes, por separado: `pnpm exec playwright test e2e/import-dialog.spec.ts --project=chromium` →
`4 passed`.

### Último ./init.sh --checks

Puerto 5173 libre antes. `./init.sh --checks 43` → **exit 0**, `Checks: 33 de 33 en verde.` El check 30 lanza dentro `pnpm type-check`, `lint`, `format:check`, `test:unit`, `build-only` y otro `./init.sh` completo, y salió con exit 0.

### Sugerencias fuera de scope (NO aplicadas)

- **Dos títulos `Needs attention` en el mismo informe.** `FileIssueList.vue` (feature 13) ya
  titula `Needs attention` el bloque de los archivos que no entraron, y el bloque nuevo lleva el
  mismo título (lo fija `design.md §4.1`). Si un archivo falla, el informe enseña dos
  `Needs attention` seguidos que hablan de cosas distintas. Lo he dejado como dice el spec y lo
  he escrito así en la guía (paso 8); cambiar uno de los dos títulos lo tendría que decidir el
  humano.
- **Nivel de los títulos dentro del informe.** `NeedsAttentionGroups.vue` (lote A) pone cada
  grupo en un `h2`; dentro del informe cuelga de un `h3` (el título del bloque). Un prop para el
  nivel del título lo arreglaría; el archivo no es de este lote.

## Cierre (2026-12-05) — bloqueado

No se ha cerrado nada: `feature_list.json`, `docs/roadmap.md`, `../docs/ideas-de-mejora.md`
y `progress/history.md` siguen sin tocar.

- Puerto 5173 libre antes de empezar (`netstat -ano | grep LISTENING | grep -E ":5173\b"` → sin salida, exit 1).
- `./init.sh --checks 43` → **exit 1**, «Checks: 32 de 33 en verde. La feature no se puede cerrar.»
- El que falla es el check 30 (`./init.sh` y `pnpm build` en verde): dentro de `./init.sh`,
  la suite unitaria pasa (143 archivos, 2259 pasan y 1 fallo esperado) y en la de navegador
  falla 1 de 97: `[chromium] e2e/category-rules.spec.ts:793` («the result of applying looks
  the same on Rules and on Review…»), línea 821, `toEqual` con 5 anchos distintos entre
  `Rules` y `Review` (p. ej. `figures` y `headline` 314.5 esperado, 343.2 recibido; el
  texto de esa pasada decía `Rules applied at 07:42`). Log completo: `/tmp/harness_check_30.log`.
- Esa prueba no es de la F43 (es de la F33; cabo 41 del roadmap, cerrado el 2026-11-04).
  Lanzada después sola, `pnpm exec playwright test e2e/category-rules.spec.ts:793
  --project=chromium --repeat-each=10` → `10 passed`. No he comprobado la causa del fallo;
  no lo he relanzado como `./init.sh --checks 43` completo porque el encargo decía parar si
  no salía en verde.

## Cierre (2026-12-05) — segundo intento, hecho

- Puerto 5173 libre antes (`netstat … | grep -E ":5173\b"` → sin salida, exit 1).
- `./init.sh --checks 43` → **exit 0**, «Checks: 33 de 33 en verde.» El fallo del primer
  intento quedó apuntado por el leader como cabo 51 (`progress/explorations/e2e-793-f43.md`).
- `feature_list.json`: feature 43 → `"status": "done"` (solo esa línea; el JSON se lee bien).
- `docs/roadmap.md`: ninguna etapa recoge esta feature (la tabla de etapas tampoco lista las
  F35, F36, F41 ni F42), así que no se ha cambiado ninguna. El cabo de la idea 6 es el 28,
  ya tachado desde el 2026-10-16: se le añade una nota del 2026-12-05 diciendo que la revisión
  después de cada importación la hacen la feature 72 del backend y la F43.
- `../docs/ideas-de-mejora.md`, fila 6, columna de estado: «hecha (backend F72
  `GET /api/needs-attention`, 2026-12-02; frontend, su feature 43, 2026-12-05)».
- `progress/history.md`: una línea añadida, apuntando a `summaries/needs-attention.md`.
- `progress/current.md` sin tocar.
