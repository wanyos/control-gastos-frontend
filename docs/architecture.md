# Arquitectura — Qué significa "hacer un buen trabajo"

> **Este documento es TUYO (humano) y está confirmado.** Recoge las decisiones
> de arquitectura de `gastos-frontend`, derivadas de las convenciones del stack
> (Vue 3 + Pinia + Vue Router + Vite) y del propósito de la app (control de
> gastos/ingresos que consume la API del backend hermano). Revisado y aceptado
> el 2026-07-08; evoluciónalo cuando tomes una decisión nueva.

---

## Principios

1. **Organización por feature, no por tipo técnico.**
   El código de una funcionalidad (componentes, composables, store, servicio,
   tipos) vive junto en `src/features/<feature>/`, no repartido en carpetas
   globales `components/` + `stores/` + `services/`. Un revisor puede decir
   "esto pertenece a una feature y está todo junto / no lo está".

2. **La UI no habla con la API directamente.**
   Los componentes `.vue` no llaman a `fetch`. Van contra un *composable* o un
   *store*, y el acceso HTTP se aísla en una capa `services/` (o `api/`). Regla
   verificable: **no hay `fetch(` dentro de un `.vue`**.

3. **El store guarda estado, el service trae datos.**
   Pinia mantiene estado de UI/dominio y orquesta; los `services/` construyen
   requests, mapean la respuesta de la API a los tipos del frontend y no
   guardan estado. Un service es una función pura de "entrada → datos".

4. **Los tipos del frontend son propios.**
   El frontend define sus interfaces a partir del contrato
   (`gastos-backend/docs/api-contract.md`), no copia tipos del backend.
   La respuesta cruda de la API se mapea a la forma que usa la UI en la capa
   `services/`; no se pasea el JSON del backend por los componentes.

5. **Estado mínimo y explícito.**
   Sin estado global mutable fuera de los stores de Pinia designados. Nada de
   variables module-level mutables como caché improvisada.

6. **Componentes tontos por defecto.**
   Un componente recibe `props` y emite `events`; la lógica de negocio vive en
   composables/stores. Si un `.vue` acumula lógica, se extrae a un
   `useXxx()`.

## Estructura de carpetas

> Estructura *feature-based* establecida (feature #1 creó el esqueleto;
> la feature #2 pobló `shared/` y `services/` con los módulos transversales).
> `@` es alias de `src/`.

```
src/
  main.ts                 # bootstrap: createApp + Pinia + Router
  App.vue                 # raíz: envuelve AppShell
  router/
    index.ts              # todas las rutas; su meta.label/meta.icon alimenta la sidebar (feature #8),
                          # y meta.inManageGroup pone la entrada en el grupo `Manage` (feature #41)
  features/
    <feature>/            # p.ej. expenses, incomes, dashboard
      components/         # componentes de presentación de la feature
      composables/        # useXxx() con la lógica reutilizable
      views/              # componentes-página montados por el router
      store.ts            # store Pinia de la feature (setup store)
      service.ts          # acceso a la API + mapeo a tipos del frontend
      types.ts            # tipos/interfaces propios (derivados del contrato)
      __tests__/          # tests co-localizados (*.spec.ts)
    import/               # features #13-#14: botón Import de la barra, aviso de pendientes y modal;
                          # feature #42: botón y ventana de las últimas importaciones, junto a Import
      components/         # ImportButton, ImportDialog, ImportPhases, PendingList, ImportSummary, FileIssueList (#13);
                          # ImportDetails, ReportSection, FinalPassAlerts, BalanceMismatchList, UnreadLineList,
                          # AmbiguousTransferList, CategoryConflictList, ImportedFileList, FileHeadingLine (#14);
                          # LastImportsButton, LastImportsPanel, LastImportLine (#42);
                          # ImportNeedsAttention (el bloque `Needs attention` del informe: lo
                          # nuevo que mirar y cuántos quedan en total, con los grupos de
                          # `needs-attention` en solo lectura; #43)
      store.ts            # useImportStore: pendientes + máquina de estados del modal; tras
                          # importar llama a `refreshIfLoaded` de `needs-attention` (#43).
                          # La #43 quitó `newDoubtfulCount` y las dos lecturas de dudosos de
                          # dinero propio de antes y después de importar (#35): lo nuevo
                          # viene en el bloque `needsAttention` del informe
      lastImportsStore.ts # useLastImportsStore: `data`, `isLoading`, `error`, `load()`; se pide
                          # cada vez que se abre la ventana, nunca al cargar la app (#42)
      service.ts          # GET /api/ingestion/pending, POST /api/import (informe completo);
                          # GET /api/last-imports y su comprobación (`parseLastImports`)
                          # estuvieron aquí desde la #42; la #46 los bajó a shared/last-imports.ts;
                          # `parseReportNeedsAttention`: el bloque `needsAttention` del
                          # informe con el parser de listas de `needs-attention`; si falta,
                          # trae `error` o no cumple el contrato, `notChecked` y el resto
                          # del informe se lee igual (#43)
      outcome.ts, summary.ts, fileMessages.ts   # textos y titular, funciones puras (#13)
      details.ts          # agrupa y recorta el detalle del informe, funciones puras (#14);
                          # `checkLabel` vive en shared/balance-checks.ts desde la #43 y se
                          # re-exporta desde aquí
      lastImports.ts      # textos y grupos por banco de la ventana de las últimas importaciones,
                          # funciones puras (#42)
    review/               # feature #15: la cola de pendientes; feature #16: categorizar y confirmar
      components/         # MovementList, MovementRow, ReviewFilterBar, CategorySelect,
                          # ReviewTotals, ReviewPager, ReviewCountBadge (#15);
                          # ReviewActionBar, MovementCategorySelect, ActionNotice,
                          # BulkConfirmDialog (#16);
                          # UncategorizedCount (#30: la frase de la cabecera que dice cuántos
                          # pendientes siguen sin categoría)
      views/              # ReviewView (ruta /review)
      store.ts            # useReviewStore: filtros, página, datos, categorías y recuento (#15);
                          # selección, acciones y deshacer (#16);
                          # `hasOwnFigures`: si las cifras leídas son del filtro que se está
                          # mirando; si no, la cabecera no las enseña (cabo 65, 2026-12-17);
                          # `uncategorizedCount` y `refreshUncategorizedCount`: cuántos
                          # pendientes no tienen categoría, con una petición propia de
                          # `pageSize=1` al abrir la pantalla y tras cada acción (#30);
                          # `knownDeposits`: el `deposit` de la última lectura de cada
                          # movimiento, que se vuelve a poner en la línea tras un PATCH (#31);
                          # observa `changedRun` de `categorize-similar` y vuelve a pedir la
                          # página y los dos recuentos sin quitar el `Undo` (#45)
      service.ts          # GET /api/movements, GET /api/categories (#15);
                          # PATCH /api/movements (#16). El PATCH de UN movimiento bajó a
                          # shared/movements.ts en la #21 y se re-exporta desde aquí
      filters.ts          # filtros ↔ querystring de la API y de la URL, guardas de `q` (puras)
      actions.ts          # elegibilidad, plan de deshacer y textos de acción, puras (#16)
    category-rules/       # feature #17: reglas de categorización («lo que contenga X va a Y»)
      components/         # RuleDialog (crear y editar), RuleList, RuleRow, DeleteRuleDialog,
                          # RuleCreatedNotice, ApplyRulesDialog, ApplyResult, RuleConflictList,
                          # RuleMatchPreview (a cuántos afecta el texto, feature #18);
                          # LastApplyReport (qué hizo la última aplicación de las reglas; lo
                          # pintan `Rules` y `Review`) y CategorizedMovementList (sus filas,
                          # una por movimiento categorizado) (#30); SuggestedRuleList y
                          # SuggestedRuleRow (las reglas propuestas de `Rules`, una fila por
                          # propuesta con su desplegable de categoría y `Create rule`) (#33);
                          # RulesExplanation (qué es una categoría y qué es una regla,
                          # plegado bajo la frase de arriba de `Rules`; sin peticiones) (#48).
                          # La #34 puso aquí OtherMovementsQuestion (la pregunta que ofrecía
                          # crear una regla tras cambiar a mano una categoría); la #45 la
                          # sustituyó por la de `categorize-similar/` y la borró
      views/              # RulesView (ruta /rules); desde la #33 pinta también las reglas
                          # propuestas, encima de las reglas propias
      store.ts            # useCategoryRulesStore: lista, diálogos y la pasada bajo demanda;
                          # `lastApply` (la respuesta de la última aplicación y su hora, solo
                          # en memoria) y `dismissLastApply` (#30); desde la #33, las
                          # propuestas (`loadSuggestions`, `createFromSuggestion`), y
                          # `lastCreated` y `lastApply` guardan también lo que movió crear o
                          # cambiar una regla. Las acciones de la pregunta de la #34
                          # (`question`, `offerRule`, `checkQuestionText`, `acceptQuestion`,
                          # `dismissQuestion`) las quitó la #45
      service.ts          # GET/POST /api/category-rules, PATCH y DELETE /:id, POST /apply;
                          # `parseApplyResult` valida también `categorizedMovements` y que
                          # tenga tantos elementos como `categorized` (#30); desde la #33,
                          # `getSuggestions` (GET /api/category-rules/suggestions) y
                          # `parseSavedRule`, que exige `categorization` en la respuesta del
                          # POST y del PATCH (la lee `parseCategorization`, la misma de /apply).
                          # `getRulePreview` y `parseRulePreview` (GET
                          # /api/category-rules/preview, de la #34) los quitó la #45: la ruta
                          # sigue en el contrato, pero el frontend ya no la pide
      rules.ts            # normalización del backend, texto propuesto, umbrales y textos de la
                          # previsualización y de los errores (puras; #17 y #18);
                          # `lastApplyHeadline`, `lastApplyFigures` y `signedAmount` (#30);
                          # textos de las propuestas y de la regla guardada (#33); `TOO_SHORT`,
                          # el aviso bajo el campo de un texto demasiado corto (#34). La #45
                          # quitó `suggestionTextOf` y los textos de la pregunta de la #34
      types.ts            # CategoryRule, NewRule, ApplyResult…; desde la #30, AppliedRule,
                          # CategorizedMovement, `ApplyResult.categorizedMovements` y LastApply;
                          # desde la #33, SuggestedRule, SavedRule y `LastApply.cause`. Los
                          # tipos de la pregunta de la #34 los quitó la #45
    categorize-similar/   # feature #45: tras poner la categoría a UN movimiento en `Review` o
                          # en `Movements`, la pregunta de qué otros movimientos contienen el
                          # mismo texto, con su lista y casillas; con el sí, cambia solo los
                          # marcados. Nunca crea una regla. Sustituye a la pregunta de la #34.
                          # La usan `review` y `statement`; solo importa de `shared/`
      components/         # SimilarQuestion (la pregunta, la lista en un recuadro con su propia
                          # barra, los botones y las líneas de lo cambiado, de lo cambiado a
                          # medias y del fallo al consultar; solo recibe estado y emite)
      store.ts            # useCategorizeSimilarStore: `question`, `isSending`, `changedRun`
                          # (sube tras un sí con al menos una petición aceptada; `review` y
                          # `statement` lo observan para volver a pedir su lista), `ask`,
                          # `toggle`, `accept` (de 200 en 200, se para en el primer fallo) y
                          # `dismiss`
      service.ts          # GET /api/movements/:id/similar (`getSimilar`, `parseSimilar`); el
                          # cambio de los marcados usa `updateMovements` de shared/movements.ts
                          # con solo `ids` y `categoryId`
      texts.ts            # todo lo puro: los textos, qué sale marcado de entrada, qué se queda
                          # fuera de la lista y el reparto en peticiones de 200
      types.ts            # SimilarMovement, SimilarAnswer, TouchedMovement, SimilarQuestionState
    statement/            # feature #19: el extracto, mi histórico mes a mes; desde la #21
                          # también corrige la categoría de una línea (su única escritura)
      components/         # MonthNav, MonthTotals, StatementList, StatementRow,
                          # StatementFilterBar, StatementCategorySelect (#20);
                          # RowCategoryEditor, StatementActionNotice (#21);
                          # NoiseSwitch (#23: el interruptor del ruido y el `Hiding N`)
      views/              # StatementView (ruta /movements)
      store.ts            # useStatementStore: mes, página del mes, carga, error, Load more,
                          # filtros (#20), editor abierto, escritura y deshacer (#21);
                          # `totalWithoutHiding`: cuántos movimientos tiene el mes sin
                          # esconder nada, tomado de la lectura que ya hacía `hiddenCount` (#29);
                          # `visibleMovements`, `hiddenInBrowser` y `visibleTotal`: con la
                          # casilla puesta, quita de lo cargado las aperturas y cancelaciones
                          # de depósito y las cuenta; `hiddenCount` pasa a computed (#31);
                          # desde la #35 quita y cuenta también lo de entre tus cuentas
                          # (`isBetweenOwnAccounts` de shared/ownership.ts), y tras un PATCH
                          # vuelve a poner en la línea el `ownership` de la última lectura;
                          # desde el 2026-12-17 hace lo mismo con las compras de inversión
                          # (`isInvestmentPurchase` de shared/purchases.ts), y `lastRead`
                          # guarda cada movimiento leído, para deshacer y contar también lo
                          # que ya no está en la lista;
                          # observa `changedRun` de `categorize-similar` y vuelve a pedir el
                          # mes sin quitarlo de la pantalla (#45);
                          # desde la #47 la lista puede ser la búsqueda en todos los meses
                          # (`filters.allMonths`); `month` se conserva para volver a él
      months.ts           # todo lo puro del mes: rango, salto, URL, agrupación por día y textos
      filters.ts          # los cuatro filtros ↔ querystring de la API y de la URL (#20);
                          # el interruptor `hideNoise` (`hide=true` en la URL,
                          # `hideNotCounted=true` en la API desde el 2026-11-06; antes
                          # `excluded=none` y `transfer=none`), `hiddenCountQuery`,
                          # `hiddenCountLine` y `nothingLeftLine` (#23); `nothingShownLine`,
                          # la frase de la lista vacía mientras no se sabe por qué (#29);
                          # `allMonths` (`all=true` en la URL) y `searchesAllMonths`: sin un
                          # `q` válido no vale, y con él `monthQuery` no manda `from` ni `to` (#47)
      actions.ts          # filtro de categoría, textos del aviso y de los errores, puras (#21)
      service.ts          # setMovementCategory: PATCH /api/movements/:id con solo `categoryId` (#21);
                          # setMovementsExcluded: PATCH /api/movements con solo ids y
                          # excludedFromTotals (#22); getAmbiguousCount: GET
                          # /api/transfers/ambiguous, solo lectura, una vez por sesión (#23)
      types.ts            # re-export de los tipos de shared/movements + DayGroup
    transfers/            # feature #24: revisar las parejas de traspaso; la ÚNICA pantalla
                          # que escribe `transferId`
      components/         # TransferPairList, TransferPairRow, AmbiguousGroupList,
                          # AmbiguousGroupCard, UnlinkConfirmDialog, TransfersActionNotice;
                          # DoubtfulOwnershipList y DoubtfulOwnershipRow (la sección de los
                          # movimientos dudosos de dinero propio, una tarjeta por movimiento
                          # con `It's mine` y `Not mine`) y DoubtfulOwnershipCountBadge (el
                          # número de esos dudosos junto a `Transfers` en el menú, que monta
                          # AppSidebar) (#35)
      views/              # TransfersView (ruta /transfers, justo debajo de Review, en el grupo `Manage`); desde la
                          # #35 la sección de dudosos de dinero propio va arriba del todo
      store.ts            # useTransfersStore: las listas (cada una con su estado),
                          # la elección de cada grupo, el diálogo, el aviso y el deshacer;
                          # desde la #35 una tercera lista (los dudosos de dinero propio),
                          # `doubtfulCount` y `refreshDoubtfulCount` (el número del menú),
                          # `answerOwnership` y su deshacer
      service.ts          # GET /api/transfers, GET /api/transfers/ambiguous,
                          # POST /api/transfers (solo `movementIds`), DELETE /:transferId;
                          # desde la #35, `getDoubtfulOwnership` y `countDoubtfulOwnership`
                          # (GET /api/movements?ownership=doubtful, con pageSize 200 y 1) y
                          # `setOwnershipDecision` (PATCH /api/movements/:id con solo
                          # `ownershipDecision`)
      pairs.ts            # lo puro: la señal Bizum, la validación previa a enlazar y
                          # todos los textos, incluidos los de error (también los de los
                          # dudosos de dinero propio desde la #35)
      types.ts            # TransferPair, AmbiguousGroup, LinkChoice, Notice, Undo;
                          # OwnershipDecision y Gesture (#35)
    overview/             # feature #25: el mes de un vistazo (ruta /overview); SOLO LECTURA.
                          # Feature #26: debajo del mes, 24 meses, uno por fila
      components/         # MonthSentence, MonthFiguresGrid, UsualLine, UncategorizedLine (#25);
                          # PreviousMonths (el bloque `Month by month`) y PreviousMonthRow
                          # (una fila de su tabla) (#26)
      views/              # OverviewView (la URL es la única que escribe el mes; monta
                          # PreviousMonths como último hijo)
      store.ts            # useOverviewStore: el mes, lo leído en esta visita (por mes), la
                          # fecha del último dato y un estado de carga por grupo de lecturas;
                          # desde la #26, además, las filas de los 24 meses y la suma del
                          # periodo, cada una con su estado, y las lecturas que aún no han
                          # respondido (para no pedir dos veces el mismo mes)
      service.ts          # cuatro lecturas, las cuatro `GET /api/movements`: con `pageSize=1`,
                          # las cifras del mes, la fecha del último dato y, desde la #26, las
                          # sumas de un rango de varios meses; y el gasto sin categoría, con
                          # todas sus páginas desde el 2026-12-17 (cabo 60): cuenta solo los
                          # movimientos que suman, con `staysOutUnmarked` de `statement`
      reading.ts          # lo puro de la #25: los doce meses anteriores, si el mes está
                          # incompleto, la mediana, la tasa, el veredicto y TODOS sus textos
      previousMonths.ts   # lo puro de la #26: qué 24 meses se enseñan, el rango que suma el
                          # backend, la escala de las barras, las filas y TODOS sus textos
      types.ts            # MonthFigures, Uncategorized, MonthState, Verdict, Comparison,
                          # LoadState (#25); PeriodTotals, NetSign, MonthRow (#26)
    expenses-by-category/ # feature #37: lo gastado por categoría en un mes o un año, fijo y
                          # variable, frente al periodo anterior (ruta /expenses-by-category,
                          # justo debajo de Overview en el menú, con el icono ChartBar);
                          # SOLO LECTURA. Sustituye a `monthly-cost/` (#32), borrada en la #37
      components/         # PeriodPicker (`Month`/`Year`, `Compare with`, y `MonthNav` de
                          # statement o las flechas del año), CategoryGroup (un bloque,
                          # `Fixed` o `Variable`, con su suma y sus líneas), CategoryLine (una
                          # línea: nombre, `New`/`Gone`, barra, cifras y `Show movements`),
                          # LineMovements (los movimientos de una línea abierta)
      views/              # ExpensesByCategoryView (la URL es la única que escribe el periodo:
                          # el selector reescribe la query y un `watch` la convierte en lectura)
      store.ts            # useExpensesByCategoryStore: `data`, `loadState`, `error`, `load()`,
                          # que nunca lanza y descarta la respuesta de una carga que ya no es
                          # la última, y `retry()` (`Try again`, el mismo periodo)
      service.ts          # GET /api/expenses-by-category (sin método ni cuerpo):
                          # `EXPENSES_BY_CATEGORY_PATH`, `expensesQueryString`,
                          # `parseExpensesByCategory` (valida, mapea y comprueba las sumas) y
                          # `getExpensesByCategory`
      reading.ts          # todo lo puro: el periodo en la dirección, el cambio de mes a año,
                          # el nombre de un periodo, la frase, la línea de lo que no tiene
                          # categoría, la diferencia con signo, la parte de cada barra, el
                          # mensaje de error y TODOS los textos
      types.ts            # PeriodQuery, DateRange, ExpenseLine, ExpenseGroup,
                          # ExpensesByCategory, LoadState
    own-accounts/         # feature #36: la tabla de tus cuentas propias y las formas de tu
                          # nombre (ruta /own-accounts, entrada `My accounts` justo debajo de
                          # Transfers en el menú); da de alta y cambia filas, nunca borra
      components/         # OwnAccountTable (una fila por cuenta, con `Edit`; sin botón de
                          # borrar), OwnAccountDialog (la ventana para dar de alta y para
                          # cambiar una fila), TextListField (una lista de campos de texto
                          # con `Remove` y un botón de añadir; la usan las dos ventanas),
                          # HolderNames (el bloque de las formas del nombre, encima de la
                          # tabla) y HolderNamesDialog (la ventana de las formas del nombre)
      views/              # OwnAccountsView (pide la tabla y las formas del nombre al montarse)
      store.ts            # useOwnAccountsStore: la tabla y las formas del nombre, cada una con
                          # su estado; qué ventana está abierta; `saveAccount` y `saveNames`,
                          # que tras guardar vuelven a pedir lo que cambió
      service.ts          # GET y POST /api/own-accounts, PATCH /api/own-accounts/:id,
                          # GET y PUT /api/own-accounts/holder-names; ningún DELETE
      texts.ts            # todo lo puro: cómo compara un texto el backend (`normalizeOwnText`),
                          # las comprobaciones de la ventana, el cuerpo del POST, lo que cambió
                          # de una fila para el PATCH, y todos los textos, incluidos los de error
      types.ts            # OwnAccountType, OwnAccount, OwnAccountDraft, NewOwnAccount,
                          # OwnAccountChanges, LoadState
    investments/          # features #39 y #40: la pantalla Investments (ruta /investments);
                          # SOLO LECTURA. Lo que gana o pierde cada inversión, viva o
                          # cerrada, y el total de las vivas (#40; la tarjeta `Deposits` de
                          # la #38, que la #39 trajo aquí, la quitó la #40)
      components/         # GainsSummary (la cifra grande), GainRow (una fila, viva o cerrada)
                          # y GainBar (la barra a dos lados); todos solo props
      views/              # InvestmentsView (pide lo ganado al montarse; cargando, error con
                          # `Try again`, vacío, la cifra grande y las tarjetas de vivas y cerradas)
      store.ts            # useInvestmentsStore: `gains`, `gainsLoading`, `gainsError`;
                          # `loadGains` y `refreshGainsIfLoaded` (la usa `import`)
      service.ts          # GET /api/investments/gains y su comprobación (`parseInvestmentGains`)
      gains.ts            # todo lo puro: orden de las vivas, barra, color, textos de cada fila,
                          # motivos de una cifra que falta, la línea de los que no suman
      types.ts            # InvestmentType, GainsReason, GainsProduct, ClosedGainsProduct,
                          # GainsTotal, InvestmentGains
    needs-attention/      # feature #43: la pantalla Needs attention (ruta /needs-attention, la
                          # primera del grupo `Manage`, sin número en el menú): todo lo
                          # pendiente de mirar en los siete tipos de GET /api/needs-attention;
                          # desde la #44, también lo dado por mirado (bloque `checked`)
      components/         # NeedsAttentionGroups (los grupos de un tipo con algo, en orden fijo,
                          # con su número; props `readOnly` y `limit` para el informe de la
                          # importación) y NeedsAttentionItem (un elemento según su tipo, con
                          # su acción si no es `readOnly`; con `mark`, pintado como ya mirado
                          # con su nota, su día y `Remove mark`, #44); LookedAtNoteForm (el
                          # campo `Note (optional)` con `Save` y `Cancel`, #44) y
                          # LookedAtSection (el apartado `Already looked at`, #44)
      views/              # NeedsAttentionView (pide al montarse; cargando, fallo con
                          # `Try again`, vacío, total y grupos; el aviso de lista cambiada y,
                          # debajo, el apartado de lo ya mirado si hay algo, #44)
      store.ts            # useNeedsAttentionStore: `data`, `isLoading`, `error`, `marking`,
                          # `markErrors`; `load`, `refreshIfLoaded` (la usa `import`) y
                          # `markReviewed`; desde la #44, `looking`, `lookErrors`,
                          # `removing`, `removeErrors`, `listChanged`, `markLookedAt` y
                          # `removeMark`, que tras escribir vuelven a pedir la lista sin
                          # pasar por `Loading…`
      service.ts          # GET /api/needs-attention y su comprobación (`total` tiene que ser
                          # la suma de las siete listas; desde la #44, `checked` obligatorio
                          # y su `total` la suma de sus tres listas); `parseNeedsAttentionLists`
                          # (la usa también `import`); los dos PATCH de
                          # /api/import/warnings/{balance-mismatches,unparsed-rows}/:id con
                          # solo `{ status: 'reviewed' }`; el POST y el DELETE de
                          # /api/needs-attention/checks que ponen y quitan la marca de dado
                          # por mirado (`markLookedAt`, `removeLookedAt`, cuerpo exacto en
                          # `lookedAtBody`, #44)
      texts.ts            # todo lo puro: frases de recuento (también las del informe), orden
                          # y título de los grupos, contenido de cada elemento; los textos de
                          # dar por mirado, `lookedAtDay` (el día de la marca en el calendario
                          # del navegador) y `lookedAtGroupsOf` (#44)
      types.ts            # NeedsAttentionLists, NeedsAttention y un tipo por lista;
                          # LookedAtKind, LookedAtMark, LookedAtLists, LookedAtEntry y
                          # PendingLookable (#44)
  shared/                 # componentes/composables/utils reutilizables entre features
    components/           # AppShell, AppSidebar, AppTopBar (feature #8; PlaceholderView, también
                          # de la #8, se quitó en la #39 al no quedar ninguna ruta que la usara);
                          # BaseCard, BaseBadge, StatCard, ShareBar (feature #9);
                          # BaseButton, BaseSpinner, BaseDialog (feature #13);
                          # BaseInput, BaseSelect, BaseCheckbox (feature #15;
                          # BaseSelect.labelHidden y BaseCheckbox indeterminate/disabled/ariaLabel, #16;
                          # BaseInput.type admite 'month', #19);
                          # StickyBelowTopBar (feature #27): un `div` con `position: sticky`
                          # que deja lo que envuelve justo debajo de la barra superior
                          # cuando la página está bajada
    config.ts             # AppConfig tipada + loadConfig() + singleton appConfig (feature #2)
    errors.ts             # AppError y subtipos (ApiError.apiCode desde la #13), toAppError, formatError…
    validation.ts         # createValidators(context): guardas de respuestas de la API (feature #13)
    banks.ts              # bankLabel(slug): nombre legible de banco, lista abierta (feature #13)
    balance-checks.ts     # checkLabel(check): nombre y explicación de cada comprobación de
                          # saldo (#14); bajó de import/details.ts en la #43 porque la usan
                          # `import` y `needs-attention`
    money.ts              # importes exactos y formato es-ES / en-GB (feature #9);
                          # `formatMoneyWhole`, euros enteros para una frase (feature #25);
                          # `formatClock`, la hora local `HH:MM` de una fecha (feature #30)
    categories.ts         # árbol de categorías: tipos, parseo y GET /api/categories (feature #17)
    movements.ts          # movimientos: tipos (con `MovementScope` y los parámetros
                          # `transfer` / `excluded` de la #23), parseo, GET /api/movements y la espera tras la
                          # última tecla (#18); y la escritura de uno solo —changesBody,
                          # patch, parseUpdatedMovement, updateMovement, MovementChanges y
                          # needsReload— desde la #21, y el PATCH en bloque desde la #22;
                          # desde la #31 lee `deposit` (obligatorio en GET /api/movements,
                          # ausente en las respuestas de los PATCH); desde la #34 lee
                          # `categorySource` (`manual`, `rule`, `closing` o `null`; ausente
                          # se lee como `null`) y `closingSourceLine` da el texto
                          # `Set when the import was closed` solo cuando es `closing`;
                          # desde la #35 lee `ownership` (obligatorio en GET /api/movements,
                          # ausente en las respuestas de los PATCH) y el parámetro
                          # `ownership=doubtful`; desde el 2026-12-17 lee
                          # `investmentPurchase`, con la misma regla que `ownership`
                          # (los tres viajan también en las listas de needs-attention)
    deposits.ts           # lo puro de los movimientos de depósito (#31): qué esconde la
                          # casilla, si cuentan 0, sus textos y `withKnownDeposit`. Vive en
                          # shared/ porque lo usan `statement` y `review`, que no se importan
    purchases.ts          # lo puro de las compras de inversión de MyInvestor (cabo 55): si un
                          # movimiento lo es (uno de depósito, no), su texto y
                          # `withKnownPurchase`. Lo usan `statement`, `transfers` y ownership.ts
    ownership.ts          # lo puro del dinero entre tus cuentas (#35): qué es de entre tus
                          # cuentas y qué es dudoso (un movimiento de depósito o una compra de
                          # inversión no es ninguna de las dos), el texto junto a la cuenta en `Movements` y
                          # `withKnownOwnership`. Lo usa `statement`; vive en shared/ como
                          # deposits.ts
    last-imports.ts       # GET /api/last-imports: tipos, `parseLastImports`, `getLastImports` y
                          # `LAST_IMPORTS_PATH`. Bajó de import/service.ts y import/types.ts en
                          # la #46 porque lo leen la ventana `Last imports` (`import`) y
                          # `Net Worth`, para la fecha de cada cuenta (`net-worth`)
    transfers.ts          # las dos rutas de la API de traspasos (feature #24): las leen
                          # el extracto (recuento de dudosos, #23) y la pantalla Transfers
  services/
    http.ts               # cliente HTTP base: createHttp(config) + http (feature #2)
```

> El scaffold de ejemplo (`src/stores/counter.ts`) se retiró en el bootstrap.
> Un `src/stores/` global se reintroduciría solo para estado verdaderamente
> transversal (p. ej. sesión); lo demás va por feature.

> **La frase de la última acción se ve con la página bajada (feature #27).** En `Review`,
> `Movements` y `Transfers`, la línea que dice qué hizo la última acción, con su botón
> `Undo`, o por qué falló, va envuelta en `shared/components/StickyBelowTopBar.vue`. En
> `Review` envuelve también la línea de la regla recién creada (`RuleCreatedNotice`), que
> sigue sin salir a la vez que la otra. Desde la feature #33 esa línea ya no lleva el botón
> `Apply rules now`: dice cuántos movimientos movió crear la regla, y `Rules` la pinta
> también, dentro del mismo `StickyBelowTopBar`. Desde la feature #34 `Movements` también
> la pinta, en su `StickyBelowTopBar` y en lugar de `StatementActionNotice` mientras está,
> como `Review`. Desde la feature #45, en `Review` y en `Movements` la pregunta de qué otros
> movimientos contienen el mismo texto (`SimilarQuestion`, de `categorize-similar`) va en
> ese mismo `StickyBelowTopBar`, debajo de la línea de la última acción y de su `Undo`,
> donde estaba la pregunta de la #34 (`OtherMovementsQuestion`, borrada). Ese componente es un
> `div` con `position: sticky`, `top` igual al alto de la barra superior
> (`--topbar-h`), el fondo de la página (`bg-surface-app`, opaco) y el nivel
> `--z-sticky`: el mismo de la barra superior, por encima de las etiquetas de día del
> extracto y por debajo de los diálogos (`--z-modal`). Con la página arriba del todo está
> en el flujo, entre los mismos dos bloques que antes; con la página bajada se queda con
> su borde superior en el borde inferior de la barra superior. No tiene estado ni sabe qué
> envuelve: cada pantalla lo pinta con un `v-if` solo mientras hay algo que decir, porque
> con fondo opaco no puede existir vacío. En la feature #27, los cuatro componentes que
> envolvía (`ActionNotice`, `StatementActionNotice`, `TransfersActionNotice` y
> `RuleCreatedNotice`) siguieron siendo uno por pantalla, y **ningún** `store.ts`,
> `service.ts`, `actions.ts` ni `pairs.ts` cambió: qué hace cada acción y qué deshace
> el `Undo` es lo de antes.
> Recibe una prop opcional, `keepClearOf`: el selector CSS de la única fila sobre la que
> se acaba de actuar (`[data-movement-id="<id>"]`, atributo que llevan `MovementRow` y
> `StatementRow` desde esta feature). Al montarse, cada vez que esa prop cambia y cada vez
> que Vue vuelve a pintar lo que envuelve (`onUpdated`: una segunda acción sobre la misma
> fila cambia la frase pero no la prop), espera a que Vue actualice el DOM y a un
> `requestAnimationFrame`, y si la fila está en la página, empieza por encima del borde
> inferior del `div` y no queda entera por encima de él, sube la página esa diferencia,
> redondeada hacia arriba a píxeles enteros, con `window.scrollBy`. Se redondea porque
> las filas miden píxeles con decimales y Chromium deja la página en un píxel entero: sin
> redondear, la fila quedaba tapada menos de un píxel. Varias de esas causas en el mismo
> instante dan una sola medida. No escucha el evento `scroll`. Tiene una segunda prop
> opcional, `busy`: mientras vale `true` no mide, y mide cuando vuelve a `false`. Y solo
> mueve la página si la prop `keepClearOf` o el texto del `div` son distintos de los de
> la última medida: una acción que acaba sin cambiar nada del aviso (por ejemplo, una
> regla que no se pudo guardar, con el diálogo abierto) no mueve la página.
> `ReviewView` y `StatementView` le pasan `store.isActing || rules.isSaving`. Sin ella, al
> pulsar `Undo` el botón se desactiva, Vue vuelve a pintar el aviso todavía con su frase
> y su alto de antes, y la página subía 19 px contra ese aviso; luego el aviso encogía o
> desaparecía y la fila quedaba unos 13 px más abajo de lo necesario (cabo suelto 30 de
> `docs/roadmap.md`, arreglado el 2026-11-04). La prop `keepClearOf` es estado de la vista,
> no del store: `ReviewView` la escribe al confirmar una fila, al cambiarle la categoría y
> cuando se ha guardado la regla del diálogo abierto desde ella; `StatementView`, al
> cambiar la categoría de una línea y cuando se ha guardado la regla del diálogo abierto
> desde ella. Ni abrir el diálogo ni un guardado que falla la cambian: el aviso no ha
> cambiado y la página no se mueve. Las dos la ponen
> a `null` en las acciones sobre varias filas.
> `TransfersView` no la pasa: enlazar y desenlazar quitan de su lista lo que se tocó. El
> botón `Undo` de los tres avisos es la palabra sola en la
> variante `secondary` de `BaseButton`, sin icono.
>
> **El mes de un vistazo solo lee, y calcula una única cifra (feature #25).**
> `features/overview/` no manda ni un `POST`, `PATCH` o `DELETE`: sus cuatro lecturas son
> `GET /api/movements` (`service.ts` no acepta método ni cuerpo; eran tres hasta la
> feature #26, que añadió la del rango de varios meses). Las cifras del mes salen
> de **la misma petición que hace el extracto** (`from`, `to`, sin filtros), así que
> cuadran con `/movements` por construcción. **La mediana de los meses anteriores es la
> única cifra que calcula el cliente** (`medianAmount` en `reading.ts`, en céntimos
> `bigint`): no hay endpoint que la dé. Lo demás sale de dos cifras del backend (la tasa,
> el porcentaje sin categoría, la diferencia con la mediana); nunca se suman movimientos.
> «Incompleto» se decide sin reloj: el movimiento más reciente de toda la base es anterior
> al último día del mes. Lo leído vive en el store durante una visita (`figuresByMonth`) y
> se tira al entrar en la pantalla y al terminar una importación.
> Dependencias, las dos en un solo sentido: `overview` → `statement` (monta `MonthNav` y
> usa las funciones del mes de `months.ts` y, desde el 2026-12-17, `staysOutUnmarked` de
> `actions.ts`, sin tocar ni un archivo suyo; `statement` no
> conoce `overview`) e `import` → `overview` (una llamada a `refreshIfLoaded` tras cada
> importación, igual que `import` → `net-worth`). `shared/money.ts` gana
> `formatMoneyWhole` (euros enteros, solo para la frase).
>
> **Debajo del mes, 24 meses que no suman nada en el cliente (feature #26).** El bloque
> `Month by month` de `/overview` enseña siempre los 24 meses naturales que terminan en el
> mes de la fecha del último dato: no dependen del mes de `?month=` ni del reloj, así que
> pulsar un mes solo cambia cuál está marcado. Cada fila pinta el **mismo objeto** de
> `figuresByMonth` que pinta la parte del mes cuando ese mes está arriba; por eso las
> cifras coinciden por construcción, y cada mes se pide **una sola vez por visita** aunque
> lo pidan las dos partes a la vez (el store guarda las lecturas que todavía no han
> respondido y se las da a quien llegue después). **Lo ahorrado en el periodo lo suma el
> backend**, en una petición con `from` = día 1 del mes más antiguo y `to` = último día
> del último mes completo: es la cuarta lectura. **La mediana sigue siendo la única cifra
> que calcula el cliente**; la aritmética de este bloque (`previousMonths.ts`, en céntimos
> `bigint`) se queda en elegir la cifra más alta de los meses completos, dividir cada
> cifra entre ella para el ancho de su barra y cambiar el signo del neto en la frase. Un
> mes incompleto no lleva barras ni entra en la escala ni en la suma. Si falla un mes no
> se pinta ninguna fila; si falla la suma, las filas siguen y no se sustituye por una suma
> hecha aquí. Entrar a un mes completo pasa de 15 a 27 peticiones (11 meses que la parte
> del mes no pedía y 1 del periodo); después, ir a un mes cuyos doce anteriores están
> entre los 24 cuesta 1. `store.loadPreviousMonths` no forma parte de `show`: la vista la
> llama al montarse, después de pedir el mes de arriba, y `refreshIfLoaded` la repite tras
> una importación si el bloque se había leído. `reading.ts`, los cuatro componentes de la
> #25, `features/statement/` y `features/import/` no cambian.
>
> **El gasto por categoría solo lee, y solo comprueba sumas (feature #37).**
> `features/expenses-by-category/` hace una sola petición, `GET /api/expenses-by-category`,
> por periodo: al entrar, al cambiar de mes, de año o de comparación, y al pulsar
> `Try again`; `getExpensesByCategory` no acepta método ni cuerpo, así que no hay forma de
> escribir desde ella. Todas las cifras son del backend (el total, el de cada bloque y el
> de cada línea, lo comparado, la diferencia y la media mensual de un año), y se enseñan
> tal como llegan, en el orden en que llegan. La única aritmética del cliente es
> comprobar sumas y la parte de cada barra: `parseExpensesByCategory` rechaza con
> `ValidationError` una respuesta cuyo total no sea la suma de `fixed` y `variable`, o
> cuyo bloque no sea la suma de sus líneas (en céntimos), y la pantalla lo dice en vez de
> enseñarla; la barra de cada línea es la parte que su importe es del total del periodo
> (`sharePermille`). El periodo vive en la dirección (`?month=YYYY-MM&compare=…` o
> `?year=YYYY`). No pinta la cuenta de cada movimiento ni el nombre de la categoría madre
> (harían falta otras peticiones) ni recarga tras una importación. De otras features
> importa `MonthNav` y `features/statement/months.ts` (`currentMonth`,
> `formatMonthLabel`, el tipo `MonthKey`), y de `features/net-worth/types.ts` solo los
> tipos `DecimalString` y `DateOnly`, como las demás; de shared, entre otros, `ShareBar`,
> `BaseBadge` y `StatCard`. Ninguna feature importa de ella; el router la monta.
> Sustituye a `features/monthly-cost/` (#32), que se borró entera con su ruta en esta
> feature: su dirección se trata como cualquier dirección que no existe y lleva a
> `Net Worth`.
>
> **La tabla de tus cuentas propias escribe solo en su tabla (feature #36).**
> `features/own-accounts/` manda tres escrituras y ninguna más: `POST /api/own-accounts`
> (dar de alta una fila, con `name`, `bank`, `type` y solo los demás campos que estén
> rellenos), `PATCH /api/own-accounts/:id` (solo los campos que difieren de la fila; `texts`
> viaja entera si cambió cualquiera de sus textos) y `PUT /api/own-accounts/holder-names`
> (la lista entera de las formas del nombre). Nunca `DELETE`: el contrato no lo tiene, y
> una fila que ya no sirve se deja sin textos. Antes de mandar, la ventana no deja guardar
> lo que el backend rechazaría con 400. Tras guardar una fila **se vuelve a pedir la tabla
> entera** en vez de insertar la respuesta, para que salga en el orden del backend y con
> los textos como él los guardó; tras un fallo que pudo haber escrito (todo salvo el 400)
> también. **No avisa a ninguna otra pantalla**: cambiar la tabla o las formas del nombre
> cambia qué movimientos cuentan en `Movements`, `Review`, `Overview`,
> `Expenses by category` y `Transfers`, y todas ellas vuelven a pedir sus datos cada vez que se entra. No importa
> código de ninguna otra feature (de `features/net-worth/types.ts` toma solo `DateOnly`,
> como las demás) ni ninguna importa de ella; el router la monta.
>
> **La pantalla que escribe `transferId` (feature #24).** `features/transfers/` es el
> único sitio de la app que enlaza y desenlaza parejas de traspaso, y hasta la feature
> #35 **no escribía nada más**: `POST /api/transfers` con un cuerpo cuyo único campo es
> `movementIds` (`linkMovements` recibe dos números y escribe el literal) y
> `DELETE /api/transfers/:transferId`. Ningún `PATCH`: ni importes, ni categorías, ni
> `status`, ni `excludedFromTotals`. Tras cada escritura se vuelven a pedir las listas
> en vez de parchearlas, porque los grupos dudosos los calcula el backend en cada
> petición. **Desde la feature #35** escribe además una cosa: la respuesta del humano a
> un movimiento dudoso de dinero propio, con `PATCH /api/movements/:id` y un cuerpo cuyo
> único campo es `ownershipDecision` (`mine`, `not_mine` o `null` para deshacer), escrito
> literal en `setOwnershipDecision` y nunca en bloque. Las escrituras vuelven a pedir las
> tres listas (los grupos dudosos, las parejas y los dudosos de dinero propio). No importa de ninguna otra feature ni ninguna importa de ella: el aviso con
> `Undo` y el diálogo de confirmación están **copiados** del extracto, y lo único
> compartido son las dos rutas de `shared/transfers.ts`, que `statement/service.ts`
> re-exporta con el nombre que ya tenía. (Desde la feature #27 el aviso sigue copiado,
> pero lo que lo deja a la vista con la página bajada es común:
> `shared/components/StickyBelowTopBar.vue`.)
>
> **El interruptor del ruido no escribe (feature #23).** Es de **solo lectura**: cambia
> la pregunta que se le hace a `GET /api/movements` —hasta el 2026-11-06 `excluded=none` y
> `transfer=none` juntos; desde entonces `hideNotCounted=true` (feature 68 del backend),
> que esconde lo mismo salvo los movimientos de depósito que suman algo, para que un
> vencimiento marcado o emparejado no se vaya de la lista ni de las cifras (cabo 37 b
> de `docs/roadmap.md`)— y nada más. Esconder se hace en el servidor, nunca
> filtrando aquí la lista ya descargada, para que `pagination.total`, el `Load more` y
> las tres cifras sigan siendo del backend. Lo escondido se dice **en número** (la resta
> de dos `pagination.total`) y **nunca en importe**: con `excluded=only` o
> `transfer=only` el contrato devuelve los tres `totals` a `"0.00"` por construcción, así
> que el importe no existe en ninguna respuesta y calcularlo aquí sería justo la
> aritmética inventada que esta pantalla lleva cinco features evitando.
>
> **La excepción de los movimientos de depósito (feature #31).** El backend no tiene
> filtro por depósito, así que, con la casilla puesta, las aperturas y cancelaciones de
> depósito (las que suman 0 según `deposit`) se quitan **en el navegador** de lo ya
> cargado (`hiddenWhenHiding` de `shared/deposits.ts`). Se cuentan en número, nunca en
> importe: `hiddenInBrowser` se suma al `Hiding` y se resta de `pagination.total` para el
> número de movimientos, la lista vacía y `Showing x of y`. Las tres cifras siguen siendo
> las del backend tal cual. Límite: con más de 200 movimientos en un mes, lo de las
> páginas aún no cargadas no se resta hasta `Load more`.
>
> **Lo de entre tus cuentas (feature #35).** El backend tampoco tiene filtro para los
> movimientos entre tus cuentas (`ownership.status` `own` o `mine`), así que la casilla
> los quita también **en el navegador**, con la misma cuenta y el mismo límite que los
> depósitos: `isBetweenOwnAccounts` de `shared/ownership.ts` se suma a
> `hiddenWhenHiding` en el store. Un movimiento de depósito no entra (manda lo de la #31)
> y un dudoso tampoco, porque cuenta.
>
> **Las compras de inversión de MyInvestor (cabo 55, 2026-12-17).** Igual que lo anterior:
> `hideNotCounted` no las quita, así que las quita el navegador (`isInvestmentPurchase` de
> `shared/purchases.ts`). El orden es el del contrato: depósito, compra, `ownership`.
>
> **Lo que el extracto escribe, y nada más.** Nació de solo lectura (feature #19). Desde
> la #21 manda `PATCH /api/movements/:id` con **solo** `categoryId`, y desde la #22
> `PATCH /api/movements` con **solo** `ids` y `excludedFromTotals`. Ni `POST` ni
> `DELETE`. Cada cuerpo se construye en un único sitio —`setMovementCategory` y
> `setMovementsExcluded`, los dos en `statement/service.ts`—, así que el `status` no
> puede viajar ni por descuido: importa más aquí que en la cola, porque el extracto
> enseña también los confirmados. La escritura de un movimiento (`changesBody`, `patch`,
> `parseUpdatedMovement`, `updateMovement`, `MovementChanges` y `needsReload`) vive en
> `shared/movements.ts` desde la #21, junto a la de lectura, y el `PATCH` en bloque bajó
> ahí desde la #22: lo usan la cola y el extracto.
>
> **Tras una escritura que falla, el mes se vuelve a pedir sin quitar la lista (cabo
> suelto 47 del roadmap, 2026-11-06).** Cuando `needsReload` dice que la escritura pudo
> quedar hecha, `statement/store.ts` llama a `reloadAfterFailedWrite`: deja lo mismo que
> `show` del mes en pantalla (solo la página 1, sin el `Undo` ni la selección, y la frase
> del fallo después), pero la lista sigue pintada mientras viaja la petición y se cambia
> al llegar la respuesta. Mientras tanto `Load more` no pide nada: su página se habría
> sumado a una lista a punto de cambiarse, y se perdían las páginas ya traídas. Con `show`
> la lista se quitaba ese momento, la página se quedaba
> con el alto de la ventana, el navegador la llevaba arriba del todo y ahí seguía al
> volver la lista. Si la petición del mes también falla, sale el error del mes, como antes.
> `Review` no lo hacía: su recarga tras un fallo ya era la que no quita la lista.
>
> **Tras una escritura que sale bien se vuelven a pedir todas las páginas cargadas, no solo
> la primera (cabo suelto 61, feature #47).** Una línea que vuelve o se va mueve a las demás
> de página, y con la página 1 sola se perdía la del borde. `refreshQuietly` pide primero la
> 1, que dice cuántas quedan (el backend rechaza una página que no existe), y luego el
> resto; un `Load more` pulsado mientras tanto espera a que acabe. Y toda lectura que
> empieza da por perdida la respuesta de un `Load more` en vuelo y suelta su botón
> (`startRead`, cabo suelto 48).
>
> **Buscar en todos los meses (feature #47).** La casilla `Search all months` es
> `filters.allMonths`, un campo más de los filtros de la barra: por eso `Clear filters` la
> quita y todas las lecturas (la lista, el recuento de lo escondido, `Load more`, las de
> después de escribir, la de después de importar) la llevan sin saber de ella. Todo el que
> la mira pasa por `searchesAllMonths`, que pide además un texto válido: nunca sale una
> petición sin `from`, `to` ni `q`. Los componentes reciben `month: null` en vez del mes, y
> sus frases dicen `in all months`.
>
> **Y desde la feature #21 tiene una dependencia, en el mismo sentido que ya existía:**
> `statement/views/StatementView.vue` monta `RuleDialog` de `category-rules`, igual que
> lo hace `ReviewView`. Es `statement` → `category-rules`; `category-rules` sigue sin
> conocer a nadie, así que no aparece ningún ciclo. Desde la feature #33,
> `statement/store.ts` además **observa** `applyRun` del store de reglas, igual que
> `review/store.ts`, y vuelve a pedir el mes en pantalla cuando sube (crear o cambiar una
> regla mueve movimientos, y aplicar las reglas también); el sentido sigue siendo el mismo. De `review` **no importa nada** (ni
> `review` de él): lo que las dos pantallas comparten sale de `shared/`, y lo que es
> vocabulario de una pantalla (la fila, el selector de la fila, el aviso de deshacer)
> está **copiado** a propósito —`StatementRow`, `RowCategoryEditor`,
> `StatementActionNotice`— para no atar dos pantallas por cuatro `v-if`. El único que
> monta su vista sigue siendo el router, en `/movements`. Desde la feature #27 el aviso
> de deshacer sigue copiado; lo que lo deja a la vista con la página bajada no es
> vocabulario de ninguna pantalla y vive en `shared/components/StickyBelowTopBar.vue`.

> **La pregunta tras cambiar la categoría de un movimiento vive en `categorize-similar`
> (feature #45).** La usan `Review` y `Movements`, que no se importan entre sí, así que no
> es de ninguna de las dos; tampoco es de `category-rules`, porque no crea ninguna regla.
> El sentido es único: `review` → `categorize-similar` y `statement` → `categorize-similar`;
> `categorize-similar` solo importa de `shared/`. Las dos vistas montan `SimilarQuestion` y
> llaman a `ask` tras el `PATCH` aceptado de un solo movimiento, y a `dismiss` antes de
> cualquier otra escritura, al abrir `Create rule` y al salir de la pantalla. Los dos
> stores **observan** `changedRun`, igual que observan `applyRun` del store de reglas, pero
> sin quitar el `Undo`: tras el sí, el `Undo` sigue deshaciendo solo el movimiento tocado.
> Mientras se mandan los marcados (`isSending`), la lista, la barra de selección y el
> `Undo` de la pantalla están desactivados. Sustituye a la pregunta de la #34, que vivía
> en `category-rules` y ofrecía crear una regla: su componente, sus acciones, su lectura
> de `GET /api/category-rules/preview`, sus tipos y sus textos se borraron.

> **Dependencias nuevas de la feature #15.** `AppSidebar.vue` (shared) monta
> `ReviewCountBadge` de `features/review`, igual que `AppShell` monta `ImportButton`.
> Y `import/store.ts` refresca el recuento de pendientes tras cada importación
> (`import` → `review`, un solo sentido; `review` no conoce `import`). **La feature #35
> repite las dos con `transfers`:** `AppSidebar.vue` pinta un segundo número, el de los
> movimientos dudosos de dinero propio, montando `DoubtfulOwnershipCountBadge` de
> `features/transfers` junto a la entrada `Transfers` (con `TRANSFERS_ROUTE_NAME` local
> en `AppSidebar.vue`), y `import/store.ts`, que ya volvía a pedir las listas de
> `Transfers` tras importar, refresca también ese número (`import` → `transfers`, un solo
> sentido; `transfers` no conoce `import`).

> **La pantalla ya escribe (feature #16).** `features/review/` dejó de ser de solo
> lectura: `service.ts` manda `PATCH /api/movements/:id` y `PATCH /api/movements` con
> cuerpos construidos campo a campo (solo `ids`, `categoryId` y `status`). Es la
> primera pantalla que escribe en la base de datos; el hecho bancario —importe, fecha,
> descripción— sigue sin poder tocarse.

> Revisado el 2026-10-13 por la feature 30 `rules-applied-result`: la respuesta de
> `POST /api/category-rules/apply` trae la lista de lo que categorizó y lo que hizo la
> última aplicación se queda a la vista en `Rules` y en `Review` (última frase del párrafo).
>
> **La pantalla de reglas y su sentido de dependencia (feature #17).** `review` monta
> los componentes de `category-rules` (el diálogo de nueva regla, el aviso y el de
> aplicar) y su store **observa** `applyRun` del store de reglas para refrescar la cola
> tras cada pasada. El sentido es único, `review` → `category-rules`: la feature de
> reglas no importa nada de `review` ni de `import` (lo contrario cerraría un ciclo).
> Por eso las categorías, que necesitan las dos, viven ahora en `shared/categories.ts`;
> `review/types.ts` y `review/service.ts` las re-exportan. **La feature #18 repite la
> jugada con la lectura de movimientos**: la previsualización del diálogo de regla
> necesita `GET /api/movements`, que vivía en `review/service.ts`, así que la mitad de
> **solo lectura** (tipos, `buildMovementsQuery`, `parseMovementPage`, `getMovements` y
> `SEARCH_DEBOUNCE_MS`) se mueve a `shared/movements.ts` y `review/{types,service,filters}.ts`
> la re-exportan con el mismo nombre; los dos `PATCH` que escriben se quedan en
> `review/service.ts`, que entonces era la única pantalla que escribe movimientos (después
> los escriben también `Movements`, desde la #21, y `Transfers`, desde la #35). El frontend no
> escribe nada sobre ningún movimiento al crear una regla, pero **desde la feature #33**
> (feature 60 del backend) el `POST` y el `PATCH` de una regla hacen que el backend pase las
> reglas y la respuesta trae `categorization`, con la misma forma que la de aplicar: el
> store la guarda en `lastApply` (con `cause` `create` o `update` y la regla) y sube
> `applyRun`. La escritura en masa que se pide a mano es `POST /api/category-rules/apply`,
> y siempre pasa por una confirmación. **Desde la feature
> #30** la respuesta de esa petición trae la lista de los movimientos que categorizó
> (`categorizedMovements`, tantos como `categorized`; si no cuadra, la respuesta se trata
> como ilegible), el store de reglas la guarda **solo en memoria** como resultado de la
> última aplicación (`lastApply`, con la hora; se borra con `Dismiss`, al confirmar otra
> aplicación y al recargar la página) y `Rules` y `Review` la enseñan con el mismo
> componente, `category-rules/components/LastApplyReport.vue`, que no lee ningún store.
> Aplicar sigue costando una sola petición. `Review` lo monta fuera de
> `StickyBelowTopBar`, y el sentido de la dependencia sigue siendo `review` →
> `category-rules`.

> **Dependencias entre features y con `shared/` (features #13-#14).** `AppShell.vue`
> (shared) monta `ImportButton` de `features/import`, igual que el router monta
> `NetWorthView`. Entre features las dependencias van en un solo sentido,
> `import` → `net-worth`, y son dos: el store de `import` recarga el de
> `net-worth` tras importar (solo si ya estaba cargado, #13), y `details.ts` usa
> `holdingTypeLabel` de `net-worth/issues.ts` para nombrar el tipo de producto
> (#14). `net-worth` no conoce `import`. Si una tercera pieza hiciera falta en
> las dos, se mueve a `shared/`.
>
> Desde la feature #42 `AppShell.vue` monta también `LastImportsButton`, justo
> detrás de `ImportButton`, y `import/lastImports.ts` usa el mismo
> `holdingTypeLabel` para el tipo de cada producto: el sentido sigue siendo
> `import` → `net-worth`. La ventana tiene su propio store y no toca el de la
> importación.
>
> **Desde la feature #46 cada cuenta de `Net Worth` enseña la fecha de su último
> movimiento**, el `dataUntil` de su entrada en `GET /api/last-imports` (por `accountId`),
> y no la fecha de toda la aplicación (`lastDataDate`), que sigue solo en la frase de
> arriba. Como `net-worth` no puede importar de `import`, la consulta, sus tipos y su
> comprobación bajaron a `shared/last-imports.ts`, y las dos features la toman de ahí. El
> `load()` del store de `net-worth` pide `GET /api/net-worth` y `GET /api/last-imports` a
> la vez y guarda las fechas aparte (`lastImports`, `lastImportsError`): `isLoading` y
> `error` siguen siendo solo del patrimonio, que se pinta en cuanto llega. Mientras las
> fechas no han llegado, las cuentas no llevan línea de fecha; si la consulta falla, o no
> trae una cuenta, esa cuenta dice `Date not available`; con `dataUntil` a `null`,
> `No data yet` (`net-worth/accountDates.ts`). Solo escribe las fechas la última petición
> lanzada. La recarga que el store de `import` ya hacía tras importar las refresca
> también. La ventana `Last imports` sigue con su propio store
> (`import/lastImportsStore.ts`), que no comparte estado con el de `net-worth`.

> **Lo que gana cada inversión vive en `investments` (features #38, #39 y #40).** La #38
> puso lo ganado por cada depósito como segunda petición del store de `net-worth`; la #39
> lo trasladó tal cual a `features/investments/`, con su propio store, y `net-worth`
> volvió a una sola petición, `GET /api/net-worth` (la #46 le añadió `GET /api/last-imports`,
> para la fecha de cada cuenta). La #40 sustituyó esa lectura por
> `GET /api/investments/gains`: `InvestmentsView` la pide al montarse y guarda su propio
> estado de carga y su propio error (`gains`, `gainsLoading`, `gainsError`); si falla, lo
> dice con `Try again`. Los depósitos son una fila más de las listas de vivas y cerradas, y
> la tarjeta `Deposits` (con `GET /api/investments/deposits`) ya no existe. Es **de solo
> lectura**: no hay ninguna escritura. Las cifras se enseñan tal cual llegan y **no entran
> en ninguna cifra** del patrimonio ni de otra pantalla; el service rechaza la respuesta si
> trae un tipo que no es de inversión o si su `total.gain` no es la suma de los `gain` de las
> vivas. Tras una importación, el store de `import` llama a `refreshGainsIfLoaded`, que
> vuelve a pedir lo ganado solo si ya estaba cargado. Es una dependencia más en el mismo
> sentido, `import` → `investments`; `investments` no conoce ni `import` ni `net-worth`
> (sus tipos de fecha e importe vienen de `shared/movements.ts`, y los nombres de cada
> tipo de producto se repiten en `gains.ts` en vez de importarlos de `net-worth`).

> **Lo que necesita tu atención vive en `needs-attention` (feature #43).** La pantalla
> pide `GET /api/needs-attention` cada vez que se abre, nunca al cargar la app, y escribe
> solo los dos `PATCH` que marcan como revisado un descuadre de saldo o una fila que no se
> pudo leer. El informe de la importación pinta el bloque `needsAttention` con el mismo
> componente de grupos, en solo lectura y con 10 como mucho por tipo. El sentido es único,
> `import` → `needs-attention`, y son tres piezas: `import/service.ts` lee las listas con
> `parseNeedsAttentionLists`, `ImportNeedsAttention.vue` monta `NeedsAttentionGroups` y
> usa sus textos, y el store de `import` llama a `refreshIfLoaded` tras cada importación.
> `needs-attention` no importa nada de `import` ni de `transfers`: `checkLabel` bajó a
> `shared/balance-checks.ts`, y el título de los dudosos de dinero propio se repite.
> La #43 quitó de `import` lo que había puesto la #35 para el informe: las dos lecturas
> de `GET /api/movements?ownership=doubtful` de antes y después de importar
> (`readDoubtfulIds`), `newDoubtfulCount` y la línea `newDoubtfulLine`. El número junto a
> `Transfers` en el menú no cambia: el store de `import` lo sigue pidiendo tras importar.
>
> **Desde la feature #44 la pantalla escribe además las marcas de dado por mirado**, con
> `POST` y `DELETE` de `/api/needs-attention/checks`, en las compras de MyInvestor sin
> certeza, los movimientos de depósito dudosos y los tramos sin datos. A diferencia de
> `Mark as reviewed`, tras cada marca o cada desmarca vuelve a pedir
> `GET /api/needs-attention` (sin pasar por `Loading…`) y pinta lo que diga: el store no
> guarda nada propio sobre qué está marcado. El bloque `checked` es obligatorio en la
> respuesta; sin él, la pantalla da fallo de carga. El informe de la importación no cambia:
> su bloque `needsAttention` no trae `checked` y se sigue leyendo con
> `parseNeedsAttentionLists`.

## Flujo de datos

```
  vista (.vue) ──► composable (useXxx) ──► store (Pinia) ──► service ──► HTTP ──► API backend
       ▲                                      │                                     │
       └──────────── render reactivo ◄────────┴──────── mapea respuesta ◄───────────┘
```

- La **vista** monta y muestra; delega acciones en un composable o en el store.
- El **store** mantiene el estado (lista de gastos, filtros, loading, error) y
  llama al service.
- El **service** construye la request, llama a `services/http.ts`, y **mapea**
  la respuesta de la API a los tipos del frontend antes de devolverla.
- El estado reactivo de Pinia vuelve a la vista.

## Decisiones de arquitectura (ADRs)

> Las ADRs recogen decisiones de arquitectura ya tomadas. Añade una nueva
> cuando tomes una decisión que quieras dejar registrada.

### ADR-001: Organización por feature

- **Fecha:** 2026-07-08
- **Estado:** aceptada
- **Contexto:** app pequeña pero con varias áreas (gastos, ingresos,
  dashboards) que crecerán.
- **Decisión:** organizar `src/features/<feature>/` en vez de
  carpetas por tipo técnico.
- **Alternativas:** estructura plana por tipo (`components/`, `stores/`,
  `services/`) — más simple al inicio, peor a escala.
- **Consecuencias:** cada feature es autocontenida; el scaffold por defecto
  (`src/stores/`) se reserva para estado transversal.

### ADR-002: Capa de acceso a la API aislada

- **Fecha:** 2026-07-08
- **Estado:** aceptada
- **Contexto:** el frontend consume la API del backend hermano y no comparte
  tipos con él.
- **Decisión:** un cliente HTTP base en `services/http.ts` + un
  `service.ts` por feature que mapea la respuesta a tipos propios.
- **Alternativas:** `fetch` disperso por componentes (rechazado: acopla UI y
  transporte); instalar axios (pendiente de decidir; hoy no hay cliente HTTP).
- **Consecuencias:** un solo punto donde tocar baseURL, headers y manejo de
  error de red.

### ADR-003: Manejo de errores centralizado (jerarquía + manejador global)

- **Fecha:** 2026-07-10 (feature #2, `fundamentos`)
- **Estado:** aceptada
- **Contexto:** cada feature necesita reportar errores con un formato
  consistente en toda la app, sin `console.log` disperso.
- **Decisión:** jerarquía en `src/shared/errors.ts` según el patrón de
  `docs/conventions.md`: `AppError extends Error` con `code: string`;
  subtipos `ConfigError` (`CONFIG_INVALID`), `ApiError` (`API_HTTP` /
  `API_NETWORK`, con `status`) y `ValidationError` (`VALIDATION`). Un
  normalizador `toAppError(unknown) → AppError` (código `UNKNOWN` para
  valores ajenos, preservando `cause`) y un manejador global
  `handleGlobalError` registrado en `app.config.errorHandler` (mecanismo
  oficial de Vue 3). Formato único de reporte: `[<code>] <message>`, con
  `console.error` como único sink (sustituible por toast/telemetría).
- **Alternativas:** plugin de Vue (`app.use(errorPlugin)`) — descartado:
  misma capacidad con más ceremonia y sin estado que instalar.
- **Consecuencias:** la capa `services/` lanza siempre `ApiError`; los errores
  no capturados de componentes pasan por un único punto con formato
  consistente. `ValidationError` queda definido para la futura validación de
  datos de la API.

### ADR-004: Validación manual de configuración (sin librería de schemas)

- **Fecha:** 2026-07-10 (feature #2, `fundamentos`)
- **Estado:** aceptada (revisar al consumir el primer endpoint de la API)
- **Contexto:** la configuración por entorno (`VITE_API_URL`) debe validarse
  al arrancar, fail-fast y con mensaje claro.
- **Decisión:** validación a mano en `src/shared/config.ts`: `loadConfig(raw)`
  pura (testable con entornos inyectados) que valida presencia y URL
  parseable, lanza `ConfigError` listando todas las variables inválidas, y un
  singleton congelado `appConfig` evaluado al importar el módulo — `main.ts`
  lo importa antes de `mount`, así un entorno inválido impide el arranque.
- **Alternativas:** Zod (u otra librería de schemas) — descartada *por ahora*:
  dependencia nueva y peso en bundle para validar una sola variable; su
  beneficio real (schemas declarativos + tipos inferidos) aparece al validar
  respuestas de la API, que aún no se consumen. **Revisar esta decisión
  cuando la primera feature consuma la API.**
- **Consecuencias:** cero dependencias nuevas; el fallo de configuración
  ocurre en el arranque, no en mitad de una interacción.

## Qué NO hacer

- **No llamar a `fetch` / la API desde un componente `.vue`.** Pasa por un
  composable/store y la capa `services/`.
- **No devolver el JSON crudo del backend a la UI.** Mapéalo a los tipos del
  frontend en `services/`.
- **No mezclar lógica de negocio con presentación.** Si un `.vue` crece en
  lógica, extráela a un composable.
- **No usar `console.log` para errores.** Define un manejo de error
  consistente (ver `docs/conventions.md`).
- **No añadir librerías nuevas** (cliente HTTP, validación, UI kit) sin
  discutir el trade-off primero y anotarlo en `docs/stack.md`; si bloquea,
  cambia el status a `blocked` en `feature_list.json`.
