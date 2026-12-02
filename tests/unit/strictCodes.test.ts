import { describe, expect, it } from "vitest";
import { findRetiredOffers, retiredReply, activeRows, extractKnownCodes, findInventedCodesStrict, mergeKnownCodes } from "../../supabase/functions/_shared/catalog.ts";
import { normalizeProductCode } from "../../supabase/functions/_shared/datasheets.ts";

const SKUS = ["SOC250/15ACB", "SOC170-13EF", "E250-15", "NEWEN-AUTO250/15AFD-AR-TO", "PWPP200/41.STR", "TX1318000"];
const known = new Set(SKUS.map(normalizeProductCode));

it("un equipo retirado no existe para el bot; sin la columna todo sigue activo", () => {
  expect(activeRows([{ sku: "A", is_active: true }, { sku: "B", is_active: false }, { sku: "C" }]).map(r => r.sku)).toEqual(["A", "C"]);
  expect(activeRows(null)).toEqual([]);
});

describe("equipos retirados", () => {
  const retired = new Set(["ABC10012EFAR"]);
  const current = new Set(["ABC12011EFAR"]);
  it("no se ofrecen aunque un documento todavía los nombre", () => {
    const text = "Sí, la tenemos disponible. La *ABC100/12EF-AR* trabaja con 100 bar.";
    expect(findRetiredOffers(text, retired)).toEqual(["ABC100/12EF-AR"]);
    expect(findInventedCodesStrict(text, current, { documentText: text, customerText: "tienen la ABC100/12EF-AR?", retiredSkus: retired })).toEqual(["ABC100/12EF-AR"]);
    expect(findRetiredOffers("No te preocupes, la abc100 12ef-ar sirve.", retired)).toHaveLength(1);
  });
  it("decir que ya no está sí se permite", () => {
    for (const text of ["La ABC100/12EF-AR ya no está en catálogo.", "No la tenemos: la ABC100/12EF-AR fue retirada. Está la ABC120/11EF-AR.", retiredReply(["ABC100/12EF-AR"])]) {
      expect(findRetiredOffers(text, retired)).toEqual([]);
      expect(findInventedCodesStrict(text, current, { retiredSkus: retired })).toEqual([]);
    }
  });
  it("sin retirados no cambia nada", () => {
    expect(findRetiredOffers("La ABC100/12EF-AR", new Set())).toEqual([]);
  });
});

describe("filtro estricto de códigos (solo módulo comercial)", () => {
  it.each(SKUS)("un código real nunca es inventado y se reconoce entero: %s", (sku) => {
    expect(findInventedCodesStrict(`A) *${sku}* — 250 bar · 15 L/min`, known)).toEqual([]);
    expect(extractKnownCodes(`me interesa la ${sku.toLowerCase()} gracias`, known)).toEqual([sku]);
  });

  it.each(["PWPC250/15ACD-C2", "XXXX200/15ACBC", "SOC999/99XX", "E900-15"])("un código que no existe se detecta: %s", (code) => {
    expect(findInventedCodesStrict(`Te recomiendo la *${code}*`, known)).toEqual([code]);
  });

  it("una familia real y un componente de la ficha no son inventos", () => {
    expect(findInventedCodesStrict("La línea SOC250 y la SOC250/15", known)).toEqual([]);
    expect(findInventedCodesStrict("Trae bomba PW2305/1504NAC", known)).toHaveLength(1);
    expect(findInventedCodesStrict("Trae bomba PW2305/1504NAC", known, { documentText: "bomba PW2305/1504NAC" })).toEqual([]);
  });

  it("puede negar el código que escribió el cliente, pero no ofrecerlo", () => {
    const context = { customerText: "tienes la NEWEN100/12EF-AR?" };
    expect(findInventedCodesStrict("La NEWEN100/12EF-AR ya no la tenemos", known, context)).toEqual([]);
    expect(findInventedCodesStrict("Sí, la NEWEN100/12EF-AR va perfecto", known, context)).toHaveLength(1);
  });

  it("código escrito con espacio, y sin duplicar el pedazo que lee el extractor antiguo", () => {
    expect(extractKnownCodes("ficha de la soc170 13ef", known).map(normalizeProductCode)).toEqual(["SOC17013EF"]);
    expect(mergeKnownCodes("la NEWEN-AUTO250/15AFD-AR-TO", ["AUTO250/15AFD-AR-TO"], known)).toEqual(["NEWEN-AUTO250/15AFD-AR-TO"]);
  });
});
