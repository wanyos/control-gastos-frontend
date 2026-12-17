## Review — ronda 1 — 2026-12-17

**Veredicto:** CHANGES_REQUESTED
Foto: 87ccd91ece9395cbc84e0a942ba63d366fc137bb   Revisado: cambio entero

El código hace lo que pide el `acceptance`. Lo que falla es el contenido de dos frases del texto
aprobado: arreglarlas **necesita el sí del humano** a la nueva redacción, no las decide el implementer.

### Importantes (bloquean)
1. Tipo de fallo: frases que dicen algo falso sobre qué movimientos se quedan sin categoría —
   `src/features/category-rules/rules.ts:464` y `:465` (y sus copias en
   `src/features/category-rules/__tests__/RulesView.spec.ts:534-535` y en el borrador).

   **(a) `Linked transfers between your accounts stay without one.`** No siempre es verdad:
   - *Enlazado después del cierre.* Si las dos cuentas se importan en días distintos, el primer
     movimiento va a `Otros gastos` u `Otros ingresos` al cerrar su importación. Cuando llega el
     segundo y se enlazan, el primero **conserva** esa categoría. Lo mismo al enlazar a mano en
     `Transfers`.
   - *Una regla lo reconoce.* Las reglas no miran si un movimiento está enlazado: si el texto casa,
     le ponen categoría.

   **(b) `If no rule matches, or two rules disagree, the movement goes to Otros gastos or Otros
   ingresos.`** Las compras de inversión tampoco van ahí: se quedan sin categoría, y el texto no lo
   dice. La propia aplicación sí lo dice en `src/features/review/components/ConfirmAllDialog.vue:12`
   (`Transfer legs and investment movements keep no category.`).

   Prueba (código real del backend, con un cliente de datos en memoria y datos inventados, sin
   tocar ninguna base):
   - `detectTransfers` con un gasto ya en `Otros gastos` (`closing`) y su ingreso recién llegado →
     escribe solo `transferId`; queda `{ id: 1, linked: true, category: 'Otros gastos', source: 'closing' }`.
   - `applyCategoryRules` con un movimiento ya enlazado y una regla que casa →
     `categorized: 1`, `{ transferId: 'synthetic-pair', categoryId: 7, categorySource: 'rule' }`.
   - Por qué, en `../gastos-backend/`: `src/modules/category-rules/category-rules.service.ts`
     (`categorizationEligibleWhere`) no mira `transferId`; `src/modules/transfers/transfers.service.ts`
     (`readTransferCandidates`) no mira si hay categoría; `src/modules/movements/movements.service.ts:624-629`
     deja fuera `transferId` y `productId`. En el contrato: `docs/api-contract.md:1933-1941` (solo el
     cierre deja fuera las dos cosas) y `POST /api/transfers` («Ningún otro campo cambia»).

   Qué hacer: proponer al humano una redacción que sea verdad y cambiarla en `rules.ts`, en el test
   palabra por palabra y en el borrador; y en la guía el número de frases, si cambia. Una posible, en
   lugar de las dos frases: `If no rule matches, or two rules disagree, the import puts the movement in
   Otros gastos or Otros ingresos, unless it is already a linked transfer or an investment movement.`

### Comprobado sin hallazgos
- **Las demás frases son verdad** según el contrato: una categoría como mucho (`categoryId`, uno o
  `null`); qué es una regla, las reglas al importar y al crear o cambiar (`POST` y `PATCH
  /api/category-rules`); lo elegido a mano no lo toca ninguna regla (`categorySource: "manual"`);
  borrar una regla no modifica ningún movimiento (`DELETE`).
- **Acceptance ↔ tests:** sitio, plegado, ratón y teclado, cerrada al volver, cargando, con error, sin
  reglas y texto palabra por palabra. El código y el borrador dicen lo mismo. `RULES_INTRO` y las
  peticiones no cambian.
- `./init.sh`: exit 0, `Tests 2444 passed | 1 expected fail (2445)`, E2E de Chromium en verde.
  `pnpm build` en verde.
- `./init.sh --checks`: `4 de 4 en verde`, exit 0. Lanzados aparte con `--reporter=verbose`, se
  ejecutan los cuatro tests.
- Arquitectura, convenciones, vocabulario, lecciones, documentos que citan la pantalla, CHECKPOINTS
  C1-C4 y C6. Sin datos reales en los archivos. No toca rutas sensibles.
- Sin comprobar: cuántos traspasos reales tienen categoría (el backend no estaba en marcha), si el
  humano tiene una categoría `Gasolina` (no está entre las de serie del backend), y Firefox y WebKit.

### Comprobación del leader (ronda 1)

No se lanzó al `refuter`: la redacción la decide el humano y hacía falta saber cuál es verdad.
Leído el código del backend y consultada la base real en una transacción de solo lectura.

- **(a) confirmado.** 1 de los 90 movimientos enlazados como transferencia tiene categoría, puesta
  al cerrar una importación; los otros 89 no tienen. `categorizationEligibleWhere` no mira `transferId`.
- **(b) refutado a día de hoy.** Solo se queda sin categoría un movimiento con `productId`, y nada lo
  escribe (`import.service.ts:161` lo crea a `null`; `movements.service.ts:739`: «`productId` still has
  no writer»). 0 movimientos lo tienen, y los únicos sin categoría son los 89 enlazados. Las compras
  de inversión sí reciben categoría.
- De paso: `ConfirmAllDialog.vue:12` dice que los movimientos de inversión se quedan sin categoría.
  Hoy no es así. Preexistente, al roadmap.

## Review — ronda 2 — 2026-12-17

**Veredicto:** APPROVED
Foto: 09b7e449351d35c871e10d9dcae2682fb7d45b68   Revisado: diff desde la ronda 1 + hallazgo abierto

Comprobado: acceptance ↔ tests, arquitectura, convenciones, verificación, CHECKPOINTS C1-C4, C6 y C8
(C5 es del cierre, que hace el leader). Checks: 4 de 4 en verde (los cuatro tests se ejecutan).
`./init.sh`: exit 0, `Tests 2444 passed | 1 expected fail (2445)`, E2E de Chromium en verde.
`pnpm build` en verde.
Sin hallazgos nuevos.
Resumen de cierre: `progress/summaries/explain-categories-rules.md`.

### Hallazgos de la ronda 1
- **#1 (a): arreglado.** Las dos frases son una, igual en `rules.ts:464`, en el test, en el borrador y en
  la aprobación del humano de `feature_list.json`. Es verdad: el cierre de la importación solo salta
  lo que **ya** está enlazado (`../gastos-backend/src/modules/movements/movements.service.ts:624-629`),
  así que un movimiento enlazado después conserva su categoría, y uno que casa con una regla la recibe.
  La guía dice «cinco frases» y son cinco.
- **#1 (b): acepto `falso`.** `grep -rn "productId" src` en el backend: en los movimientos solo se
  escribe `null` (`import.service.ts:161`); el resto son lecturas u otras tablas. Los recuentos de la
  base real son del leader; no los he repetido.

### Preexistentes (al roadmap)
1. `src/features/review/components/ConfirmAllDialog.vue:12` — dice que los movimientos de inversión se
   quedan sin categoría, y hoy la reciben. Ya apuntado: cabo 68.
