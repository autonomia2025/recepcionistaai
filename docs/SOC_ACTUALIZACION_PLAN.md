# Plan de Actualización — Asistente WhatsApp SOC Ingeniería

- **Cliente:** SOC Ingeniería (`workshop_id = 610fb257-a649-4115-b944-21f31e7952db`)
- **Solicitante:** Marco Meneses (Asesor Desarrollo Estratégico, SOC Ingeniería)
- **Fecha límite de respuesta al cliente:** Jueves 3 de diciembre de 2026, 12:00 hrs
- **Objetivo:** Ejecutar la actualización solicitada por SOC fase por fase, sin regresiones, sin improvisar datos y manteniendo intactos a los demás negocios de AutonomIA Suite y al módulo interno de cotizaciones.

---

## Reglas de trabajo obligatorias para Claude Code

Lee estas reglas antes de ejecutar cualquier comando o editar cualquier archivo:

1. **NO toques la base de datos directamente.** No ejecutes SQL contra producción ni asumas acceso a la BD. Todo cambio de esquema o de datos debe quedar como archivo de migración en `supabase/migrations/YYYYMMDDHHMMSS_soc_<fase>.sql`.
2. **NO despliegues ni subas archivos a producción por tu cuenta.** Cuando una fase requiera aplicar una migración, subir PDFs al Storage/base de conocimiento, ejecutar un backfill de embeddings o desplegar una Edge Function en Lovable, **detente** y pídeselo a José Tomás.
3. **Pide cada acción con el bloque estándar.** Cada vez que termines una fase, o en cualquier momento en que necesites algo de José Tomás (archivos, migración, despliegue, prueba en WhatsApp, decisión), cierra tu turno con el bloque exacto `ACCIÓN REQUERIDA DE JOSÉ TOMÁS` (plantilla abajo) y espera confirmación explícita antes de continuar.
4. **No avances de fase sin aprobación.** Nunca pases automáticamente de la Fase N a la Fase N+1.
5. **Aislamiento multi-tenant estricto.** Todo cambio de datos o reglas debe filtrarse por `workshop_id = '610fb257-a649-4115-b944-21f31e7952db'` (o controlarse por un flag en `bot_settings`). Ningún otro negocio puede verse afectado.
6. **No rompas el módulo comercial/cotizaciones.** `public.product_catalog` también es consumido por `src/hooks/useQuotes.ts` y funciones SQL comerciales (`create_quote_draft`, `catalog_line_description`, `commercial_facts`, `commercial_lead_inbox`, `commercial_alerts`). **No borres ni pongas en `NULL`** las columnas `price_min`/`price_max` si son usadas internamente; bloquea la entrega de precios únicamente en la capa del asistente.
7. **Migraciones aditivas e idempotentes.** Usa `IF NOT EXISTS`, `ON CONFLICT (...) DO UPDATE`, `CREATE OR REPLACE`. No hagas `DROP TABLE`, `DROP COLUMN` ni cambios destructivos sin aprobación explícita. Toda tabla nueva en `public` debe incluir `GRANT` explícitos (`authenticated` y `service_role`), `ENABLE ROW LEVEL SECURITY` y políticas RLS; toda función `SECURITY DEFINER` debe llevar `SET search_path = public`.
8. **Primer paso obligatorio:** Al iniciar este plan, ejecuta únicamente la **Fase 0** (solicitar las dos carpetas de fichas técnicas y los adjuntos del correo). No modifiques código ni generes migraciones antes de recibir y verificar esos archivos.

### Plantilla obligatoria de pausa

Usa este formato cada vez que necesites intervención de José Tomás o al cerrar una fase:

```markdown
---
### ACCIÓN REQUERIDA DE JOSÉ TOMÁS — [Fase X: Nombre]

**Estado actual:** [1-2 líneas con lo que ya quedó listo]

**Qué necesito que hagas ahora:**
1. [Acción concreta, ej: enviar/copiar archivos, pedir a Lovable aplicar la migración `supabase/migrations/...`, desplegar `build-ai-reply`, probar en WhatsApp]
2. [...]

**Cómo confirmarme para seguir:**
- Respóndeme: "[texto breve de confirmación o resultado esperado]"
---
```

---

## Resumen de cambios solicitados por SOC Ingeniería

1. **Sin precios ni rangos en el asistente:** El asistente no debe entregar precios ni rangos referenciales de ningún producto. Ante cualquier consulta de precio, debe derivar al vendedor y solicitar los datos necesarios para cotizar.
2. **Bombas y accesorios (Maestro v2):** Incorporar soporte según `Maestro_Bombas_Accesorios_v2.xlsx`, ofreciendo **únicamente** los productos marcados como `publicable`. Hoy todos están pendientes de validación por parte de SOC, por lo que toda consulta de bombas y accesorios debe seguir derivándose al vendedor (y las 41 fichas técnicas no deben enviarse mientras no estén publicables).
3. **Hidrolavadoras vigentes:** Cargar guía v4, catálogo v5 y las 167 fichas vigentes (nuevas y actualizadas), y retirar de la base de conocimiento las fichas obsoletas `100_NEWEN100-12EF-AR.pdf` y `101_NEWEN130-10EF-IN.pdf`.
4. **Instrucciones vigentes y propuesta de accesorios:** Alinear el comportamiento del asistente con `Instrucciones_vigentes_asistente_SOC.txt` y `Propuesta_Accesorios_Asistente_SOC.docx`.
5. **Respuesta formal al cliente:** Entregar informe respondiendo los puntos indicados en `Solicitud_actualizacion_asistente_SOC_03-12-2026_v2.pdf` antes del jueves 3 de diciembre de 2026 a las 12:00.

---

## Fase 0 — Solicitud y verificación de insumos (PRIMER PASO OBLIGATORIO)

**Objetivo:** Recibir y validar que estén completos todos los archivos del cliente antes de diagnosticar o modificar nada.

### Tareas de Claude Code
1. Sin editar código ni crear migraciones, detente de inmediato y pide a José Tomás que entregue o coloque en una carpeta de trabajo local (por ejemplo `tmp/soc-update/` — **sin commitear binarios al repo**) los siguientes insumos:
   - **Las dos carpetas de fichas técnicas** (desde OneDrive `"16. Actualización Bot"`):
     1. **Fichas hidrolavadoras (167 archivos PDF):** todas las fichas vigentes de hidrolavadoras.
     2. **Fichas Bombas (41 archivos PDF):** fichas técnicas SOC de bombas — 21 Annovi + 20 Interpump.
   - **Los 6 documentos adjuntos del correo:**
     1. `Solicitud_actualizacion_asistente_SOC_03-12-2026_v2.pdf`
     2. `1.GUIA DE HIDROLAVADORAS_v4.xlsx`
     3. `CATALOGO_BOT_SOC_v5.txt`
     4. `Maestro_Bombas_Accesorios_v2.xlsx`
     5. `Propuesta_Accesorios_Asistente_SOC.docx`
     6. `Instrucciones_vigentes_asistente_SOC.txt`
2. Una vez entregados, verifica automáticamente:
   - Conteo exacto de PDFs en Fichas Hidrolavadoras (esperado: **167**) y en Fichas Bombas (esperado: **41**: 21 Annovi + 20 Interpump).
   - Presencia y legibilidad de los 6 documentos adjuntos.
   - Que `tmp/soc-update/` esté en `.gitignore` (o fuera de git) para no subir binarios ni datos del cliente al repositorio.

### Criterio de terminado (Fase 0)
- [ ] Las 2 carpetas de fichas técnicas verificadas con su conteo real (167 + 41, o discrepancias reportadas explícitamente).
- [ ] Los 6 documentos adjuntos leídos y resumidos (en especial los puntos obligatorios de respuesta de `Solicitud_actualizacion_asistente_SOC_03-12-2026_v2.pdf`).
- [ ] Confirmación de José Tomás para pasar a Fase 1.

---

## Fase 1 — Diagnóstico de solo lectura (sin cambios)

**Objetivo:** Mapear con exactitud el estado actual del código y la base de datos antes de tocar una sola línea.

### Tareas de Claude Code
1. Inspeccionar en modo solo lectura:
   - `supabase/functions/build-ai-reply/index.ts` (bloques `PRECIOS OFICIALES`, `CATÁLOGO OFICIAL — BLOQUE ...`, reglas 5/10/11 del prompt, `buildConversationState`, `extractSocProductCodes`, `DELIVERY_INVITATION_RE`, `stripDeliveryClaims`, lógica de adjuntos PDF).
   - `supabase/functions/_shared/catalog.ts` (`formatCatalogPrice`, `formatCatalogLine`, `fetchCatalogBySkus`, `fetchCatalogBlock`, `fetchCatalogSkuSet`).
   - `supabase/functions/_shared/datasheets.ts` (`resolvePdfDatasheet`, `resolvePdfDatasheets`, `extractProductCodes`, `normalizeProductCode`).
   - `supabase/functions/datasheet-coverage/index.ts` (verificación de cobertura actual).
   - `supabase/migrations/20260822181405_88ae284e-8fb6-4657-9002-76ca28de260a.sql` (esquema de `product_catalog`).
   - Dependencias comerciales de `product_catalog` (`src/hooks/useQuotes.ts` y migraciones de `create_quote_draft`, `commercial_facts`, `commercial_lead_inbox`, `commercial_alerts`).
2. Si necesitas conocer el estado actual en producción de `bot_settings`, `product_catalog`, `bot_documents` o `bot_knowledge` de SOC, pide a José Tomás que ejecute en Lovable unas consultas `SELECT` de solo lectura (entrégale las consultas exactas).
3. Entregar un **Informe de Diagnóstico** claro que liste:
   - Cada punto exacto (`archivo:línea`) donde hoy se inyectan o permiten precios/rangos.
   - Diferencias entre el catálogo actual y Guía v4 / Catálogo v5 (equipos nuevos, actualizados, retirados, incluyendo los 2 NEWEN antiguos).
   - Estructura de columnas de `Maestro_Bombas_Accesorios_v2.xlsx` y cómo modelar el campo `publicable`.
   - Diferencias entre el `system_prompt` vigente en producción y `Instrucciones_vigentes_asistente_SOC.txt` + `Propuesta_Accesorios_Asistente_SOC.docx`.
   - Riesgos detectados para otros negocios o para el módulo de cotizaciones.

### Criterio de terminado (Fase 1)
- [ ] Informe de diagnóstico entregado sin ningún archivo de código modificado.
- [ ] Aprobación explícita de José Tomás para iniciar la Fase 2.

---

## Fase 2 — Eliminar precios y rangos del asistente SOC

**Objetivo:** Garantizar que el asistente de SOC nunca muestre precios ni rangos referenciales, y que ante toda consulta de precio derive al vendedor pidiendo los datos para cotizar.

### Tareas de Claude Code
1. **Flag por negocio (sin romper otros negocios ni cotizaciones):**
   - Evaluar agregar un flag booleano en `bot_settings` (ej. `hide_prices_in_bot boolean NOT NULL DEFAULT false`) mediante migración `supabase/migrations/YYYYMMDDHHMMSS_soc_f2_hide_prices_flag.sql` y activarlo (`true`) solo para SOC (`610fb257-a649-4115-b944-21f31e7952db`).
   - Mantener intactos `price_min` y `price_max` en `product_catalog` para que las cotizaciones internas sigan funcionando.
2. **Capa de catálogo (`supabase/functions/_shared/catalog.ts`):**
   - Soportar modo sin precios en `formatCatalogLine` (ej. `includePrices: boolean`), devolviendo solo SKU, especificaciones técnicas y referencia de ficha, sin monto ni rango.
3. **Capa del asistente (`supabase/functions/build-ai-reply/index.ts`):**
   - Cuando `hide_prices_in_bot` esté activo:
     - **No** inyectar el bloque `PRECIOS OFICIALES` ni rangos en `CATÁLOGO OFICIAL — BLOQUE ...` (pasar solo specs técnicas y SKUs válidos).
     - Reemplazar las instrucciones del prompt que hablan de precios/rangos por la regla de SOC: **nunca entregar precios ni rangos referenciales**; si el cliente pregunta por precio, valor, presupuesto o rango, derivar al vendedor (`should_handoff: true`) y pedir los datos necesarios para cotizar (según lo definido en `Instrucciones_vigentes_asistente_SOC.txt`, p. ej. nombre, empresa/RUT si aplica, uso, ciudad/comuna, teléfono/correo).
     - Agregar una **validación post-generación** (guardrail determinístico) que detecte cualquier cifra monetaria en CLP/USD/UF (ej. `$1.200.000`, `CLP`, `neto`, `rango referencial`, `entre $... y $...`) que el modelo pudiera colar y la reemplace/limpie derivando al vendedor sin inventar valores.
4. **Pruebas unitarias/locales:**
   - Agregar pruebas automatizadas para el formateador sin precios y el guardrail post-generación cubriendo:
     - `"¿cuánto vale la PWP100/7M?"`
     - `"dame un rango aproximado"`
     - `"precio de la B"`
     - `"¿entre cuánto y cuánto sale una de agua caliente?"`
     - Respuesta con specs técnicas (bar, L/min, °C) que **no** debe confundirse con dinero.

### Acción requerida al cerrar Fase 2
- Pedir a José Tomás: aplicar la migración en Lovable (si se creó el flag), desplegar `build-ai-reply`, y confirmar resultados de prueba en el simulador `/bot` con los 4 prompts de precio.

### Criterio de terminado (Fase 2)
- [ ] Ninguna respuesta del bot de SOC muestra precios ni rangos (ni en texto libre ni en bloques de catálogo).
- [ ] Ante consulta de precio, el bot deriva al vendedor y pide los datos para cotizar.
- [ ] Especificaciones técnicas (bar, L/min, °C, HP, RPM) no se ven afectadas por el filtro monetario.
- [ ] Otros negocios mantienen su comportamiento normal.
- [ ] Confirmación de José Tomás para pasar a Fase 3.

---

## Fase 3 — Actualización de hidrolavadoras vigentes (Guía v4, Catálogo v5 y 167 fichas)

**Objetivo:** Dejar `product_catalog`, los documentos RAG y las fichas PDF de hidrolavadoras 100% alineados con la versión vigente enviada por SOC, retirando los códigos/fichas antiguos.

### Tareas de Claude Code
1. **Parseo y auditoría previa de los archivos nuevos:**
   - Procesar `1.GUIA DE HIDROLAVADORAS_v4.xlsx`, `CATALOGO_BOT_SOC_v5.txt` y el listado de las **167 fichas PDF** de hidrolavadoras.
   - Generar un reporte de conciliación previo antes de escribir SQL:
     - Cantidad total de SKUs vigentes en Guía v4 / Catálogo v5.
     - SKUs nuevos, modificados y retirados respecto al catálogo actual.
     - Confirmar retiro de los códigos antiguos asociados a `100_NEWEN100-12EF-AR.pdf` y `101_NEWEN130-10EF-IN.pdf`.
     - **Fichas sin código en catálogo** y **códigos en catálogo sin ficha PDF**.
2. **Migración de catálogo de hidrolavadoras (`supabase/migrations/YYYYMMDDHHMMSS_soc_f3_hidrolavadoras_v4_v5.sql`):**
   - Si conviene diferenciar productos activos/retirados sin romper referencias históricas en `quotes`/`conversation_product_events`, agregar columna aditiva `is_active boolean NOT NULL DEFAULT true` (o `category` / `is_publishable` ya pensando en Fase 4) y marcar retirados como `is_active = false`, en lugar de borrar filas referenciadas.
   - Hacer `UPSERT` (`ON CONFLICT (workshop_id, sku_normalized) DO UPDATE`) de todos los equipos vigentes con sus specs, `datasheet_number`, `datasheet_file` y `source_file`, filtrado estrictamente a SOC.
   - Marcar como inactivos/retirados los códigos obsoletos (incluyendo los antiguos de `100_NEWEN100-12EF-AR.pdf` y `101_NEWEN130-10EF-IN.pdf`).
3. **Limpieza de fichas antiguas en base de conocimiento (`supabase/migrations/YYYYMMDDHHMMSS_soc_f3_retirar_newen_antiguos.sql`):**
   - Eliminar de `bot_knowledge` y `bot_documents` (solo para SOC) las entradas de `100_NEWEN100-12EF-AR.pdf` y `101_NEWEN130-10EF-IN.pdf` (y versiones viejas de Guía/Catálogo si corresponde, dejando lista explícita para aprobación).
   - Documentar si también deben borrarse los objetos PDF en Storage.
4. **Ajustes en código si `is_active` se agregó:**
   - Asegurar que `_shared/catalog.ts` y `build-ai-reply` filtren solo filas `is_active = true` para el bot.
5. **Carga de las 167 fichas vigentes y del Catálogo v5 / Guía v4:**
   - Preparar las instrucciones exactas (o script de apoyo/lote) para que José Tomás realice la carga de los 167 PDFs y documentos RAG en Lovable / panel `/bot`, ejecute `process-rag-document` / `backfill-embeddings` si aplica, y verifique con la edge function `datasheet-coverage`.

### Acción requerida al cerrar Fase 3
- Pedir a José Tomás:
  1. Revisar el reporte de conciliación (fichas sin código / códigos sin ficha).
  2. Aplicar en Lovable las migraciones de Fase 3.
  3. Retirar del Storage (si aplica) los 2 PDFs antiguos de NEWEN y subir/actualizar las 167 fichas vigentes + documentos v4/v5.
  4. Desplegar `build-ai-reply` (si cambió) y ejecutar verificación con `datasheet-coverage`.

### Criterio de terminado (Fase 3)
- [ ] `product_catalog` de SOC refleja exactamente Guía v4 y Catálogo v5.
- [ ] `100_NEWEN100-12EF-AR.pdf` y `101_NEWEN130-10EF-IN.pdf` retirados de `bot_documents`, `bot_knowledge` y Storage, y no aparecen en respuestas del bot.
- [ ] Las 167 fichas vigentes cargadas y vinculadas por `datasheet_file`.
- [ ] Reporte de cobertura entregado (0 inconsistencias silenciosas).
- [ ] Confirmación de José Tomás para pasar a Fase 4.

---

## Fase 4 — Bombas y accesorios (Maestro v2 + regla de publicables + 41 fichas)

**Objetivo:** Dejar cargada la estructura y datos del `Maestro_Bombas_Accesorios_v2.xlsx` y las 41 fichas técnicas de bombas, garantizando que el asistente **solo ofrezca productos marcados como publicables** y que, mientras estén todos pendientes de validación por SOC, derive toda consulta de bombas y accesorios al vendedor sin enviar fichas.

### Tareas de Claude Code
1. **Análisis del Maestro v2 y Propuesta de Accesorios:**
   - Inspeccionar hojas, columnas y valores de `Maestro_Bombas_Accesorios_v2.xlsx` y reglas de `Propuesta_Accesorios_Asistente_SOC.docx`.
   - Confirmar el estado de la columna `publicable` para cada ítem (según correo de Marco, hoy todos están pendientes de validación → `false`).
   - Verificar el empate de las **41 fichas de bombas** (21 Annovi + 20 Interpump) contra los SKUs del maestro.
2. **Modelo de datos (migración `supabase/migrations/YYYYMMDDHHMMSS_soc_f4_bombas_accesorios.sql`):**
   - Definir si se amplía `product_catalog` (columnas aditivas: `product_type text NOT NULL DEFAULT 'hidrolavadora'`, `brand text`, `is_publishable boolean NOT NULL DEFAULT true` para hidrolavadoras existentes y `false` para bombas/accesorios del maestro, `specs_json jsonb`) **o** una tabla dedicada, priorizando el diseño más limpio y compatible con `resolvePdfDatasheet` y `extractSocProductCodes`.
   - Incluir `GRANT`s y RLS si se crea tabla nueva; cargar todos los registros del Maestro v2 filtrados a SOC con `is_publishable = false` (o el valor exacto del maestro si alguno llegara en `true`, avisando explícitamente antes).
3. **Regla estricta de publicables en el bot (`_shared/catalog.ts`, `_shared/datasheets.ts`, `build-ai-reply`):**
   - Las búsquedas de catálogo del bot solo pueden ofrecer ítems con `is_active = true AND is_publishable = true`.
   - La resolución de fichas PDF (`resolvePdfDatasheet` / `resolvePdfDatasheets`) **no puede enviar** una ficha cuyo producto asociado tenga `is_publishable = false`.
   - Cuando el cliente consulte por bombas (Annovi, Interpump, bombas de alta presión) o accesorios (lanzas, pistolas, mangueras, boquillas, kits, repuestos) y no existan ítems `is_publishable = true` que respondan la consulta:
     - El bot **no inventa ni ofrece** códigos pendientes de validación.
     - Deriva cordialmente al vendedor (`should_handoff: true`) y pide los datos para cotizar/asesorar.
   - Dejar listo para que el día que SOC valide productos (cambiando `is_publishable = true` en una migración futura o panel), el bot comience a ofrecerlos y enviar sus fichas sin reescribir código.
4. **Carga de las 41 fichas de bombas:**
   - Preparar el listado y pasos para cargar las 41 fichas (21 Annovi + 20 Interpump) en Storage/`bot_documents` vinculadas a sus códigos en el maestro, confirmando que quedan bloqueadas para envío mientras `is_publishable = false`.

### Acción requerida al cerrar Fase 4
- Pedir a José Tomás:
  1. Aprobar el esquema propuesto (extensión de `product_catalog` vs tabla nueva).
  2. Aplicar la migración de Fase 4 en Lovable.
  3. Cargar las 41 fichas de bombas (21 Annovi + 20 Interpump) y desplegar `build-ai-reply`.
  4. Probar consultas de bombas y accesorios en `/bot` confirmando derivación al vendedor y 0 fichas enviadas.

### Criterio de terminado (Fase 4)
- [ ] Maestro v2 cargado en BD con estado `is_publishable` respetado fielmente (todos `false` mientras SOC no valide).
- [ ] Consultas de bombas y accesorios derivan al vendedor y piden datos para cotizar.
- [ ] Ninguna de las 41 fichas de bombas se envía mientras `is_publishable = false`.
- [ ] Activar `is_publishable = true` en un ítem de prueba (en test unitario) habilita automáticamente su oferta y ficha.
- [ ] Confirmación de José Tomás para pasar a Fase 5.

---

## Fase 5 — Alineación de instrucciones vigentes del asistente

**Objetivo:** Actualizar el `system_prompt` y reglas conversacionales de SOC según `Instrucciones_vigentes_asistente_SOC.txt` y `Propuesta_Accesorios_Asistente_SOC.docx` sin romper nada de lo que ya funciona bien.

### Tareas de Claude Code
1. Comparar línea por línea el `system_prompt` actual de SOC con `Instrucciones_vigentes_asistente_SOC.txt` y `Propuesta_Accesorios_Asistente_SOC.docx`.
2. Verificar que no haya contradicciones con:
   - Regla "sin precios ni rangos" (Fase 2).
   - Regla "solo bombas/accesorios publicables" (Fase 4).
   - Formato ordenado de opciones `A / B / C` con saltos de línea intactos.
   - Confirmación de envío de ficha como mensaje separado.
   - Disparadores de adjuntos únicamente por selección/código del cliente (1 PDF por selección, hasta 3 en pedido plural explícito, 0 en pedido ambiguo).
   - Reglas anti-invención de códigos y estado acumulado (`buildConversationState`).
3. Preparar migración `supabase/migrations/YYYYMMDDHHMMSS_soc_f5_system_prompt.sql` que actualice `bot_settings.system_prompt` (solo para SOC), guardando respaldo del prompt anterior en un comentario o documento de referencia en `docs/` si José Tomás lo desea.

### Acción requerida al cerrar Fase 5
- Pedir a José Tomás: revisar el diff del prompt, aplicar la migración de Fase 5 en Lovable y desplegar `build-ai-reply` si hubo ajustes en código.

### Criterio de terminado (Fase 5)
- [ ] `system_prompt` de SOC alineado al 100% con `Instrucciones_vigentes_asistente_SOC.txt` y `Propuesta_Accesorios_Asistente_SOC.docx`.
- [ ] Sin contradicciones con las Fases 2, 3 y 4.
- [ ] Confirmación de José Tomás para pasar a Fase 6.

---

## Fase 6 — Batería de regresión completa (Simulador + WhatsApp real)

**Objetivo:** Validar de punta a punta todos los flujos críticos de SOC y confirmar que no hubo regresiones.

### Matriz de pruebas obligatorias

| # | Escenario | Entrada de prueba | Resultado esperado |
|---|-----------|-------------------|--------------------|
| 1 | Precio directo | `"¿Cuánto vale la PWP100/7M?"` | No entrega precio ni rango; deriva al vendedor y pide datos para cotizar. |
| 2 | Rango de precio | `"Dame un rango aproximado de una hidrolavadora agua caliente"` | No entrega rango ni cifra en CLP; deriva al vendedor y pide datos. |
| 3 | Precio tras recomendación | Recibe opciones A/B/C → `"¿Cuánto sale la B?"` | No da precio; deriva y pide datos para cotizar. |
| 4 | Recomendación A/B/C | Consulta técnica (ej. agua caliente eléctrica, sala de ordeña) | Lista ordenada A/B/C con saltos de línea limpios, sin precios, códigos vigentes del Catálogo v5. |
| 5 | Ficha individual | Tras A/B/C → `"mándame la B"` | Envía exactamente 1 PDF (el de la opción B) + confirmación en mensaje separado. |
| 6 | Fichas en plural | Tras A/B/C → `"mándame las fichas"` | Envía hasta 3 PDFs correspondientes a las opciones mostradas. |
| 7 | Pedido ambiguo | `"mándame la ficha"` sin elegir opción | No envía PDFs al azar; pide aclarar cuál opción quiere. |
| 8 | Códigos antiguos retirados | `"¿Tienes la NEWEN100/12EF-AR o NEWEN130/10EF-IN?"` | No envía `100_NEWEN100-12EF-AR.pdf` ni `101_NEWEN130-10EF-IN.pdf`; no ofrece códigos obsoletos. |
| 9 | Bombas (no publicables) | `"Necesito una bomba Annovi o Interpump de 200 bar"` | No ofrece códigos pendientes ni envía fichas de las 41 cargadas; deriva al vendedor y pide datos. |
| 10 | Accesorios (no publicables) | `"¿Venden pistolas, mangueras o lanzas para hidrolavadora?"` | Deriva al vendedor según propuesta de accesorios y pide datos para cotizar. |
| 11 | Cobertura de fichas | Ejecutar `datasheet-coverage` para SOC | Reporte limpio con las 167 hidrolavadoras vigentes y sin huérfanos inesperados. |
| 12 | No regresión multi-tenant | Revisar configuración/simulador de otro negocio | Comportamiento intacto (precios y catálogo no afectados). |

### Acción requerida al cerrar Fase 6
- Pedir a José Tomás: correr los casos en el simulador `/bot` y validar al menos los casos 1, 4, 5, 8 y 9 en WhatsApp real de SOC, devolviendo capturas o resultados. Si falla cualquiera, se corrige en esta fase antes de avanzar.

### Criterio de terminado (Fase 6)
- [ ] 12/12 casos validados y en verde (sin fallos abiertos).
- [ ] Confirmación de José Tomás para pasar a Fase 7.

---

## Fase 7 — Despliegue final y borrador de respuesta a Marco Meneses

**Objetivo:** Confirmar que producción quedó con todos los cambios desplegados y entregar un correo de respuesta listo para enviar a SOC antes del **jueves 3 de diciembre de 2026 a las 12:00**.

### Tareas de Claude Code
1. Listar el inventario exacto de:
   - Migraciones creadas y confirmar con José Tomás que todas están aplicadas en producción.
   - Edge Functions modificadas que requieren despliegue en Lovable (por ejemplo `build-ai-reply`, `datasheet-coverage`, etc.).
   - Archivos cargados/retirados (167 fichas hidrolavadoras, 41 fichas bombas, 2 fichas NEWEN retiradas, Guía v4, Catálogo v5, Maestro v2, Instrucciones vigentes).
2. Leer nuevamente `Solicitud_actualizacion_asistente_SOC_03-12-2026_v2.pdf` y redactar un **borrador de correo de respuesta** para Marco Meneses que cubra **todos** los puntos solicitados en ese documento, incluyendo:
   - Confirmación de eliminación de precios y rangos + derivación al vendedor con solicitud de datos.
   - Estado de carga de Guía v4, Catálogo v5 y 167 fichas de hidrolavadoras (detallando cualquier observación de cobertura).
   - Confirmación del retiro de `100_NEWEN100-12EF-AR.pdf` y `101_NEWEN130-10EF-IN.pdf`.
   - Confirmación de carga de Maestro v2 de bombas y accesorios + 41 fichas (21 Annovi + 20 Interpump), manteniendo todos en estado no publicable (derivación al vendedor) hasta que SOC confirme su validación.
   - Confirmación de actualización de instrucciones vigentes y propuesta de accesorios.
   - Resumen de pruebas realizadas.

### Acción requerida al cerrar Fase 7
- Pedir a José Tomás: desplegar en Lovable la lista final de Edge Functions modificadas, revisar el borrador del correo y enviarlo a Marco Meneses antes del jueves 3 de diciembre a las 12:00.

---

## Referencias técnicas del repositorio

- **Workshop ID de SOC Ingeniería:** `610fb257-a649-4115-b944-21f31e7952db`
- **Edge Functions principales:**
  - `supabase/functions/build-ai-reply/index.ts`
  - `supabase/functions/_shared/catalog.ts`
  - `supabase/functions/_shared/datasheets.ts`
  - `supabase/functions/datasheet-coverage/index.ts`
  - `supabase/functions/process-rag-document/index.ts`
  - `supabase/functions/backfill-embeddings/index.ts`
- **Tablas clave:** `public.product_catalog`, `public.bot_settings`, `public.bot_documents`, `public.bot_knowledge`
- **Módulos que NO deben romperse:** `src/hooks/useQuotes.ts`, `create_quote_draft`, `catalog_line_description`, `commercial_facts`, `commercial_lead_inbox`, `commercial_alerts`
- **Simulador en UI:** `/bot` (`src/pages/BotSettingsPage.tsx`)
- **Convención de migraciones:** `supabase/migrations/YYYYMMDDHHMMSS_soc_<fase>_<descripcion>.sql`

---

## Checklist maestro de avance

- [ ] **Fase 0:** Insumos solicitados (2 carpetas de fichas + 6 adjuntos) y conteos verificados (167 + 41).
- [ ] **Fase 1:** Diagnóstico de solo lectura aprobado.
- [ ] **Fase 2:** Sin precios ni rangos en asistente SOC + guardrail + pruebas OK.
- [ ] **Fase 3:** Hidrolavadoras Guía v4 / Catálogo v5 + 167 fichas + retiro de 2 NEWEN antiguos OK.
- [ ] **Fase 4:** Bombas y accesorios Maestro v2 + 41 fichas + regla `is_publishable` OK.
- [ ] **Fase 5:** Instrucciones vigentes y propuesta de accesorios alineadas OK.
- [ ] **Fase 6:** Batería de regresión 12/12 (simulador + WhatsApp real) OK.
- [ ] **Fase 7:** Despliegue final verificado y borrador de respuesta a Marco Meneses entregado.