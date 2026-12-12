/**
 * Template packs: the templates for one occasion (a wedding, a birthday,
 * love, Tết, an event invitation), bought once and kept. Choosing and editing
 * them is free for everyone; publishing a site made from one needs its pack.
 *
 * Only accounts created from TEMPLATE_PACKS_SINCE are asked: everyone who
 * signed up before keeps every template free. Every paid plan (Starter,
 * Plus, Max, and so the Wedding and Birthday passes while they last)
 * includes every pack.
 */
export type TemplatePackId = 'wedding' | 'birthday' | 'love' | 'tet' | 'events'

export interface TemplatePack {
  id: TemplatePackId
  icon: string
  /** VND (bank transfer) and USD (card) */
  price: number
  priceUsd: number
  templates: string[]
}

const PRICE = 59_000
const PRICE_USD = 3

export const TEMPLATE_PACKS: TemplatePack[] = [
  {
    id: 'wedding',
    icon: 'i-lucide-heart-handshake',
    price: PRICE,
    priceUsd: PRICE_USD,
    templates: ['wedding-invite', 'invite-wedding-red', 'invite-wedding-garden', 'wedding-song-hy', 'wedding-dragon-phoenix', 'wedding-minimal', 'wedding-korean', 'wedding-vintage', 'wedding-ao-dai', 'wedding-lotus', 'wedding-beach', 'wedding-night-gold', 'wedding-bilingual', 'wedding-two-families'],
  },
  { id: 'birthday', icon: 'i-lucide-cake', price: PRICE, priceUsd: PRICE_USD, templates: ['birthday', 'gift-birthday', 'invite-kids-birthday'] },
  { id: 'love', icon: 'i-lucide-heart', price: PRICE, priceUsd: PRICE_USD, templates: ['love-valentine', 'love-anniversary', 'love-sorry', 'gift-love', 'love-open-when', 'love-long-distance'] },
  { id: 'tet', icon: 'i-lucide-flower-2', price: PRICE, priceUsd: PRICE_USD, templates: ['tet-family', 'tet-year-end', 'lunar-new-year'] },
  { id: 'events', icon: 'i-lucide-party-popper', price: PRICE, priceUsd: PRICE_USD, templates: ['event', 'invite-grand-opening', 'invite-year-end-party', 'class-reunion'] },
]

export const TEMPLATE_PACK_IDS = TEMPLATE_PACKS.map(p => p.id)
export const TEMPLATE_PACK_BY_ID = Object.fromEntries(TEMPLATE_PACKS.map(p => [p.id, p])) as Record<TemplatePackId, TemplatePack>

/** Accounts created from this moment (UTC ISO, as profiles.created_at; set to the release) need the packs */
export const TEMPLATE_PACKS_SINCE = '2026-12-12T02:21:00.000Z'

export const isTemplatePackId = (value: unknown): value is TemplatePackId =>
  typeof value === 'string' && TEMPLATE_PACK_IDS.includes(value as TemplatePackId)

/** The pack a template belongs to, if any */
export function templatePackOf(templateId: string | null | undefined): TemplatePackId | null {
  if (!templateId) return null
  return TEMPLATE_PACKS.find(p => p.templates.includes(templateId))?.id ?? null
}

/** How a template pack is recorded on a bank payment (payment_products) */
export const templatePackProduct = (id: TemplatePackId) => `template-pack-${id}`
export function templatePackFromProduct(product: string | null | undefined): TemplatePackId | null {
  const id = product?.startsWith('template-pack-') ? product.slice('template-pack-'.length) : null
  return isTemplatePackId(id) ? id : null
}
