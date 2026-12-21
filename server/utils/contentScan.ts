import type { H3Event } from 'h3'
import { noteDomains } from './linkCheck'
import { getDB } from './db'
import { sendEmail } from './email'
import { renderTemplate } from './emailTemplates'
import { countryLanguage, greetingName } from './userLanguage'
import { APP_LANGUAGES, type AppLanguage } from '#shared/language'

// Content scan against Section 4 of the Terms (links to adult or illegal
// services). Two parts, both run from middleware/zz-jobs:
//
// 1. The weekly scan: once a week every live site (its title, bio and visible
//    blocks) and every published blog post is checked against the rules. A
//    match opens a flag (content_flags), a report the superadmin sees in
//    Superadmin → Reports, and one email to the owner listing everything to
//    fix within DEADLINE_DAYS. The scan walks the sites in batches across
//    hourly runs, so a big week doesn't run in one request.
// 2. The deadline check, every hourly run: each open flag is checked again on
//    what is live now. Fixed: the flag and report close. Still there after the
//    deadline: hidden (a post goes back to draft, a site is taken down as
//    from Superadmin → Reports) and the owner is told to contact support.
//    Only an admin can put it back (restore in Superadmin → Reports).
//
// Rules: DEFAULT_RULES plus whatever the superadmin adds in app_settings
// "moderation:rules" ({ "domains": [...], "keywords": [...] }).

const SCAN_EVERY_DAYS = 7
const DEADLINE_DAYS = 2
const SITES_PER_RUN = 200
const DEADLINES_PER_RUN = 50
const STATE_KEY = 'moderation:scan'
const RULES_KEY = 'moderation:rules'

export interface ScanRules { domains: string[]; keywords: string[] }

/** Sites that sell sexual services under "karaoke" and "massage" guides (Dec 2026) */
export const DEFAULT_RULES: ScanRules = {
  domains: ['vietroyaltour.kr', 'vietbamso.com', 'hanoiboom.com', 'nhatranjust.kr'],
  keywords: ['불건마', '꽁가이', '누루마사지', '누루 마사지', 'nuru massage'],
}

const clean = (list: unknown) => (Array.isArray(list) ? list : [])
  .map(item => String(item).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, ''))
  .filter(Boolean)

export async function getScanRules(event: H3Event): Promise<ScanRules> {
  const row = await getDB(event).prepare('SELECT value FROM app_settings WHERE key = ?').bind(RULES_KEY).first<{ value: string }>()
  let extra: Partial<ScanRules> = {}
  try { extra = row ? JSON.parse(row.value) : {} } catch { /* broken setting: defaults only */ }
  const keywords = (list: unknown) => (Array.isArray(list) ? list : []).map(k => String(k).trim().toLowerCase()).filter(Boolean)
  return {
    domains: [...new Set([...DEFAULT_RULES.domains, ...clean(extra.domains)])],
    keywords: [...new Set([...DEFAULT_RULES.keywords.map(k => k.toLowerCase()), ...keywords(extra.keywords)])],
  }
}

export async function saveScanRules(event: H3Event, rules: Partial<ScanRules>) {
  const value = JSON.stringify({ domains: clean(rules.domains), keywords: (rules.keywords ?? []).map(k => String(k).trim()).filter(Boolean) })
  await getDB(event).prepare(`INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).bind(RULES_KEY, value).run()
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** What in `text` breaks the rules: "domain:x" (x or any subdomain of it), "keyword:y" */
export function findMatches(text: string, rules: ScanRules): string[] {
  let lower = text.toLowerCase()
  // Links are often percent-encoded (Korean paths); hosts aren't, but decode what we can
  try { lower += `\n${decodeURIComponent(lower)}` } catch { /* not valid percent-encoding */ }
  const found: string[] = []
  for (const domain of rules.domains) {
    if (new RegExp(`(^|[^a-z0-9-])([a-z0-9-]+\\.)*${escapeRegex(domain)}(?![a-z0-9-]|\\.[a-z0-9])`).test(lower)) found.push(`domain:${domain}`)
  }
  for (const keyword of rules.keywords) if (lower.includes(keyword)) found.push(`keyword:${keyword}`)
  return found
}

interface SiteRow { id: string; user_id: string; username: string; title: string | null; bio: string | null; blocks: string | null }
interface PostScanRow { id: string; slug: string; title: string; excerpt: string | null; content: string }

/** The visible part of a live site: title, bio and blocks that aren't hidden */
function siteText(site: Pick<SiteRow, 'title' | 'bio' | 'blocks'>) {
  let blocks: unknown = []
  try { blocks = JSON.parse(site.blocks || '[]') } catch { /* unreadable: scan as text */ blocks = site.blocks }
  const visible = Array.isArray(blocks) ? blocks.filter(b => !(b && typeof b === 'object' && (b as { hidden?: boolean }).hidden)) : blocks
  return [site.title, site.bio, JSON.stringify(visible)].filter(Boolean).join('\n')
}

const postText = (post: Pick<PostScanRow, 'title' | 'excerpt' | 'content'>) => [post.title, post.excerpt, post.content].filter(Boolean).join('\n')

/** Matches an admin dismissed for this item before are not raised again */
async function dismissedMatches(event: H3Event, siteId: string, postId: string | null) {
  const { results } = await getDB(event).prepare(`SELECT matches FROM content_flags
    WHERE bio_page_id = ? AND post_id IS ? AND status = 'dismissed'`).bind(siteId, postId).all<{ matches: string }>()
  return new Set((results ?? []).flatMap(r => { try { return JSON.parse(r.matches) as string[] } catch { return [] } }))
}

interface ScanState { startedAt: string; cursor: string; done: boolean }

async function readState(event: H3Event): Promise<ScanState | null> {
  const row = await getDB(event).prepare('SELECT value FROM app_settings WHERE key = ?').bind(STATE_KEY).first<{ value: string }>()
  try { return row ? JSON.parse(row.value) : null } catch { return null }
}

async function writeState(event: H3Event, state: ScanState) {
  await getDB(event).prepare(`INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).bind(STATE_KEY, JSON.stringify(state)).run()
}

/** Starts a scan now, whatever the week (Superadmin) */
export async function startScanNow(event: H3Event) {
  await writeState(event, { startedAt: new Date().toISOString(), cursor: '', done: false })
}

/** The hourly job: the next batch of the weekly scan, then the deadlines */
export async function runContentScan(event: H3Event) {
  const rules = await getScanRules(event)
  let state = await readState(event)
  const weekAgo = Date.now() - SCAN_EVERY_DAYS * 86_400_000
  if (!state || (state.done && Date.parse(state.startedAt) <= weekAgo)) {
    state = { startedAt: new Date().toISOString(), cursor: '', done: false }
    await writeState(event, state)
  }
  let scanned = { sites: 0, flagged: 0 }
  if (!state.done) {
    scanned = await scanBatch(event, rules, state.cursor)
    await writeState(event, { ...state, cursor: scanned.cursor, done: scanned.sites < SITES_PER_RUN })
  }
  const deadlines = await checkDeadlines(event, rules)
  if (scanned.sites || scanned.flagged || deadlines.resolved || deadlines.hidden) console.log('[content-scan]', JSON.stringify({ ...scanned, ...deadlines }))
  return { ...scanned, ...deadlines }
}

interface NewFlag { siteId: string; postId: string | null; label: string; url: string; matches: string[] }

async function scanBatch(event: H3Event, rules: ScanRules, cursor: string) {
  const db = getDB(event)
  const { results: sites = [] } = await db.prepare(`SELECT id, user_id, username, title, bio, blocks FROM bio_pages
    WHERE is_published = 1 AND removed_at IS NULL AND id > ? ORDER BY id LIMIT ?`).bind(cursor, SITES_PER_RUN).all<SiteRow>()

  const byOwner = new Map<string, { site: SiteRow; flags: NewFlag[] }[]>()
  let flagged = 0
  for (const site of sites) {
    const flags: NewFlag[] = []
    const consider = async (postId: string | null, text: string, label: string, url: string) => {
      const dismissed = await dismissedMatches(event, site.id, postId)
      const matches = findMatches(text, rules).filter(m => !dismissed.has(m))
      if (!matches.length) return
      const open = await db.prepare(`SELECT 1 FROM content_flags WHERE bio_page_id = ? AND post_id IS ? AND status = 'open'`).bind(site.id, postId).first()
      if (!open) flags.push({ siteId: site.id, postId, label, url, matches })
    }
    await consider(null, siteText(site), `perlink.to/${site.username}`, `https://perlink.to/${site.username}`)
    // What it links to, checked once per domain (server/utils/linkCheck)
    await noteDomains(event, siteText(site), site.username)
    const { results: posts = [] } = await db.prepare(`SELECT id, slug, title, excerpt, content FROM posts
      WHERE bio_page_id = ? AND status = 'published'`).bind(site.id).all<PostScanRow>()
    for (const post of posts) {
      await consider(post.id, postText(post), `“${post.title}” (perlink.to/${site.username}/blog/${post.slug})`, `https://perlink.to/${site.username}/blog/${post.slug}`)
      await noteDomains(event, postText(post), site.username)
    }
    if (!flags.length) continue
    flagged += flags.length
    const list = byOwner.get(site.user_id) ?? []
    list.push({ site, flags })
    byOwner.set(site.user_id, list)
  }

  for (const [userId, sitesWithFlags] of byOwner) await openFlags(event, userId, sitesWithFlags)
  return { sites: sites.length, flagged, cursor: sites.at(-1)?.id ?? cursor }
}

const deadlineIso = () => new Date(Date.now() + DEADLINE_DAYS * 86_400_000).toISOString().replace('T', ' ').slice(0, 19)

/** Opens the flags and reports, and sends the owner one email listing all of them */
async function openFlags(event: H3Event, userId: string, sitesWithFlags: { site: SiteRow; flags: NewFlag[] }[]) {
  const db = getDB(event)
  const deadline = deadlineIso()
  const statements = []
  for (const { site, flags } of sitesWithFlags) {
    for (const flag of flags) {
      const reportId = crypto.randomUUID()
      statements.push(
        db.prepare(`INSERT INTO reports (id, bio_page_id, username, reason, details, status) VALUES (?, ?, ?, 'illegal', ?, 'open')`)
          .bind(reportId, site.id, site.username, `Auto scan: ${flag.label}: ${flag.matches.join(', ')}. Owner emailed, hidden at ${deadline} UTC unless fixed.`),
        db.prepare(`INSERT INTO content_flags (id, bio_page_id, post_id, user_id, matches, report_id, notified_at, deadline_at)
          VALUES (?, ?, ?, ?, ?, ?, datetime('now'), ?)`)
          .bind(crypto.randomUUID(), site.id, flag.postId, userId, JSON.stringify(flag.matches), reportId, deadline),
      )
    }
  }
  await db.batch(statements)

  const owner = await ownerOf(event, userId)
  if (!owner) return
  const items = sitesWithFlags.flatMap(({ flags }) => flags.map(f => `- ${f.label}: ${describe(f.matches, owner.lang)}`)).join('\n')
  await sendToOwner(event, owner, 'policy_notice', {
    site: sitesWithFlags[0]!.site.title?.trim() || sitesWithFlags[0]!.site.username,
    items,
    deadline: formatDeadline(deadline, owner.lang),
    days: String(DEADLINE_DAYS),
  }, 'https://perlink.to/dashboard')
}

interface FlagRow { id: string; bio_page_id: string; post_id: string | null; user_id: string; report_id: string | null; deadline_at: string; due: number }

async function checkDeadlines(event: H3Event, rules: ScanRules) {
  const db = getDB(event)
  // Oldest deadlines first; the ones past due are always in the batch
  const { results: flags = [] } = await db.prepare(`SELECT id, bio_page_id, post_id, user_id, report_id, deadline_at,
      (deadline_at <= datetime('now')) AS due
    FROM content_flags WHERE status = 'open' ORDER BY deadline_at LIMIT ?`).bind(DEADLINES_PER_RUN).all<FlagRow>()

  let resolved = 0
  let hidden = 0
  const hiddenByOwner = new Map<string, string[]>()
  for (const flag of flags) {
    const live = await liveItem(event, flag)
    const dismissed = live ? await dismissedMatches(event, flag.bio_page_id, flag.post_id) : new Set<string>()
    const still = live ? findMatches(live.text, rules).filter(m => !dismissed.has(m)) : []
    if (!still.length) {
      // Fixed, unpublished or deleted by the owner
      await db.batch([
        db.prepare(`UPDATE content_flags SET status = 'resolved', resolved_at = datetime('now') WHERE id = ?`).bind(flag.id),
        ...(flag.report_id ? [db.prepare(`UPDATE reports SET status = 'dismissed', resolved_at = datetime('now') WHERE id = ? AND status = 'open'`).bind(flag.report_id)] : []),
      ])
      resolved++
      continue
    }
    if (!flag.due || !live) continue
    await db.batch([
      flag.post_id
        ? db.prepare(`UPDATE posts SET status = 'draft', removed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).bind(flag.post_id)
        : db.prepare(`UPDATE bio_pages SET is_published = 0, removed_at = datetime('now'), removed_reason = 'illegal', updated_at = CURRENT_TIMESTAMP WHERE id = ?`).bind(flag.bio_page_id),
      db.prepare(`UPDATE content_flags SET status = 'hidden', hidden_at = datetime('now'), matches = ? WHERE id = ?`).bind(JSON.stringify(still), flag.id),
      ...(flag.report_id ? [db.prepare(`UPDATE reports SET status = 'removed', resolved_at = datetime('now') WHERE id = ?`).bind(flag.report_id)] : []),
    ])
    hidden++
    const list = hiddenByOwner.get(flag.user_id) ?? []
    list.push(live.label)
    hiddenByOwner.set(flag.user_id, list)
  }

  for (const [userId, labels] of hiddenByOwner) {
    const owner = await ownerOf(event, userId)
    if (!owner) continue
    await sendToOwner(event, owner, 'policy_hidden', { items: labels.map(l => `- ${l}`).join('\n'), site: labels[0]! }, 'https://perlink.to/dashboard?support=1')
  }
  return { resolved, hidden }
}

/** What is live now for a flag, or null when it no longer is */
async function liveItem(event: H3Event, flag: Pick<FlagRow, 'bio_page_id' | 'post_id'>) {
  const db = getDB(event)
  const site = await db.prepare(`SELECT id, user_id, username, title, bio, blocks FROM bio_pages WHERE id = ? AND is_published = 1 AND removed_at IS NULL`)
    .bind(flag.bio_page_id).first<SiteRow>()
  if (!site) return null
  if (!flag.post_id) return { text: siteText(site), label: `perlink.to/${site.username}` }
  const post = await db.prepare(`SELECT id, slug, title, excerpt, content FROM posts WHERE id = ? AND status = 'published'`).bind(flag.post_id).first<PostScanRow>()
  if (!post) return null
  return { text: postText(post), label: `“${post.title}” (perlink.to/${site.username}/blog/${post.slug})` }
}

interface Owner { email: string; name: string | null; lang: AppLanguage }

async function ownerOf(event: H3Event, userId: string): Promise<Owner | null> {
  const p = await getDB(event).prepare('SELECT email, name, language, country FROM profiles WHERE id = ?').bind(userId)
    .first<{ email: string | null; name: string | null; language: string | null; country: string | null }>()
  if (!p?.email) return null
  const lang = (APP_LANGUAGES as readonly string[]).includes(p.language ?? '') ? p.language as AppLanguage : countryLanguage(p.country) ?? 'en'
  return { email: p.email, name: p.name, lang }
}

async function sendToOwner(event: H3Event, owner: Owner, template: 'policy_notice' | 'policy_hidden', vars: Record<string, string>, buttonUrl: string) {
  const { subject, html, text } = await renderTemplate(event, template, owner.lang, {
    vars: { name: greetingName(owner.name, owner.lang), ...vars },
    buttonUrl,
  })
  return sendEmail(event, {
    from: 'Perlink Support <support@perlink.to>',
    replyTo: 'support@perlink.to',
    to: owner.email,
    subject,
    html,
    text,
    kind: `moderation:${template}`,
  })
}

const LINK_TO: Record<AppLanguage, string> = { en: 'links to', vi: 'có link tới', zh: '链接到', ja: 'リンク先', ko: '링크' }
const PHRASES: Record<AppLanguage, string> = {
  en: 'wording that promotes adult services',
  vi: 'nội dung quảng bá dịch vụ người lớn',
  zh: '推广成人服务的内容',
  ja: '成人向けサービスを宣伝する表現',
  ko: '성인 서비스를 홍보하는 문구',
}

/** Domains are named so they can be found; phrases aren't spelled out */
function describe(matches: string[], lang: AppLanguage) {
  const domains = matches.filter(m => m.startsWith('domain:')).map(m => m.slice(7))
  const parts = []
  if (domains.length) parts.push(`${LINK_TO[lang]} ${domains.join(', ')}`)
  if (matches.some(m => m.startsWith('keyword:'))) parts.push(PHRASES[lang])
  return parts.join('; ')
}

const LOCALE: Record<AppLanguage, string> = { en: 'en-US', vi: 'vi-VN', zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR' }

function formatDeadline(sqlUtc: string, lang: AppLanguage) {
  const date = new Date(`${sqlUtc.replace(' ', 'T')}Z`)
  return `${date.toLocaleString(LOCALE[lang], { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'medium', timeStyle: 'short' })} (GMT+7)`
}
