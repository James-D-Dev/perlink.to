import { nanoid } from 'nanoid'
import type { BioBlock, LinkCardLayout, MenuSection, ThemeConfig, ThemeHeaderLayout, ThemePage, ThemeSocial } from '~/types/bio'
import type { RoomConfig, RoomObject, RoomStyle } from '~/types/room'
import { DEFAULT_ROOM_ENVIRONMENT, DEFAULT_ROOM_STYLE } from '~/types/room'

// Building blocks for the page templates (data/pageTemplates and
// data/pageTemplatesMore): a theme from a few choices, sample photos,
// blocks, menus and a 3D room.

export interface Look {
  bg: string
  /** Text on the page and on cards */
  text: string
  accent: string
  /** Text on accent-coloured buttons */
  onAccent: string
  surface: string
  /** Hairline around cards; omit for borderless cards */
  border?: string
  radius: number
  shadow?: ThemeConfig['card']['shadow']
  nameFont: string
  nameWeight: string
  nameSize: string
  tracking?: string
  headingFont?: string
  bodyFont?: string
  header: ThemeHeaderLayout
  banner?: string
  avatar?: ThemeConfig['avatar']['shape']
  link: LinkCardLayout
  social: ThemeSocial['style']
  gap?: ThemePage['blockGap']
  titleAlign?: ThemePage['titleAlign']
}

// Every value here maps to a control in the theme editor, so users can
// rebuild or tweak any template by hand
export function look(l: Look): ThemeConfig {
  const body = l.bodyFont ?? 'Inter, sans-serif'
  return {
    colors: { primary: l.accent, secondary: l.border ?? l.surface, third: l.bg },
    background: { type: 'solid', color: l.bg },
    card: {
      style: l.border ? 'outline' : 'filled',
      backgroundColor: l.surface,
      outlineColor: l.border,
      textColor: l.text,
      cornerRadius: l.radius,
      transparency: 1,
      shadow: l.shadow ?? 'none',
      animationAppear: 'fadeIn',
      animationHover: 'none',
    },
    button: { style: 'filled', cornerRadius: l.radius, shadow: 'none', textColor: l.onAccent },
    header: {
      alignment: 'center',
      spacing: 'spacious',
      layout: l.header,
      bannerUrl: l.banner,
      fontFamily: l.nameFont,
      fontSize: l.nameSize,
      fontWeight: l.nameWeight,
      letterSpacing: l.tracking,
      textColor: l.text,
    },
    avatar: { shape: l.avatar ?? 'circle', size: 'lg', border: false, animationAppear: 'fadeIn', animationHover: 'none' },
    link: { layout: l.link },
    typography: {
      nameFont: l.nameFont,
      headingFont: l.headingFont ?? l.nameFont,
      paragraphFont: body,
      nameSize: 'lg',
      paragraphSize: 'sm',
      bioFontFamily: body,
      bioFontSize: '1rem',
      bioTextColor: l.text,
      textColor: l.text,
    },
    social: { style: l.social },
    page: { blockGap: l.gap ?? 'normal', titleAlign: l.titleAlign ?? 'center' },
  }
}

// The Vietnamese of the template being built. Each template carries its own
// wording, so two templates can say the same English differently (and a
// shared table never overrides a template's choice)
let buildingCopy: Record<string, string> | null = null

/** Called by each template file's s(en, vi) */
export function noteCopy(en: string, vi: string) {
  if (buildingCopy) buildingCopy[en] = vi
}

// The few templates written for more than English and Vietnamese (Lunar New
// Year for Chinese and Korean users) keep their other languages the same way
let buildingCopyIn: Record<string, Record<string, string>> | null = null

/** Called by a template file's helper for a string it also has in `lang` */
export function noteCopyIn(lang: string, en: string, text: string) {
  if (buildingCopyIn) (buildingCopyIn[lang] ??= {})[en] = text
}

/** Runs a template's build and hands back its content with its own Vietnamese (and any other language it has) */
export function withOwnCopy<T extends object>(build: () => T): T & { copy: Record<string, string>; copyIn?: Record<string, Record<string, string>> } {
  const outer = buildingCopy
  const outerIn = buildingCopyIn
  buildingCopy = {}
  buildingCopyIn = {}
  try {
    const content = build()
    return { ...content, copy: buildingCopy, ...(Object.keys(buildingCopyIn).length ? { copyIn: buildingCopyIn } : {}) }
  } finally {
    buildingCopy = outer
    buildingCopyIn = outerIn
  }
}

// Sample photos from Pexels (free to use, no attribution required)
// WebP, sized for phones (covers 1000 px, avatars 400 px); the original JPEGs
// stay for sites made before
export const photo = (name: string) => `/images/templates/photos/${name}.webp`

export function album(...names: string[]) {
  return names.map((name, index) => ({ id: nanoid(6), url: photo(name), index }))
}

export function room(style: Partial<RoomStyle>, objects: Omit<RoomObject, 'id' | 'scale'>[]): RoomConfig {
  return {
    version: 1,
    style: { ...DEFAULT_ROOM_STYLE, ...style },
    environment: { ...DEFAULT_ROOM_ENVIRONMENT },
    objects: objects.map(o => ({ scale: 1, ...o, id: nanoid(8) })),
  }
}

export function withIndex(blocks: Omit<BioBlock, 'index' | 'hidden'>[]): BioBlock[] {
  return blocks.map((b, index) => ({ ...b, id: nanoid(8), index, hidden: false }) as BioBlock)
}

export function menu(sections: { name: string; priceSuffix?: string; items: [string, string, string?, string?][] }[]): MenuSection[] {
  return sections.map(s => ({
    id: nanoid(6),
    name: s.name,
    ...(s.priceSuffix ? { priceSuffix: s.priceSuffix } : {}),
    items: s.items.map(([name, price, description, tag]) => ({ id: nanoid(6), name, price, description, tag })),
  }))
}

// Sample links for store, delivery and map buttons, so templates show them
const CHANNEL_URLS: Record<string, string> = {
  shopee: 'https://shopee.vn',
  lazada: 'https://www.lazada.vn',
  tiktokshop: 'https://shop.tiktok.com',
  grabfood: 'https://food.grab.com/vn',
  shopeefood: 'https://shopeefood.vn',
  googlemaps: 'https://maps.google.com',
}

export function social(...providers: string[]) {
  return providers.map((provider, index) => ({ id: nanoid(6), provider, url: CHANNEL_URLS[provider] ?? '', index }))
}

export function links(...items: [string, string][]) {
  return items.map(([title, url], order) => ({ id: nanoid(6), title, url, icon: 'link', order, isActive: true }))
}

// In English for everyone; Vietnamese users get a Vietnamese address and number (templateCopyVi)
export const SAMPLE_ADDRESS = '12 Riverside Street, Downtown'
export const SAMPLE_PHONE = '+1 555 123 4567'

export const COFFEE_TABLE_TOP = 0.43
export const DESK_TOP = 0.76

/**
 * The same blocks with ids numbered in order ("restaurant-0", "restaurant-1"…)
 * instead of random ones: a template shown (thumbnails, previews) renders the
 * same on the server and in the browser. Sites made from a template keep
 * random ids.
 */
export function stableBlockIds(blocks: BioBlock[], prefix: string): BioBlock[] {
  let n = 0
  const walk = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(walk)
    if (!value || typeof value !== 'object') return value
    const out: Record<string, unknown> = {}
    for (const [key, v] of Object.entries(value)) out[key] = key === 'id' && typeof v === 'string' ? `${prefix}-${n++}` : walk(v)
    return out
  }
  return walk(blocks) as BioBlock[]
}
