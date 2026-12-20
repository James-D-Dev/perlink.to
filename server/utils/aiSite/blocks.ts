import { z } from 'zod'
import { nanoid } from 'nanoid'

// The blocks the AI site builder may use, each with what it's for (for the
// prompt) and the shape of its data (to check what the model wrote). They
// mirror app/types/bio.ts without ids, index or hidden: those are added in
// toBlocks. Blocks that need pictures (photo album, press logos) or posts
// (blog), and the bank QR (its code is made in the editor from the bank
// picked there) are left out: the owner adds those in the editor.

const str = (max: number) => z.string().trim().max(max)
/** A link; a bare domain ("shopee.vn/x") gets https:// */
const url = z.preprocess(
  v => (typeof v === 'string' && /^[\w-]+(\.[\w-]+)+(\/|$)/.test(v.trim()) ? `https://${v.trim()}` : v),
  z.string().trim().max(1000).refine(v => /^(https?:\/\/|mailto:|tel:)/i.test(v), 'must start with https://, mailto: or tel:'),
)
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD')
const time = z.string().regex(/^\d{2}:\d{2}$/, 'HH:MM')

const SOCIAL = ['facebook', 'twitter', 'instagram', 'linkedin', 'youtube', 'tiktok', 'github', 'telegram', 'whatsapp', 'discord', 'spotify', 'threads', 'snapchat', 'twitch', 'pinterest', 'reddit', 'zalo', 'messenger', 'line', 'kakaotalk', 'behance', 'kofi', 'paypal', 'vgen', 'shopee', 'lazada', 'tiktokshop', 'grabfood', 'shopeefood', 'googlemaps', 'website', 'email', 'phone'] as const

export const BLOCK_SCHEMAS = {
  links: z.object({
    title: str(80).optional(),
    items: z.array(z.object({ title: str(80), subtitle: str(120).optional(), url })).min(1).max(12),
  }),
  social: z.object({
    links: z.array(z.object({ provider: z.enum(SOCIAL), url: str(300) })).min(1).max(15),
  }),
  text: z.object({
    title: str(80).optional(),
    content: str(1500),
    align: z.enum(['left', 'center', 'right']).default('left'),
    style: z.enum(['plain', 'card']).optional(),
  }),
  menu: z.object({
    title: str(80),
    currency: str(8).default('₫'),
    priceSuffix: str(20).optional(),
    layout: z.enum(['list', 'cards']).default('list'),
    sections: z.array(z.object({
      name: str(60),
      priceSuffix: str(20).optional(),
      items: z.array(z.object({
        name: str(80),
        description: str(200).optional(),
        price: str(30).optional(),
        tag: str(30).optional(),
      })).min(1).max(30),
    })).min(1).max(10),
  }),
  hours: z.object({
    title: str(60),
    days: z.array(z.object({ day: z.number().int().min(0).max(6), open: time, close: time, closed: z.boolean() })).length(7),
    note: str(200).optional(),
  }),
  contact: z.object({
    title: str(60),
    address: str(200).optional(),
    mapUrl: url.optional(),
    phone: str(30).optional(),
    email: str(120).optional(),
    bookingUrl: url.optional(),
    bookingLabel: str(40).optional(),
    quickBar: z.boolean().optional(),
  }),
  form: z.object({
    title: str(80).optional(),
    description: str(300).optional(),
    kind: z.enum(['booking', 'contact', 'rsvp', 'stay', 'subscribe']),
    fields: z.object({
      phone: z.boolean(), email: z.boolean(), date: z.boolean(), time: z.boolean(), guests: z.boolean(), message: z.boolean(),
      service: z.boolean().optional(), checkout: z.boolean().optional(),
    }),
    submitLabel: str(40).optional(),
    successMessage: str(200).optional(),
  }),
  video: z.object({ title: str(80).optional(), url, caption: str(200).optional() }),
  testimonials: z.object({
    title: str(80).optional(),
    items: z.array(z.object({ quote: str(400), author: str(60), detail: str(80).optional(), rating: z.number().int().min(1).max(5).optional() })).min(1).max(10),
  }),
  products: z.object({
    title: str(80).optional(),
    layout: z.enum(['grid', 'list']).default('grid'),
    items: z.array(z.object({
      name: str(80),
      price: z.number().int().min(0).optional(),
      comparePrice: z.number().int().min(0).optional(),
      description: str(300).optional(),
      tag: str(30).optional(),
      url: url.optional(),
    })).min(1).max(30),
    ordering: z.boolean(),
    askAddress: z.boolean(),
    payment: z.enum(['cod', 'transfer', 'both']),
  }),
  timeline: z.object({
    title: str(80).optional(),
    items: z.array(z.object({ date: str(40), title: str(100), text: str(400).optional() })).min(1).max(15),
  }),
  event: z.object({
    name: str(100).optional(),
    date,
    startTime: time.optional(),
    endTime: time.optional(),
    venue: str(120).optional(),
    address: str(200).optional(),
    mapUrl: url.optional(),
    dressCode: str(100).optional(),
    note: str(300).optional(),
  }),
  letter: z.object({
    to: str(60).optional(),
    cover: str(80).optional(),
    body: str(3000),
    from: str(60).optional(),
    sealed: z.boolean().optional(),
    paper: z.enum(['cream', 'blush', 'night']).optional(),
  }),
  question: z.object({ question: str(150), yesLabel: str(30).optional(), noLabel: str(30).optional(), answer: str(300).optional(), playful: z.boolean().optional() }),
  'birthday-countdown': z.object({
    birthDate: date,
    theme: z.enum(['classic', 'modern', 'minimal', 'party', 'elegant', 'card', 'rose', 'night']).default('card'),
    showAge: z.boolean().default(false),
    label: str(80),
    mode: z.enum(['until', 'since']).optional(),
    repeat: z.boolean().optional(),
  }),
  'open-to-work': z.object({
    role: str(80),
    location: str(80).optional(),
    workMode: z.enum(['remote', 'onsite', 'hybrid']).optional(),
    availableFrom: date.optional(),
    cvUrl: url.optional(),
    contact: str(200).optional(),
    note: str(300).optional(),
  }),
  'book-call': z.object({ title: str(80).optional(), text: str(200).optional(), url, label: str(40).optional(), inline: z.boolean().optional() }),
  commission: z.object({
    title: str(80).optional(),
    status: z.enum(['open', 'waitlist', 'closed']),
    slots: z.number().int().min(0).max(100).optional(),
    free: z.number().int().min(0).max(100).optional(),
    note: str(150).optional(),
  }),
} as const

export type AiBlockName = keyof typeof BLOCK_SCHEMAS
export const AI_BLOCK_NAMES = Object.keys(BLOCK_SCHEMAS) as AiBlockName[]

/** What each block is for, for the system prompt */
export const BLOCK_GUIDE: Record<AiBlockName, string> = {
  links: 'Buttons to other pages: { title?, items: [{ title, subtitle?, url }] }. Only real URLs the user gave.',
  social: `Icon row of social profiles and contact: { links: [{ provider, url }] }. provider is one of ${SOCIAL.join(', ')}. url: a full link, or for email/phone the address/number.`,
  text: 'A paragraph: { title?, content, align: left|center|right, style?: plain|card }. Use for an intro, story, policies, FAQ answers.',
  menu: 'Price list (dishes, drinks, services, rooms, classes, packages): { title, currency (e.g. "₫", "$"), priceSuffix? (e.g. "/night"), layout: list|cards, sections: [{ name, priceSuffix?, items: [{ name, description?, price? (text, e.g. "65,000"), tag? }] }] }.',
  hours: 'Opening hours: { title, days: 7 entries [{ day: 0=Sunday..6=Saturday, open "HH:MM", close "HH:MM", closed }], note? }.',
  contact: 'Address, phone, email, map and booking link: { title, address?, mapUrl?, phone?, email?, bookingUrl?, bookingLabel?, quickBar? (sticky call/directions bar, good for local businesses) }.',
  form: 'A form whose answers land in the owner\'s inbox: { title?, description?, kind: booking|contact|rsvp|stay|subscribe, fields: { phone, email, date, time, guests, message, service?, checkout? } (booleans), submitLabel?, successMessage? }. booking = appointments/tables, stay = room check-in/out, rsvp = invitations, subscribe = newsletter email.',
  video: 'An embedded YouTube, Vimeo or TikTok video: { title?, url, caption? }. Only a URL the user gave.',
  testimonials: 'Reviews: { title?, items: [{ quote, author, detail?, rating? 1-5 }] }. ONLY reviews the user actually gave you, never invented ones.',
  products: 'Things for sale: { title?, layout: grid|list, items: [{ name, price? (integer VND), comparePrice?, description?, tag?, url? (store link) }], ordering (true: order on the page), askAddress (delivery), payment: cod|transfer|both }.',
  timeline: 'Dated steps: experience, a story, the plan of a day, milestones: { title?, items: [{ date (free text, e.g. "2021" or "15:00"), title, text? }] }.',
  event: 'When and where, with add-to-calendar and directions: { name?, date "YYYY-MM-DD", startTime? "HH:MM", endTime?, venue?, address?, mapUrl?, dressCode?, note? }.',
  letter: 'A personal letter in an envelope the visitor taps to open (gifts, invitations): { to?, cover?, body, from?, sealed?, paper?: cream|blush|night }.',
  question: 'A playful yes/no question whose "no" button runs away (Valentine, apology): { question, yesLabel?, noLabel?, answer? (shown after yes), playful? }.',
  'birthday-countdown': 'Countdown to a date, or count up from one ("together for"): { birthDate "YYYY-MM-DD", theme: classic|modern|minimal|party|elegant|card|rose|night, showAge, label, mode?: until|since, repeat? (yearly) }.',
  'open-to-work': 'Looking for a job: { role, location?, workMode?: remote|onsite|hybrid, availableFrom? "YYYY-MM-DD", cvUrl?, contact?, note? }.',
  'book-call': 'A button to the owner\'s Calendly/Cal.com page: { title?, text?, url, label?, inline? }. Only a URL the user gave.',
  commission: 'Artist commission status: { title?, status: open|waitlist|closed, slots?, free?, note? }.',
}

/** Ids (and order) on everything in a block's data that needs them; ids already there stay */
export function withIds(name: AiBlockName, input: Record<string, any>) {
  const id = () => nanoid(8)
  const data: Record<string, any> = structuredClone(input)
  switch (name) {
    case 'links':
      data.items = data.items.map((item: any, order: number) => ({ ...item, id: item.id || id(), order, isActive: item.isActive ?? true }))
      break
    case 'social':
      data.links = data.links.map((link: any, i: number) => ({ ...link, id: link.id || id(), index: i }))
      break
    case 'menu':
      data.sections = data.sections.map((s: any) => ({ ...s, id: s.id || id(), items: s.items.map((item: any) => ({ ...item, id: item.id || id() })) }))
      break
    case 'testimonials':
    case 'products':
    case 'timeline':
      data.items = data.items.map((item: any) => ({ ...item, id: item.id || id() }))
      break
  }
  return data
}

/** Pads an id onto everything that needs one, and turns the model's blocks into the page's */
export function toBlocks(blocks: { name: AiBlockName; data: Record<string, any> }[]) {
  return blocks.map((block, index) => ({ id: `${block.name}-${nanoid(8)}`, name: block.name, index, hidden: false, data: withIds(block.name, block.data) }))
}
