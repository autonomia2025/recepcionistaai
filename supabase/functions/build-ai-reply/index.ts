import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  type DatasheetDocument,
  extractProductCodes,
  normalizeProductCode,
  isReservedDatasheet,
  resolvePdfDatasheets,

} from "../_shared/datasheets.ts";
import {
  type CatalogRow,
  extractKnownCodes,
  fetchCatalogBlock,
  fetchCatalogBySkus,
  fetchCatalogSkuSet,
  fetchRetiredSkus,
  findInventedCodes,
  findInventedCodesStrict,
  findRetiredOffers,
  formatCatalogLine,
  formatCatalogLineWithoutPrice,
  mapMotorType,
  mapWaterType,
  mergeKnownCodes,
  retiredNotice,
  retiredReply,
} from "../_shared/catalog.ts";
import {
  asksForHuman,
  asksForPrice,
  enforceNoPrices,
  quoteDataRequested,
  redactPrices,
} from "../_shared/priceGuard.ts";
import { parseFeatures } from "../_shared/features.ts";
import {
  allowedPartCodes,
  buildPartsContext,
  detectPartsRequest,
  fetchParts,
  findForbiddenParts,
  machineFromCatalog,
  machineFromText,
  mentionedParts,
  offerableDatasheet,
  type PartRow,
  type PartsContext,
} from "../_shared/parts.ts";
import { buildProductEvents } from "../_shared/productEvents.ts";
import {
  detectZoneFromText,
  fetchWorkshopZones,
  zoneKeys,
  type WorkshopZone,
} from "../_shared/zones.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface BotSettings {
  business_description: string | null;
  services_json: Array<{ name: string; price?: number; description?: string; stock?: number }>;
  faq_json: Array<{ question: string; answer: string }>;
  tone: string | null;
  system_prompt: string | null;
}

interface Workshop {
  id: string;
  name: string;
  booking_url: string | null;
  slug: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  booking_mode: 'with_scheduling' | 'chatbot_only';
}

interface AIReplyResult {
  replies: string[];
  intent: 'agendar' | 'consulta' | 'humano' | 'saludo' | 'otro';
  confidence: number;
  should_handoff: boolean;
  should_send_booking_link: boolean;
  reasoning?: string;
  detected_zone?: string | null;
}

interface KnowledgeMatch {
  id: string;
  content: string;
  file_name: string;
  document_id?: string | null;
  similarity?: number;
  score?: number;
  codeHit?: boolean;
}

// Sanitize a keyword for safe use in PostgREST ilike filters
function sanitizeKeyword(str: string): string {
  // Remove characters that break PostgREST .or() parsing: commas, parens, dots, percent, underscores
  return str.replace(/[%_\\(),."']/g, '').trim();
}

// Use AI chat model to expand query into better search keywords
async function expandQueryWithAI(
  lovableApiKey: string,
  query: string
): Promise<string[]> {
  try {
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-lite',
        messages: [
          {
            role: 'system',
            content: `Eres un experto en expansión de consultas de búsqueda. Dado un mensaje de usuario, genera una lista de 8-15 PALABRAS INDIVIDUALES (no frases) relevantes para buscar en una base de conocimiento de productos/servicios.
REGLAS ESTRICTAS:
- Responde SOLO con un JSON array de strings
- Cada string debe ser UNA SOLA PALABRA (sin espacios)
- Incluye: el término original, sinónimos, variaciones sin acento, términos técnicos relacionados
- NO incluyas artículos, preposiciones ni palabras menores a 3 caracteres
- Ejemplo correcto: ["hidrolavadora","hidrolavadoras","presion","limpieza","karcher","agua","industrial"]
- Ejemplo INCORRECTO: ["máquina hidrolavadora","equipo de limpieza"]`
          },
          { role: 'user', content: query }
        ],
        max_tokens: 300,
      }),
    });

    if (!response.ok) {
      console.error('Query expansion failed:', response.status);
      return [];
    }

    const result = await response.json();
    const content = result.choices?.[0]?.message?.content?.trim();
    if (!content) return [];

    // Robust JSON extraction: find the array in the response
    let parsed = content;
    // Remove markdown code blocks
    if (parsed.includes('```')) {
      parsed = parsed.replace(/```json?\n?/g, '').replace(/```\n?$/g, '').trim();
    }
    // Try to find JSON array in the text
    const arrayMatch = parsed.match(/\[[\s\S]*?\]/);
    if (!arrayMatch) {
      console.warn('No JSON array found in AI response, extracting words manually');
      // Fallback: extract quoted words
      const wordMatches = content.match(/"([^"]+)"/g);
      if (wordMatches) {
        return wordMatches.map((w: string) => w.replace(/"/g, '').toLowerCase().trim()).filter((w: string) => w.length > 2);
      }
      return [];
    }

    try {
      const keywords = JSON.parse(arrayMatch[0]);
      if (Array.isArray(keywords)) {
        // Split any multi-word entries into individual words and flatten
        const singleWords: string[] = [];
        for (const k of keywords) {
          const word = String(k).toLowerCase().trim();
          if (word.includes(' ')) {
            // Split multi-word into individual words
            for (const part of word.split(/\s+/)) {
              if (part.length > 2) singleWords.push(part);
            }
          } else if (word.length > 2) {
            singleWords.push(word);
          }
        }
        console.log('AI expanded keywords:', singleWords);
        return singleWords;
      }
    } catch (parseErr) {
      console.warn('JSON parse failed, using regex fallback:', parseErr);
      const wordMatches = content.match(/"([^"]+)"/g);
      if (wordMatches) {
        return wordMatches.map((w: string) => w.replace(/"/g, '').toLowerCase().trim()).filter((w: string) => w.length > 2 && !w.includes(' '));
      }
    }
    return [];
  } catch (e) {
    console.error('Query expansion error:', e);
    return [];
  }
}

// Remove accents from text for accent-insensitive matching
function removeAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function compactText(str: string): string {
  return (str || '').replace(/\s+/g, ' ').trim();
}

// ===== Menu selection detection =====
// A bare "C" answering a lettered menu is a navigation step, never a product
// code or a datasheet follow-up. Detecting it early keeps the whole PDF
// pipeline (SKU extraction, history recovery, delivery guardrails) out of the
// way so the model can simply interpret the chosen option.
// Customers rarely answer with a bare letter: "la B", "opción b", "el numero 2"
// all select an option of the lettered menu.
const MENU_PICK_PREFIX_RE = /^(?:(?:me\s+)?(?:quedo\s+con|llevo|elijo|prefiero|quiero|dame|mandame|enviame)\s+)?(?:la|el|las|los)?\s*(?:opcion|alternativa|numero|letra)?\s*/;

function normalizeMenuPick(messageText: string): string | null {
  const plain = removeAccents((messageText || '').trim().toLowerCase())
    .replace(/[.,!\u00a1?\u00bf)]+$/g, '')
    .replace(/\s+(porfa|por favor|please|gracias)$/g, '')
    .trim();
  const stripped = plain.replace(MENU_PICK_PREFIX_RE, '').trim().toUpperCase();
  return /^[A-Z0-9]$/.test(stripped) ? stripped : null;
}

function extractMenuOptions(botText: string): string[] {
  const options = new Set<string>();
  const optionRe = /(?:^|\n|\s)\*?([A-Za-z0-9])\*?\s*[).:.-]\s+(?=\*?[A-Za-z0-9])/g;
  for (const match of (botText || '').matchAll(optionRe)) {
    options.add(match[1].toUpperCase());
  }
  return [...options];
}

function isMenuSelection(messageText: string, lastBotText: string): boolean {
  const trimmed = normalizeMenuPick(messageText);
  if (!trimmed) return false;

  const options = extractMenuOptions(lastBotText);
  if (options.length < 1) return false;
  return options.includes(trimmed);
}

// ---- Accumulated conversation state -----------------------------------------
// The retrieval query must not depend on how long the last message is. We rebuild
// the requirements the customer has already stated across the whole thread, so
// "D", "sí ese" or a full sentence all produce the same catalog query.
interface ConversationState {
  agua: string | null;
  ambasAguas: boolean;
  motor: string | null;
  uso: string | null;
  specs: string[];
  codes: string[];
}

const USE_CASES = [
  'packing', 'corrales', 'piso industrial', 'pisos industriales', 'camiones', 'camion',
  'maquinaria', 'bodega', 'bodegas', 'agricola', 'lecheria', 'planta', 'faenadora',
  'minera', 'mineria', 'construccion', 'autos', 'lavado de autos', 'establo', 'galpon',
  'sala de ordena', 'ordena',
];

// Customer input is allowed into persistent state only when it has the real SOC
// model shape: letters + digits and at least one slash or hyphen. This prevents
// ordinary quantities such as "120 vacas" from becoming fake product codes.
function extractSocProductCodes(text: string): string[] {
  const candidates = removeAccents(text || '').toUpperCase().match(
    /\b[A-Z]{2,10}[A-Z0-9]*\d[A-Z0-9]*(?:[\/-][A-Z0-9]+)+\b/g,
  ) || [];
  return [...new Set(candidates)];
}

function isPluralDatasheetRequest(text: string): boolean {
  const plain = removeAccents((text || '').toLowerCase());
  return /\b(fichas|pdfs|archivos|adjuntos|documentos|catalogos|folletos|brochures|especificaciones|hojas tecnicas)\b/.test(plain) ||
    /\b(enviame|mandame|pasame|comparte|envia|manda)\s+(las|los|esas|esos|todas|todos)\b/.test(plain);
}

function resolveMenuLetter(text: string, lastBotText: string): string {
  const trimmed = normalizeMenuPick(text);
  if (!trimmed) return text || '';
  const line = (lastBotText || '')
    .split('\n')
    .find(l => new RegExp(`^\\s*\\*?${trimmed}\\*?\\s*[).:.\\-]\\s+\\S`, 'i').test(removeAccents(l)));
  return line ? `${text} ${line}` : (text || '');
}

// Persisted state: what the customer already defined is stored on the
// conversation row, so it survives no matter how short the message window is.
function sanitizeStoredState(raw: unknown): ConversationState {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const asStrArray = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(-10) : [];
  return {
    agua: typeof s.agua === 'string' ? s.agua : null,
    ambasAguas: s.ambasAguas === true,
    motor: typeof s.motor === 'string' ? s.motor : null,
    uso: typeof s.uso === 'string' ? s.uso : null,
    specs: asStrArray(s.specs),
    // Also cleans state written by older deployments (for example
    // "tenemos120" and "120vacas") before it can affect catalog retrieval.
    codes: asStrArray(s.codes).flatMap(extractSocProductCodes),
  };
}

// New information always wins; missing information never erases what was stored.
function mergeConversationState(stored: ConversationState, fresh: ConversationState): ConversationState {
  const merged: ConversationState = {
    agua: fresh.ambasAguas ? null : (fresh.agua ?? stored.agua),
    ambasAguas: fresh.ambasAguas || (fresh.agua ? false : stored.ambasAguas),
    motor: fresh.motor ?? stored.motor,
    uso: fresh.uso ?? stored.uso,
    specs: [...new Set([...stored.specs, ...fresh.specs])].slice(-10),
    codes: [...new Set([...stored.codes, ...fresh.codes])].slice(-10),
  };
  if (merged.ambasAguas) merged.agua = null;
  return merged;
}

function buildConversationState(
  history: Array<{ text: string | null; direction: string }>,
  currentText: string
): ConversationState {
  const state: ConversationState = { agua: null, ambasAguas: false, motor: null, uso: null, specs: [], codes: [] };
  const seq = [...history, { text: currentText, direction: 'inbound' }];
  let lastBot = '';


  for (const m of seq) {
    if (m.direction !== 'inbound') { lastBot = m.text || ''; continue; }
    const resolved = resolveMenuLetter(m.text || '', lastBot);
    const plain = removeAccents(resolved.toLowerCase());

    const HOT_USE_RE = /grasa|grasas|engrasad|aceite|aceites|desengras|hollin|motor(es)?\s+sucios?|cocina|alimento|sanitiz|ordena|lech(e|eria)|vacas?/;
    const COLD_USE_RE = /barro|lodo|polvo|tierra|fachada|vereda|patio|auto(s|movil)?\b|camion|maquinaria\s+agricola/;

    if (/las dos cosas|ambas aguas|agua fria y (agua )?caliente|agua caliente y (agua )?fria|grasa.{0,30}barro|barro.{0,30}grasa/.test(plain)) {
      state.ambasAguas = true;
      state.agua = null;
    } else if (/agua\s+caliente|caliente/.test(plain)) {
      state.agua = 'agua caliente';
      state.ambasAguas = false;
    } else if (/agua\s+fria|\bfria\b/.test(plain)) {
      state.agua = 'agua fría';
      state.ambasAguas = false;
    } else {
      // Inference from the stated use: grease implies hot water, mud/dust implies cold.
      const hot = HOT_USE_RE.test(plain);
      const cold = COLD_USE_RE.test(plain);
      if (hot && cold) {
        state.ambasAguas = true;
        state.agua = null;
      } else if (hot) {
        state.agua = 'agua caliente';
        state.ambasAguas = false;
      } else if (cold) {
        state.agua = 'agua fría';
        state.ambasAguas = false;
      }
    }


    // Every attribute persists once stated: the state is never reset between turns.
    if (/diesel|petroleo/.test(plain)) state.motor = 'motor diésel';
    else if (/bencina|gasolina/.test(plain)) state.motor = 'motor a bencina';
    else if (/trifasic|\b380\s?v?\b/.test(plain)) state.motor = 'eléctrica 380V trifásica';
    else if (/monofasic|\b220\s?v?\b/.test(plain)) state.motor = 'eléctrica 220V monofásica';


    for (const u of USE_CASES) if (plain.includes(u)) state.uso = u;

    const specs = resolved.match(/\b\d{2,4}\s?(bar|psi|l\/min|lpm|hp|kw)\b/gi);
    if (specs) for (const s of specs) if (!state.specs.includes(s)) state.specs.push(s);

    for (const c of extractSocProductCodes(resolved)) if (!state.codes.includes(c)) state.codes.push(c);
  }

  return state;
}

// The query is built from the accumulated state; the current message is appended
// only when it carries its own words. Empty state → behave exactly as before.
function buildRetrievalQuery(state: ConversationState, currentText: string): string {
  const parts: string[] = [];
  if (state.ambasAguas) parts.push('agua caliente agua fría ambas familias');
  if (state.agua) parts.push(state.agua);
  if (state.motor) parts.push(state.motor);
  if (state.uso) parts.push(state.uso);
  parts.push(...state.specs.slice(-2));
  parts.push(...state.codes.slice(-3));

  const current = (currentText || '').trim();
  const hasOwnWords = removeAccents(current.toLowerCase())
    .split(/\s+/)
    .some(w => w.replace(/[^a-z0-9/-]/g, '').length > 2);
  if (hasOwnWords) parts.push(current);

  const query = [...new Set(parts)].join(' ').trim();
  return query || current;
}


// Only a claim that the file is being delivered RIGHT NOW is a false promise.
// Inviting the customer to ask for it ("copia y pega el código y te llega su
// ficha") is legitimate sales copy and must survive untouched.
const DELIVERY_CLAIM_RE = /(te\s+(la\s+|lo\s+|los\s+|las\s+)?(adjunto|envio|env[ií]o|mando|dejo|comparto|paso)\b|aqui\s+(va|te\s+va|tienes)\s+(la|el|tu)\s+(ficha|pdf|archivo|documento)|adjunto\s+(la|el|las|los)\s+(ficha|pdf|archivo|documento)|(ficha|pdf|archivo|documento)\s+adjunt[oa]|ya\s+te\s+(la|lo)\s+(envie|mande|adjunte)|procede\s+a\s+enviar)/i;

// Invitations / conditional offers: not a delivery claim.
const DELIVERY_INVITATION_RE = /(te\s+parece\s+si|quieres\s+que\s+te|te\s+gustaria\s+que|si\s+quieres\s+te|copia\s+y\s+pega|escribeme|escribe\s+el|env[ií]ame\s+el|ind[ií]came\s+el|si\s+(la|lo)\s+(necesitas|quieres|requieres)|puedes\s+pedir|pidemela|te\s+llega|te\s+la\s+hago\s+llegar|con\s+gusto\s+te\s+la)/i;

// Split a reply into sentences so a single offending clause can be removed
// without discarding the rest of the recommendation.
function stripDeliveryClaims(reply: string): string {
  // Keep separators as tokens. Removing one sentence must never reconstruct or
  // compact the complete answer, because that destroys lettered WhatsApp lists.
  const parts = (reply || '').split(/(\n+|(?<=[.!?🙌📄👍])\s+)/);
  const cleaned = parts.map(part => {
    if (/^(\n+|\s+)$/.test(part)) return part;
    const plain = removeAccents(part);
    if (!DELIVERY_CLAIM_RE.test(plain)) return part;
    return DELIVERY_INVITATION_RE.test(plain) ? part : '';
  }).join('');

  return cleaned
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function selectedMenuOptionText(messageText: string, lastBotText: string): string | null {
  const trimmed = normalizeMenuPick(messageText);
  if (!trimmed) return null;
  return removeAccents(lastBotText || '').match(
    new RegExp(`(?:^|\\n|\\s)\\*?${trimmed}\\*?\\s*[).:.\\-]\\s+([\\s\\S]*?)(?=(?:\\n|\\s)\\*?[A-Za-z0-9]\\*?\\s*[).:.\\-]\\s+|$)`, 'i')
  )?.[1] || null;
}

function extractSelectedMenuProductCode(messageText: string, lastBotText: string): string | null {
  const selectedOption = selectedMenuOptionText(messageText, lastBotText);
  if (!selectedOption) return null;
  // Keep only the SKU part of the option line: the specs that follow ("— 120 bar
  // · 11 L/min") merge into bogus codes such as "PWSB120/11M120".
  const skuPart = selectedOption.split(/[—–\n]|\s-\s/)[0];
  return extractProductCodes(skuPart)[0] || extractProductCodes(selectedOption)[0] || null;
}

function selectRepresentativeRows(rows: CatalogRow[], count = 3): CatalogRow[] {
  if (rows.length <= count) return rows;
  const indexes = count === 3 ? [0, Math.floor((rows.length - 1) / 2), rows.length - 1] : [0, rows.length - 1];
  return [...new Map(indexes.map(index => [rows[index].sku_normalized, rows[index]])).values()];
}

function formatRecommendationLine(row: CatalogRow, letter: string): string {
  const specs = [
    row.pressure_bar ? `${row.pressure_bar} bar` : null,
    row.flow_lmin ? `${row.flow_lmin} L/min` : null,
  ].filter(Boolean).join(' · ');
  return `${letter}) *${row.sku}*${specs ? ` — ${specs}` : ''}`;
}


function firstMatch(text: string, patterns: RegExp[]): string | null {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    const value = match?.[1]?.trim();
    if (value) return compactText(value).replace(/[|#]+$/g, '').trim();
  }
  return null;
}

function buildDocumentedProductReply(match: KnowledgeMatch): string {
  const text = compactText(match.content || '');
  const code = firstMatch(text, [
    /(?:SKU|C[ÓO]DIGO)\s*[:|]?\s*([A-Z0-9][A-Z0-9\/\-.]{3,40})/i,
    /\b(SOC\d+[A-Z0-9\/-]*)\b/i,
  ]);
  const name = firstMatch(text, [
    /Nombre del Producto:\s*([^|]{8,140})/i,
    /(Hidrolavadora[^|.]{8,140})/i,
    /\*?SKU:\s*[A-Z0-9\/\-.]+\s+([^|.]{8,120})/i,
  ]);

  const bullets: string[] = [];
  const tableSpecs = text.match(/\b(SOC\d+[A-Z0-9\/-]*)\s*-\s*(\d+\/\d+)\s+(\d+)\s+-\s+(\d+)/i);
  if (tableSpecs) {
    if (!code) bullets.push(`Código: ${tableSpecs[1]}`);
    bullets.push(`Presión: ${tableSpecs[2]} bar/PSI`);
    bullets.push(`Caudal: ${tableSpecs[3]} L/min`);
    bullets.push(`Potencia: ${tableSpecs[4]} HP`);
  }

  const model = firstMatch(text, [/MODELO:\s*([^:|]{2,80})(?=\s*\||\s+[A-ZÁÉÍÓÚÑ ]{3,}:|$)/i]);
  const power = firstMatch(text, [/ALIMENTACI[ÓO]N:\s*([^:|]{2,80})(?=\s*\||\s+[A-ZÁÉÍÓÚÑ ]{3,}:|$)/i]);
  const fuel = firstMatch(text, [/CONSUMO COMBUSTIBLE:\s*([^:|]{2,80})(?=\s*\||\s+[A-ZÁÉÍÓÚÑ ]{3,}:|$)/i]);
  const description = firstMatch(text, [/Descripci[óo]n:\s*([^|]{40,280})/i]);

  // Prices are always expressed as a documented range, never a closed figure.
  const clp = (value: string) => Number(value.replace(/\D/g, '')).toLocaleString('es-CL');
  const rangeMin = firstMatch(text, [/Rango m[íi]nimo \(CLP neto\):\s*([\d.,]{4,15})/i]);
  const rangeMax = firstMatch(text, [/Rango m[áa]ximo \(CLP neto\):\s*([\d.,]{4,15})/i]);
  const listPrice = firstMatch(text, [/Precio \(CLP\):\s*([\d.,]{4,15})/i]);

  if (model) bullets.unshift(`Modelo: ${model}`);
  if (power) bullets.push(`Alimentación: ${power}`);
  if (fuel) bullets.push(`Consumo combustible: ${fuel}`);
  if (rangeMin && rangeMax) bullets.push(`Precio referencial: $${clp(rangeMin)} a $${clp(rangeMax)} neto`);
  else if (listPrice) bullets.push(`Valor referencial aprox.: $${clp(listPrice)} neto`);
  if (description && bullets.length < 6) bullets.push(description);


  const uniqueBullets = [...new Set(bullets)].slice(0, 6);
  const header = code || name ? `Encontré información para *${code || name}*:` : `Encontré información documentada en *${match.file_name}*:`;

  return `*Sí, ese modelo está documentado ✅*\n\n${header}\n${name && code ? `• Producto: ${name}\n` : ''}${uniqueBullets.map(b => `• ${b}`).join('\n')}\n\n¿Quieres que te ayude con la cotización o disponibilidad según tu zona?`;
}

// AI-enhanced keyword search: expand query with AI then use ILIKE
// deno-lint-ignore no-explicit-any
async function keywordSearchKnowledge(
  supabase: any,
  lovableApiKey: string,
  workshopId: string,
  query: string
): Promise<KnowledgeMatch[]> {
  // 0a. Skip RAG only on pure greetings with no accumulated requirements. The
  //     caller already merges the conversation state into the query, so length
  //     alone never disqualifies a search.
  const GREETING_RE = /^(hola+|holi|buenas?(\s+(dias|tardes|noches))?|buen\s+dia|hey+|que\s+tal|qtal|saludos|gracias|muchas\s+gracias|ok|okay|listo|si+|no+|👍|👋|🙏)[\s!¡?¿.,]*$/i;
  const normalizedQuery = (query || '').trim();
  if (!normalizedQuery || GREETING_RE.test(normalizedQuery)) {
    console.log('RAG skipped: low-signal/greeting message');
    return [];
  }


  // 0. Detect product codes in query (e.g. W186, NPM-GR, HHP4150, SOC200/41EC)
  // Must mix letters AND digits to avoid matching common Spanish words like "necesito".
  const productCodeRe = /\b[A-Za-z][A-Za-z0-9\-\/]{2,20}\b/g;
  const rawCodes = query.match(productCodeRe) || [];
  const cleanCodes = rawCodes
    .filter(c => /[A-Za-z]/.test(c) && /[0-9]/.test(c)) // must contain at least one letter AND one digit
    .map(c => sanitizeKeyword(c))
    .filter(c => c.length >= 3);
  if (cleanCodes.length > 0) {
    console.log('Product codes detected:', cleanCodes);
  }

  // 1. Get AI-expanded keywords.
  //    Skip the expansion call when the query already carries product codes or is
  //    long enough to have its own keywords: it saves ~1-2s of latency per reply.
  const t0 = Date.now();
  const skipExpansion = cleanCodes.length > 0 || query.trim().split(/\s+/).length >= 6;
  const aiKeywords = skipExpansion ? [] : await expandQueryWithAI(lovableApiKey, query);
  if (!skipExpansion) console.log('Query expansion took', Date.now() - t0, 'ms');

  // 2. Also extract basic keywords from original query as fallback
  const stopWords = ['el', 'la', 'los', 'las', 'un', 'una', 'de', 'del', 'en', 'con', 'que', 'es', 'y', 'a', 'para', 'por', 'me', 'mi', 'te', 'se', 'lo', 'le', 'su', 'nos', 'al', 'hola', 'buenos', 'dias', 'buenas', 'tardes', 'noches', 'quiero', 'saber', 'sobre', 'necesito', 'busco', 'tienen', 'hay'];
  const basicKeywords = query
    .toLowerCase()
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.includes(word))
    .slice(0, 5);

  // 3. Also add accent-free versions
  const accentFree: string[] = [];
  for (const k of [...aiKeywords, ...basicKeywords]) {
    const noAccent = removeAccents(k);
    if (noAccent !== k) accentFree.push(noAccent);
  }

  // 4. Merge, deduplicate, sanitize - product codes first for priority
  const allKeywords = [...new Set([...cleanCodes, ...aiKeywords, ...basicKeywords, ...accentFree])]
    .map(k => sanitizeKeyword(k))
    .filter(k => k.length > 2 && !k.includes(' '))
    .slice(0, 20);

  if (allKeywords.length === 0) return [];

  console.log('Searching knowledge with sanitized keywords:', allKeywords);

  // Build safe OR filter - each keyword is a single word, no spaces
  const orFilter = allKeywords.map(k => `content.ilike.%${k}%`).join(',');

  try {
    const { data, error } = await supabase
      .from('bot_knowledge')
      .select('id, content, file_name, document_id')
      .eq('workshop_id', workshopId)
      .or(orFilter)
      .limit(40);

    if (error) {
      console.error('Knowledge search error:', error);
      // Fallback: try with just the first 3 basic keywords
      if (basicKeywords.length > 0) {
        console.log('Retrying with basic keywords only...');
        const fallbackFilter = basicKeywords.slice(0, 3).map(k => `content.ilike.%${sanitizeKeyword(k)}%`).join(',');
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('bot_knowledge')
          .select('id, content, file_name, document_id')
          .eq('workshop_id', workshopId)
          .or(fallbackFilter)
          .limit(15);
        
        if (!fallbackError && fallbackData) {
          console.log('Fallback search returned', fallbackData.length, 'matches');
          return fallbackData as KnowledgeMatch[];
        }
      }
      return [];
    }

    const rawMatches = (data || []) as KnowledgeMatch[];
    if (rawMatches.length === 0) return [];

    // Score each chunk by how many distinct keywords/codes it contains.
    // Product codes count 3x because they are the strongest relevance signal.
    const codeSet = new Set(cleanCodes.map(c => c.toLowerCase()));
    const kwSet = new Set(allKeywords.map(k => k.toLowerCase()).filter(k => !codeSet.has(k)));

    const scored = rawMatches.map(m => {
      const lower = removeAccents((m.content || '').toLowerCase());
      let score = 0;
      let codeHit = false;
      for (const code of codeSet) {
        if (lower.includes(code)) { score += 3; codeHit = true; }
      }
      for (const kw of kwSet) {
        if (lower.includes(kw)) score += 1;
      }
      return { match: m, score, codeHit };
    });

    // If query had product codes, keep only chunks that mention at least one code.
    const filtered = codeSet.size > 0 && scored.some(s => s.codeHit)
      ? scored.filter(s => s.codeHit)
      : scored.filter(s => s.score >= 2); // need ≥2 keyword hits to be considered relevant

    const final = (filtered.length > 0 ? filtered : scored)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(s => ({ ...s.match, score: s.score, codeHit: s.codeHit }));

    console.log(
      `AI-enhanced search: ${rawMatches.length} raw → ${final.length} ranked (codes:${codeSet.size}, kws:${kwSet.size})`
    );
    console.log('Top RAG matches:', final.map(m => ({ file: m.file_name, score: m.score, codeHit: m.codeHit, preview: (m.content || '').slice(0, 140) })));
    return final;
  } catch (searchErr) {
    console.error('Search execution error:', searchErr);
    return [];
  }
}

// ---- Semantic (vector) search ------------------------------------------------
// bot_knowledge.embedding is vector(768); we ask the gateway for 768 dims so the
// query vector matches the stored ones and the HNSW index is used.
const EMBEDDING_MODEL = 'openai/text-embedding-3-small';
const EMBEDDING_DIMS = 768;

async function embedQuery(lovableApiKey: string, text: string): Promise<number[] | null> {
  try {
    const res = await fetch('https://ai.gateway.lovable.dev/v1/embeddings', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${lovableApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: EMBEDDING_MODEL, input: text.slice(0, 8000), dimensions: EMBEDDING_DIMS }),
    });
    if (!res.ok) {
      console.error('Query embedding failed:', res.status, await res.text());
      return null;
    }
    const json = await res.json();
    const vec = json?.data?.[0]?.embedding;
    return Array.isArray(vec) && vec.length === EMBEDDING_DIMS ? vec : null;
  } catch (err) {
    console.error('Query embedding error:', err);
    return null;
  }
}

// deno-lint-ignore no-explicit-any
async function semanticSearchKnowledge(
  supabase: any,
  lovableApiKey: string,
  workshopId: string,
  query: string,
  limit = 5
): Promise<KnowledgeMatch[]> {
  const t0 = Date.now();
  const vector = await embedQuery(lovableApiKey, query);
  if (!vector) return [];
  try {
    const { data, error } = await supabase.rpc('match_bot_knowledge', {
      query_embedding: `[${vector.join(',')}]`,
      p_workshop_id: workshopId,
      match_threshold: 0.35,
      match_count: limit,
    });
    if (error) {
      console.error('Semantic search error:', error);
      return [];
    }
    const matches = (data || []) as Array<{ id: string; content: string; file_name: string; similarity: number }>;
    console.log(
      `Semantic search: ${matches.length} matches in ${Date.now() - t0}ms`,
      matches.map(m => ({ file: m.file_name, sim: Number(m.similarity?.toFixed?.(3) ?? m.similarity) }))
    );
    return matches.map(m => ({
      id: m.id,
      content: m.content,
      file_name: m.file_name,
      document_id: undefined,
      score: 0,
      codeHit: false,
      semantic: true,
      similarity: m.similarity,
      // deno-lint-ignore no-explicit-any
    })) as any as KnowledgeMatch[];
  } catch (err) {
    console.error('Semantic search execution error:', err);
    return [];
  }
}

// Hybrid search: keyword/ILIKE first (exact SKUs win), semantic as complement
// so that a client wording that does not literally match the documents still
// retrieves context instead of leaving the model to improvise.
// deno-lint-ignore no-explicit-any
async function searchKnowledge(
  supabase: any,
  lovableApiKey: string,
  workshopId: string,
  query: string
): Promise<KnowledgeMatch[]> {
  const keywordMatches = await keywordSearchKnowledge(supabase, lovableApiKey, workshopId, query);

  // Exact product-code hits are authoritative; don't dilute them.
  const hasCodeHit = keywordMatches.some((m) => (m as { codeHit?: boolean }).codeHit);
  if (hasCodeHit && keywordMatches.length >= 3) return keywordMatches;

  // Length is never a reason to skip retrieval: the query already carries the
  // accumulated conversation state, so even a one-letter turn searches properly.
  const normalized = (query || '').trim();
  if (!normalized) return keywordMatches;


  const semanticMatches = await semanticSearchKnowledge(
    supabase,
    lovableApiKey,
    workshopId,
    normalized,
    keywordMatches.length === 0 ? 6 : 4
  );
  if (semanticMatches.length === 0) return keywordMatches;

  const seen = new Set(keywordMatches.map((m) => m.id));
  const merged = [...keywordMatches];
  for (const m of semanticMatches) {
    if (!seen.has(m.id)) {
      seen.add(m.id);
      merged.push(m);
    }
  }
  console.log(`Hybrid RAG: ${keywordMatches.length} keyword + ${semanticMatches.length} semantic → ${merged.length} total`);
  return merged.slice(0, 8);
}



serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const authSupabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // Dry run (SUPERADMIN only): used by the regression script. The history,
  // stored state and contact zone come in the request and nothing is written
  // to the database; the reply is computed exactly as in a real turn.
  let isDryRun = false;

  try {
    const {
      conversation_id, workshop_id, message_text, contact_name,
      dry_run, history: dryRunHistory, bot_state: dryRunBotState, contact_zone: dryRunContactZone,
    } = await req.json();
    isDryRun = dry_run === true;

    if ((!conversation_id && !isDryRun) || !workshop_id || !message_text) {
      return new Response(JSON.stringify({
        error: 'Missing required fields: conversation_id, workshop_id, message_text'
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const isServiceRole = authHeader === `Bearer ${supabaseServiceKey}`;
    let authData = null;

    if (!isServiceRole) {
      const { data, error: authError } = await authSupabase.auth.getUser();
      if (authError || !data?.user) {
        console.error('Auth error:', authError);
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      authData = data;
    }

    // Security check: only allow if it's service role or the owner of the workshop
    if (!isServiceRole && authData?.user) {
      const { data: profile, error: profileError } = await authSupabase
        .from('profiles')
        .select('workshop_id, role')
        .eq('id', authData.user.id)
        .single();

      if (profileError || !profile) {
        return new Response(JSON.stringify({ error: 'Profile not found' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // SUPERADMIN can simulate any workshop; others must match their own
      if (profile.role !== 'SUPERADMIN' && profile.workshop_id !== workshop_id) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (isDryRun && profile.role !== 'SUPERADMIN') {
        return new Response(JSON.stringify({ error: 'Forbidden: dry_run requires SUPERADMIN' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    } else {
      console.log('Service role or direct internal call detected, bypassing profile check');
    }

    console.log('Building AI reply for:', { conversation_id, workshop_id, message_text: message_text.substring(0, 50) });

    // Get workshop info
    const { data: workshop, error: workshopError } = await supabase
      .from('workshops')
      .select('id, name, booking_url, slug, phone, address, city, booking_mode, features')
      .eq('id', workshop_id)
      .single();

    if (workshopError || !workshop) {
      console.error('Workshop not found:', workshopError);
      return new Response(JSON.stringify({ error: 'Workshop not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get bot settings for this workshop
    const { data: botSettings, error: botError } = await supabase
      .from('bot_settings')
      .select('business_description, services_json, faq_json, tone, system_prompt, send_pdf_datasheets')
      .eq('workshop_id', workshop_id)
      .single();

    if (botError) {
      console.log('Bot settings not found, using defaults');
    }

    const settings: BotSettings = {
      business_description: botSettings?.business_description || `${workshop.name} es un negocio.`,
      services_json: (botSettings?.services_json as BotSettings['services_json']) || [],
      faq_json: (botSettings?.faq_json as BotSettings['faq_json']) || [],
      tone: botSettings?.tone || 'professional',
      system_prompt: botSettings?.system_prompt || null,
    };

    // Validate conversation belongs to workshop if it exists
    const { data: conversation } = isDryRun
      ? { data: { workshop_id, contact_id: null, assigned_to_user_id: null, bot_state: dryRunBotState ?? {} } }
      : await supabase
        .from('conversations')
        .select('workshop_id, contact_id, assigned_to_user_id, bot_state')
        .eq('id', conversation_id)
        .maybeSingle();


    if (conversation?.workshop_id && conversation.workshop_id !== workshop_id) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Load contact zone (for zone-detection feature)
    let contactRecord: { id: string; zone: string | null } | null = null;
    if (conversation?.contact_id) {
      const { data: c } = await supabase
        .from('contacts')
        .select('id, zone')
        .eq('id', conversation.contact_id)
        .maybeSingle();
      if (c) contactRecord = c as { id: string; zone: string | null };
    }
    if (isDryRun) {
      contactRecord = { id: 'dry-run', zone: typeof dryRunContactZone === 'string' ? dryRunContactZone : null };
    }
    const workshopFeatures = parseFeatures((workshop as any).features);
    // hide_prices: the bot never gives prices or ranges. Off (default) = every
    // branch below behaves exactly as before.
    const hidePrices = workshopFeatures.hide_prices;
    const strictCodes = workshopFeatures.commercial;
    const formatCatalogRow = hidePrices ? formatCatalogLineWithoutPrice : formatCatalogLine;
    const officialBlockName = hidePrices ? 'EQUIPO CONSULTADO' : 'PRECIOS OFICIALES';
    const withoutPrices = (text: string) => (hidePrices ? redactPrices(text) : text);
    const zoneDetectionEnabled = workshopFeatures.zones;
    const workshopZones: WorkshopZone[] = zoneDetectionEnabled
      ? await fetchWorkshopZones(supabase, workshop_id)
      : [];
    const zoneKeyList = zoneKeys(workshopZones);
    const zoneKeyUnion = zoneKeyList.map(key => `"${key}"`).join(' | ');
    const needsZone = zoneDetectionEnabled && contactRecord && !contactRecord.zone;

    // Conversation history (last 10 messages, oldest first)
    const { data: messageRows, error: messagesError } = isDryRun
      ? {
        data: (Array.isArray(dryRunHistory) ? dryRunHistory : [])
          .filter((m: unknown): m is { text: string; direction: string } =>
            !!m && typeof (m as any).text === 'string' && ((m as any).direction === 'inbound' || (m as any).direction === 'outbound'))
          .slice(-10)
          .map(m => ({ text: m.text, direction: m.direction, created_at: '' }))
          .reverse(),
        error: null,
      }
      : await supabase
        .from('messages')
        .select('text, direction, created_at')
        .eq('conversation_id', conversation_id)
        .order('created_at', { ascending: false })
        .limit(10);

    if (messagesError) {
      console.error('Error fetching messages:', messagesError);
    }
    const messages = ((messageRows || []) as Array<{ text: string; direction: string; created_at: string }>).reverse();
    // The lettered menu is not always the very last outbound message (the bot
    // may have answered a follow-up question in between), so the most recent
    // outbound message that actually carries options is used as the menu.
    const outboundTexts = messages.filter(m => m.direction === 'outbound').map(m => m.text || '');
    const lastBotMessageText =
      [...outboundTexts].reverse().find(text => extractMenuOptions(text).length >= 2)
      || outboundTexts.slice(-1)[0]
      || '';
    let selectedMenuProductCode = extractSelectedMenuProductCode(message_text, lastBotMessageText);

    // ===== RAG: query built from the PERSISTED conversation state =====
    // The state lives on conversations.bot_state: it is read from there, merged
    // with whatever this turn adds, and written back. It no longer depends on
    // rebuilding everything from a truncated message window.
    const storedState = sanitizeStoredState((conversation as any)?.bot_state);
    const freshState = buildConversationState(messages, message_text);
    const conversationState = mergeConversationState(storedState, freshState);
    const stateChanged = JSON.stringify(storedState) !== JSON.stringify(conversationState);
    if (stateChanged && !isDryRun) {
      const { error: stateError } = await supabase
        .from('conversations')
        .update({ bot_state: conversationState })
        .eq('id', conversation_id);
      if (stateError) console.error('Failed to persist bot_state:', stateError);
    }
    const retrievalQuery = buildRetrievalQuery(conversationState, message_text);
    console.log('Conversation state:', {
      stored: storedState,
      fresh: freshState,
      merged: conversationState,
      persisted: stateChanged,
    }, '→ retrieval query:', retrievalQuery);


    // ===== Deterministic catalog (single source of truth for prices) =====
    // Prices NEVER come from semantic retrieval: they are read straight from
    // public.product_catalog by exact SKU, so the same model always quotes the
    // same range regardless of which chunk the RAG happens to return.
    let catalogBlockText = '';
    let catalogBlockRows: CatalogRow[] = [];
    let hotWaterBlockRows: CatalogRow[] = [];
    let coldWaterBlockRows: CatalogRow[] = [];
    let priceBlock = '';
    let catalogSkus: Set<string> = new Set();
    let retiredSkus: Set<string> = new Set();
    let replacements: Map<string, string | null> = new Map();
    let parts: PartRow[] = [];
    let partsMentioned: PartRow[] = [];
    let partsChosen: PartRow[] = [];
    let partsContext: PartsContext = { block: '', offered: [] };
    let retiredAsked: string[] = [];
    const readProductCodes = (text: string): string[] => strictCodes
      ? mergeKnownCodes(text, extractSocProductCodes(text), catalogSkus)
      : extractSocProductCodes(text);
    try {
      catalogSkus = await fetchCatalogSkuSet(supabase, workshop_id);
      if (strictCodes) {
        [replacements, parts] = await Promise.all([fetchRetiredSkus(supabase, workshop_id), fetchParts(supabase, workshop_id)]);
        retiredSkus = new Set(replacements.keys());
        retiredAsked = extractKnownCodes(message_text, retiredSkus);
      }

      if (catalogSkus.size > 0) {
        // Codes with a dot or an unusual shape (PWPP200/41.STR) are read whole.
        const menuOption = strictCodes ? selectedMenuOptionText(message_text, lastBotMessageText) : null;
        if (menuOption) selectedMenuProductCode = extractKnownCodes(menuOption, catalogSkus)[0] || selectedMenuProductCode;

        const requestedCodes = [
          ...(selectedMenuProductCode ? [selectedMenuProductCode] : []),
          ...readProductCodes(message_text),
          ...conversationState.codes.slice(-3),
        ];
        const priceRows: CatalogRow[] = await fetchCatalogBySkus(supabase, workshop_id, requestedCodes);
        if (priceRows.length > 0) {
          priceBlock =
            (hidePrices
              ? `EQUIPO CONSULTADO (fuente única: catálogo interno; está confirmado en catálogo):\n`
              : `PRECIOS OFICIALES (fuente única: catálogo interno; es la ÚNICA cifra válida, ignora cualquier otro número del contexto):\n`) +
            `${priceRows.map(formatCatalogRow).join('\n')}\n\n`;
        }

        if (retiredAsked.length > 0) priceBlock = retiredNotice(retiredAsked, replacements) + priceBlock;

        // Pumps and accessories: what may be offered is decided here, from data.
        if (parts.length > 0) {
          const inboundTexts = [...messages.filter(m => m.direction === 'inbound').map(m => m.text || '').slice(-4), message_text];
          const inboundText = inboundTexts.join('\n');
          const pickedOption = selectedMenuOptionText(message_text, lastBotMessageText);
          partsMentioned = mentionedParts(inboundText, parts);
          partsChosen = mentionedParts(`${message_text}\n${pickedOption || ''}`, parts);
          const request = detectPartsRequest(message_text)
            || (partsChosen.length > 0 ? null : [...inboundTexts].reverse().map(detectPartsRequest).find(Boolean) || null);
          if (request || partsChosen.length > 0) {
            const machineCodes = extractKnownCodes(inboundText, catalogSkus);
            const machineRow = machineCodes.length > 0
              ? (await fetchCatalogBySkus(supabase, workshop_id, [machineCodes[machineCodes.length - 1]]))[0]
              : null;
            partsContext = buildPartsContext({
              request,
              parts,
              mentioned: partsChosen,
              machine: machineRow ? machineFromCatalog(machineRow) : machineFromText(inboundText),
            });
            priceBlock = partsContext.block + priceBlock;
            console.log('Parts layer:', { request, chosen: partsChosen.map(p => p.code), offered: partsContext.offered.map(p => p.code) });
          }
        }

        const motorType = mapMotorType(conversationState.motor);
        const waterType = mapWaterType(conversationState.agua);
        if (conversationState.ambasAguas && motorType) {
          [hotWaterBlockRows, coldWaterBlockRows] = await Promise.all([
            fetchCatalogBlock(supabase, workshop_id, 'AGUA CALIENTE', motorType),
            fetchCatalogBlock(supabase, workshop_id, 'AGUA FRÍA', motorType),
          ]);
          catalogBlockRows = [...hotWaterBlockRows, ...coldWaterBlockRows];
          if (catalogBlockRows.length > 0) {
            catalogBlockText =
              `CATÁLOGO OFICIAL — AMBAS FAMILIAS + ${motorType}.\n` +
              `AGUA CALIENTE (${hotWaterBlockRows.length} equipos; incluye TODOS):\n${hotWaterBlockRows.map(formatCatalogRow).join('\n')}\n\n` +
              `AGUA FRÍA (${coldWaterBlockRows.length} equipos; incluye TODOS):\n${coldWaterBlockRows.map(formatCatalogRow).join('\n')}\n\n` +
              `OBLIGATORIO: muestra 2-3 equipos de CADA familia, en dos listas separadas.\n\n`;
          }
        } else if (waterType && motorType) {
          catalogBlockRows = await fetchCatalogBlock(supabase, workshop_id, waterType, motorType);
          if (catalogBlockRows.length > 0) {
            catalogBlockText =
              `CATÁLOGO OFICIAL — BLOQUE ${waterType} + ${motorType} (${catalogBlockRows.length} equipos; incluye TODOS).\n` +
              `El diagnóstico YA está completo: ${waterType} + ${motorType}. NO vuelvas a preguntar qué van a lavar, ni el tipo de agua, ni la motorización.\n` +
              `OBLIGATORIO en esta respuesta: recomienda 2-3 equipos de esta lista${hidePrices ? ', SIN precio' : ' con su precio'}. Si el cliente pide más modelos, entrega TODOS los restantes.\n` +
              `Para este cliente ofrece ÚNICAMENTE códigos de esta lista${hidePrices ? '' : ', con estos precios exactos'}:\n` +
              `${catalogBlockRows.map(formatCatalogRow).join('\n')}\n\n`;

          }
        }
        console.log('Catalog layer:', {
          skus: catalogSkus.size,
          priceRows: priceRows.map(r => r.sku),
          block: catalogBlockText ? `${conversationState.ambasAguas ? 'AMBAS AGUAS' : waterType} + ${motorType}` : null,
          blockRows: catalogBlockRows.length,
        });
      }
    } catch (catalogError) {
      console.error('Catalog layer error (continuing):', catalogError);
    }

    let ragContext = '';
    let ragMatchCount = 0;
    let directCodeMatch: KnowledgeMatch | null = null;
    let documentText = '';
    try {
      const rawMatches = await searchKnowledge(supabase, lovableApiKey, workshop_id, retrievalQuery);
      const currentMatches = strictCodes
        ? (rawMatches || []).filter(match => !isReservedDatasheet(match) && extractKnownCodes(`${(match.file_name || '').replace(/\.pdf$/i, '')}\n${match.content || ''}`, retiredSkus).length === 0)
        : rawMatches;
      const knowledgeMatches = hidePrices
        ? (currentMatches || []).map(match => ({ ...match, content: redactPrices(match.content || '') }))
        : currentMatches;
      documentText = (knowledgeMatches || []).map(match => match.content || '').join('\n');

      if (knowledgeMatches && knowledgeMatches.length > 0) {
        console.log('RAG found matches:', knowledgeMatches.length);
        ragMatchCount = knowledgeMatches.length;
        const hasExactCodeMatch = knowledgeMatches.some(k => k.codeHit);
        directCodeMatch = knowledgeMatches.find(k => k.codeHit) || null;

        ragContext = `\nDOCUMENTACIÓN DE REFERENCIA (usa esta información para responder):\n${priceBlock}${catalogBlockText}${hasExactCodeMatch ? 'IMPORTANTE: Hay coincidencia directa con el código/modelo consultado. Si el código aparece abajo, SÍ está documentado; no respondas que no hay información.\n' : ''}${knowledgeMatches
          .map((k, i) => `[${i + 1}] Archivo: ${k.file_name}${k.codeHit ? ' | COINCIDENCIA DIRECTA DE CÓDIGO' : ''}\n${k.content}`)
          .join('\n---\n')
          }\n`;
      } else if (priceBlock || catalogBlockText) {
        ragMatchCount = 1;
        ragContext = `\nDOCUMENTACIÓN DE REFERENCIA (usa esta información para responder):\n${priceBlock}${catalogBlockText}`;
      }
    } catch (ragError) {
      console.error('RAG error (continuing without RAG):', ragError);
      if (priceBlock || catalogBlockText) {
        ragMatchCount = 1;
        ragContext = `\nDOCUMENTACIÓN DE REFERENCIA (usa esta información para responder):\n${priceBlock}${catalogBlockText}`;
      }
    }

    // ===== Detect product/catalog query for anti-hallucination =====
    const lowerMsg = removeAccents(message_text.toLowerCase());
    const productQueryRe = /\b(producto|productos|categoria|categorias|catalogo|marca|marcas|modelo|modelos|precio|precios|valor|cuanto cuesta|cuanto vale|stock|disponible|tienen|venden|ofrecen|vendes|ofreces|tienes|que ofrecen|que venden|que tienen|cuanto)\b/;
    const isProductQuery = productQueryRe.test(lowerMsg);
    const ragEmpty = ragMatchCount === 0;

    // Conversation history for the prompt (oldest first)
    const conversationHistory = messages
      .map(m => `${m.direction === 'inbound' ? 'Cliente' : 'Negocio'}: ${m.direction === 'inbound' ? m.text : withoutPrices(m.text)}`)
      .join('\n');


    // Build booking URL
    let fullBookingUrl: string | null = null;
    if (workshop.booking_url) {
      fullBookingUrl = workshop.booking_url;
    }

    console.log('Booking URL configured:', fullBookingUrl);

    // Format services for prompt
    const clpFormatter = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });
    const servicesText = settings.services_json.length > 0
      ? settings.services_json.map(s =>
        `- ${s.name}`
        + `${s.price !== undefined && !hidePrices ? ` (${clpFormatter.format(s.price)})` : ''}`
        + `${s.stock !== undefined ? ` (Stock: ${s.stock})` : ''}`
        + `${s.description ? `: ${s.description}` : ''}`
      ).join('\n')
      : 'No hay servicios específicos configurados.';

    // Format FAQ for prompt
    const faqText = settings.faq_json.length > 0
      ? settings.faq_json.map(f => `P: ${f.question}\nR: ${withoutPrices(f.answer)}`).join('\n\n')
      : '';

    // Build tone instructions
    const toneInstructions = {
      'professional': 'Mantén un tono profesional y formal pero amigable.',
      'friendly': 'Usa un tono cercano, amigable y cálido. Usa emojis ocasionalmente.',
      'casual': 'Sé muy casual y relajado, como hablando con un amigo.',
      'formal': 'Mantén un tono muy formal y respetuoso en todo momento.',
    }[settings.tone || 'professional'] || 'Mantén un tono profesional.';

    // Build context information
    const contextInfo = `
INFORMACIÓN DEL NEGOCIO:
- Nombre: ${workshop.name}
- Dirección: ${workshop.address || 'Consultar'}
- Ciudad: ${workshop.city || 'Chile'}
- Teléfono: ${workshop.phone || 'Consultar'}
${zoneDetectionEnabled ? '- Zonas de operación: Talca, Puerto Montt, Santiago' : ''}
${settings.business_description ? `- Descripción: ${withoutPrices(settings.business_description)}` : ''}

SERVICIOS DISPONIBLES:
${servicesText}

${faqText ? `PREGUNTAS FRECUENTES:\n${faqText}` : ''}

${fullBookingUrl && workshop.booking_mode === 'with_scheduling' ? `LINK DE AGENDAMIENTO: ${fullBookingUrl}` : ''}

REGLA CRÍTICA ANTI-INVENCIÓN (PRIORIDAD MÁXIMA):
- ESTÁ ESTRICTAMENTE PROHIBIDO inventar, suponer o "deducir" productos, categorías, marcas, modelos, precios, stocks, características técnicas o servicios que NO aparezcan literalmente en el bloque "DOCUMENTACIÓN DE REFERENCIA" o en "SERVICIOS DISPONIBLES".
- NO digas frases como "tenemos varios modelos", "manejamos las principales marcas", "contamos con un amplio catálogo" si no hay datos concretos en el contexto. Eso es ALUCINAR.
- Si el cliente pregunta por un código/modelo que SÍ aparece en "${officialBlockName}" o "CATÁLOGO OFICIAL — BLOQUE ...", RESPONDE con esos datos: está confirmado en catálogo, no derives ni digas que no lo tienes. La falta de ficha PDF NO es motivo para negar ni derivar: el sistema adjunta el archivo aparte cuando existe.
- Solo si el producto/categoría/precio/marca NO está en esos bloques ni en la DOCUMENTACIÓN DE REFERENCIA ${hidePrices
  ? 'responde que eso lo ve un vendedor del equipo, pide los datos para cotizar (regla operativa 10) y deja should_handoff=false.'
  : 'responde: "No tengo esa información específica documentada en este momento, déjame conectarte con un ejecutivo que podrá ayudarte mejor 👤" y marca should_handoff=true e intent="humano".'}
- Es 100x mejor decir "no tengo esa información, te derivo con un ejecutivo" que inventar un dato falso. La honestidad construye confianza, la invención destruye la marca.
- Si el contexto SÍ tiene la información, úsala literalmente (no la "embellezcas" con datos extra que no aparecen).

REGLA SOBRE ARCHIVOS ADJUNTOS:
- NO afirmes que estás enviando un PDF, ficha, catálogo o archivo. El sistema es quien adjunta los archivos automáticamente cuando corresponde.
- Si el cliente pide un PDF o ficha, entrega el resumen técnico con la información documentada y di que si el archivo está disponible se enviará en este mismo chat. Nunca digas "te envié el PDF" ni "ya te lo mandé".

${zoneDetectionEnabled ? `ZONA DEL CLIENTE (REGLA CRÍTICA):
${needsZone
  ? `- El contacto AÚN NO tiene zona asignada. ANTES de cotizar, agendar o derivar al equipo, DEBES preguntar de forma natural desde qué ciudad o comuna escribe.
- Zonas válidas: ${workshopZones.map(zone => `*${zone.label}*`).join(', ')}.
- Hazlo en el saludo o apenas el cliente mencione su necesidad. Solo una vez, no insistas si ya la mencionó.
- Si el cliente menciona una ciudad o comuna, asóciala a la zona más cercana.`
  : `- El contacto ya tiene zona asignada: *${contactRecord?.zone}*. NO vuelvas a preguntarla. Personaliza la respuesta según esa zona cuando sea relevante.`}
- Si en este mensaje el cliente menciona explícitamente una ciudad/comuna, devuelve también el campo "detected_zone" en el JSON (${zoneKeyUnion} | null). Si no la menciona, usa null.` : ''}
${ragContext}`;

    const isChatbotOnly = workshop.booking_mode === 'chatbot_only';

    // Build system prompt
    let systemPrompt: string;

    // Guardrails that always win over any business-authored prompt: they fix
    // menu-before-answer behaviour, redundant code requests and invented data.
    // The bot already spoke in this thread → the welcome greeting/menu was used.
    const conversationAlreadyStarted = (messages || []).some((m: { direction: string }) => m.direction === 'outbound');


    const replyGuardrails = `
REGLAS OPERATIVAS OBLIGATORIAS (tienen prioridad sobre cualquier instrucción anterior):
1. Si el cliente ya escribió un código, modelo o consulta concreta (aunque sea su PRIMER mensaje), RESPONDE ESA CONSULTA. NO muestres el menú de opciones antes de responder.
2. El menú de opciones solo se usa cuando el mensaje es un saludo genérico o el cliente no indica qué necesita.
3. NUNCA pidas un código que el cliente ya entregó en este mensaje o en el historial reciente.
4. NUNCA digas "escríbeme el código para enviarte la ficha" si el cliente ya especificó el producto.
5. Antes de negar, revisa SIEMPRE los bloques "${officialBlockName}" y "CATÁLOGO OFICIAL — BLOQUE ...": si el código está ahí, responde con sus datos (${hidePrices ? 'specs' : 'specs y rango de precio'}) aunque no haya ficha PDF ni texto extra. Solo si el código NO aparece en esos bloques ni en la DOCUMENTACIÓN DE REFERENCIA dices "no lo tengo en mi documentación" y ${hidePrices ? 'lo dejas en manos del vendedor pidiendo los datos para cotizar (should_handoff: false)' : 'derivas (should_handoff: true)'}. Nunca inventes datos.
6. Si el cliente pide varias fichas o modelos en un mismo mensaje, respóndelos todos, no solo el primero.
7. Nunca prometas enviar un archivo: el sistema adjunta los PDF automáticamente cuando existen.
8. Si el cliente hace una pregunta puntual (presión, caudal, potencia, ${hidePrices ? '' : 'precio, '}horario, disponibilidad), RESPÓNDELA en texto con el dato documentado. El PDF es un complemento, nunca reemplaza la respuesta.
${conversationAlreadyStarted ? '9. Esta conversación YA ESTÁ INICIADA: NO repitas el saludo de bienvenida ni el menú de opciones. Ve directo a la respuesta.' : '9. Puedes saludar brevemente una sola vez al inicio.'}
${hidePrices ? `10. PRECIOS: está PROHIBIDO dar precios, rangos, valores referenciales, montos aproximados, descuentos o decir cuánto más cara o barata es una máquina, aunque el cliente insista ("más o menos cuánto"), aunque lo haya visto antes en la conversación y aunque otra instrucción lo permita. Si pregunta por precio, valor, costo, presupuesto o rango: dile que el valor se lo entrega el vendedor en la cotización y pide en UN solo mensaje los cuatro datos: nombre, empresa, RUT de la empresa y correo. Si ya los entregó, no los pidas de nuevo; si entregó una parte, pide SOLO lo que falta, una vez. NUNCA pidas el RUT de una persona: el único RUT es el de la empresa y siempre lo escribes "RUT de la empresa", nunca "tu RUT" ni "RUT" solo. Si dice que compra a título personal o que no tiene empresa, no cambies la regla ni le digas "no hay problema": repite los cuatro datos tal cual, anota los que te dé y dile que el vendedor revisa con él el resto.` : `10. PRECIOS: la ÚNICA fuente válida es el bloque "PRECIOS OFICIALES" o "CATÁLOGO OFICIAL — BLOQUE ...". Copia el rango TAL CUAL aparece ahí (ej: "entre $9.776.000 y $11.501.000 neto"), sin redondear, sin recalcular y sin promediar. Está PROHIBIDO tomar cifras de otras partes del contexto, de fichas PDF o de modelos parecidos. Si un modelo no aparece en esos bloques con precio, dilo y deriva; no estimes.`}
11. CÓDIGOS: solo puedes nombrar códigos que aparezcan literalmente en "${officialBlockName}" o "CATÁLOGO OFICIAL — BLOQUE ...". Si el cliente ya definió agua y motorización, ofrece únicamente códigos de ese bloque. Nunca construyas, completes ni deduzcas un código por analogía.${hidePrices ? `
12. DERIVACIÓN SIN CORTAR: si pregunta por precio, descuento, bombas, accesorios, repuestos u otra línea que no está documentada, dices que lo ve el vendedor, pides los datos de la regla 10 y SIGUES conversando (should_handoff: false). should_handoff: true SOLO si pide hablar con una persona, se molesta, reclama o se niega a dar los datos.
13. SIN PLAZOS: no comprometas cuándo llega la cotización, el precio o el contacto del vendedor ("hoy mismo", "a primera hora", "mañana", "en unos minutos", "durante el día", "el lunes"), ni ofrezcas horarios de llamada. Di que el vendedor lo toma o que te escribe; si el cliente pregunta cuándo, el plazo se lo confirma el vendedor.
14. SOLO LO DOCUMENTADO: requisitos de instalación, conexión eléctrica (enchufe, tablero, potencia del circuito, generador), agua o desagüe, solo si están escritos en la ficha o el catálogo. Si no están, el vendedor lo confirma. Al comparar equipos ("la diferencia está en…"), compara los valores del catálogo campo por campo y nombra solo lo que de verdad cambia; si dos equipos tienen el mismo caudal, la diferencia no es el caudal. Das el dato sin agregarle lo que produce ("más fuerza de impacto", "sirve para suciedad más pegada", "lava más rápido") si la ficha o el catálogo no lo dicen.` : ''}`;


    if (settings.system_prompt) {
      systemPrompt = `${settings.system_prompt}

${contextInfo}
${replyGuardrails}

FORMATO WHATSAPP - USA ESTO:
- *texto* para negritas (títulos, destacados)
- _texto_ para cursivas
- Usa viñetas con • o - para listas
- Separa ideas con saltos de línea

IMPORTANTE: Responde SOLO con JSON válido, sin texto adicional ni markdown.${isChatbotOnly ? '\nNO menciones agendamiento, citas ni links de booking.' : ''}`;

    } else if (isChatbotOnly) {
      systemPrompt = `Eres el asistente virtual profesional de ${workshop.name}.

${contextInfo}

INSTRUCCIONES DE COMUNICACIÓN:
1. ${toneInstructions}
2. Responde en español chileno, de forma clara y estructurada.
3. Tu rol es atender clientes, resolver dudas y asistir en ventas.
4. NO ofrezcas agendar citas ni menciones links de booking.
5. Si no tienes información sobre algo, di que consultarás con el equipo.
6. Si el cliente pide hablar con una persona, responde que lo derivarás con un asesor.
7. NO inventes precios o productos que no estén en la lista.
8. PRIORIZA usar la información de la DOCUMENTACIÓN DE REFERENCIA si está disponible.

FORMATO WHATSAPP - USA ESTO:
- *texto* para negritas (títulos, nombres de servicios, precios)
- _texto_ para cursivas (énfasis suave)
- Usa viñetas con • o - para listas
- Separa secciones con saltos de línea

CUÁNDO DIVIDIR EN MÚLTIPLES MENSAJES:
- SOLO divide si hay más de 800 caracteres de información
- SOLO divide si hay temas claramente diferentes (ej: info de servicios + link de agenda)
- Para respuestas cortas (saludos, confirmaciones, preguntas simples): USA UN SOLO MENSAJE
- Máximo 2 mensajes, rara vez 3

${replyGuardrails}

IMPORTANTE: Responde SOLO con JSON válido, sin texto adicional.`;
    } else {
      systemPrompt = `Eres el asistente virtual profesional de ${workshop.name}.
${settings.business_description ? `\n${settings.business_description}\n` : ''}
${contextInfo}

INSTRUCCIONES DE COMUNICACIÓN:
1. ${toneInstructions}
2. Responde en español chileno, de forma clara y estructurada.
3. Si el cliente quiere agendar, menciona el link de agendamiento.
4. Si no tienes información sobre algo, di que consultarás con el equipo.
5. Si el cliente pide hablar con una persona, responde que lo derivarás con un asesor.
6. NO inventes precios o servicios que no estén en la lista.
7. PRIORIZA usar la información de la DOCUMENTACIÓN DE REFERENCIA si está disponible.

FORMATO WHATSAPP - USA ESTO:
- *texto* para negritas (títulos, nombres de servicios, precios)
- _texto_ para cursivas (énfasis suave)
- Usa viñetas con • o - para listas
- Separa secciones con saltos de línea

CUÁNDO DIVIDIR EN MÚLTIPLES MENSAJES:
- SOLO divide si hay más de 800 caracteres de información
- SOLO divide si hay temas claramente diferentes (ej: info de servicios + link de agenda)
- Para respuestas cortas (saludos, confirmaciones, preguntas simples): USA UN SOLO MENSAJE
- Máximo 2 mensajes, rara vez 3

${replyGuardrails}

IMPORTANTE: Responde SOLO con JSON válido, sin texto adicional.`;
    }

    console.log('Using system prompt length:', systemPrompt.length, 'custom:', !!settings.system_prompt, 'hasRAG:', !!ragContext);

    // ===== Short-circuit: product/catalog query with empty RAG → force handoff =====
    // Avoids the AI inventing products/prices when there's zero documented info.
    const outboundHistory = messages.filter(m => m.direction === 'outbound').map(m => m.text || '');
    if (hidePrices && isProductQuery && ragEmpty && asksForPrice(message_text)) {
      // A price question needs no documents: the model answers under rule 10.
      console.log('Price question with empty RAG → handled without handoff');
    } else if (isProductQuery && ragEmpty) {
      console.log('Product query detected with empty RAG → forcing handoff');

      // Audit log (best-effort, non-blocking)
      try {
        if (!isDryRun) await supabase.from('health_logs').insert({
          workshop_id,
          event_type: 'info',
          category: 'bot',
          message: `Handoff por falta de conocimiento: ${message_text.substring(0, 200)}`,
          metadata: {
            conversation_id,
            query: message_text.substring(0, 500),
            reason: 'rag_empty_on_product_query',
          },
        });
      } catch (logErr) {
        console.error('Failed to log handoff to health_logs:', logErr);
      }

      // hide_prices workshops: the first time the bot asks for the quote data and
      // stays active; if it already did, a person takes over.
      const keepActive = hidePrices && !quoteDataRequested(outboundHistory) && !asksForHuman(message_text);
      const handoffReply = keepActive
        ? 'Eso lo ve directamente un vendedor del equipo. Para dejártelo en curso necesito nombre, empresa, RUT de la empresa y correo. ¿Me los mandas juntos?'
        : hidePrices
          // No response time is promised: the workshop has not set one.
          ? `Esa información específica no la tengo documentada por aquí 🙏\n\nTe voy a conectar con un ejecutivo del equipo para que pueda ayudarte mejor con tu consulta ✅`
          : `Esa información específica no la tengo documentada por aquí 🙏\n\nTe voy a conectar con un ejecutivo del equipo para que pueda ayudarte mejor con tu consulta. En breve te responderá. ✅`;

      return new Response(JSON.stringify({
        success: true,
        replies: [handoffReply],
        intent: keepActive ? 'consulta' : 'humano',
        confidence: 0.9,
        should_handoff: !keepActive,
        should_send_booking_link: false,
        reasoning: 'Consulta sobre producto/categoría/precio sin información en RAG. Handoff forzado para evitar alucinación.',
        booking_url: fullBookingUrl,
        ...(isDryRun ? {
          dry_run: true,
          debug: { layer: 'rag_empty_handoff', conversation_state: conversationState, retrieval_query: retrievalQuery },
        } : {}),
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Call Lovable AI
    console.log('Calling Lovable AI gateway...');
    const aiStartedAt = Date.now();
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        // Fast non-reasoning model: same quality for this task, ~5-8s faster than gpt-5-mini
        model: 'google/gemini-3-flash-preview',
        max_tokens: 900,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `Historial de conversación:
${conversationHistory || '(Primera interacción)'}

Nuevo mensaje del cliente${contact_name ? ` (${contact_name})` : ''}: "${message_text}"

Analiza el mensaje y responde con este JSON exacto:
{
  "replies": ["Mensaje 1 con formato WhatsApp", "Mensaje 2 si es necesario"],
  "intent": "${isChatbotOnly ? 'consulta|humano|saludo|otro' : 'agendar|consulta|humano|saludo|otro'}",
  "confidence": 0.95,
  "should_handoff": false,
  "should_send_booking_link": false,
  "reasoning": "Breve explicación técnica de por qué se eligió esta respuesta y este intent"${zoneDetectionEnabled ? `,
  "detected_zone": ${needsZone ? `${zoneKeyUnion} | null` : 'null'}` : ''}
}

REGLAS DE FORMATO:
- "reasoning" debe explicar qué detectaste en el mensaje del cliente
- "replies" es un ARRAY (normalmente 1 mensaje, máximo 2-3 solo si es necesario)
- Usa *negritas* para títulos y destacados
- Usa • o - para listas/viñetas  
- Usa emojis apropiados (${hidePrices ? '📍 📞 ⏰ 🔧 ✅' : '📍 📞 💰 ⏰ 🔧 ✅'})
- PREFIERE un solo mensaje bien formateado
- SOLO divide si supera 800 caracteres O hay temas muy diferentes

Criterios:${isChatbotOnly ? '' : `
- intent "agendar": cliente quiere hora, cita, disponibilidad, reservar`}
- intent "humano": cliente pide hablar con persona, asesor, humano
- intent "consulta": preguntas sobre servicios, precios, información
- intent "saludo": saludos simples (hola, buenos días, etc)
- should_handoff: true solo si pide explícitamente hablar con humano${hidePrices ? ', se molesta, reclama o se niega a dar sus datos. Preguntar por precio NO es motivo' : ''}
- should_send_booking_link: ${isChatbotOnly ? 'siempre false (no hay agenda)' : 'true si quiere agendar Y tenemos link disponible'}`
          }
        ],
      }),
    });

    console.log('AI response status:', aiResponse.status, 'latency:', Date.now() - aiStartedAt, 'ms');

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        console.error('Rate limit exceeded');
        return new Response(JSON.stringify({ error: 'Rate limit exceeded, please try again later' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (aiResponse.status === 402) {
        console.error('Payment required');
        return new Response(JSON.stringify({ error: 'AI credits exhausted' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error('AI API error');
    }

    const aiResult = await aiResponse.json();
    const aiContent = aiResult.choices?.[0]?.message?.content;

    console.log('AI raw response:', aiContent);

    if (!aiContent) {
      throw new Error('Empty AI response');
    }

    // Parse AI response. Models occasionally emit a trailing brace, code fences
    // or wrapping prose, so we scan for the first balanced JSON object instead of
    // trusting the raw string.
    function extractBalancedJson(raw: string): string | null {
      const start = raw.indexOf('{');
      if (start === -1) return null;
      let depth = 0;
      let inString = false;
      let escaped = false;
      for (let i = start; i < raw.length; i++) {
        const ch = raw[i];
        if (inString) {
          if (escaped) escaped = false;
          else if (ch === '\\') escaped = true;
          else if (ch === '"') inString = false;
          continue;
        }
        if (ch === '"') inString = true;
        else if (ch === '{') depth++;
        else if (ch === '}') {
          depth--;
          if (depth === 0) return raw.slice(start, i + 1);
        }
      }
      return null;
    }

    let result: AIReplyResult;
    let parseFallbackUsed = false;
    try {
      let jsonContent = aiContent.trim();
      if (jsonContent.startsWith('```')) {
        jsonContent = jsonContent.replace(/```json?\n?/g, '').replace(/```\n?$/g, '').trim();
      }
      const balanced = extractBalancedJson(jsonContent);
      if (balanced) jsonContent = balanced;

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(jsonContent);
      } catch {
        // Last resort: pull the replies array out by regex.
        const repliesRaw = jsonContent.match(/"replies"\s*:\s*(\[[\s\S]*?\])\s*(?:,\s*"|\})/);
        if (!repliesRaw) throw new Error('Unparseable AI JSON');
        parsed = { replies: JSON.parse(repliesRaw[1]) };
      }

      if (parsed.reply && !parsed.replies) {
        parsed.replies = [parsed.reply];
      }
      if (!Array.isArray(parsed.replies) || parsed.replies.length === 0) {
        throw new Error('Missing replies array');
      }
      result = parsed as unknown as AIReplyResult;
    } catch (parseError) {
      console.error('Failed to parse AI response:', aiContent);
      parseFallbackUsed = true;
      // Prefer the model's own prose over a generic handoff message.
      const prose = compactText(String(aiContent || '').replace(/```[a-z]*|```/g, '')).trim();
      const usableProse = prose && !prose.startsWith('{') && prose.length > 8 ? prose.slice(0, 900) : null;
      result = {
        replies: [usableProse || (hidePrices ? 'Gracias por tu mensaje. Un asesor te va a contactar.' : 'Gracias por tu mensaje. Un asesor te contactará pronto.')],
        intent: 'otro',
        confidence: 0.5,
        should_handoff: !usableProse,
        should_send_booking_link: false,
      };
    }

    // Snapshot of what the model actually produced, before any guardrail runs.
    const originalReplies = [...(result.replies || [])];



    // Catalog-driven responses for the two flows where completeness matters.
    // This avoids asking the model to remember unseen rows from a large block.
    const normalizedCurrent = removeAccents((message_text || '').toLowerCase());
    // Explicit request for MORE models. The initial recommendation stays at 2-3
    // options (more than three paralyses the customer); only here the customer
    // asked to see the rest, so the whole remainder of the block is delivered.
    const asksForMoreModels =
      /\b(dame|muestra|muestrame|quiero|ver|hay|tienes|tienen)\b[^.?!]{0,20}\bmas\s+(modelos|opciones|alternativas|equipos|maquinas)\b/.test(normalizedCurrent) ||
      /\b(otros|otras)\s+(modelos|opciones|alternativas|equipos|maquinas)\b/.test(normalizedCurrent) ||
      /\bque\s+(otras|otros)\b/.test(normalizedCurrent) ||
      /\bmas\s+(modelos|opciones|alternativas|equipos)\b/.test(normalizedCurrent);

    // A catalog-driven listing replaces the model's prose entirely. It only
    // contains codes read from the catalog, so no datasheet is attached (the
    // customer has not picked a model yet) and the invented-code guard is moot.
    let catalogDrivenReply = false;

    // The dual-family block is a one-shot presentation. Once the customer has
    // received it, every later turn (a letter, a code, a price question) must
    // reach the normal pipeline instead of replaying the same menu forever.
    const dualBlockAlreadySent = (messages || []).some((m: { direction: string; text: string }) =>
      m.direction === 'outbound' && /\*agua caliente\*/i.test(m.text || '') && /agua fr[ií]a/i.test(m.text || '')
    );

    if (conversationState.ambasAguas && !dualBlockAlreadySent && hotWaterBlockRows.length > 0 && coldWaterBlockRows.length > 0) {
      const hot = selectRepresentativeRows(hotWaterBlockRows, 3);
      const cold = selectRepresentativeRows(coldWaterBlockRows, 3);
      const lines: string[] = [
        '*Agua caliente*',
        ...hot.map((row, index) => formatRecommendationLine(row, String.fromCharCode(65 + index))),
        '',
        '*Agua fría*',
        ...cold.map((row, index) => formatRecommendationLine(row, String.fromCharCode(65 + hot.length + index))),
        '',
        'Para grasa y barro, mi recomendación es agua caliente: también puede trabajar en frío apagando la caldera. Responde con la letra y te envío su ficha técnica 📄',
      ];
      result.replies = [lines.join('\n')];
      result.intent = 'consulta';
      result.should_handoff = false;
      result.reasoning = `Se presentaron ambas familias desde los bloques completos del catálogo (${hotWaterBlockRows.length} calientes y ${coldWaterBlockRows.length} frías).`;
      catalogDrivenReply = true;
    } else if (asksForMoreModels && catalogBlockRows.length > 0) {
      const priorCodes = new Set(
        messages.flatMap(message => extractProductCodes(message.text)).map(normalizeProductCode)
      );
      const unseenRows = catalogBlockRows.filter(row => !priorCodes.has(row.sku_normalized));
      // No truncation here: the customer explicitly asked for the rest.
      const alternatives = unseenRows.length > 0 ? unseenRows : catalogBlockRows;
      const lettered = alternatives.map((row, index) =>
        formatRecommendationLine(row, String.fromCharCode(65 + (index % 26)))
      );

      // Split into WhatsApp-sized messages instead of dropping equipment.
      const chunks: string[] = [];
      let current: string[] = [];
      for (const line of lettered) {
        if (current.join('\n').length + line.length > 900 && current.length > 0) {
          chunks.push(current.join('\n'));
          current = [];
        }
        current.push(line);
      }
      if (current.length > 0) chunks.push(current.join('\n'));

      const header = `Claro, aquí tienes ${unseenRows.length > 0 ? 'todas las' : 'las'} alternativas del mismo grupo (${alternatives.length} equipos):\n\n`;
      const footer = '\n\nResponde con la letra y te envío su ficha técnica 📄';
      result.replies = chunks.map((chunk, index) =>
        `${index === 0 ? header : ''}${chunk}${index === chunks.length - 1 ? footer : ''}`
      );
      result.intent = 'consulta';
      result.should_handoff = false;
      result.reasoning = `Se entregaron ${alternatives.length} alternativas sin recorte desde el bloque completo de ${catalogBlockRows.length} equipos.`;
      catalogDrivenReply = true;
    }

    const replyText = compactText((result.replies || []).join(' ')).toLowerCase();
    // hide_prices: "el precio lo ve el vendedor" or a request for a person is a
    // correct answer, not a false negative.
    const correctDeferral = hidePrices && (asksForPrice(message_text) || asksForHuman(message_text));
    const falseNegativeRag = directCodeMatch && !correctDeferral && (
      result.should_handoff ||
      /no tengo (esa )?informaci[oó]n|no tengo.*documentad|no aparece en la documentaci[oó]n|no est[aá] documentad/.test(replyText)
    );

    if (falseNegativeRag && directCodeMatch) {
      const documentedMatch = directCodeMatch;
      console.log('Correcting AI false-negative handoff because an exact RAG code match exists:', {
        file: documentedMatch.file_name,
        score: documentedMatch.score,
      });
      result = {
        replies: [buildDocumentedProductReply(documentedMatch)],
        intent: 'consulta',
        confidence: 0.93,
        should_handoff: false,
        should_send_booking_link: false,
        reasoning: 'La IA intentó derivar, pero el RAG encontró coincidencia directa del código/modelo consultado. Se corrigió la respuesta usando solo información documentada.',
        detected_zone: result.detected_zone,
      };
    }

    // Append booking link to last message if needed
    const lastReply = result.replies[result.replies.length - 1] || '';
    if (result.should_send_booking_link && fullBookingUrl && !lastReply.includes(fullBookingUrl)) {
      result.replies.push(`📅 *Agenda tu hora aquí:*\n${fullBookingUrl}`);
    }

    console.log('AI reply result:', result);

    // ===== Zone detection & auto-assignment =====
    let dryRunDetectedZone: string | null = null;
    if (isDryRun && zoneDetectionEnabled && contactRecord && !contactRecord.zone) {
      const aiZone = (result as any).detected_zone;
      dryRunDetectedZone = typeof aiZone === 'string' && zoneKeyList.includes(aiZone)
        ? aiZone
        : detectZoneFromText(workshopZones, message_text);
    }
    if (!isDryRun && zoneDetectionEnabled && contactRecord && !contactRecord.zone) {
      let detectedZone: string | null = null;
      const aiZone = (result as any).detected_zone;
      if (typeof aiZone === 'string' && zoneKeyList.includes(aiZone)) {
        detectedZone = aiZone;
      } else {
        // Fallback on the latest user message, using the aliases configured per zone
        detectedZone = detectZoneFromText(workshopZones, message_text);
      }

      if (detectedZone) {
        try {
          const { error: updErr } = await supabase
            .from('contacts')
            .update({ zone: detectedZone })
            .eq('id', contactRecord.id);
          if (updErr) {
            console.error('Failed to update contact zone:', updErr);
          } else {
            console.log(`Contact ${contactRecord.id} assigned to zone: ${detectedZone}`);

            // Auto-assign conversation to a STAFF in that zone (if currently unassigned)
            if (!conversation?.assigned_to_user_id) {
              const { data: staffList } = await supabase
                .from('profiles')
                .select('id')
                .eq('workshop_id', workshop_id)
                .eq('status', 'active')
                .eq('zone', detectedZone);

              const staff = (staffList || []) as Array<{ id: string }>;
              let chosen: string | null = null;
              if (staff.length === 1) {
                chosen = staff[0].id;
              } else if (staff.length > 1) {
                // Round-robin: pick STAFF with fewest open conversations
                const counts = await Promise.all(
                  staff.map(async (s) => {
                    const { count } = await supabase
                      .from('conversations')
                      .select('id', { count: 'exact', head: true })
                      .eq('workshop_id', workshop_id)
                      .eq('assigned_to_user_id', s.id)
                      .in('status', ['new', 'in_progress']);
                    return { id: s.id, count: count || 0 };
                  })
                );
                counts.sort((a, b) => a.count - b.count);
                chosen = counts[0].id;
              }

              if (chosen) {
                await supabase
                  .from('conversations')
                  .update({ assigned_to_user_id: chosen })
                  .eq('id', conversation_id);
                console.log(`Conversation ${conversation_id} auto-assigned to staff ${chosen}`);
              }
            }

            // Audit log
            await supabase.from('health_logs').insert({
              workshop_id,
              event_type: 'info',
              category: 'bot',
              message: `Zona asignada automáticamente: ${detectedZone}`,
              metadata: {
                contact_id: contactRecord.id,
                conversation_id,
                zone: detectedZone,
                source: aiZone ? 'ai' : 'regex',
              },
            });
          }
        } catch (zoneErr) {
          console.error('Zone assignment error:', zoneErr);
        }
      }
    }

    // ===== PDF datasheet attachment (opt-in per business) =====
    // When the RAG found an exact product-code match and that chunk came from a
    // PDF document, expose a signed URL so the channel can attach the original file.
    let attachment: { document_id: string; file_name: string; url: string } | null = null;
    const attachments: Array<{ document_id: string; file_name: string; url: string }> = [];


    let resolvedDatasheets: DatasheetDocument[] = [];
    let pdfRequested = false;
    let datasheetAmbiguous = false;

    // Guard evaluated BEFORE any datasheet logic: a single letter/number that
    // matches an option of the bot's last menu is menu navigation, so no SKU
    // extraction, no follow-up memory and no delivery guardrails apply.
    const menuSelection = isMenuSelection(message_text, lastBotMessageText);
    if (menuSelection) {
      console.log('Menu selection detected → skipping datasheet pipeline:', {
        message_text,
        options: extractMenuOptions(lastBotMessageText),
      });
    }

    if (botSettings?.send_pdf_datasheets && !catalogDrivenReply && (!menuSelection || selectedMenuProductCode)) {
      try {

        const lowerCurrent = removeAccents((message_text || '').toLowerCase());
        const pdfRequestRe = /\b(pdf|ficha|fichas|archivo|adjunto|documento|catalogo|folleto|brochure|especificaciones|hoja tecnica|enviame(la|lo|las|los)?|mandame(la|lo|las|los)?|pasame(la|lo|las|los)?|compartemela|mandalo|enviala)\b/;
        const shortConfirmRe = /^(si+|sí+|dale|ok|okay|listo|claro|por favor|porfa|obvio|ya|correcto|exacto|asi es|👍)[\s!¡.?¿,]*$/i;

        const historyRows = (messages || []) as Array<{ text: string; direction: string }>;
        const lastBotText = removeAccents(
          (historyRows.filter(m => m.direction === 'outbound').slice(-1)[0]?.text || '').toLowerCase()
        );
        const botOfferedFile = /\b(pdf|ficha|archivo|adjunto|documento|catalogo)\b/.test(lastBotText);

        pdfRequested =
          pdfRequestRe.test(lowerCurrent) ||
          (shortConfirmRe.test((message_text || '').trim()) && botOfferedFile);

        // Attachments are triggered ONLY by the customer: a code written by them,
        // a menu option they selected, or an explicit request for the datasheet.
        // The bot's own reply is never a source of codes — an invitation such as
        // "¿te dejo la ficha de alguna?" used to attach every listed model.
        const currentCodes = [
          ...(selectedMenuProductCode ? [selectedMenuProductCode] : []),
          // "Una lanza para mi SOC250": the machine is the one they already own.
          ...(partsContext.block && !pdfRequested && detectPartsRequest(message_text) ? [] : readProductCodes(message_text)),
          ...partsChosen.filter(part => offerableDatasheet(part.code, parts)).map(part => part.code),
        ].filter((code, index, all) => all.findIndex(other => normalizeProductCode(other) === normalizeProductCode(code)) === index);
        const shouldResolve = currentCodes.length > 0 || pdfRequested;
        if (shouldResolve) {
          const codes = [...currentCodes];
          // A plural request ("las fichas", "envíamelas") refers to the last
          // option list. Recover only real SOC-shaped SKUs from that list; never
          // treat specs such as "100 bar" or "7 L/min" as product codes.
          const historyDerivedCodes: string[] = [];
          const pluralPdfRequest = isPluralDatasheetRequest(message_text);
          if (pdfRequested && currentCodes.length === 0) {
            const recentCodeGroups = [...historyRows].reverse()
              .map(historyMessage => readProductCodes(historyMessage.text))
              .filter(historyCodes => historyCodes.length > 0);

            if (pluralPdfRequest) {
              // Replies can be split into several WhatsApp messages. Prefer the
              // nearest message containing the complete A/B/C or price list,
              // rather than stopping at a trailing sentence that names only two.
              const completeGroup = recentCodeGroups.find(historyCodes => historyCodes.length >= 3);
              const sourceCodes = completeGroup || recentCodeGroups[0] || [];
              historyDerivedCodes.push(...sourceCodes.slice(0, 3));
            } else {
              // A singular request can recover one unambiguous model only. If the
              // nearest relevant message is a list, do not choose one arbitrarily.
              const nearestCodes = recentCodeGroups[0] || [];
              if (nearestCodes.length === 1) historyDerivedCodes.push(nearestCodes[0]);
            }
          }

          // Several datasheets are allowed when the customer named several models
          // or explicitly requested the fichas (plural) for the last shown list.
          const partDatasheet = strictCodes ? (code: string) => offerableDatasheet(code, parts) : undefined;
          const historyBudget = pluralPdfRequest ? Math.min(historyDerivedCodes.length, 3) : 1;
          const resolution = codes.length > 0
            ? await resolvePdfDatasheets(supabase, workshop_id, codes, Math.min(codes.length, 3), partDatasheet)
            : await resolvePdfDatasheets(supabase, workshop_id, historyDerivedCodes, historyBudget, partDatasheet);

          resolvedDatasheets = resolution.documents;
          datasheetAmbiguous = resolution.ambiguous;

          console.log('Datasheet resolution:', {
            codes,
            historyDerivedCodes,
            resolved: resolvedDatasheets.map(doc => doc.file_name),
            unresolvedCodes: (codes.length > 0 ? codes : historyDerivedCodes).filter(code =>
              !resolvedDatasheets.some(doc => normalizeProductCode(doc.file_name).includes(normalizeProductCode(code)))
            ),
            ambiguous: datasheetAmbiguous,
            pdfRequested,
            pluralPdfRequest,
          });

        }
      } catch (ctxErr) {
        console.error('Datasheet context resolution error:', ctxErr);
      }
    }

    if (botSettings?.send_pdf_datasheets && resolvedDatasheets.length > 0) {
      for (const doc of resolvedDatasheets) {
        try {
          const { data: signed, error: signErr } = await supabase
            .storage
            .from('bot-documents')
            .createSignedUrl(doc.storage_path, 60 * 60 * 24);

          if (signErr) {
            console.error('Failed to sign datasheet URL:', signErr);
          } else if (signed?.signedUrl) {
            attachments.push({
              document_id: doc.id,
              file_name: doc.file_name,
              url: signed.signedUrl,
            });
          }
        } catch (attachErr) {
          console.error('Datasheet attachment error:', attachErr);
        }
      }
      attachment = attachments[0] || null;
      console.log('Datasheet attachments ready:', attachments.map(a => a.file_name));
    }


    // Never narrate storage file names ("041_MH130-10M-I.pdf"): resolve the
    // commercial SKU from the deterministic catalog and fall back to the file
    // name stripped of its numeric prefix and extension.
    let datasheetNames: string[] = [];
    if (attachments.length > 0) {
      const { data: catalogSkus } = await supabase
        .from('product_catalog')
        .select('sku, datasheet_file')
        .eq('workshop_id', workshop_id)
        .in('datasheet_file', attachments.map(a => a.file_name));

      const skuByFile = new Map<string, string>(
        ((catalogSkus || []) as Array<{ sku: string; datasheet_file: string }>)
          .map(row => [row.datasheet_file, row.sku]),
      );

      datasheetNames = attachments.map(a =>
        `*${skuByFile.get(a.file_name) || parts.find(part => part.datasheet_file === a.file_name)?.code || a.file_name.replace(/\.pdf$/i, '').replace(/^\d+[_-]/, '')}*`
      );
    }

    // The PDF is a COMPLEMENT, never a replacement: the recommendation with
    // lettered options must stay intact and the delivery confirmation goes as a
    // separate extra message.
    if (attachments.length > 0) {
      const deliveryLine = attachments.length === 1
        ? `Te adjunto además la ficha técnica de la ${datasheetNames[0]} en PDF. 📄`
        : `Te adjunto además las fichas técnicas de ${datasheetNames.join(' y ')} en PDF. 📄`;

      // Drop only the sentences that contradict the delivery (asking again for
      // a code, or claiming the datasheet does not exist).
      const contradictionRe = /(no tengo (la )?ficha|no puedo envi|ind[ií]came el (c[oó]digo|modelo)|escr[ií]beme el c[oó]digo|necesito el c[oó]digo)/i;

      const keptReplies = (result.replies || [])
        .filter(reply => compactText(reply).length > 0)
        .filter(reply => !contradictionRe.test(removeAccents(reply)));

      result.replies = keptReplies.length > 0
        ? [...keptReplies, deliveryLine]
        : [deliveryLine];
      result.should_handoff = false;
      result.intent = 'consulta';
      result.reasoning = `Respuesta en texto + ${attachments.length} PDF(s) adjunto(s): ${attachments.map(a => a.file_name).join(', ')}.`;
    }


    // Do not claim a file was sent when no attachment was prepared. When a
    // family code is ambiguous, ask for the exact model instead of guessing.
    // The useful part of the answer is preserved: only the delivery promise is
    // removed and a clarifying line is appended.
    if (pdfRequested && attachments.length === 0 && !menuSelection && !catalogDrivenReply) {
      const kept = (result.replies || [])
        .map(stripDeliveryClaims)
        .filter(reply => compactText(reply).length > 0);

      result.replies = kept;
      result.should_handoff = false;
      result.reasoning = datasheetAmbiguous
        ? 'No se adjuntó una ficha porque el código era ambiguo; se conservó íntegramente la información útil.'
        : 'No se pudo preparar el adjunto; se conservó íntegramente la información útil sin derivar.';
    }

    // The language model must never claim a delivery that the attachment
    // pipeline did not prepare. Only a present-tense delivery claim counts:
    // inviting the customer to request the datasheet ("copia y pega el código y
    // te llega su ficha") is legitimate and must be preserved verbatim.
    const claimsFileDelivery =
      !menuSelection &&
      !catalogDrivenReply &&
      attachments.length === 0 &&
      (result.replies || []).some(reply => {
        const plain = removeAccents(reply);
        return DELIVERY_CLAIM_RE.test(plain) && !DELIVERY_INVITATION_RE.test(plain);
      });

    if (claimsFileDelivery) {
      const kept = (result.replies || [])
        .map(stripDeliveryClaims)
        .filter(reply => compactText(reply).length > 0);

      result.replies = kept;
      result.should_handoff = false;
      result.reasoning = 'Se removió la promesa de envío (no había adjunto preparado) conservando la recomendación de la IA.';
    }

    // ===== Layer C: every product code must exist in the catalog =====
    // A code the model invented is removed together with the sentence that
    // carries it. If nothing verifiable survives, the lead goes to a human
    // instead of receiving a fabricated recommendation.
    let handoffByInventedCode = false;

    // The customer asked for retired equipment and the model offered it anyway.
    if (retiredAsked.length > 0 && (result.replies || []).some(reply => findRetiredOffers(reply, retiredSkus).length > 0)) {
      result.replies = attachments.length > 0
        ? [retiredReply(retiredAsked, replacements), ...(result.replies || []).filter(reply => extractKnownCodes(reply, retiredSkus).length === 0)].slice(0, 3)
        : [retiredReply(retiredAsked, replacements)];
      if (!asksForHuman(message_text)) {
        result.should_handoff = false;
        result.intent = 'consulta';
      }
      result.reasoning = `Equipo retirado del catálogo (${retiredAsked.join(', ')}): se informó que ya no se ofrece.`;
    }

    const partCodesAllowed = allowedPartCodes(partsContext.offered, [...partsMentioned, ...partsChosen]);
    const inventedCodesIn = (text: string): string[] => strictCodes
      ? findInventedCodesStrict(text, catalogSkus, {
        documentText,
        retiredSkus,
        customerText: [...messages.filter(m => m.direction === 'inbound').map(m => m.text || ''), message_text].join('\n'),
        allowedCodes: partCodesAllowed,
      }).concat(findForbiddenParts(text, parts, partCodesAllowed, `${documentText}\n${messages.map(m => m.text || '').join('\n')}`))
      : findInventedCodes(text, catalogSkus);
    if (catalogSkus.size > 0 && !catalogDrivenReply) {
      const offending = [...new Set(
        (result.replies || []).flatMap(reply => inventedCodesIn(reply))
      )];

      if (offending.length > 0) {
        console.warn('Invented product codes detected:', offending);

        const sanitized = (result.replies || [])
          .map(reply => {
            const parts = reply.split(/(\n+|(?<=[.!?🙌📄👍])\s+)/);
            return parts.map(part => {
              if (/^(\n+|\s+)$/.test(part)) return part;
              return inventedCodesIn(part).length === 0 ? part : '';
            }).join('')
              .replace(/[ \t]+\n/g, '\n')
              .replace(/\n{3,}/g, '\n\n')
              .trim();
          })
          .filter(reply => reply.length > 0);

        // A verified datasheet was already prepared, or the surviving text still
        // quotes a real catalog code: the answer is trustworthy, so only the
        // offending sentence is dropped — no handoff, no extra notice.
        const stillHasVerifiedContent =
          attachments.length > 0 ||
          sanitized.some(reply =>
            (strictCodes && extractKnownCodes(reply, catalogSkus).length > 0) ||
            extractProductCodes(reply)
              .map(normalizeProductCode)
              .some(code => catalogSkus.has(code))
          );

        if (stillHasVerifiedContent && sanitized.length > 0) {
          result.replies = sanitized.slice(0, 3);
          result.reasoning = `Se eliminó la mención a códigos inexistentes (${offending.join(', ')}); se conservó la información verificada sin derivar.`;
        } else {
          const notice = hidePrices
            ? 'Ese modelo prefiero que te lo confirme un especialista del equipo. Le paso tu consulta para que te responda con el equipo correcto. 🙌'
            : 'Prefiero no darte un código que no tenga confirmado en catálogo. Te derivo con un especialista para entregarte el modelo y precio exactos. 🙌';

          const alreadyDerives = /especialista|ejecutivo|vendedor|te conecto|te derivo/i.test(sanitized.join(' '));
          result.replies = sanitized.length === 0
            ? [notice]
            : alreadyDerives ? sanitized.slice(0, 2) : [...sanitized.slice(0, 2), notice];
          handoffByInventedCode = true;
          result.should_handoff = true;
          result.intent = 'humano';
          result.reasoning = `Se eliminaron códigos inexistentes (${offending.join(', ')}) y se derivó a un humano.`;
        }
      }
    }



    // ===== No prices (features.hide_prices) =====
    // Last word before the customer: whatever produced the reply (model, catalog
    // or fallback), no amount or range gets out, and a price question always
    // says who answers it.
    let priceGuard: { removed: string[]; added: boolean } | null = null;
    if (hidePrices) {
      let hasQuoteData = false;
      if (!isDryRun && conversation?.contact_id) {
        const { data: quoteContact } = await supabase
          .from('contacts')
          .select('email, company_name, tax_id')
          .eq('id', conversation.contact_id)
          .maybeSingle();
        // The four quote fields (name, company, company RUT, email); no shortcut for
        // individuals until the workshop approves one.
        hasQuoteData = Boolean(quoteContact?.email && quoteContact?.company_name && quoteContact?.tax_id);
      }
      const guarded = enforceNoPrices({
        replies: result.replies || [],
        customerMessage: message_text,
        outboundHistory,
        hasQuoteData,
      });
      priceGuard = { removed: guarded.removed, added: guarded.added };
      if (guarded.removed.length > 0) console.warn('Amounts removed from reply:', guarded.removed);
      if (guarded.replies.length > 0) result.replies = guarded.replies;

      // A first price question never pauses the bot; a person, a complaint or a
      // customer who insists after being asked for the data still can.
      if (result.should_handoff && !handoffByInventedCode && !parseFallbackUsed && asksForPrice(message_text) && !asksForHuman(message_text) && !quoteDataRequested(outboundHistory)) {
        result.should_handoff = false;
        result.intent = 'consulta';
      }
    }

    // ===== Permanent response trace =====
    // Every turn records what the model produced and what the customer will
    // actually receive, so any silent rewrite by a guardrail is auditable.
    const finalReplies = [...(result.replies || [])];
    const replyWasRewritten = JSON.stringify(originalReplies) !== JSON.stringify(finalReplies);

    // ===== Product events (commercial module) =====
    // Record-only: runs after the reply is final and never changes it. Which
    // catalog models the customer asked for, the bot showed, the customer
    // picked, and whose datasheet was sent.
    if (!isDryRun && parseFeatures((workshop as any).features).commercial && conversation?.contact_id) {
      try {
        let datasheets: Array<{ file_name: string; sku_normalized: string | null }> = [];
        if (attachments.length > 0) {
          const names = attachments.map(a => a.file_name);
          const { data: mapped } = await supabase
            .from('product_catalog')
            .select('sku_normalized, datasheet_file')
            .eq('workshop_id', workshop_id)
            .in('datasheet_file', names);
          const skuByFile = new Map(((mapped || []) as Array<{ sku_normalized: string; datasheet_file: string }>).map(r => [r.datasheet_file, r.sku_normalized]));
          datasheets = names.map(file_name => ({ file_name, sku_normalized: skuByFile.get(file_name) ?? null }));
        }

        const productEvents = buildProductEvents({
          customerCodes: readProductCodes(message_text),
          chosenCode: selectedMenuProductCode,
          replies: finalReplies,
          datasheets,
          catalogSkus,
        });

        if (productEvents.length > 0) {
          const { error: eventsError } = await supabase.from('conversation_product_events').insert(
            productEvents.map(event => ({
              workshop_id,
              conversation_id,
              contact_id: conversation.contact_id,
              ...event,
            })),
          );
          if (eventsError) console.error('Failed to record product events:', eventsError);
          else console.log('Product events:', productEvents.map(e => `${e.event_type}:${e.sku_normalized ?? e.detail.file_name}`));
        }
      } catch (eventsErr) {
        console.error('Product events error (reply unaffected):', eventsErr);
      }
    }

    console.log('Response trace:', {
      conversation_id,
      catalogDrivenReply,
      attachments: attachments.map(a => a.file_name),
      rewritten: replyWasRewritten,
      ai_original: originalReplies,
      sent_to_customer: finalReplies,
      reasoning: result.reasoning,
    });

    try {
      if (!isDryRun) await supabase.from('health_logs').insert({
        workshop_id,
        event_type: parseFallbackUsed ? 'error' : 'info',
        category: 'bot',
        message: parseFallbackUsed
          ? 'parse_fallback: no se pudo parsear el JSON de la IA, se envió respuesta de respaldo'
          : replyWasRewritten
            ? 'Respuesta de la IA modificada por post-procesamiento'
            : 'Respuesta de la IA enviada sin modificaciones',
        metadata: {
          conversation_id,
          inbound: message_text,
          layer: parseFallbackUsed ? 'parse_fallback' : (replyWasRewritten ? 'post_processing' : 'none'),
          parse_fallback: parseFallbackUsed,
          ai_raw: parseFallbackUsed ? String(aiContent || '').slice(0, 4000) : undefined,
          ai_original: originalReplies,
          sent_to_customer: finalReplies,
          rewritten: replyWasRewritten,
          catalog_driven: catalogDrivenReply,
          catalog_block_rows: catalogBlockRows.length,
          conversation_state: conversationState,
          attachments: attachments.map(a => a.file_name),
          should_handoff: result.should_handoff,
          reasoning: result.reasoning,
          ...(priceGuard ? { price_guard: priceGuard } : {}),
        },
      });

    } catch (traceErr) {
      console.error('Failed to persist response trace:', traceErr);
    }

    return new Response(JSON.stringify({
      success: true,
      ...result,
      booking_url: fullBookingUrl,
      attachment,
      attachments,
      ...(isDryRun ? {
        dry_run: true,
        debug: {
          layer: parseFallbackUsed ? 'parse_fallback' : (replyWasRewritten ? 'post_processing' : 'none'),
          parse_fallback: parseFallbackUsed,
          rewritten: replyWasRewritten,
          catalog_driven: catalogDrivenReply,
          ai_original: originalReplies,
          conversation_state: conversationState,
          retrieval_query: retrievalQuery,
          catalog_block_rows: catalogBlockRows.length,
          detected_zone: dryRunDetectedZone,
          ...(priceGuard ? { price_guard: priceGuard } : {}),
        },
      } : {}),
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });


  } catch (error: unknown) {
    console.error('Build AI reply error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';

    // Log error to health_logs for monitoring
    try {
      if (!isDryRun) await supabase.from('health_logs').insert({
        workshop_id: null,
        event_type: 'error',
        category: 'bot',
        message: `AI reply error: ${message}`,
        metadata: { error: message, timestamp: new Date().toISOString() }
      });
    } catch (logErr) {
      console.error('Failed to log to health_logs:', logErr);
    }

    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
