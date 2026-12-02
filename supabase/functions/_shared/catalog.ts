// Deterministic product catalog: the ONLY source of truth for prices.
// Prices must never be recovered by semantic similarity — a wrong chunk means a
// wrong price for the customer. Every figure comes from public.product_catalog,
// queried directly by SKU (or by selection block).

import { normalizeProductCode } from "./datasheets.ts";

export interface CatalogRow {
  sku: string;
  sku_normalized: string;
  water_type: string | null;
  motor_type: string | null;
  pressure_bar: string | null;
  flow_lmin: string | null;
  temp_max: string | null;
  price_min: number | null;
  price_max: number | null;
  datasheet_file: string | null;
  outlet_connection?: string | null;
  nozzle_size?: string | null;
}

// '*' and a filter here, instead of naming is_active in the query: the function
// keeps working whether or not the column already exists.
const CATALOG_COLUMNS = '*';

// Retired equipment (is_active = false) does not exist for the bot.
export function activeRows<T>(rows: T[] | null | undefined): T[] {
  return (rows || []).filter(row => (row as { is_active?: boolean | null }).is_active !== false);
}

const clp = (value: number) => `$${Number(value).toLocaleString('es-CL')}`;

export function formatCatalogPrice(row: CatalogRow): string {
  if (row.price_min && row.price_max && row.price_min !== row.price_max) {
    return `rango referencial ${clp(row.price_min)} a ${clp(row.price_max)} neto`;
  }
  const single = row.price_min || row.price_max;
  return single ? `valor referencial aprox. ${clp(single)} neto` : 'sin precio documentado';
}

export function formatCatalogLine(row: CatalogRow): string {
  const specs = [
    row.pressure_bar ? `${row.pressure_bar} bar` : null,
    row.flow_lmin ? `${row.flow_lmin} L/min` : null,
    row.temp_max && row.temp_max !== '—' ? `temp máx ${row.temp_max}°C` : null,
  ].filter(Boolean).join(' | ');
  return `${row.sku} → ${formatCatalogPrice(row)}${specs ? ` (${specs})` : ''}${row.datasheet_file ? ` | ficha ${row.datasheet_file}` : ''}`;
}

// Workshops with hide_prices: same line without any amount. A separate function,
// not a flag, because callers use rows.map(formatCatalogLine).
export function formatCatalogLineWithoutPrice(row: CatalogRow): string {
  return formatCatalogLine({ ...row, price_min: null, price_max: null }).replace('sin precio documentado', 'en catálogo');
}

// deno-lint-ignore no-explicit-any
export async function fetchCatalogBySkus(
  supabase: any,
  workshopId: string,
  codes: string[],
): Promise<CatalogRow[]> {
  const normalized = [...new Set(codes.map(normalizeProductCode).filter(c => c.length >= 4))];
  if (normalized.length === 0) return [];

  const { data, error } = await supabase
    .from('product_catalog')
    .select(CATALOG_COLUMNS)
    .eq('workshop_id', workshopId)
    .in('sku_normalized', normalized);

  if (error) {
    console.error('Catalog lookup by SKU failed:', error);
    return [];
  }
  return activeRows(data as CatalogRow[]);
}

const WATER_MAP: Record<string, string> = {
  'agua caliente': 'AGUA CALIENTE',
  'agua fría': 'AGUA FRÍA',
  'agua fria': 'AGUA FRÍA',
};

const MOTOR_MAP: Record<string, string> = {
  'motor diésel': 'DIÉSEL',
  'motor diesel': 'DIÉSEL',
  'motor a bencina': 'BENCINA',
  'eléctrica 380V trifásica': 'ELÉCTRICA 380V',
  'eléctrica 220V monofásica': 'ELÉCTRICA 220V',
};

export function mapWaterType(agua: string | null): string | null {
  return agua ? (WATER_MAP[agua.toLowerCase()] ?? null) : null;
}

export function mapMotorType(motor: string | null): string | null {
  return motor ? (MOTOR_MAP[motor] ?? MOTOR_MAP[motor.toLowerCase()] ?? null) : null;
}

// Section index (layer B): the whole selection block is served from the table,
// so a chunk cut can never truncate the list of valid models.
// deno-lint-ignore no-explicit-any
export async function fetchCatalogBlock(
  supabase: any,
  workshopId: string,
  waterType: string | null,
  motorType: string | null,
): Promise<CatalogRow[]> {
  if (!waterType && !motorType) return [];

  let query = supabase
    .from('product_catalog')
    .select(CATALOG_COLUMNS)
    .eq('workshop_id', workshopId)
    .order('price_min', { ascending: true });

  if (waterType) query = query.eq('water_type', waterType);
  if (motorType) query = query.eq('motor_type', motorType);

  const { data, error } = await query;
  if (error) {
    console.error('Catalog block lookup failed:', error);
    return [];
  }
  return activeRows(data as CatalogRow[]);
}

// deno-lint-ignore no-explicit-any
export async function fetchCatalogSkuSet(supabase: any, workshopId: string): Promise<Set<string>> {
  const { data, error } = await supabase
    .from('product_catalog')
    .select(CATALOG_COLUMNS)
    .eq('workshop_id', workshopId)
    .limit(5000);

  if (error) {
    console.error('Catalog SKU set lookup failed:', error);
    return new Set();
  }
  return new Set(activeRows(data as Array<{ sku_normalized: string }>).map(r => r.sku_normalized));
}

// deno-lint-ignore no-explicit-any
export async function fetchRetiredSkus(supabase: any, workshopId: string): Promise<Map<string, string | null>> {
  const { data, error } = await supabase
    .from('product_catalog')
    .select('*')
    .eq('workshop_id', workshopId)
    .eq('is_active', false)
    .limit(5000);

  if (error) {
    console.error('Retired SKU lookup failed:', error);
    return new Map();
  }
  return new Map(((data || []) as Array<{ sku_normalized: string; replaced_by?: string | null }>).map(r => [r.sku_normalized, r.replaced_by || null]));
}

// Codes as they are written in a reply: at least two letters followed by digits
// (SOC250/15ACD-C2, PWGB200-15T, TX1318000, MH120-10M...). Plain measurements
// ("250 bar", "15 L/min") never match.
const REPLY_CODE_RE = /\b[A-Z]{2,7}\d{2,4}(?:[/\-.][A-Z0-9]{1,10}){0,3}[A-Z0-9]*\b/g;

// Spanish words that would otherwise look like a prefix ("ELECTRICA 380V").
const CODE_PREFIX_STOPLIST = new Set([
  'ELECTRICA', 'ELECTRICO', 'TRIFASICA', 'MONOFASICA', 'AGUA', 'CALIENTE', 'FRIA',
  'BAR', 'PSI', 'HP', 'KW', 'RPM', 'IVA', 'CLP', 'PDF', 'MODELO', 'FICHA', 'RUTA',
]);

export function extractQuotedCodes(text: string): string[] {
  const plain = (text || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  const found = plain.match(REPLY_CODE_RE) || [];
  const out: string[] = [];
  for (const raw of found) {
    const prefix = raw.match(/^[A-Z]+/)?.[0] || '';
    if (CODE_PREFIX_STOPLIST.has(prefix)) continue;
    const normalized = normalizeProductCode(raw);
    if (normalized.length < 6) continue;
    if (!out.includes(raw.trim())) out.push(raw.trim());
  }
  return out;
}

// Layer C: any code the model writes must exist in the catalog.
export function findInventedCodes(text: string, knownSkus: Set<string>): string[] {
  if (knownSkus.size === 0) return [];
  return extractQuotedCodes(text).filter(code => !knownSkus.has(normalizeProductCode(code)));
}

// ---------------------------------------------------------------------------
// Strict mode (commercial workshops): reads codes by comparing them with the
// catalog instead of relying only on their shape.

const plainUpper = (text: string) =>
  (text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

const CODE_TOKEN_RE = /[A-Z0-9]+(?:[/\-.][A-Z0-9]+)*/g;

interface CodeToken { text: string; start: number; end: number }

function codeTokens(plain: string): CodeToken[] {
  return [...plain.matchAll(CODE_TOKEN_RE)].map(m => ({ text: m[0], start: m.index!, end: m.index! + m[0].length }));
}

function knownTokens(plain: string, knownSkus: Set<string>): CodeToken[] {
  const tokens = codeTokens(plain);
  const found: CodeToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    // "soc170 13ef" is the same code as "SOC170/13EF": up to three pieces.
    for (let size = Math.min(3, tokens.length - i); size >= 1; size--) {
      const last = tokens[i + size - 1];
      const text = plain.slice(tokens[i].start, last.end);
      if (size > 1 && !/^[A-Z0-9/\-. ]+$/.test(text)) continue;
      const normalized = normalizeProductCode(text);
      if (normalized.length < 4 || !/[A-Z]/.test(normalized) || !/\d/.test(normalized) || !knownSkus.has(normalized)) continue;
      found.push({ text, start: tokens[i].start, end: last.end });
      i += size - 1;
      break;
    }
  }
  return found;
}

// Catalog codes written in a text, whatever their shape (E250-15,
// NEWEN-AUTO250/15AFD-AR-TO, PWPP200/41.STR). Only real codes are returned.
export function extractKnownCodes(text: string, knownSkus: Set<string>): string[] {
  if (knownSkus.size === 0) return [];
  return [...new Set(knownTokens(plainUpper(text), knownSkus).map(token => token.text))];
}

// Known codes first; a shape-based candidate that is just a piece of one of
// them ("AUTO250/15AFD-AR-TO") is dropped.
export function mergeKnownCodes(text: string, candidates: string[], knownSkus: Set<string>): string[] {
  const known = extractKnownCodes(text, knownSkus);
  const normalizedKnown = known.map(normalizeProductCode);
  const rest = candidates.filter(code => {
    const normalized = normalizeProductCode(code);
    return !normalizedKnown.some(value => value.includes(normalized) || normalized.includes(value));
  });
  return [...known, ...rest];
}

// One-letter families too: E250-15, M200-15.
const SINGLE_LETTER_CODE_RE = /(?<![A-Z0-9/\-.])[A-Z]\d{3}-\d{1,2}[A-Z0-9]*(?![A-Z0-9/\-])/g;
// SOC250, SOC250/15: a family, as long as real codes start with it.
const FAMILY_CODE_RE = /^[A-Z]+(?:-[A-Z]+)?\d+(?:[/-]\d+)?$/;
const DENIAL_RE = /\bNO\s+(?:LA\s+|LO\s+|ME\s+|TE\s+|ESTA|APARECE|FIGURA|EXISTE|TENGO|TENEMOS|MANEJ|CORRESPONDE)|\bYA\s+NO\b|DESCONTINUAD|REEMPLAZ|\bRETIRAD/;

const RETIRED_DENIAL_RE = /\bYA\s+NO\b|\bNO\s+(?:[A-Z]+\s+){0,2}?(?:ESTA|APARECE|FIGURA|EXISTE|TENGO|TENEMOS|MANEJ|VEND|OFREC|TRABAJ|DISPON|CONTAMOS)|DESCONTINUAD|REEMPLAZ|\bRETIRAD|\bPASO\s+A\s+SER\b/;

// Retired codes a text presents as if they were still on offer.
export function findRetiredOffers(text: string, retiredSkus: Set<string>): string[] {
  const codes = extractKnownCodes(text, retiredSkus);
  return codes.length > 0 && !RETIRED_DENIAL_RE.test(plainUpper(text)) ? codes : [];
}

// Replacements come from the client (product_catalog.replaced_by), never deduced.
export const retiredNotice = (codes: string[], replacements: Map<string, string | null> = new Map()): string => {
  const known = codes.flatMap(code => {
    const next = replacements.get(normalizeProductCode(code));
    return next ? [`${code} pasó a ser ${next}`] : [];
  });
  return `EQUIPO RETIRADO DEL CATÁLOGO: ${codes.join(', ')}. Ya no se ofrece. Dile al cliente que ya no está en el catálogo vigente, no des sus datos ni su ficha, y ${known.length > 0 ? `cuéntale el código vigente: ${known.join('; ')}` : 'ayúdalo a elegir un equipo actual, sin afirmar que otro modelo lo reemplaza'}.\n\n`;
};

export const retiredReply = (codes: string[], replacements: Map<string, string | null> = new Map()): string => {
  const next = codes.length === 1 ? replacements.get(normalizeProductCode(codes[0])) : null;
  if (next) return `El código *${codes[0]}* ya no está en nuestro catálogo vigente: pasó a ser *${next}*. ¿Quieres que te mande la ficha de ese?`;
  return `${codes.length > 1 ? 'Esos equipos' : 'Ese equipo'} (${codes.map(code => `*${code}*`).join(', ')}) ya no ${codes.length > 1 ? 'están' : 'está'} en nuestro catálogo vigente. Cuéntame qué necesitas lavar y te recomiendo uno actual que te sirva.`;
};

// Layer C, strict version: same rule (every code must exist in the catalog)
// without treating as invented the real codes with an unusual shape, families
// of real codes, components named in the documents (a pump model) or the
// customer's own code inside a sentence that denies having it.
export function findInventedCodesStrict(
  text: string,
  knownSkus: Set<string>,
  context: { documentText?: string; customerText?: string; retiredSkus?: Set<string>; allowedCodes?: Set<string> } = {},
): string[] {
  if (knownSkus.size === 0) return [];
  // Retired equipment is never excused by a document that still names it.
  const retired = context.retiredSkus?.size ? findRetiredOffers(text, context.retiredSkus) : [];
  let plain = plainUpper(text);
  for (const token of knownTokens(plain, knownSkus)) {
    plain = plain.slice(0, token.start) + ' '.repeat(token.end - token.start) + plain.slice(token.end);
  }
  const candidates = [...new Set([...extractQuotedCodes(plain), ...(plain.match(SINGLE_LETTER_CODE_RE) || [])])];
  if (candidates.length === 0) return retired;

  const documentCodes = new Set(codeTokens(plainUpper(context.documentText || '')).map(t => normalizeProductCode(t.text)));
  const customerCodes = new Set(codeTokens(plainUpper(context.customerText || '')).map(t => normalizeProductCode(t.text)));
  const denies = DENIAL_RE.test(plain);

  const invented = candidates.filter(code => {
    const normalized = normalizeProductCode(code);
    if (knownSkus.has(normalized) || context.retiredSkus?.has(normalized) || context.allowedCodes?.has(normalized)) return false;
    if (FAMILY_CODE_RE.test(code) && [...knownSkus].some(sku => sku.startsWith(normalized))) return false;
    if (documentCodes.has(normalized)) return false;
    return !(denies && customerCodes.has(normalized));
  });
  return [...new Set([...retired, ...invented])];
}
