import { describe, expect, it } from "vitest";
import {
  allowedPartCodes, buildPartsContext, checkCompatibility, detectPartsRequest, findForbiddenParts, isOfferable,
  machineFromCatalog, machineFromText, mentionedParts, offerableDatasheet, type PartRow, PISTON_PUMP_FAMILY,
} from "../../supabase/functions/_shared/parts.ts";
import { resolvePdfDatasheet } from "../../supabase/functions/_shared/datasheets.ts";
import { findInventedCodesStrict, findRetiredOffers, retiredNotice, retiredReply } from "../../supabase/functions/_shared/catalog.ts";

const part = (over: Partial<PartRow>): PartRow => ({
  kind: "accesorio", code: "9000.0001.10", code_normalized: "9000000110", equivalent_codes: [], name: null, family: "Pistolas",
  part_type: "Pistola", phase: 1, brand: null, model: null, manufacturer_code: null, pressure_bar: 350, flow_lmin: 40, temp_max: 150,
  connections: "G 3/8 F", nozzle_size: null, specs: {}, used_in: [], datasheet_file: null, datasheet_blocked: false, publishable: true, ...over,
});
const pump = (over: Partial<PartRow> = {}) => part({
  kind: "bomba", code: "99901", code_normalized: "99901", family: PISTON_PUMP_FAMILY, part_type: null, phase: null, brand: "Marca", model: "ZX 15.20 H",
  pressure_bar: 200, flow_lmin: 15, temp_max: null, connections: null, used_in: ["XYZ200/15EF"], datasheet_file: "FT-BOMBA-99901_ZX.pdf", ...over,
});
const machine = machineFromCatalog({ sku: "XYZ200/15EF", water_type: "AGUA CALIENTE", pressure_bar: "200", flow_lmin: "15", temp_max: "90", outlet_connection: "3/8 BSP M" });
const pistols = { kind: "accesorio" as const, family: "Pistolas" };

describe("productos publicables", () => {
  it("nada publicable: sin códigos y con derivación que pide los datos", () => {
    const parts = [part({ publishable: false }), pump({ publishable: false })];
    for (const request of [pistols, { kind: "bomba" as const, family: PISTON_PUMP_FAMILY }]) {
      const context = buildPartsContext({ request, parts, mentioned: [], machine });
      expect(context.offered).toEqual([]);
      expect(context.block).toContain("RUT de la empresa");
      expect(context.block).not.toContain("9000.0001.10");
      expect(context.block).not.toContain("99901");
    }
  });
  it("marcar Sí habilita oferta y ficha sin tocar nada más", () => {
    expect(offerableDatasheet("99901", [pump({ publishable: false })])).toBeNull();
    expect(offerableDatasheet("99901", [pump()])).toBe("FT-BOMBA-99901_ZX.pdf");
    expect(buildPartsContext({ request: null, parts: [pump()], mentioned: [pump()], machine: null }).block).toContain("99901 → ");
    expect(buildPartsContext({ request: pistols, parts: [part({})], mentioned: [], machine }).offered).toHaveLength(1);
  });
  it("otras bombas, accesorios de fase 2 y fichas bloqueadas no salen aunque digan Sí", () => {
    expect(isOfferable(pump({ family: "Bomba de combustible (quemador)" }))).toBe(false);
    expect(isOfferable(part({ phase: 2 }))).toBe(false);
    expect(offerableDatasheet("99901", [pump({ datasheet_blocked: true })])).toBeNull();
  });
  it("sin filas (otros negocios) no hace nada", () => {
    expect(buildPartsContext({ request: pistols, parts: [], mentioned: [], machine })).toEqual({ block: "", offered: [] });
    expect(findForbiddenParts("la 9000.0001.10", [], new Set())).toEqual([]);
  });
  it("sin máquina pregunta cuál usa; una bomba nombrada y no habilitada se deriva", () => {
    expect(buildPartsContext({ request: pistols, parts: [part({})], mentioned: [], machine: null }).block).toContain("qué hidrolavadora usa");
    const off = pump({ publishable: false, code: "99902" });
    expect(buildPartsContext({ request: null, parts: [pump(), off], mentioned: [off], machine: null }).offered).toEqual([]);
  });
});

describe("compatibilidad de accesorios", () => {
  it("presión, caudal, temperatura y conexión deben alcanzar", () => {
    expect(checkCompatibility(part({}), machine)).toBe("ok");
    expect(checkCompatibility(part({ pressure_bar: 190 }), machine)).toBe("no");
    expect(checkCompatibility(part({ flow_lmin: 14 }), machine)).toBe("no");
    expect(checkCompatibility(part({ temp_max: 60 }), machine)).toBe("no");
    expect(checkCompatibility(part({ connections: "3/8 NPT F" }), machine)).toBe("no");
    expect(checkCompatibility(part({ connections: "G 3/8 M" }), machine)).toBe("no");
  });
  it("un dato faltante nunca cuenta como compatible", () => {
    for (const missing of [{ pressure_bar: null }, { flow_lmin: null }, { temp_max: null }, { connections: null }, { connections: "3/8" }]) {
      expect(checkCompatibility(part(missing), machine)).toBe("missing");
    }
    expect(checkCompatibility(part({}), { ...machine, connection: null })).toBe("missing");
    expect(buildPartsContext({ request: pistols, parts: [part({})], mentioned: [], machine: { ...machine, connection: null } }).offered).toEqual([]);
  });
  it("las boquillas van por tamaño", () => {
    const nozzle = part({ family: "Boquillas de abanico y chorro", flow_lmin: null, nozzle_size: "045" });
    expect(checkCompatibility(nozzle, machine)).toBe("missing");
    expect(checkCompatibility(nozzle, { ...machine, nozzle: "045" })).toBe("ok");
    expect(checkCompatibility(nozzle, { ...machine, nozzle: "04" })).toBe("no");
  });
  it("máquina de otra marca: solo lo que escribió el cliente", () => {
    expect(machineFromText("es una de 200 bar")).toBeNull();
    expect(machineFromText("200 bar y 15 lts, agua fría, conexión M22")).toMatchObject({ pressure: 200, flow: 15, hot: false, connection: "m22" });
  });
});

describe("bombas", () => {
  it("por máquina solo la documentada y que la cubra", () => {
    const request = { kind: "bomba" as const, family: PISTON_PUMP_FAMILY };
    expect(buildPartsContext({ request, parts: [pump(), pump({ code: "99903", used_in: [] })], mentioned: [], machine }).offered.map(p => p.code)).toEqual(["99901"]);
    expect(buildPartsContext({ request, parts: [pump({ pressure_bar: 150 })], mentioned: [], machine }).offered).toEqual([]);
  });
});

describe("lectura del mensaje y filtro de códigos", () => {
  it("distingue comprar un repuesto de preguntar qué trae la máquina", () => {
    expect(detectPartsRequest("necesito una pistola")?.family).toBe("Pistolas");
    expect(detectPartsRequest("boquilla turbo")?.family).toBe("Boquillas rotatorias y turbo");
    expect(detectPartsRequest("venden válvulas?")?.family).toBe("Otros");
    expect(detectPartsRequest("busco una bomba Interpump")?.kind).toBe("bomba");
    expect(detectPartsRequest("¿la XYZ200 viene con manguera?")).toBeNull();
    expect(detectPartsRequest("necesito lavar camiones")).toBeNull();
    expect(detectPartsRequest("necesito una pistola para una que viene con M22")?.family).toBe("Pistolas");
    expect(detectPartsRequest("necesito una hidrolavadora con manguera larga")).toBeNull();
  });
  it("reconoce códigos y modelos, no medidas ni teléfonos", () => {
    const parts = [part({}), pump(), part({ code: "20015", code_normalized: "20015" })];
    expect(mentionedParts("tienen la 9000.0001.10?", parts)).toHaveLength(1);
    expect(mentionedParts("bomba zx 15.20 h", parts)).toHaveLength(1);
    expect(mentionedParts("200 15 litros, fono +56 9 1111 2222", parts)).toEqual([]);
  });
  it("un código no ofrecido se bloquea; el ofrecido o el que escribió el cliente, no", () => {
    const parts = [part({ publishable: false }), pump({ code: "ZX00921SX", model: "Z921" })];
    expect(findForbiddenParts("Te sirve la 9000.0001.10", parts, new Set())).toEqual(["9000000110"]);
    expect(findForbiddenParts("Te sirve la 8888.7777.66", parts, new Set())).toEqual(["8888777766"]);
    const allowed = allowedPartCodes([parts[1]], [parts[0]]);
    expect(findForbiddenParts("La 9000.0001.10 la ve el vendedor", parts, allowed)).toEqual([]);
    const text = "La ZX00921SX la ve el vendedor.";
    expect(findInventedCodesStrict(text, new Set(["ABC1001"]))).toEqual(["ZX00921SX"]);
    expect(findInventedCodesStrict(text, new Set(["ABC1001"]), { allowedCodes: allowed })).toEqual([]);
    expect(findForbiddenParts("RUT 76.123.456-7, fono +56 2 2111 2222", parts, new Set())).toEqual([]);
  });
});

describe("fichas de bombas", () => {
  const docs = [{ id: "1", file_name: "FT-BOMBA-99901_ZX.pdf", file_type: "application/pdf", storage_path: "x/1" }];
  // Every query of the resolver over these documents, without a catalog row.
  const supabase = { from: (table: string) => {
    const filters: Record<string, unknown> = {};
    const rows = () => table === "bot_documents" ? docs.filter(d => !filters.file_name || d.file_name === filters.file_name)
      : table === "bot_knowledge" ? [{ document_id: "1", content: "99901" }] : [];
    const query: Record<string, unknown> = {
      maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
      then: (resolve: (value: unknown) => void) => resolve({ data: rows(), error: null }),
    };
    for (const name of ["select", "not", "in", "ilike", "limit"]) query[name] = () => query;
    query.eq = (column: string, value: unknown) => { filters[column] = value; return query; };
    return query;
  } };
  it("ni por nombre ni por contenido: solo si el catálogo la habilita", async () => {
    expect((await resolvePdfDatasheet(supabase, "w", ["99901_ZX"], () => null)).document).toBeNull();
    // Other workshops (no parts list) keep the usual search.
    expect((await resolvePdfDatasheet(supabase, "w", ["99901_ZX"])).document?.id).toBe("1");
    expect((await resolvePdfDatasheet(supabase, "w", ["99901"], code => offerableDatasheet(code, [pump({ publishable: false })]))).document).toBeNull();
    expect((await resolvePdfDatasheet(supabase, "w", ["99901"], code => offerableDatasheet(code, [pump()]))).document?.id).toBe("1");
  });
});

describe("código cambiado por el cliente", () => {
  const replaced = new Map([["ABC10012EF", "ABC120/11EF"]]);
  it("se informa el vigente solo si está documentado", () => {
    expect(retiredReply(["ABC100/12EF"], replaced)).toContain("*ABC120/11EF*");
    expect(retiredNotice(["ABC100/12EF"], replaced)).toContain("pasó a ser ABC120/11EF");
    expect(retiredNotice(["ABC100/12EF"])).toContain("sin afirmar");
    expect(findRetiredOffers("La ABC100/12EF pasó a ser la ABC120/11EF", new Set(replaced.keys()))).toEqual([]);
  });
});
