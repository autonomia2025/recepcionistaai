// Pumps and accessories (public.parts_catalog). Two rules, applied here and not
// left to the model: only publishable products exist for the customer, and an
// accessory is offered only when every compatibility datum is known and fits.
// A workshop without rows in the table is not affected.

import { normalizeProductCode } from "./datasheets.ts";

export interface PartRow {
  kind: 'bomba' | 'accesorio';
  code: string;
  code_normalized: string;
  equivalent_codes: string[] | null;
  name: string | null;
  family: string;
  part_type: string | null;
  phase: number | null;
  brand: string | null;
  model: string | null;
  manufacturer_code: string | null;
  pressure_bar: number | null;
  flow_lmin: number | null;
  temp_max: number | null;
  connections: string | null;
  nozzle_size: string | null;
  specs: Record<string, unknown> | null;
  used_in: string[] | null;
  datasheet_file: string | null;
  datasheet_blocked: boolean;
  publishable: boolean;
}

export interface Machine {
  label: string;
  pressure: number | null;
  flow: number | null;
  hot: boolean | null;
  temp: number | null;
  connection: string | null;
  nozzle: string | null;
}

export interface PartsRequest { kind: 'bomba' | 'accesorio'; family: string | null }

// Names of the families as written in the client's master. 'Otros' matches none
// of them: the seller attends it.
export const PISTON_PUMP_FAMILY = 'Bomba de pistones de alta presión';
const NOZZLE_FAMILIES = ['Boquillas de abanico y chorro', 'Boquillas rotatorias y turbo'];
const ACCESSORY_FAMILIES: Array<[RegExp, string | null]> = [
  [/\bboquillas?\b.*\b(?:rotat\w*|rotativ\w*|turbo)|\bturbo\s?boquillas?\b/, 'Boquillas rotatorias y turbo'],
  [/\bboquillas?\b.*\bdestapa|\bdestapa\w*\s+(?:canerias?|ductos?)/, 'Otros'],
  [/\bboquillas?\b/, 'Boquillas de abanico y chorro'],
  [/\blanza\w*\b.*\bespuma|\binyector\w*\b|\bespumador\w*\b|\bespumer\w*\b|\bfoam\b/, 'Inyectores de químico y espuma'],
  [/\bpistolas?\b/, 'Pistolas'],
  [/\blanzas?\b/, 'Lanzas'],
  [/\bmangueras?\b/, 'Mangueras de alta presión'],
  [/\bacoples?\b|\buni(?:on|ones)\s+giratori/, 'Acoples rápidos y uniones giratorias'],
  [/\brepuestos?\b|\bvalvulas?\b|\bmanometros?\b|\bfiltros?\b|\bcarretes?\b|\bkits?\s+de\s+repar/, 'Otros'],
  [/\baccesorios?\b/, null],
];
const PUMP_RE = /\b(?:moto)?bombas?\b|\bannovi\b|\binterpump\b|\bpratissoli\b/;
// What a machine includes is answered from its datasheet, not sold as a part.
const INCLUDED_RE = /\b(?:traen?|viene[n]?|incluye[n]?|lleva[n]?)\b/;
const MACHINE_WITH_RE = /\bhidrolavadoras?\s+con\b/;

const BUYING_RE = /\b(?:necesito|necesitamos|busco|buscamos|quiero|queremos|comprar|cotiz\w*|venden|repuestos?)\b/;

const plain = (text: string) => (text || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function detectPartsRequest(text: string): PartsRequest | null {
  const value = plain(text);
  if (MACHINE_WITH_RE.test(value)) return null;
  if (INCLUDED_RE.test(value) && !BUYING_RE.test(value)) return null;
  for (const [re, family] of ACCESSORY_FAMILIES) if (re.test(value)) return { kind: 'accesorio', family };
  return PUMP_RE.test(value) ? { kind: 'bomba', family: PISTON_PUMP_FAMILY } : null;
}

// deno-lint-ignore no-explicit-any
export async function fetchParts(supabase: any, workshopId: string): Promise<PartRow[]> {
  // Publishable rows first: they are never cut by the 1000-row page.
  const { data, error } = await supabase
    .from('parts_catalog')
    .select('kind, code, code_normalized, equivalent_codes, name, family, part_type, phase, brand, model, manufacturer_code, pressure_bar, flow_lmin, temp_max, connections, nozzle_size, specs, used_in, datasheet_file, datasheet_blocked, publishable')
    .eq('workshop_id', workshopId)
    .order('publishable', { ascending: false })
    .order('code_normalized', { ascending: true })
    .limit(1000);
  if (error) {
    console.error('Parts catalog lookup failed:', error);
    return [];
  }
  return (data || []) as PartRow[];
}

// What the customer may see: "Sí" in the master, a family the bot attends.
export const isOfferable = (part: PartRow): boolean =>
  part.publishable === true && (part.kind === 'bomba' ? part.family === PISTON_PUMP_FAMILY : part.phase === 1);

// Every run of up to six consecutive pieces, joined: "ZX 15.20 H", "99901".
// Figures separated by a space ("200 15") are measures, never one code.
function joinedTokens(text: string): Set<string> {
  const value = (text || '').normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
  const tokens = [...value.matchAll(/[A-Z0-9]+/g)].map(m => ({ text: m[0], start: m.index!, end: m.index! + m[0].length }));
  const joined = new Set<string>();
  for (let i = 0; i < tokens.length; i++) {
    let run = '';
    for (let j = i; j < Math.min(i + 6, tokens.length); j++) {
      run += tokens[j].text;
      const source = value.slice(tokens[i].start, tokens[j].end);
      if (j === i || /[A-Z]/.test(run) || !/\s/.test(source)) joined.add(run);
    }
  }
  return joined;
}

const partCodes = (part: PartRow): string[] => [part.code, ...(part.equivalent_codes || [])].map(normalizeProductCode).filter(code => code.length >= 4);

export function mentionedParts(text: string, parts: PartRow[]): PartRow[] {
  const joined = joinedTokens(text);
  return parts.filter(part =>
    [...partCodes(part), normalizeProductCode(part.manufacturer_code || ''), normalizeProductCode(part.model || '')]
      .some(code => code.length >= 4 && /\d/.test(code) && joined.has(code)));
}

const toNumber = (value: unknown): number | null => {
  const found = String(value ?? '').replace(',', '.').match(/\d+(?:\.\d+)?/);
  return found ? Number(found[0]) : null;
};

export function machineFromCatalog(row: {
  sku: string; water_type: string | null; pressure_bar: string | null; flow_lmin: string | null; temp_max: string | null;
  outlet_connection?: string | null; nozzle_size?: string | null;
}): Machine {
  return {
    label: row.sku,
    pressure: toNumber(row.pressure_bar),
    flow: toNumber(row.flow_lmin),
    hot: row.water_type ? row.water_type === 'AGUA CALIENTE' : null,
    temp: toNumber(row.temp_max),
    connection: row.outlet_connection || null,
    nozzle: row.nozzle_size || null,
  };
}

// A machine of another brand: only what the customer wrote, nothing assumed.
export function machineFromText(text: string): Machine | null {
  const value = plain(text);
  const pressure = toNumber(value.match(/(\d{2,4})\s*(?:bar|bares)\b/)?.[1]);
  const flow = toNumber(value.match(/(\d{1,3}(?:[.,]\d+)?)\s*(?:l\/min|lpm|lts?\b|litros?)/)?.[1]);
  if (pressure === null || flow === null) return null;
  return {
    label: `${pressure} bar y ${flow} L/min`,
    pressure,
    flow,
    hot: /agua caliente/.test(value) ? true : /agua fria/.test(value) ? false : null,
    temp: toNumber(value.match(/(\d{2,3})\s*(?:°|º|grados)/)?.[1]),
    connection: value.match(/\bm22(?:x1[.,]5)?\b|\b\d\/\d\s*(?:bsp|npt)\b|\bg\s*\d\/\d\b/)?.[0] || null,
    nozzle: null,
  };
}

interface Thread { size: string; standard: string; gender: string | null }

// "G 3/8 M · M22x1,5 F". A size without its standard (a bare "3/8": BSP or
// NPT?) cannot be compared, so it does not count.
export function parseThreads(text: string | null): Thread[] {
  return (text || '').split(/[·;]/).flatMap((piece): Thread[] => {
    const value = piece.toUpperCase().replace(/,/g, '.').trim();
    const gender = value.match(/(?:^|[\s\d])([MF])$/)?.[1] || null;
    if (/\bM22\b|\bM22X/.test(value)) return [{ size: 'M22', standard: 'METRIC', gender }];
    const size = value.match(/(?:\d\s+)?\d{1,2}\/\d{1,2}/)?.[0];
    const standard = /NPT/.test(value) ? 'NPT' : /BSP|\bG\s*\d/.test(value) ? 'BSP' : null;
    return size && standard ? [{ size, standard, gender }] : [];
  });
}

function connectionsFit(machine: string | null, part: string | null): boolean | null {
  const a = parseThreads(machine);
  const b = parseThreads(part);
  if (a.length === 0 || b.length === 0) return null;
  return a.some(x => b.some(y => x.size === y.size && x.standard === y.standard && !(x.gender && x.gender === y.gender)));
}

// 'missing' is never treated as compatible.
export function checkCompatibility(part: PartRow, machine: Machine): 'ok' | 'no' | 'missing' {
  const atLeast = (have: number | null, need: number | null) => (have === null || need === null ? null : Number(have) >= need);
  const checks: Array<boolean | null> = [
    atLeast(part.pressure_bar, machine.pressure),
    connectionsFit(machine.connection, part.connections),
    // Cold-water machines set no temperature requirement.
    machine.hot === null ? null : machine.hot ? atLeast(part.temp_max, machine.temp) : true,
    // Nozzles are chosen by size for that pressure and flow, not by maximum flow.
    NOZZLE_FAMILIES.includes(part.family)
      ? (machine.nozzle && part.nozzle_size ? toNumber(machine.nozzle) === toNumber(part.nozzle_size) : null)
      : atLeast(part.flow_lmin, machine.flow),
  ];
  if (checks.includes(false)) return 'no';
  return checks.includes(null) ? 'missing' : 'ok';
}

const pumpCovers = (pump: PartRow, machine: Machine): boolean =>
  pump.pressure_bar !== null && pump.flow_lmin !== null && machine.pressure !== null && machine.flow !== null &&
  Number(pump.pressure_bar) >= machine.pressure && Number(pump.flow_lmin) >= machine.flow;

// Public columns only.
export function formatPart(part: PartRow): string {
  const specs = [
    part.pressure_bar !== null ? `${part.pressure_bar} bar máx` : null,
    part.flow_lmin !== null ? `${part.flow_lmin} L/min` : null,
    part.temp_max !== null ? `${part.temp_max}°C máx` : null,
    part.connections ? `conexión ${part.connections}` : null,
    part.nozzle_size ? `tamaño ${part.nozzle_size}` : null,
    ...Object.entries(part.specs || {}).map(([key, value]) => `${key}: ${value}`),
  ].filter(Boolean).join(' | ');
  const name = part.name || [part.part_type || part.family, part.brand, part.model].filter(Boolean).join(' ');
  return `${part.code} → ${name}${specs ? ` (${specs})` : ''}${part.datasheet_file && !part.datasheet_blocked ? ' | tiene ficha' : ''}`;
}

const DERIVE = 'No ofrezcas, confirmes ni describas ningún código, modelo, medida, stock ni ficha de este producto. Di que lo ve directamente el vendedor y pide en UN mensaje nombre, empresa, RUT de la empresa y correo (solo lo que falte). Sigue en la conversación: should_handoff false, salvo que pida hablar con una persona.';
const MAX_OPTIONS = 6;

export interface PartsContext { block: string; offered: PartRow[] }

export function buildPartsContext(input: {
  request: PartsRequest | null;
  parts: PartRow[];
  mentioned: PartRow[];
  machine: Machine | null;
}): PartsContext {
  const { parts, machine } = input;
  const mentioned = input.mentioned;
  const request = input.request ?? (mentioned[0] ? { kind: mentioned[0].kind, family: mentioned[0].family } : null);
  if (parts.length === 0 || !request) return { block: '', offered: [] };

  const title = `${request.kind === 'bomba' ? 'BOMBAS' : 'ACCESORIOS'} — REGLA DE PRODUCTOS PUBLICABLES. Si el cliente pregunta qué trae una hidrolavadora, responde con su ficha; si quiere comprar una bomba, un accesorio o un repuesto:\n`;
  const derive = (why: string): PartsContext => ({ block: `${title}${why} ${DERIVE}\n\n`, offered: [] });
  const offer = (options: PartRow[]): PartsContext => ({
    block: `${title}Ofrece ÚNICAMENTE estos, con letras, máximo tres por mensaje, códigos copiados tal cual y sin precio (están autorizados aunque no aparezcan en otro bloque). Si ninguno le sirve, lo ve el vendedor.\n${options.map(formatPart).join('\n')}\n\n`,
    offered: options,
  });

  const pool = parts.filter(part => isOfferable(part) && part.kind === request.kind && (!request.family || part.family === request.family));
  if (mentioned.length > 0 && !mentioned.some(isOfferable)) return derive('El producto que nombra no está habilitado.');
  if (pool.length === 0) return derive('No hay productos habilitados para esta consulta.');

  if (request.kind === 'bomba') {
    const asked = pool.filter(part => mentioned.some(row => row.code === part.code));
    if (asked.length > 0) return offer(asked.slice(0, MAX_OPTIONS));
    if (!machine) return { block: `${title}Todavía no nombres códigos. Pregunta para qué hidrolavadora es (modelo exacto) o la presión y el caudal de la bomba.\n\n`, offered: [] };
    const fits = pool.filter(part => pumpCovers(part, machine));
    const documented = fits.filter(part => (part.used_in || []).some(sku => normalizeProductCode(sku) === normalizeProductCode(machine.label)));
    // For a known machine only its documented pump; with loose data, the same flow.
    const options = /\d+ bar y /.test(machine.label)
      ? fits.filter(part => Number(part.flow_lmin) <= (machine.flow || 0) * 1.1 && Number(part.pressure_bar) <= (machine.pressure || 0) * 1.25)
      : documented;
    return options.length > 0 ? offer(options.slice(0, MAX_OPTIONS)) : derive('Ninguna bomba habilitada está documentada para ese equipo.');
  }

  if (!request.family) return { block: `${title}Todavía no nombres códigos. Pregunta qué accesorio necesita. Si es un repuesto o algo instalado en el equipo: ${DERIVE}\n\n`, offered: [] };
  if (!machine) return { block: `${title}Todavía no nombres códigos. Pregunta qué hidrolavadora usa (modelo exacto). Si es de otra marca, pide presión, caudal, si es de agua caliente o fría y la conexión; también sirve una foto de la placa. Si no los tiene: ${DERIVE}\n\n`, offered: [] };
  const options = pool.filter(part => checkCompatibility(part, machine) === 'ok');
  return options.length > 0
    ? offer(options.slice(0, MAX_OPTIONS))
    : derive('No hay un accesorio habilitado cuya compatibilidad con esa hidrolavadora esté comprobada (presión, caudal, temperatura y conexión).');
}

// Codes a reply may write without being taken for invented ones: those offered
// in this turn and those the customer wrote.
export function allowedPartCodes(offered: PartRow[], mentioned: PartRow[]): Set<string> {
  return new Set([...offered, ...mentioned].flatMap(part => [
    ...partCodes(part), normalizeProductCode(part.manufacturer_code || ''), normalizeProductCode(part.model || ''),
  ]).filter(Boolean));
}

// SOC accessory codes can be digits only (9000.0001.10), a shape the general
// filter does not read. Phones and RUTs do not end in a two-digit group.
const DOTTED_CODE_RE = /(?<![\d.])\d{2,4}\.\d{4}\.\d{2}(?![\d.])/g;

export function findForbiddenParts(text: string, parts: PartRow[], allowed: Set<string>, documentText = ''): string[] {
  if (parts.length === 0) return [];
  const joined = joinedTokens(text);
  const documented = joinedTokens(documentText);
  // "Bomba Interpump WW186" describes a machine: a pump model is not an offer.
  const models = new Set(parts.map(part => normalizeProductCode(part.model || '')));
  const known = parts.flatMap(part => partCodes(part).filter(code =>
    code.length >= 5 && /\d/.test(code) && joined.has(code) && !allowed.has(code) && !documented.has(code) && !models.has(code)));
  const dotted = (text.match(DOTTED_CODE_RE) || []).map(normalizeProductCode).filter(code => !allowed.has(code));
  return [...new Set([...known, ...dotted])];
}

// The only way a pump datasheet (FT-BOMBA-…) reaches a customer.
export function offerableDatasheet(code: string, parts: PartRow[]): string | null {
  const normalized = normalizeProductCode(code);
  const part = parts.find(row => isOfferable(row) && !row.datasheet_blocked && row.datasheet_file && partCodes(row).includes(normalized));
  return part?.datasheet_file || null;
}
