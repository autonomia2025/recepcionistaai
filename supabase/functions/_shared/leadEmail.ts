// Email a seller gets about a lead (commercial module). Pure: everything the
// seller needs to call without opening the panel, and a link to the request.
// Every value comes from the customer or the AI, so all of it is escaped.

export type LeadEmailKind = 'new_request' | 'assigned' | 'data_added' | 'human_handoff' | 'hot_lead'

export interface LeadEmailData {
  kind: LeadEmailKind
  workshopName: string
  appUrl: string
  primaryColor: string | null
  customer: { name: string | null; phone: string | null; email: string | null; company: string | null; taxId: string | null; zone: string | null }
  sellerName: string | null
  requestId: string | null
  conversationId: string | null
  quotePhrase: string | null
  equipment: Array<{ label: string; types: string[] }>
  summary: string | null
  messages: Array<{ from: 'customer' | 'business'; text: string }>
}

export const PUBLIC_APP_URL = 'https://recepcionistaai.lovable.app'

export function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

const oneLine = (value: string) => value.replace(/[\r\n\t\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim()
const clip = (value: string, max: number) => (value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value)

const HEADINGS: Record<LeadEmailKind, { title: string; intro: string }> = {
  new_request: { title: 'Nueva solicitud de cotización', intro: 'El asistente dejó esta solicitud lista para cotizar.' },
  assigned: { title: 'Te asignaron una solicitud', intro: 'Esta solicitud quedó a tu nombre.' },
  data_added: { title: 'El cliente dejó más datos para cotizar', intro: 'Se actualizó una solicitud que ya estaba abierta.' },
  human_handoff: { title: 'Un cliente necesita que lo atiendas', intro: 'El asistente quedó en pausa en esta conversación: el cliente espera tu respuesta.' },
  hot_lead: { title: 'Cliente con alta intención de compra', intro: 'La conversación muestra interés real. Todavía no es una solicitud de cotización.' },
}

const EQUIPMENT_NOTES: Array<[string, string]> = [
  ['chosen', 'la eligió'], ['customer_asked', 'la preguntó'], ['datasheet_sent', 'recibió la ficha'], ['recommended', 'se la recomendamos'],
]

function equipmentNote(types: string[]): string {
  const own = EQUIPMENT_NOTES.filter(([type]) => type !== 'recommended' && types.includes(type)).map(([, note]) => note)
  return own.length > 0 ? own.join(', ') : 'se la recomendamos'
}

export function sortEquipment<T extends { types: string[] }>(items: T[]): T[] {
  const rank = (types: string[]) => EQUIPMENT_NOTES.findIndex(([type]) => types.includes(type))
  return [...items].sort((a, b) => rank(a.types) - rank(b.types))
}

// What is still needed to issue the quote. A person buying without a company
// is never asked for a RUT, so company/RUT are reported together.
export function missingQuoteData(customer: LeadEmailData['customer']): string[] {
  return [
    !customer.company && 'empresa',
    !customer.taxId && 'RUT de la empresa',
    !customer.email && 'correo',
  ].filter((value): value is string => Boolean(value))
}

export function buildLeadEmail(data: LeadEmailData): { subject: string; html: string; text: string } {
  const heading = HEADINGS[data.kind]
  const name = clip(oneLine(data.customer.name || '') || 'Cliente', 80)
  const company = data.customer.company ? clip(oneLine(data.customer.company), 120) : null
  const equipment = sortEquipment(data.equipment).slice(0, 6)
  const interest = equipment.find((item) => item.types.some((type) => type === 'chosen' || type === 'customer_asked')) ?? null
  const missing = missingQuoteData(data.customer)
  // A paused conversation is answered from the chat, not from the request.
  const toRequest = Boolean(data.requestId) && data.kind !== 'human_handoff'
  const url = toRequest ? `${data.appUrl}/my-day?request=${encodeURIComponent(data.requestId!)}` : `${data.appUrl}/inbox${data.conversationId ? `?conversation=${encodeURIComponent(data.conversationId)}` : ''}`
  const cta = toRequest ? 'Abrir la solicitud' : 'Ver la conversación'

  const subject = clip(oneLine([heading.title, company ? `${name} (${company})` : name, interest?.label].filter(Boolean).join(' · ')), 180)

  const facts: Array<[string, string]> = ([
    ['Cliente', name],
    ['Teléfono', data.customer.phone],
    ['Empresa', company],
    ['RUT empresa', data.customer.taxId],
    ['Correo', data.customer.email],
    ['Zona', data.customer.zone],
    ['Vendedor', data.sellerName ?? (data.kind === 'hot_lead' ? null : 'Sin asignar')],
  ] as Array<[string, string | null]>).filter((row): row is [string, string] => Boolean(row[1])).map(([label, value]) => [label, oneLine(value)])
  if (missing.length > 0) facts.push(['Falta pedir', missing.join(', ')])

  const messages = data.messages.filter((m) => m.text?.trim()).slice(-8).map((m) => ({ from: m.from, text: clip(m.text.trim(), 400) }))
  const summary = data.summary?.trim() ? clip(data.summary.trim(), 800) : null
  const phrase = data.quotePhrase?.trim() ? clip(data.quotePhrase.trim(), 300) : null

  const text = [
    heading.title, heading.intro, '',
    ...facts.map(([label, value]) => `${label}: ${value}`),
    ...(phrase ? ['', `Lo que pidió: "${phrase}"`] : []),
    ...(equipment.length > 0 ? ['', 'Equipos:', ...equipment.map((item) => `- ${item.label} (${equipmentNote(item.types)})`)] : []),
    ...(summary ? ['', `Resumen: ${summary}`] : []),
    ...(messages.length > 0 ? ['', 'Últimos mensajes:', ...messages.map((m) => `${m.from === 'customer' ? 'Cliente' : 'Asistente'}: ${m.text}`)] : []),
    '', `${cta}: ${url}`,
  ].join('\n')

  const color = /^#[0-9a-f]{3,8}$/i.test(data.primaryColor || '') ? data.primaryColor! : '#1f2937'
  const e = (value: string) => escapeHtml(value).replace(/\n/g, '<br>')
  const section = (title: string, body: string) =>
    `<tr><td style="padding:0 28px 20px;"><p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#52525b;">${title}</p>${body}</td></tr>`
  const factRows = facts.map(([label, value]) => {
    const phoneDigits = label === 'Teléfono' ? value.replace(/\D/g, '') : ''
    const content = label === 'Correo' ? `<a href="mailto:${escapeHtml(encodeURI(value))}" style="color:${color};">${e(value)}</a>`
      : phoneDigits ? `<a href="tel:+${phoneDigits}" style="color:${color};">${e(value)}</a>` : e(value)
    return `<tr><td style="padding:5px 12px 5px 0;color:#71717a;font-size:14px;vertical-align:top;white-space:nowrap;">${label}</td><td style="padding:5px 0;color:#18181b;font-size:14px;font-weight:600;">${content}</td></tr>`
  }).join('')

  const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Tahoma,Arial,sans-serif;">
<table role="presentation" style="width:100%;border-collapse:collapse;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" style="width:100%;max-width:600px;border-collapse:collapse;background:#ffffff;border-radius:8px;">
<tr><td style="padding:28px 28px 16px;"><h1 style="margin:0 0 6px;font-size:20px;color:#18181b;">${heading.title}</h1><p style="margin:0;font-size:15px;line-height:1.5;color:#52525b;">${heading.intro}</p></td></tr>
<tr><td style="padding:0 28px 20px;"><table role="presentation" style="border-collapse:collapse;">${factRows}</table></td></tr>
${phrase ? section('Lo que pidió', `<p style="margin:0;font-size:15px;line-height:1.5;color:#18181b;">“${e(phrase)}”</p>`) : ''}
${equipment.length > 0 ? section('Equipos', `<ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.6;color:#18181b;">${equipment.map((item) => `<li><strong>${e(item.label)}</strong> <span style="color:#71717a;">${equipmentNote(item.types)}</span></li>`).join('')}</ul>`) : ''}
${summary ? section('Resumen de la conversación', `<p style="margin:0;font-size:14px;line-height:1.5;color:#18181b;">${e(summary)}</p>`) : ''}
<tr><td style="padding:0 28px 24px;"><a href="${escapeHtml(url)}" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:600;font-size:15px;">${cta}</a></td></tr>
${messages.length > 0 ? section('Últimos mensajes', messages.map((m) => `<p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#3f3f46;"><strong>${m.from === 'customer' ? 'Cliente' : 'Asistente'}:</strong> ${e(m.text)}</p>`).join('')) : ''}
<tr><td style="padding:16px 28px;border-top:1px solid #e4e4e7;font-size:12px;color:#71717a;">${e(data.workshopName)} · Aviso automático del asistente</td></tr>
</table></td></tr></table></body></html>`

  return { subject, html, text }
}

// Who gets it: the assigned seller first, then the zone mailbox and the
// management mailbox. An "assigned" notice goes to the seller only.
export function leadRecipients(input: {
  kind: LeadEmailKind
  sellerEmail: string | null
  zoneEmail: string | null
  adminEmail: string | null
  fallbackEmail: string | null
}): string[] {
  const wanted = input.kind === 'assigned' ? [input.sellerEmail] : [input.sellerEmail, input.zoneEmail, input.adminEmail]
  const seen = new Set<string>()
  const list = wanted.map((value) => (value || '').trim()).filter((value) => {
    const key = value.toLowerCase()
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value) || seen.has(key)) return false
    seen.add(key)
    return true
  })
  if (list.length > 0 || input.kind === 'assigned') return list
  return input.fallbackEmail ? [input.fallbackEmail] : []
}
