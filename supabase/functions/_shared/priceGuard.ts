// Workshops with features.hide_prices (SOC): the bot never gives a price or a
// range. Three layers, all deterministic and pure:
//   1. redactPrices()      removes amounts from what the model gets to read
//   2. enforceNoPrices()   removes any amount the model still wrote and, when
//                          the customer asked for a price, makes sure the reply
//                          says who gives it
//   3. asksForPrice() / asksForHuman() read the customer's message
// Technical figures (bar, psi, L/min, °C, HP, rpm), RUTs, phones and product
// codes are never money.

export const PRICE_REDACTED = '(lo ve el vendedor)'

const NBSP_RE = /[  ]/g

// Same length as the input, so match positions are valid on the original text.
function plain(text: string): string {
  return (text || '').replace(NBSP_RE, ' ').replace(/[À-ſ]/g, (c) => c.normalize('NFD')[0]).toLowerCase()
}

const UNIT = String.raw`(?:bar|psi|kpa|mpa|rpm|hp|kw|kva|watts?|w|volts?|v|amp|a|hz|°|º|grados|c\b|l\b|lt|lts|litros?|m3|m²|m2|mts?|metros?|mm|cm|km|kg|kilos?|ton|toneladas?|hrs?|horas?|min|minutos?|dias?|semanas?|mes|meses|anos?|vacas?|camion|camiones|equipos?|maquinas?|vehiculos?|autos?|unidades|personas?|animales|kcal|btu|vdc|vac|ma|mah|ohm|ppm|pa|nm|lux|cc|galones?|gal|gpm|%|sku|veces|x\s?\d)`
const NOT_UNIT = String.raw`(?!\s?(?:al?\s|o\s|y\s|-\s?)?\s?(?:[\d.,]+\s?)?${UNIT}(?![a-z]))`
const NUM = String.raw`(?<![a-z0-9/.,\-+])\d[\d.,]{0,20}(?<![.,])(?![\d]|[.,]\d|[a-z/]{0,12}\d|\s?-\s?[\dk](?![a-z0-9]))`
const WORD_NUM = String.raw`(?:un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieci[a-z]{3,6}|veint(?:e|i[a-z]{2,7})|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento|(?:dos|tres|cuatro|seis|sete|ocho|nove)cient[oa]s|quinient[oa]s|medio|media|par de)`
const PRICE_WORD = String.raw`(?:precios?|valor(?:es)?|cuestan?|costos?|costaria|valen?|valdria|salen?|saldria|rango|inversion|presupuesto|tarifa|monto|cobran?|total)`
const CURRENCY = String.raw`(?:clp|usd|us\$|eur|euros?|uf|u\.f\.|pesos|dolares?|lucas?|luquitas?|palos?|palitos?|gambas?)`

const PATTERNS: RegExp[] = [
  // $ 7.777.000 · US$ 4,500 · $9,8 millones · $X a $Y
  new RegExp(String.raw`(?:us|clp|usd)?\s?\$\s?\d[\d.,]{0,20}(?:\s?(?:millon(?:es)?|mill?\b|mm\b|mil\b|k\b|m\b))?`, 'g'),
  // 4500 USD · 250 UF · 900 lucas · 980.000 pesos
  new RegExp(String.raw`${NUM}\s?(?:mil\s|millon(?:es)?\s(?:de\s)?)?${CURRENCY}(?![a-z0-9])`, 'g'),
  new RegExp(String.raw`(?<![a-z0-9])(?:clp|usd|uf|eur)\s?:?\s?\d[\d.,]{0,20}`, 'g'),
  // 9 millones · nueve millones y medio · un par de millones · millón y medio
  new RegExp(String.raw`(?:(?:\d[\d.,]{0,20}|${WORD_NUM}(?:\s(?:y\s)?${WORD_NUM}){0,5})\s)?(?<![a-z])millon(?:es)?(?![a-z])(?!\s(?:de\s)?(?:litros|personas|ciclos|horas))(?:\sy\smedio)?(?:\s(?:de\s)?pesos)?`, 'g'),
  new RegExp(String.raw`(?<![a-z])${WORD_NUM}(?:\s(?:y\s)?${WORD_NUM}){0,5}\s(?:mil\s)?(?:lucas?|luquitas?|palos?|palitos?|gambas?|pesos|dolares?|uf)(?![a-z])`, 'g'),
  // 850 mil · ochocientos mil
  new RegExp(String.raw`(?:${NUM}|(?<![a-z])${WORD_NUM}(?:\s(?:y\s)?${WORD_NUM}){0,5})\smil(?![a-z])${NOT_UNIT}`, 'g'),
  // 7.777.000 · 7,777,000 (a RUT always carries its check digit, excluded by NUM)
  new RegExp(String.raw`(?<![a-z0-9/.,\-+])(?!9\d{2}[.,]\d{3}[.,]\d{3}(?!\d|[.,]\d))\d{1,3}(?:([.,])\d{3})(?:\1\d{3}){1,4}(?![\d]|\s?-\s?[\dk](?![a-z0-9]))${NOT_UNIT}`, 'g'),
  // vale 1,5 MM (after a price word it is never millimetres)
  /(?<![a-z])(?:cuestan?|valen?|salen?|precio|valor)\s(?:es\s|de\s|unos\s|como\s|desde\s){0,2}\d[\d.,]{0,20}\s?mm(?![a-z])/g,
  // 980.000 with no technical unit behind
  new RegExp(String.raw`(?<![a-z0-9/.,\-+])[1-9]\d{2}[.,]000(?![\d.,]\d|\d)${NOT_UNIT}`, 'g'),
  // 850 + IVA · 980000 neto
  new RegExp(String.raw`${NUM}\s?(?:(?:\+|mas)\s?iva|(?:clp\s)?netos?)(?![a-z])`, 'g'),
  // cuesta unos 850 · precio: 7777000 · "Rango mínimo (CLP neto): 7777000"
  // A product code is not an amount: "el valor de la EL9988" (digits glued to
  // letters, "77001122ABC"), "el precio del 31234" (an article right before the
  // number) or "0555.0007.2" (an amount never starts with 0).
  new RegExp(String.raw`(?<![a-z])${PRICE_WORD}(?![a-z])(?:\s(?:minimo|maximo))?(?:\s?\([^)\d]{0,20}\))?(?:\s?[:=]|\s(?:es|son|de|del|desde|entre|unos|unas|aprox\w*\.?|aproximad\w+|referencial(?:es)?|cerca|alrededor|como|va|van|esta|estan|seria|serian|parte|parten|en|a|los|las|el|la|neto|netos))*\s?(?<![a-z])(?<!(?<![a-z])(?:el|la|del|al)\s)(?!0\d)\d[\d.,]{0,20}(?<![.,])(?![\d]|[.,]\d|[a-z/\-]{0,12}\d|\)|(?!mil|mm|clp|usd|uf|lucas?|neto)[a-z]{2})${NOT_UNIT}(?:\s(?:a|y|-)\s\d[\d.,]{0,20}(?<![.,])${NOT_UNIT})?`, 'g'),
  // 10% de descuento · 20% más barata · sale la mitad
  new RegExp(String.raw`(?<!\d)\d{1,3}\s?%\s(?:de\s)?(?:descuento|dcto|rebaja)|(?<!\d)\d{1,3}\s?%\smas\s(?:car|barat|economic)\w*|descuento\s(?:de|del)\s(?<!\d)\d{1,3}\s?%`, 'g'),
]

function moneySpans(text: string): Array<[number, number]> {
  const source = plain(text)
  const spans: Array<[number, number]> = []
  for (const pattern of PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      const raw = match[0]
      const start = match.index! + (raw.length - raw.trimStart().length)
      const end = match.index! + raw.trimEnd().length
      if (end > start) spans.push([start, end])
    }
  }
  spans.sort((a, b) => a[0] - b[0] || b[1] - a[1])
  const merged: Array<[number, number]> = []
  for (const span of spans) {
    const last = merged[merged.length - 1]
    if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1])
    else merged.push([...span])
  }
  return merged
}

export function findPrices(text: string): string[] {
  return moneySpans(text).map(([start, end]) => text.slice(start, end))
}

export function containsPrice(text: string): boolean {
  return moneySpans(text).length > 0
}

// For what the model reads (documents, FAQ, its own earlier messages): every
// amount is replaced in place; the rest of the text stays as it was.
export function redactPrices(text: string): string {
  let out = ''
  let cursor = 0
  for (const [start, end] of moneySpans(text || '')) {
    out += text.slice(cursor, start) + PRICE_REDACTED
    cursor = end
  }
  out += (text || '').slice(cursor)
  const marker = PRICE_REDACTED.replace(/[()]/g, '\\$&')
  return out
    .replace(new RegExp(`${marker}(?:\\s*(?:a|y|-|–|hasta)?\\s*${marker})+`, 'g'), PRICE_REDACTED)
    .replace(new RegExp(`${marker}\\s*(?:(?:clp\\s*)?netos?|\\+\\s*iva|m[aá]s iva)\\b`, 'gi'), PRICE_REDACTED)
}

// ---------------------------------------------------------------------------
// The customer's message

// "quiero cotizar una hidrolavadora" opens a conversation; it is not yet a
// question about an amount, so it does not force the quote-data request.
export function asksForPrice(message: string): boolean {
  return asksForAmount(message) || /\b(?:cotiza\w*|presupuesto)\b/.test(plain(message))
}

export function asksForAmount(message: string): boolean {
  const text = plain(message)
  return /\b(precios?|presio|valor(?:es)?|costos?|tarifas?)\b/.test(text) ||
    /\b(?:cuanto|cuantos|qnto|cto|kuanto)\s+(?:me\s+|te\s+|les?\s+)?(?:es|vale[n]?|cuesta[n]?|sale[n]?|saldria|costaria|valdria|seria|cobra[ns]?|esta[n]?|anda[n]?|plata|hay que)\b/.test(text) ||
    /\b(?:a|en|entre|desde|por|mas o menos|aprox\w*)\s+cuanto\b/.test(text) ||
    /\bcuanto\s+(?:mas o menos|aprox\w*)\b/.test(text) ||
    /\b(?:rango|referencia)\s+(?:de\s+)?(?:precio|valor|aprox\w*|referencial)/.test(text) ||
    /\brango\s+(?:aproximado|referencial)\b/.test(text) ||
    /\b(?:es|son|sale[n]?)\s+(?:muy\s+)?(?:cara|caro|caras|caros|barata|barato)s?\b/.test(text) ||
    /^\s*(?:y\s+)?cuanto\s*\??\s*$/.test(text) ||
    /\$/.test(text)
}

// A person, a complaint or an annoyed customer: the only cases in which a
// price conversation is handed over with the bot paused.
export function asksForHuman(message: string): boolean {
  const text = plain(message)
  return /\b(?:hablar|comunicar\w*|contactar\w*|conversar|atienda|pasame|pasarme|derivame|llam\w+)\b[^.?!]{0,40}\b(?:persona|humano|alguien|vendedor(?:a)?|ejecutiv[oa]|asesor(?:a)?|especialista)\b/.test(text) ||
    /\b(?:quiero|necesito|prefiero)\s+(?:a\s+)?(?:una|un|al|la)\s+(?:persona|humano|vendedor(?:a)?|ejecutiv[oa]|asesor(?:a)?)\b/.test(text) ||
    /\b(?:reclamo|reclamar|estafa|pesimo|pesima|molest[oa]|enojad[oa]|aburrid[oa]\s+de|no me sirves?|no sirves|bot\s+(?:inutil|malo)|garantia|sernac)\b/.test(text) ||
    /\bno\s+(?:te\s+|le\s+|les\s+)?(?:(?:voy|quiero)\s+(?:a\s+)?)?(?:dar|doy|entregar|entrego|mandar|mando)\w*\s+(?:mis|los|esos|ningun|mi)\b/.test(text)
}

// ---------------------------------------------------------------------------
// Replies

export const QUOTE_DATA_REQUEST =
  'El valor te lo entrega el vendedor en la cotización 📄 Para prepararla necesito nombre, empresa, RUT de la empresa y correo. Mándamelos juntos y la dejo en curso.'
export const PRICE_DEFERRED =
  'El valor te lo entrega el vendedor directamente en la cotización, por acá no manejo montos ni rangos.'

// When the reply already says the seller gives the price but forgot the data.
export const QUOTE_DATA_REMINDER =
  'Para preparar la cotización necesito nombre, empresa, RUT de la empresa y correo. Mándamelos juntos y la dejo en curso.'

// The bot already asked for the quote data in this conversation.
export function quoteDataRequested(outbound: string[]): boolean {
  return outbound.some((text) => {
    const value = plain(text)
    return /\brut\b/.test(value) && /\b(?:correo|mail|email)\b/.test(value) && /\bempresa\b/.test(value)
  })
}

const SENTENCE_SPLIT_RE = /(\n+|(?<=[.!?🙌📄👍✅])(?<!\b(?:aprox|ref|min|max|nro|art)\.)\s+)/iu
const LIST_LINE_RE = /^\s*(?:[•\-–]|\*?[A-Za-z0-9]\*?\s*[).:])\s+/
// "Son valores netos y referenciales": only makes sense next to the amount.
const ORPHAN_RE = /\b(?:son|es)\s+(?:un\s+|unos\s+)?(?:valor(?:es)?|precios?|rangos?)\s+(?:netos?|referencial(?:es)?|aproximados?)\b|\b(?:mas|\+)\s+iva\b|\biva\s+(?:va\s+)?aparte\b|\bvalores\s+netos\b/

// A list line keeps the equipment and loses only the part with the amount.
function cleanListLine(line: string): string {
  const prefix = line.match(LIST_LINE_RE)?.[0] ?? ''
  const tokens = line.slice(prefix.length).split(/(\s+[—–|·-]\s+|\s*[;,]\s+|\s*\([^)]*\)|:\s+)/)
  const kept: string[] = []
  for (let i = 0; i < tokens.length; i += 2) {
    const separator = i === 0 ? '' : tokens[i - 1]
    const isParenthesis = separator.trim().startsWith('(')
    if (isParenthesis && !containsPrice(separator)) kept.push(separator)
    const segment = tokens[i]
    if (!segment.trim() || containsPrice(segment) || /^\s*(?:precio|valor|rango)\b[^·—|]*$/i.test(segment)) continue
    kept.push(kept.length === 0 || isParenthesis ? segment : separator + segment)
  }
  const body = kept.join('').trim()
  return body && !containsPrice(body) && /[A-Za-z]/.test(body) ? prefix + body : ''
}

export function stripPrices(reply: string): { text: string; removed: string[] } {
  const removed = findPrices(reply)
  if (removed.length === 0) return { text: reply, removed }
  const text = reply.split(SENTENCE_SPLIT_RE).map((part) => {
    if (/^\s*$/.test(part)) return part
    if (containsPrice(part)) return LIST_LINE_RE.test(part) ? cleanListLine(part) : ''
    return ORPHAN_RE.test(plain(part)) ? '' : part
  }).join('')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  // Whatever the sentence pass could not isolate (an amount split in two).
  return containsPrice(text) ? { text: '', removed } : { text, removed }
}

// The only RUT the bot asks for is the company's. A request for "tu RUT" or a
// bare "RUT" names the company; without the word "empresa" in the sentence the
// whole sentence becomes the standard four-field request.
const RUT_REQUEST_RE = /\b(?:pasa|pasame|manda|mandame|envia|enviame|dame|necesito|necesitaria|indica|indicame|comparte|comparteme|confirma|confirmame|requiero|falta|faltaria|me\s+(?:das|pasas|mandas|envias|confirmas|indicas|compartes))\b/
const RUT_NOT_COMPANY_RE = /\b(?:(tu|su)\s+)?RUT\b(?:\s+personal\b)?(?!\s+(?:de\s+(?:la|tu|su)\s+)?(?:empresa|compañ[ií]a|sociedad))/gi
const COMPANY_RUT_RE = /\brut\s+(?:de\s+(?:la|tu|su)\s+)?(?:empresa|compania|sociedad)\b/

export function onlyCompanyRut(reply: string): string {
  let asked = false
  const out = reply.split(SENTENCE_SPLIT_RE).map((part) => {
    const text = plain(part)
    if (!/\brut\b/.test(text) || !RUT_REQUEST_RE.test(text)) return part
    const bare = text.replace(new RegExp(COMPANY_RUT_RE.source, 'g'), '')
    if (!/\brut\b/.test(bare)) return part
    if (!/\bempresa\b/.test(text)) {
      if (asked) return ''
      asked = true
      return QUOTE_DATA_REMINDER
    }
    return part.replace(RUT_NOT_COMPANY_RE, (_match, pronoun) => (pronoun ? 'el RUT de la empresa' : 'RUT de la empresa'))
  }).join('')
  return out === reply ? reply : out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

export interface NoPriceInput {
  replies: string[]
  customerMessage: string
  outboundHistory: string[]   // what the bot already said in this conversation
  hasQuoteData: boolean       // the contact already has email and company or RUT
}

export function enforceNoPrices(input: NoPriceInput): { replies: string[]; removed: string[]; added: boolean } {
  const removed: string[] = []
  const replies = input.replies.map((reply) => {
    const result = stripPrices(onlyCompanyRut(reply))
    removed.push(...result.removed)
    return result.text
  }).filter((reply) => reply.trim().length > 0)

  const answered = replies.some((reply) => /\b(?:vendedor(?:a)?|especialista|ejecutiv[oa]|cotizacion|asesor(?:a)?)\b/.test(plain(reply)))
  const needsAnswer = removed.length > 0 || asksForAmount(input.customerMessage)
  // Asked across the messages of one reply counts as one request.
  const dataSettled = input.hasQuoteData || quoteDataRequested([...input.outboundHistory, replies.join('\n')])
  const added = needsAnswer && (!answered || !dataSettled)
  if (added) replies.push(dataSettled ? PRICE_DEFERRED : answered ? QUOTE_DATA_REMINDER : QUOTE_DATA_REQUEST)
  return { replies, removed, added }
}
