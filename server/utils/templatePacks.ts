import type { H3Event } from 'h3'
import { getDB } from './db'
import { getAccountPlan } from './plan'
import { PLANS_WITH_ALL_PACKS } from '#shared/roomPacks'
import { TEMPLATE_PACK_IDS, TEMPLATE_PACKS_SINCE, templatePackOf, type TemplatePackId } from '#shared/templatePacks'

export interface TemplatePackAccess {
  /** Signed up before template packs: every template stays free */
  earlyAccount: boolean
  /** On Max: every pack */
  all: boolean
  packs: Set<TemplatePackId>
}

/** Which template packs an account can publish with (shared/templatePacks) */
export async function templatePackAccess(event: H3Event, userId: string): Promise<TemplatePackAccess> {
  const db = getDB(event)
  const profile = await db.prepare('SELECT created_at FROM profiles WHERE id = ?').bind(userId).first<{ created_at: string | null }>()
  // No date: an old account
  const earlyAccount = !profile?.created_at || profile.created_at < TEMPLATE_PACKS_SINCE
  const { plan } = await getAccountPlan(event, userId)
  const all = earlyAccount || PLANS_WITH_ALL_PACKS.has(plan)
  if (all) return { earlyAccount, all, packs: new Set(TEMPLATE_PACK_IDS) }
  const rows = await db.prepare('SELECT pack_id FROM template_packs WHERE user_id = ?').bind(userId)
    .all<{ pack_id: TemplatePackId }>()
    .catch(() => ({ results: [] as { pack_id: TemplatePackId }[] }))
  return { earlyAccount, all, packs: new Set((rows.results ?? []).map(r => r.pack_id)) }
}

type PackSite = { isPublished: boolean; sourceTemplate?: string | null; themeConfig?: unknown; draft?: { themeConfig?: unknown } | null }

/** The template a site was made from: the one applied last in the editor, else the one it was created with */
export function siteTemplate(site: PackSite) {
  const theme = (site.draft?.themeConfig ?? site.themeConfig) as { fromTemplate?: string } | undefined
  return theme?.fromTemplate || site.sourceTemplate || null
}

/**
 * Before a site goes live: made from an occasion template (a wedding, love…),
 * it needs that pack. Sites already live stay live. 402 TEMPLATE_PACK_REQUIRED
 * names the pack; the app opens its purchase sheet
 */
export async function requireTemplatePackAllowed(event: H3Event, userId: string, site: PackSite) {
  if (site.isPublished) return
  const pack = templatePackOf(siteTemplate(site))
  if (!pack) return
  const access = await templatePackAccess(event, userId)
  if (access.packs.has(pack)) return
  throw createError({
    statusCode: 402,
    statusMessage: 'This template needs its pack',
    data: { code: 'TEMPLATE_PACK_REQUIRED', pack },
  })
}

/** Adds a pack to the account, once (a second purchase of it changes nothing) */
export async function grantTemplatePack(event: H3Event, userId: string, pack: TemplatePackId, source: 'creem' | 'bank' | 'gift', ref: string | null, amountUsd: number | null) {
  await getDB(event).prepare(`INSERT INTO template_packs (user_id, pack_id, source, order_ref, amount_usd) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, pack_id) DO NOTHING`)
    .bind(userId, pack, source, ref, amountUsd)
    .run()
}
