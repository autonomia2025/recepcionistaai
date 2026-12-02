import { describe, expect, it } from "vitest";
import { buildLeadEmail, leadRecipients, type LeadEmailData } from "../../supabase/functions/_shared/leadEmail.ts";
import { notifyLead, pendingLeadEmail, sendPendingLeadEmails, type LeadEmailLog, type OutgoingEmail } from "../../supabase/functions/_shared/leadNotify.ts";
import { buildHotLeadQualification, quoteDataEmail } from "../../supabase/functions/_shared/hotLead.ts";

const data: LeadEmailData = {
  kind: "new_request",
  workshopName: "SOC",
  appUrl: "https://app.test",
  primaryColor: "#123456",
  customer: { name: "Ana Pérez", phone: "+56911112222", email: "ana@campo.cl", company: "Agrícola Campo", taxId: "76.644.520-9", zone: "Talca" },
  sellerName: "Luis",
  requestId: "req-1",
  conversationId: "conv-1",
  quotePhrase: "cotízame la B",
  equipment: [{ label: "SOC200/15", types: ["recommended"] }, { label: "SOC250/15", types: ["chosen", "datasheet_sent"] }],
  summary: "Lava sala de ordeña, 120 vacas.",
  messages: [{ from: "customer", text: "cotízame la B" }, { from: "business", text: "Listo" }],
};

describe("correo al vendedor", () => {
  it("trae todo lo necesario para llamar, en HTML y en texto", () => {
    const email = buildLeadEmail(data);
    expect(email.subject).toBe("Nueva solicitud de cotización · Ana Pérez (Agrícola Campo) · SOC250/15");
    for (const body of [email.html, email.text]) {
      for (const value of ["Ana Pérez", "+56911112222", "ana@campo.cl", "Agrícola Campo", "76.644.520-9", "Talca", "Luis", "cotízame la B", "120 vacas", "la eligió", "https://app.test/my-day?request=req-1"]) {
        expect(body).toContain(value);
      }
      expect(body).not.toContain("Falta pedir");
      expect(body.indexOf("SOC250/15")).toBeLessThan(body.indexOf("SOC200/15"));
    }
  });

  it("dice qué dato falta pedir y si no tiene vendedor", () => {
    const { text } = buildLeadEmail({ ...data, sellerName: null, customer: { ...data.customer, taxId: null, email: null } });
    expect(text).toContain("Falta pedir: RUT de la empresa, correo");
    expect(text).toContain("Vendedor: Sin asignar");
  });

  it("un cliente no puede inyectar HTML ni encabezados", () => {
    const email = buildLeadEmail({ ...data, primaryColor: "red;}", customer: { ...data.customer, name: "<img src=x>\r\nBcc: x@y.cl" }, messages: [{ from: "customer", text: "<script>1</script>" }] });
    expect(email.html).not.toMatch(/<img|<script|red;}/);
    expect(email.subject).not.toMatch(/[\r\n]/);
  });

  it("si el bot quedó en pausa, el botón abre el chat", () => {
    expect(buildLeadEmail({ ...data, kind: "human_handoff" }).text).toContain("https://app.test/inbox?conversation=conv-1");
  });

  it("destinatarios: vendedor, zona y administración, sin repetir", () => {
    const base = { sellerEmail: "v@soc.cl", zoneEmail: "Talca@soc.cl", adminEmail: "talca@soc.cl", fallbackEmail: "g@soc.cl" };
    expect(leadRecipients({ ...base, kind: "new_request" })).toEqual(["v@soc.cl", "Talca@soc.cl"]);
    expect(leadRecipients({ ...base, kind: "assigned" })).toEqual(["v@soc.cl"]);
    expect(leadRecipients({ kind: "new_request", sellerEmail: null, zoneEmail: null, adminEmail: "malo", fallbackEmail: "g@soc.cl" })).toEqual(["g@soc.cl"]);
    expect(leadRecipients({ ...base, kind: "assigned", sellerEmail: null })).toEqual([]);
  });
});

describe("qué correo falta", () => {
  const now = Date.parse("2026-12-03T15:00:00Z");
  const log = (over: Partial<LeadEmailLog>): LeadEmailLog => ({ notification_type: "new_request", status: "sent", email_to: "zona@soc.cl", created_at: "2026-12-03T12:00:00Z", ...over });
  const request = { created_at: "2026-12-03T12:00:00Z", assigned_staff_id: "s1", auto_created: true, qualification: { created_by: "bot" } };

  it("una solicitud del bot sin aviso", () => expect(pendingLeadEmail(request, [], "v@soc.cl", now)).toBe("new_request"));
  it("asignada después: el vendedor aún no la recibió", () => expect(pendingLeadEmail(request, [log({})], "v@soc.cl", now)).toBe("assigned"));
  it("el vendedor ya la recibió", () => expect(pendingLeadEmail(request, [log({ email_to: "V@soc.cl, zona@soc.cl" })], "v@soc.cl", now)).toBeNull());
  it("la tomó el propio vendedor", () => expect(pendingLeadEmail({ ...request, qualification: { created_by: "seller" } }, [], "v@soc.cl", now)).toBeNull());
  it("un fallo se reintenta después de una hora, con tope", () => {
    expect(pendingLeadEmail(request, [log({ status: "failed", created_at: "2026-12-03T14:40:00Z" })], "v@soc.cl", now)).toBeNull();
    expect(pendingLeadEmail(request, [log({ status: "failed" })], "v@soc.cl", now)).toBe("new_request");
    expect(pendingLeadEmail(request, Array.from({ length: 12 }, () => log({ status: "failed" })), "v@soc.cl", now)).toBeNull();
  });
  it("manual sin vendedor: nada que avisar", () => expect(pendingLeadEmail({ ...request, auto_created: false, qualification: null, assigned_staff_id: null }, [], null, now)).toBeNull());
});

// Minimal in-memory Supabase: filters by eq/in, enough for these queries.
function fakeDb(tables: Record<string, Array<Record<string, any>>>) {
  const from = (table: string) => {
    let rows = [...(tables[table] ?? [])];
    const q: any = {
      select: () => q, order: () => q, limit: () => q, gte: () => q, lte: () => q, not: () => q, contains: () => q,
      eq: (k: string, v: unknown) => { rows = rows.filter((r) => r[k] === v); return q; },
      in: (k: string, v: unknown[]) => { rows = rows.filter((r) => v.includes(r[k])); return q; },
      maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
      insert: async (row: Record<string, any>) => { (tables[table] ??= []).push({ created_at: new Date().toISOString(), ...row }); return { error: null }; },
      then: (resolve: any) => resolve({ data: rows, error: null }),
    };
    return q;
  };
  return { from };
}

const tables = () => ({
  workshops: [{ id: "w", name: "SOC", features: { commercial: true }, gmail_connected: true, admin_notification_email: "admin@soc.cl", email_notifications_hot_lead: true, email_notifications_quotation: false, email_primary_color: null }],
  workshop_zones: [{ workshop_id: "w", is_active: true, key: "talca", label: "Talca", notification_email: "talca@soc.cl", aliases: [] }],
  contacts: [{ id: "c", workshop_id: "w", name: "Ana", phone: "+56911112222", email: "ana@campo.cl", company_name: "Campo", tax_id: "76.644.520-9", zone: "talca" }],
  conversations: [{ id: "cv", workshop_id: "w", ai_summary: "Resumen", assigned_to_user_id: "s" }],
  messages: [{ conversation_id: "cv", text: "hola", direction: "inbound" }],
  service_requests: [{ id: "r", workshop_id: "w", contact_id: "c", conversation_id: "cv", assigned_staff_id: "s", auto_created: true, created_at: "2026-12-03T12:00:00Z", qualification: { created_by: "bot", reasons: [{ rule: "quote_requested", evidence: "cotízame" }] } }],
  profiles: [{ id: "s", full_name: "Luis", email: "luis@soc.cl", status: "active" }],
  staff_mailboxes: [], conversation_product_events: [], product_catalog: [], workshop_gmail_tokens: [],
  internal_notification_logs: [] as Array<Record<string, any>>,
});

describe("envío", () => {
  const input = { workshopId: "w", contactId: "c", conversationId: "cv", requestId: "r", kind: "new_request" as const };

  it("llega al vendedor, la zona y administración, y queda registrado", async () => {
    const t = tables(); const sent: OutgoingEmail[] = [];
    const result = await notifyLead(fakeDb(t), input, async (email) => { sent.push(email); return { success: true }; });
    expect(result.sent).toBe(true);
    expect(sent[0].to).toEqual(["luis@soc.cl", "talca@soc.cl", "admin@soc.cl"]);
    expect(sent[0].text).toContain("Zona: Talca");
    expect(t.internal_notification_logs[0]).toMatchObject({ status: "sent", service_request_id: "r", notification_type: "new_request" });
  });

  it("sin módulo comercial no envía nada (otros negocios)", async () => {
    const t = tables(); t.workshops[0].features = { commercial: false };
    expect(await notifyLead(fakeDb(t), input, async () => { throw new Error("no debe enviar"); })).toEqual({ sent: false, reason: "commercial_disabled" });
  });

  it("si Gmail está caído queda el registro del fallo", async () => {
    const t = tables(); t.workshops[0].gmail_connected = false;
    expect((await notifyLead(fakeDb(t), input)).sent).toBe(false);
    expect(t.internal_notification_logs[0]).toMatchObject({ status: "failed", error_message: "Gmail no está conectado" });
  });

  it("la revisión periódica envía una vez y no repite", async () => {
    const t = tables(); let count = 0;
    const send = async () => { count++; return { success: true }; };
    const now = Date.parse("2026-12-03T15:00:00Z");
    expect(await sendPendingLeadEmails(fakeDb(t), send, now)).toEqual({ checked: 1, sent: 1, failed: 0 });
    expect(await sendPendingLeadEmails(fakeDb(t), send, now)).toEqual({ checked: 1, sent: 0, failed: 0 });
    expect(count).toBe(1);
  });
});

describe("persona que compra sin empresa", () => {
  const asked = { direction: "outbound", text: "Necesito nombre, empresa, RUT de la empresa y correo." };
  it("su correo cuenta solo después de que el bot pidió los datos", () => {
    expect(quoteDataEmail([asked, { direction: "inbound", text: "Juan Soto, es para mí, juan@mail.com" }])).toBe("juan@mail.com");
    expect(quoteDataEmail([{ direction: "inbound", text: "juan@mail.com" }, asked])).toBeNull();
  });
  it("crea la solicitud", () => {
    const q = buildHotLeadQualification({ quoteRequest: null, customerMessages: [], leadScore: 0, events: [], companyName: null, taxId: null, summary: null, skuLabels: new Map(), quoteDataEmail: "juan@mail.com" })!;
    expect(q.reasons).toEqual([{ rule: "quote_data", email: "juan@mail.com" }]);
    expect(q.description).toBe("Dejó sus datos para cotizar (juan@mail.com).");
  });
});
