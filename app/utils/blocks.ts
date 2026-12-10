import { nanoid } from 'nanoid'
import type { BioBlock, BlockName, FormFields, ProductItem, ProductsBlock } from '~/types/bio'

/** Block types a page may hold more than once; the rest are one per page */
export const REPEATABLE_BLOCKS: BlockName[] = ['links', 'text', 'image-album', 'menu', 'video', 'products']

export function isRepeatableBlock(name: string) {
  return (REPEATABLE_BLOCKS as string[]).includes(name)
}

/** Give every block an id (pages saved before blocks had ids) */
export function withBlockIds(blocks: BioBlock[]): BioBlock[] {
  return blocks.map(block => (block.id ? block : { ...block, id: nanoid(8) }))
}

/** Only allow web links (blocks javascript: and similar) */
export function safeWebUrl(url: string) {
  return /^https?:\/\//i.test(url) ? url : `https://${url.replace(/^[a-z]+:/i, '')}`
}

/** Where an "Open to work" contact goes: mail for an email address, else a web link */
export function contactHref(contact: string | undefined) {
  const value = contact?.trim()
  if (!value) return ''
  if (/^mailto:/i.test(value)) return value
  if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(value)) return `mailto:${value}`
  return safeWebUrl(value)
}

/** A commission block's slots as whole numbers, never more free than there are */
export function commissionSlots(data: { slots?: number; free?: number }) {
  const total = Math.max(0, Math.min(MAX_COMMISSION_SLOTS, Math.round(Number(data.slots) || 0)))
  const free = Math.max(0, Math.min(total, Math.round(Number(data.free) || 0)))
  return { total, free }
}

export const MAX_COMMISSION_SLOTS = 30

/** Map link for a contact block: its own link, or a Google Maps search for the address */
export function contactMapHref(data: { mapUrl?: string; address?: string }) {
  if (data.mapUrl) return safeWebUrl(data.mapUrl)
  if (data.address) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.address)}`
  return ''
}

/**
 * A price from a price list as visitors read it: "250,000" with ₫ becomes
 * "250.000 ₫" (Vietnamese grouping), "$12" stays a symbol before the number,
 * words ("From 99k", "Free") are shown as written
 */
export function formatListPrice(price: string, currency?: string, suffix = '') {
  const c = currency?.trim()
  let shown = price.trim()
  const dong = !c || /^(₫|đ|vnd|vnđ)$/i.test(c)
  // Plain amounts with thousand separators: regroup the Vietnamese way for đồng
  if (dong && /^\d{1,3}([.,\s]\d{3})+$|^\d{4,}$/.test(shown)) {
    shown = Number(shown.replace(/[.,\s]/g, '')).toLocaleString('vi-VN')
  }
  if (!c || shown.includes(c)) return `${shown}${suffix}`
  // Symbols like $ € go before the number, codes and ₫ after
  const before = ['$', '€', '£', '¥'].includes(c)
  return `${before ? c : ''}${shown}${before ? '' : ` ${c}`}${suffix}`
}

export const FORM_PRESETS: Record<'booking' | 'contact' | 'rsvp' | 'stay' | 'subscribe', FormFields> = {
  // A newsletter: just the email
  subscribe: { phone: false, email: true, date: false, time: false, guests: false, message: false },
  booking: { phone: true, email: false, date: true, time: true, guests: true, message: true, service: true },
  contact: { phone: true, email: true, date: false, time: false, guests: false, message: true },
  rsvp: { phone: true, email: false, date: false, time: false, guests: true, message: true },
  // A room: check-in and check-out, guests and the room type
  stay: { phone: true, email: false, date: true, time: false, guests: true, message: true, service: true, checkout: true },
}

/** Starting data for a freshly added block */
export function emptyBlockData(name: BlockName): BioBlock['data'] {
  switch (name) {
    case 'links': return { items: [] }
    case 'social': return { links: [] }
    case 'image-album': return { images: [], layout: 'grid' }
    case 'text': return { content: '', align: 'left', style: 'plain' }
    case 'form': return { kind: 'booking', fields: { ...FORM_PRESETS.booking } }
    case 'video': return { url: '' }
    case 'blog': return { count: 3 }
    case 'testimonials': return { items: [] }
    case 'timeline': return { items: [] }
    case 'letter': return { body: '', sealed: true, paper: 'cream' }
    case 'event': return { date: '' }
    case 'question': return { question: '', playful: true }
    case 'open-to-work': return { role: '' }
    case 'commission': return { status: 'open', slots: 5, free: 5 }
    case 'products': return { layout: 'grid', items: [], ordering: true, askAddress: true, payment: 'both' }
    case 'press': return { items: [], mono: true, layout: 'wrap' }
    case 'book-call': return { url: '', inline: false }
    default: return {} as BioBlock['data']
  }
}

export interface VideoEmbed {
  provider: 'youtube' | 'vimeo' | 'tiktok'
  src: string
  /** Width / height */
  aspect: number
}

/** Embed address for a YouTube, Vimeo or TikTok link; null if unsupported */
export function videoEmbed(url: string | undefined): VideoEmbed | null {
  if (!url) return null
  let parsed: URL
  try {
    parsed = new URL(url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`)
  } catch {
    return null
  }
  const host = parsed.hostname.replace(/^www\.|^m\./, '')
  const path = parsed.pathname

  if (host === 'youtube.com' || host === 'youtu.be' || host === 'music.youtube.com') {
    const shorts = path.match(/^\/shorts\/([\w-]{6,})/)
    const id = shorts?.[1]
      ?? (host === 'youtu.be' ? path.slice(1).split('/')[0] : undefined)
      ?? parsed.searchParams.get('v')
      ?? path.match(/^\/(?:embed|live)\/([\w-]{6,})/)?.[1]
    if (!id || !/^[\w-]{6,}$/.test(id)) return null
    // youtube-nocookie avoids tracking cookies until the visitor presses play
    return { provider: 'youtube', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, aspect: shorts ? 9 / 16 : 16 / 9 }
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = path.match(/(\d{6,})/)?.[1]
    return id ? { provider: 'vimeo', src: `https://player.vimeo.com/video/${id}`, aspect: 16 / 9 } : null
  }
  if (host === 'tiktok.com') {
    const id = path.match(/\/video\/(\d{8,})/)?.[1]
    return id ? { provider: 'tiktok', src: `https://www.tiktok.com/embed/v2/${id}`, aspect: 9 / 16 } : null
  }
  return null
}

export interface SchedulingLink {
  /** The page to open in a new tab */
  href: string
  provider: 'cal' | 'calendly' | null
  /** The same calendar made to sit inside a page (Cal.com and Calendly only) */
  embed: string | null
}

const CAL_HOSTS = ['cal.com', 'app.cal.com']

/**
 * A "Book a call" link: https only (a bare "cal.com/you" gets it), anything
 * else is null. Cal.com and Calendly links also get their embed address;
 * Calendly wants the domain the calendar sits on
 */
export function schedulingLink(url: string | undefined, embedDomain = 'perlink.to'): SchedulingLink | null {
  const raw = url?.trim()
  if (!raw) return null
  let parsed: URL
  try {
    parsed = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:' || !parsed.hostname.includes('.') || parsed.username || parsed.password) return null
  const host = parsed.hostname.replace(/^www\./, '')
  const path = parsed.pathname.replace(/\/+$/, '')
  // A profile or an event: cal.com/you or cal.com/you/30min
  const page = /^\/[\w.~-]+(\/[\w.~-]+)*$/.test(path)
  if (CAL_HOSTS.includes(host)) {
    return { href: parsed.href, provider: 'cal', embed: page ? `https://${host}${path}/embed?embed=&embedType=inline&layout=month_view` : null }
  }
  if (host === 'calendly.com') {
    return { href: parsed.href, provider: 'calendly', embed: page ? `https://calendly.com${path}?embed_type=Inline&hide_gdpr_banner=1&embed_domain=${encodeURIComponent(embedDomain)}` : null }
  }
  return { href: parsed.href, provider: null, embed: null }
}

/** Online stores a product link can point to, for "Buy on Shopee" buttons */
const STORES: { host: RegExp; name: string; icon: string }[] = [
  { host: /(^|\.)shopee\.vn$|(^|\.)shp\.ee$|(^|\.)shopee\./, name: 'Shopee', icon: 'i-simple-icons-shopee' },
  { host: /(^|\.)tiktok\.com$|(^|\.)vt\.tiktok\.com$/, name: 'TikTok Shop', icon: 'i-simple-icons-tiktok' },
  { host: /(^|\.)lazada\./, name: 'Lazada', icon: 'i-lucide-shopping-bag' },
  { host: /(^|\.)tiki\.vn$/, name: 'Tiki', icon: 'i-lucide-shopping-bag' },
  { host: /(^|\.)amazon\./, name: 'Amazon', icon: 'i-simple-icons-amazon' },
  { host: /(^|\.)etsy\.com$/, name: 'Etsy', icon: 'i-simple-icons-etsy' },
]

/** The store a product link goes to, or null for any other website */
export function productStore(url: string | undefined) {
  if (!url) return null
  try {
    const host = new URL(url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`).hostname.replace(/^www\./, '')
    return STORES.find(s => s.host.test(host)) ?? null
  } catch {
    return null
  }
}

/** Every named product on a page with the block it belongs to (for product stands in the 3D room) */
export function pageProducts(blocks: BioBlock[] | undefined): { product: ProductItem; block: ProductsBlock }[] {
  return (blocks ?? [])
    .filter((b): b is ProductsBlock => b.name === 'products' && !b.hidden && !!b.id)
    .flatMap(block => (block.data.items ?? []).filter(item => item.name).map(product => ({ product, block })))
}

/** How a product can be paid for: the block's choice, minus transfer when the page has no bank account */
export function productPaymentOptions(payment: 'cod' | 'transfer' | 'both' | undefined, canTransfer?: boolean): ('cod' | 'transfer')[] {
  const allowed = payment ?? 'both'
  return (['cod', 'transfer'] as const).filter(m => (allowed === 'both' || m === allowed) && (m !== 'transfer' || canTransfer))
}

/** Count a visitor action (call, directions, chat, booking) for the owner's analytics */
export function trackVisitorAction(username: string, action: string, mode: string) {
  if (mode === 'preview' || mode === 'template' || !username) return
  $fetch(`/api/bio/${username}/count`, { method: 'POST', body: { linkId: action, type: 'action' } }).catch(() => {})
}
