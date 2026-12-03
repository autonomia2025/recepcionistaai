import { describe, expect, it } from "vitest";
import {
  asksForHuman, asksForPrice, containsPrice, enforceNoPrices, findPrices, onlyCompanyRut, PRICE_DEFERRED, PRICE_REDACTED,
  QUOTE_DATA_REMINDER, QUOTE_DATA_REQUEST, redactPrices, stripPrices,
} from "../../supabase/functions/_shared/priceGuard.ts";
import { formatCatalogLine, formatCatalogLineWithoutPrice } from "../../supabase/functions/_shared/catalog.ts";

const MONEY = [
  "La SOC250/15ACB va entre $1.111.000 y $2.222.000 neto",
  "son 7.777.000 a 8.888.000",
  "cuesta como 5 millones",
  "te sale unos nueve millones y medio",
  "un par de millones",
  "más de un millón",
  "Sale 980.000 + IVA",
  "anda en 980.000",
  "unas 900 lucas",
  "ochocientas cincuenta lucas",
  "5 palos",
  "unos 850 mil",
  "ochocientos mil pesos",
  "USD 4.500",
  "4500 dólares",
  "250 UF",
  "UF 120",
  "precio: 980000",
  "Rango mínimo (CLP neto): 7777000",
  "Precio (CLP): 8888000",
  "cuesta 850 más IVA",
  "el valor es de 4500000",
  "vale 4500000",
  "parte desde $ 4.500.000",
  "tiene un 10% de descuento",
  "es un 20% más barata",
  "$9,8 millones",
  "vale treinta luquitas",
  "vale tres gambas",
  "vale 1,5 MM",
  "doscientas cincuenta mil",
  "veintidós millones",
  "el precio es 31234",
  "cuesta 980000 neto",
];

const NOT_MONEY = [
  "250 bar · 15 L/min",
  "presion 250 bar (3625 psi) | caudal 15 L/min | temp max 90° C",
  "200 bar (2.900 psi)",
  "1.450 rpm y 5,5 HP",
  "motor de 13 HP, 3.400 RPM",
  "tiene 900 L/h de caudal",
  "consumo 6.000 litros por hora",
  "150.000 kcal/h",
  "100.000 BTU",
  "RUT 76.644.520-9",
  "76644520-9",
  "llámanos al +56 2 2556 2247 · +569 7649 8517",
  "mi número es 912345678",
  "*SOC250/15ACD-C2* — 250 bar · 15 L/min",
  "PWP100/7M, E250-15, TX1318000 y NEWEN-AUTO250/15AFD-AR-TO",
  "tengo 7 en diésel con agua caliente",
  "Ruta 5 Sur N° 4857, km 247",
  "el valor te lo entrega el vendedor en la cotización",
  "presupuesto: lo ve el vendedor",
  "te llaman mañana a las 10:30",
  "son 6 camiones, hora y media cada uno, 9 horas",
  "vale la pena por los 250 bar",
  "el rango de presión va de 100 a 250 bar",
  "el rango es de 100 a 250 bar",
  "la SOC250/15ACB sale con motor de 15 HP",
  "cada 500 horas cambias el aceite",
  "garantía de 12 meses",
  "archivo 054_EH250-15H.pdf",
  "son 2 mil litros",
  "Llámame al 912.345.678",
  "500.000 mA",
  "manguera de 15 mm",
  "Todos los modelos trabajan a 380V",
  "salen 15 litros por minuto",
  // product codes after a price word (codes invented for the test)
  "el valor de la EL9988 lo ve el vendedor",
  "¿cuánto vale la 31234?",
  "el precio del 31234 lo ve el vendedor",
  "sale la 31234 con 200 bar",
  "el valor de 77001122ABC",
  "precio de 0555.0007.2",
  "el rango de la XQ250/15 es de 100 a 250 bar",
];

describe("detección de montos", () => {
  it.each(MONEY)("es dinero: %s", (text) => expect(containsPrice(text)).toBe(true));
  it.each(NOT_MONEY)("no es dinero: %s", (text) => expect(findPrices(text)).toEqual([]));
});

it("ningún texto la deja colgada", () => {
  const inputs = [
    "veintidos ".repeat(3000) + "x", "dos y ".repeat(3000), "1.000.".repeat(3000), "9".repeat(20000), "precio de los ".repeat(2000), "valor es de ".repeat(2000) + "x",
    "$ ".repeat(5000), "a) ".repeat(5000), "(".repeat(5000), "100 - ".repeat(3000), " ".repeat(20000), "precio" + " ".repeat(20000) + "x", "cuanto me ".repeat(3000),
  ];
  for (const input of inputs) {
    const started = performance.now();
    redactPrices(input); stripPrices(input); asksForPrice(input); asksForHuman(input);
    expect(performance.now() - started, input.slice(0, 20)).toBeLessThan(1000);
  }
});

describe("lo que lee el modelo", () => {
  it("el catálogo pierde el monto y conserva lo técnico", () => {
    const out = redactPrices("EH250-15H\n presion 250 bar (3625 psi) | caudal 15 L/min\n precio $1.234.000 a $2.345.000 neto\n ficha N 54 - archivo 054_EH250-15H.pdf");
    expect(out).toBe(`EH250-15H\n presion 250 bar (3625 psi) | caudal 15 L/min\n precio ${PRICE_REDACTED}\n ficha N 54 - archivo 054_EH250-15H.pdf`);
  });

  it("la fila del Excel pierde las tres columnas de precio", () => {
    const out = redactPrices("SKU: SOC250/15ACB | Presión (bar): 250 | Precio (CLP): 2222000 | Rango mínimo (CLP neto): 1111000 | Rango máximo (CLP neto): 2222000 | Caudal: 15 L/min");
    expect(out).not.toMatch(/2222000|1111000/);
    expect(out).toContain("Presión (bar): 250");
    expect(out).toContain("Caudal: 15 L/min");
  });

  it("un texto sin montos queda idéntico", () => {
    for (const text of NOT_MONEY) expect(redactPrices(text)).toBe(text);
  });

  it("la línea del catálogo sin precio; la normal no cambia ni con map()", () => {
    const row = { sku: "SOC250/15ACB", sku_normalized: "SOC25015ACB", water_type: null, motor_type: null, pressure_bar: "250", flow_lmin: "15", temp_max: "90", price_min: 1111000, price_max: 2222000, datasheet_file: "059.pdf" };
    expect(formatCatalogLineWithoutPrice(row)).toBe("SOC250/15ACB → en catálogo (250 bar | 15 L/min | temp máx 90°C) | ficha 059.pdf");
    expect([row, row].map(formatCatalogLine)[0]).toContain("$1.111.000 a $2.222.000 neto");
    expect([row, row].map(formatCatalogLineWithoutPrice).join()).not.toContain("$");
  });
});

describe("mensaje del cliente", () => {
  it.each([
    "¿cuánto vale la PWP100/7M?", "dame un rango aproximado", "precio de la B", "¿entre cuánto y cuánto sale una de agua caliente?",
    "precio", "más o menos cuánto", "y cuanto sale", "a cuánto la tienen", "es muy cara?", "cotízame la MH130", "valor?", "cuanto?",
    "en cuanto esta la C", "tienes un presupuesto", "cuanto seria aprox",
  ])("pregunta precio: %s", (text) => expect(asksForPrice(text)).toBe(true));

  it.each(["¿cuánto caudal tiene?", "¿cuántos bar tiro?", "la B", "para lavar camiones", "mándame la ficha", "cuanto pesa"])(
    "no pregunta precio: %s", (text) => expect(asksForPrice(text)).toBe(false));

  it.each(["quiero hablar con una persona", "pásame con un vendedor", "quiero hacer un reclamo", "esto es una estafa", "no te voy a dar mis datos", "necesito un ejecutivo", "que me llame un vendedor"])(
    "pide persona, reclama o se niega: %s", (text) => expect(asksForHuman(text)).toBe(true));

  it.each(["cuánto vale la SOC250/15ACB", "precio de la B", "para una persona que lava sola", "tienen bombas?"])(
    "no pide persona: %s", (text) => expect(asksForHuman(text)).toBe(false));
});

const run = (replies: string[], customerMessage: string, extra: Partial<Parameters<typeof enforceNoPrices>[0]> = {}) =>
  enforceNoPrices({ replies, customerMessage, outboundHistory: [], hasQuoteData: false, ...extra });

describe("respuesta al cliente", () => {
  it("¿cuánto vale la PWP100/7M?: el monto sale y quedan el vendedor y los 4 datos", () => {
    const out = run(["Para la *PWP100/7M* el rango va entre $450.000 y $530.000 + IVA. Son valores netos y referenciales; el precio final lo cierra el vendedor. ¿Te preparo la cotización?"], "¿cuánto vale la PWP100/7M?");
    expect(out.replies.join(" ")).not.toMatch(/\d{3}\.\d{3}|\$|neto/);
    expect(out.removed.length).toBeGreaterThan(0);
    expect(out.replies.join(" ")).toMatch(/cotización/);
  });

  it("dame un rango aproximado: si solo había montos, queda la respuesta de SOC", () => {
    expect(run(["Anda entre 5 y 6 millones más IVA."], "dame un rango aproximado").replies).toEqual([QUOTE_DATA_REQUEST]);
  });

  it("precio de la B: una respuesta que no menciona al vendedor se completa", () => {
    const out = run(["La B es la *SOC250/15ACB*, 250 bar y 15 L/min."], "precio de la B");
    expect(out.replies).toEqual(["La B es la *SOC250/15ACB*, 250 bar y 15 L/min.", QUOTE_DATA_REQUEST]);
  });

  it("¿entre cuánto y cuánto sale una de agua caliente?: la lista conserva equipos y saltos de línea", () => {
    const out = run(["Tengo estas:\nA) *SOC200/15ACBC* — 200 bar · 15 L/min — $3.333.000 a $4.444.000 neto\nB) *SOC250/15ACB* — 250 bar · 15 L/min (desde $1.111.000)\n• Precio: $1.111.000\nDime cuál te interesa"], "¿entre cuánto y cuánto sale una de agua caliente?");
    expect(out.replies[0]).toBe("Tengo estas:\nA) *SOC200/15ACBC* — 200 bar · 15 L/min\nB) *SOC250/15ACB* — 250 bar · 15 L/min\n\nDime cuál te interesa");
    expect(out.replies[1]).toBe(QUOTE_DATA_REQUEST);
  });

  it("no vuelve a pedir los datos si ya los pidió o ya los tiene", () => {
    expect(run(["$1.111.000"], "y cuánto es?", { outboundHistory: [QUOTE_DATA_REQUEST] }).replies).toEqual([PRICE_DEFERRED]);
    expect(run(["$1.111.000"], "y cuánto es?", { hasQuoteData: true }).replies).toEqual([PRICE_DEFERRED]);
  });

  it("si deriva pero olvida pedir los datos, se agregan; si los pidió, no se repite", () => {
    const reply = ["El valor te lo entrega el vendedor en la cotización.", "¿Qué necesitan lavar?"];
    expect(run(reply, "¿entre cuánto y cuánto sale una de agua caliente?").replies).toEqual([...reply, QUOTE_DATA_REMINDER]);
    const asked = ["El valor lo ve el vendedor.", "Mándame nombre, empresa, RUT de la empresa y correo."];
    expect(run(asked, "cuánto vale?").replies).toEqual(asked);
    expect(run(reply, "cuánto vale?", { hasQuoteData: true }).replies).toEqual(reply);
  });

  it("“quiero cotizar” abre la conversación: no pide los datos antes de tiempo", () => {
    expect(run(["¿Qué necesitan lavar?"], "hola, quiero cotizar una hidrolavadora").replies).toEqual(["¿Qué necesitan lavar?"]);
  });

  it("una respuesta técnica no se toca", () => {
    const replies = ["La *SOC250/15ACB* trabaja a 250 bar (3.625 psi), 15 L/min y 90 °C, con motor de 15 HP a 3.400 RPM.", "A) *SOC250/15ACB* — 250 bar · 15 L/min\nB) *E250-15* — 250 bar"];
    expect(run(replies, "qué presión tiene?")).toEqual({ replies, removed: [], added: false });
  });

  it("las frases propias nunca se detectan como precio", () => {
    expect(stripPrices(QUOTE_DATA_REQUEST).removed).toEqual([]);
    expect(stripPrices(PRICE_DEFERRED).removed).toEqual([]);
  });

  it.each(MONEY)("nunca sale al cliente: %s", (text) => {
    const out = run([`Hola. ${text}. ¿Te sirve?`, `A) *SOC250/15ACB* — ${text}`], "cuánto vale?");
    expect(out.replies.some(containsPrice)).toBe(false);
    expect(out.replies.length).toBeGreaterThan(0);
  });
});

describe("solo el RUT de la empresa", () => {
  it("sin empresa en la frase, pide los cuatro datos", () => {
    const reply = "No hay problema. Para dejar la cotización en curso, pásame igual tu nombre completo, RUT y un correo electrónico. Con eso el especialista te contacta.";
    expect(onlyCompanyRut(reply)).toBe(`No hay problema. ${QUOTE_DATA_REMINDER} Con eso el especialista te contacta.`);
  });
  it("con empresa en la frase, aclara de quién es el RUT", () => {
    expect(onlyCompanyRut("Necesito tu nombre, empresa, RUT y correo.")).toBe("Necesito tu nombre, empresa, RUT de la empresa y correo.");
    expect(onlyCompanyRut("¿Me pasas el nombre de tu empresa y tu RUT?")).toBe("¿Me pasas el nombre de tu empresa y el RUT de la empresa?");
  });
  it("no toca lo que ya está bien ni lo que no es un pedido", () => {
    for (const text of [
      "Necesito nombre, empresa, RUT de la empresa y correo.",
      "Mándame el RUT de tu empresa y tu correo.",
      "Empresa: Hidro Prueba SpA · RUT 76.111.222-3",
      "Ya tengo tu RUT anotado, gracias.",
      "Te dejo la ficha de la XQ250/15.",
    ]) expect(onlyCompanyRut(text)).toBe(text);
  });
  it("un solo pedido aunque lo repita", () => {
    expect(onlyCompanyRut("Pásame tu RUT. Y mándame tu RUT y correo.")).toBe(QUOTE_DATA_REMINDER);
  });
  it("enforceNoPrices lo aplica", () => {
    const { replies } = enforceNoPrices({ replies: ["Dame tu nombre, RUT y correo."], customerMessage: "es para mí, no tengo empresa", outboundHistory: [], hasQuoteData: false });
    expect(replies).toEqual([QUOTE_DATA_REMINDER]);
  });
});
