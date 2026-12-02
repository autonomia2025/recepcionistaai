// Emails to the sales team about a lead (commercial module): collects what the
// system knows about the customer, sends it through the workshop's Gmail and
// leaves a trace in internal_notification_logs, which the panel shows.
//
//   notifyLead()          one email, now (analyze-conversation)
//   sendPendingLeadEmails scheduled task: requests assigned later, and retries

import {
  buildLeadEmail, leadRecipients, PUBLIC_APP_URL, type LeadEmailData, type LeadEmailKind,
} from './leadEmail.ts'
import { zoneEmail, type WorkshopZone } from './zones.ts'

// deno-lint-ignore no-explicit-any
type Db = any
export type RequestEmailKind = 'new_request' | 'assigned' | 'data_added'
export interface OutgoingEmail { workshop_id: string; to: string[]; subject: string; html: string; text: string; from_name: string }
export type SendEmail = (email: OutgoingEmail) => Promise<{ success?: boolean; error?: string }>

// Requests that existed before this feature never trigger an email.
export const LEAD_EMAILS_SINCE = '2026-12-02T20:00:00Z'

const REQUEST_KINDS = ['new_request', 'assigned', 'data_added']

export async function sendWithGmail(email: OutgoingEmail): Promise<{ success?: boolean; error?: string }> {
  // deno-lint-ignore no-explicit-any
  const env = (globalThis as any).Deno.env
  const response = await fetch(`${env.get('SUPABASE_URL')}/functions/v1/send-gmail`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.get('SUPABASE_SERVICE_ROLE_KEY')}` },
    body: JSON.stringify(email),
  })
  return await response.json().catch(() => ({ error: `HTTP ${response.status}` }))
}

// The mailbox the seller connected is the one they read; otherwise their login.
export async function fetchSeller(db: Db, staffId: string | null): Promise<{ name: string | null; email: string | null } | null> {
  if (!staffId) return null
  const [{ data: profile }, { data: mailbox }] = await Promise.all([
    db.from('profiles').select('full_name, email, status').eq('id', staffId).maybeSingle(),
    db.from('staff_mailboxes').select('email, status').eq('user_id', staffId).maybeSingle(),
  ])
  if (!profile || profile.status === 'disabled') return null
  return { name: profile.full_name ?? null, email: (mailbox?.status === 'active' ? mailbox.email : null) ?? profile.email ?? null }
}

export interface LeadContextInput {
  workshop: { id: string; name: string; email_primary_color: string | null }
  contactId: string
  conversationId: string | null
  requestId?: string | null
}

export async function loadLeadContext(db: Db, input: LeadContextInput) {
  const { workshop, contactId } = input
  const requestQuery = db.from('service_requests').select('id, conversation_id, assigned_staff_id, qualification, description, created_at')
  const { data: request } = input.requestId
    ? await requestQuery.eq('id', input.requestId).eq('workshop_id', workshop.id).maybeSingle()
    : await requestQuery.eq('contact_id', contactId).eq('workshop_id', workshop.id).not('status', 'in', '(done,lost)')
      .order('created_at', { ascending: false }).limit(1).maybeSingle()
  const conversationId = input.conversationId ?? request?.conversation_id ?? null

  const [{ data: contact }, { data: conversation }, { data: messages }, { data: events }, { data: zoneRows }] = await Promise.all([
    db.from('contacts').select('name, phone, email, company_name, tax_id, zone').eq('id', contactId).eq('workshop_id', workshop.id).maybeSingle(),
    conversationId
      ? db.from('conversations').select('ai_summary, assigned_to_user_id').eq('id', conversationId).eq('workshop_id', workshop.id).maybeSingle()
      : Promise.resolve({ data: null }),
    conversationId
      ? db.from('messages').select('text, direction').eq('conversation_id', conversationId).order('created_at', { ascending: false }).limit(8)
      : Promise.resolve({ data: [] }),
    db.from('conversation_product_events').select('event_type, sku_normalized').eq('contact_id', contactId).eq('workshop_id', workshop.id).not('sku_normalized', 'is', null),
    db.from('workshop_zones').select('key, label, notification_email, aliases').eq('workshop_id', workshop.id).eq('is_active', true),
  ])

  const typesBySku = new Map<string, Set<string>>()
  for (const event of (events || []) as Array<{ event_type: string; sku_normalized: string }>) {
    typesBySku.set(event.sku_normalized, (typesBySku.get(event.sku_normalized) ?? new Set()).add(event.event_type))
  }
  const { data: labels } = typesBySku.size > 0
    ? await db.from('product_catalog').select('sku, sku_normalized').eq('workshop_id', workshop.id).in('sku_normalized', [...typesBySku.keys()])
    : { data: [] }
  const labelOf = new Map(((labels || []) as Array<{ sku: string; sku_normalized: string }>).map((row) => [row.sku_normalized, row.sku]))

  const zones = (zoneRows || []) as WorkshopZone[]
  const seller = await fetchSeller(db,
    (input.requestId ? request?.assigned_staff_id : conversation?.assigned_to_user_id ?? request?.assigned_staff_id) ?? null)
  const reasons = (request?.qualification?.reasons ?? []) as Array<{ rule: string; evidence?: string }>

  const data: Omit<LeadEmailData, 'kind'> = {
    workshopName: workshop.name,
    appUrl: PUBLIC_APP_URL,
    primaryColor: workshop.email_primary_color,
    customer: {
      name: contact?.name ?? null,
      phone: contact?.phone ?? null,
      email: contact?.email ?? null,
      company: contact?.company_name ?? null,
      taxId: contact?.tax_id ?? null,
      zone: contact?.zone ? zones.find((zone) => zone.key === contact.zone)?.label ?? contact.zone : null,
    },
    sellerName: seller?.name ?? null,
    requestId: request?.id ?? null,
    conversationId,
    quotePhrase: reasons.find((reason) => reason.rule === 'quote_requested')?.evidence ?? null,
    equipment: [...typesBySku.entries()].map(([sku, types]) => ({ label: labelOf.get(sku) ?? sku, types: [...types] })),
    summary: conversation?.ai_summary ?? (request?.qualification ? null : request?.description ?? null),
    messages: ((messages || []) as Array<{ text: string | null; direction: string }>).reverse()
      .map((m) => ({ from: m.direction === 'inbound' ? 'customer' as const : 'business' as const, text: m.text || '' })),
  }
  return { data, conversationId, sellerEmail: seller?.email ?? null, zoneMailbox: contact?.zone ? zoneEmail(zones, contact.zone) : null }
}

export interface NotifyLeadInput {
  workshopId: string
  contactId: string
  conversationId: string | null
  requestId: string
  kind: RequestEmailKind
}

export async function notifyLead(db: Db, input: NotifyLeadInput, send: SendEmail = sendWithGmail): Promise<{ sent: boolean; reason?: string; to?: string[] }> {
  const { data: workshop } = await db.from('workshops')
    .select('id, name, features, gmail_connected, admin_notification_email, email_notifications_hot_lead, email_notifications_quotation, email_primary_color')
    .eq('id', input.workshopId).maybeSingle()
  if (!workshop || workshop.features?.commercial !== true) return { sent: false, reason: 'commercial_disabled' }
  // The workshop's own switches in Correos: any of the two sales alerts is enough.
  if (!workshop.email_notifications_hot_lead && !workshop.email_notifications_quotation) return { sent: false, reason: 'disabled' }

  // Two messages in a row are analyzed at the same time: one email is enough.
  const { data: justSent } = await db.from('internal_notification_logs').select('id')
    .eq('workshop_id', input.workshopId).eq('service_request_id', input.requestId).eq('notification_type', input.kind)
    .eq('status', 'sent').gte('created_at', new Date(Date.now() - 2 * 60 * 1000).toISOString()).limit(1)
  if (justSent && justSent.length > 0) return { sent: false, reason: 'just_sent' }

  const context = await loadLeadContext(db, {
    workshop, contactId: input.contactId, conversationId: input.conversationId, requestId: input.requestId,
  })
  const { data: token } = await db.from('workshop_gmail_tokens').select('gmail_email').eq('workshop_id', input.workshopId).maybeSingle()
  const to = leadRecipients({
    kind: input.kind,
    sellerEmail: context.sellerEmail,
    zoneEmail: context.zoneMailbox,
    adminEmail: workshop.admin_notification_email,
    fallbackEmail: token?.gmail_email ?? null,
  })
  if (to.length === 0) return { sent: false, reason: 'no_recipient' }

  const email = buildLeadEmail({ kind: input.kind, ...context.data })
  let result: { success?: boolean; error?: string }
  try {
    result = workshop.gmail_connected
      ? await send({ workshop_id: input.workshopId, to, ...email, from_name: `${workshop.name} - Ventas` })
      : { error: 'Gmail no está conectado' }
  } catch (err) {
    result = { error: err instanceof Error ? err.message : String(err) }
  }

  const { error: logError } = await db.from('internal_notification_logs').insert({
    workshop_id: input.workshopId,
    notification_type: input.kind,
    contact_id: input.contactId,
    conversation_id: context.conversationId,
    service_request_id: input.requestId,
    email_to: to.join(', '),
    email_subject: email.subject,
    status: result.success ? 'sent' : 'failed',
    error_message: result.success ? null : result.error || 'Error desconocido',
  })
  if (logError) console.error('Failed to log lead email:', logError)
  if (!result.success) console.error('Lead email failed:', { kind: input.kind, request: input.requestId, error: result.error })
  return result.success ? { sent: true, to } : { sent: false, reason: result.error, to }
}

// ---------------------------------------------------------------------------
// Scheduled task

export interface LeadEmailLog { notification_type: string; status: string | null; email_to: string; created_at: string }
export interface PendingRequest { created_at: string; assigned_staff_id: string | null; auto_created: boolean; qualification: { created_by?: string } | null }

const MAX_FAILURES = 12
const RETRY_AFTER_MS = 60 * 60 * 1000

// Which email this request is still missing, if any.
export function pendingLeadEmail(request: PendingRequest, logs: LeadEmailLog[], sellerEmail: string | null, now: number): RequestEmailKind | null {
  const own = logs.filter((log) => REQUEST_KINDS.includes(log.notification_type))
  const failed = own.filter((log) => log.status === 'failed')
  const sent = own.filter((log) => log.status === 'sent')
  if (failed.length >= MAX_FAILURES) return null
  if (failed.some((log) => now - Date.parse(log.created_at) < RETRY_AFTER_MS)) return null

  const createdByBot = request.auto_created && request.qualification?.created_by === 'bot'
  if (createdByBot && sent.length === 0) return 'new_request'
  if (!request.assigned_staff_id || !sellerEmail) return null
  // A seller who took the lead already knows about it.
  if (request.qualification?.created_by === 'seller') return null
  const reached = sent.some((log) => log.email_to.toLowerCase().split(/,\s*/).includes(sellerEmail.toLowerCase()))
  return reached ? null : 'assigned'
}

export async function sendPendingLeadEmails(db: Db, send: SendEmail = sendWithGmail, now = Date.now()): Promise<Record<string, unknown>> {
  const { data: workshops, error } = await db.from('workshops').select('id').contains('features', { commercial: true })
  if (error) throw new Error(`workshops: ${error.message}`)
  const summary = { checked: 0, sent: 0, failed: 0 }

  for (const workshop of (workshops || []) as Array<{ id: string }>) {
    const since = new Date(Math.max(now - 7 * 24 * 3600 * 1000, Date.parse(LEAD_EMAILS_SINCE))).toISOString()
    // The immediate email gets three minutes of advantage.
    const until = new Date(now - 3 * 60 * 1000).toISOString()
    const { data: requests, error: requestsError } = await db.from('service_requests')
      .select('id, contact_id, conversation_id, created_at, assigned_staff_id, auto_created, qualification')
      .eq('workshop_id', workshop.id).not('status', 'in', '(done,lost)')
      .gte('created_at', since).lte('created_at', until)
      .order('created_at', { ascending: false }).limit(200)
    if (requestsError) throw new Error(`service_requests: ${requestsError.message}`)
    if (!requests || requests.length === 0) continue

    const { data: logs, error: logsError } = await db.from('internal_notification_logs')
      .select('service_request_id, notification_type, status, email_to, created_at')
      .eq('workshop_id', workshop.id).in('service_request_id', requests.map((r: { id: string }) => r.id)).limit(2000)
    // Without the log there is no way to know what was sent: never risk duplicates.
    if (logsError) throw new Error(`internal_notification_logs: ${logsError.message}`)

    const sellerEmails = new Map<string, string | null>()
    for (const request of requests) {
      const staffId = request.assigned_staff_id as string | null
      if (staffId && !sellerEmails.has(staffId)) sellerEmails.set(staffId, (await fetchSeller(db, staffId))?.email ?? null)
      summary.checked++
      const kind = pendingLeadEmail(
        request,
        (logs || []).filter((log: { service_request_id: string }) => log.service_request_id === request.id),
        staffId ? sellerEmails.get(staffId) ?? null : null,
        now,
      )
      if (!kind) continue
      const result = await notifyLead(db, {
        workshopId: workshop.id, contactId: request.contact_id, conversationId: request.conversation_id, requestId: request.id, kind,
      }, send)
      if (result.sent) summary.sent++
      else if (result.to) summary.failed++
    }
  }
  return summary
}
