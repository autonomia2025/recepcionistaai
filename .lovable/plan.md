# Plan: documento de trabajo por fases para la actualización del bot de SOC Ingeniería

Crear `docs/SOC_ACTUALIZACION_PLAN.md`: un plan por fases, pensado para ejecutarse con Claude Code, basado en el correo de Marco Meneses (fecha límite: jueves 3-dic-2026, 12:00).

## Reglas de trabajo para Claude Code (al inicio del documento)
- Claude Code NO toca la base de datos. Todo cambio de datos o estructura va como archivo de migración en `supabase/migrations/`; luego se detiene y pide a José Tomás que la aplique en Lovable.
- Al terminar cada fase, o cuando necesite algo (archivos, despliegue de funciones, migración, prueba en WhatsApp), se detiene y lo pide con un bloque fijo `ACCIÓN REQUERIDA DE JOSÉ TOMÁS` indicando qué hacer y cómo confirmarle.
- No avanza a la siguiente fase sin confirmación explícita.
- Solo afecta al negocio SOC Ingeniería (`610fb257-a649-4115-b944-21f31e7952db`); los demás negocios no cambian.
- Cada fase tiene criterio de "terminado" y lista de pruebas.

## Fases
0. **Solicitar las dos carpetas de fichas** (primer paso obligatorio): pedir "Fichas hidrolavadoras (167)" y "Fichas Bombas (41: 21 Annovi + 20 Interpump)" de OneDrive "16. Actualización Bot", más los adjuntos (guía v4, catálogo v5, maestro bombas v2, propuesta accesorios, instrucciones vigentes, PDF de solicitud). Verificar cantidades antes de seguir.
1. **Diagnóstico sin cambios**: leer `build-ai-reply`, `_shared/catalog.ts`, `_shared/datasheets.ts`, `product_catalog`, `bot_documents`; listar dónde se generan precios (bloque `PRECIOS OFICIALES`, rangos) y cómo se resuelven fichas. Entregar informe y pedir aprobación.
2. **Sin precios ni rangos**: desactivar para SOC el bloque de precios, quitar rangos del prompt, respuesta ante consulta de precio = derivar al vendedor y pedir datos para cotizar (nombre, uso, ciudad, teléfono). Validación posterior que borre cualquier cifra en CLP que se cuele. Pruebas: "¿cuánto vale…?", "dame un rango", "precio de la B".
3. **Hidrolavadoras vigentes**: migración que actualiza `product_catalog` desde guía v4 / catálogo v5; retirar `100_NEWEN100-12EF-AR.pdf` y `101_NEWEN130-10EF-IN.pdf` (y códigos antiguos); cargar las 167 fichas y vincular `datasheet_file`. Reporte de fichas sin código y códigos sin ficha.
4. **Bombas y accesorios**: migración con tabla/columnas del maestro v2 incluyendo marca "publicable". Regla: solo se ofrecen productos publicables; hoy todos están pendientes, así que toda consulta de bombas/accesorios se deriva al vendedor. Cargar 41 fichas sin enviarlas mientras no sean publicables.
5. **Instrucciones del asistente**: alinear el system prompt de SOC con `Instrucciones_vigentes_asistente_SOC.txt` y la propuesta de accesorios, sin romper formato A/B/C ni envío de fichas.
6. **Regresión completa**: batería en `/rag-diagnostics` + pruebas reales por WhatsApp (recomendación, "la B" envía 1 ficha, "las fichas" hasta 3, sin precios, bombas derivadas, NEWEN antiguos ya no aparecen).
7. **Despliegue y respuesta al cliente**: pedir despliegue de funciones cambiadas y redactar borrador de respuesta a Marco con los puntos del PDF.

## Detalles técnicos
- Plantilla del bloque de solicitud y checklist por fase incluidas en el documento.
- Migraciones nombradas `YYYYMMDDHHMMSS_soc_<fase>.sql`, idempotentes, filtradas por `workshop_id`.
- Agregar una línea en `AGENTS.md` apuntando al documento.
