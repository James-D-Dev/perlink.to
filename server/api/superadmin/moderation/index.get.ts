import { getDB } from '../../../utils/db'
import { requireSuperadmin } from '../../../utils/superadmin'
import { DEFAULT_RULES, getScanRules } from '../../../utils/contentScan'

// The content scan: its rules, where the weekly run is, and recent flags
export default defineEventHandler(async (event) => {
  requireSuperadmin(event)
  const db = getDB(event)
  const state = await db.prepare(`SELECT value FROM app_settings WHERE key = 'moderation:scan'`).first<{ value: string }>()
  const { results } = await db.prepare(`SELECT f.id, f.status, f.matches, f.post_id, f.deadline_at, f.hidden_at, f.resolved_at, f.created_at,
      b.username, p.title AS post_title, p.slug AS post_slug, u.email AS owner_email
    FROM content_flags f
    JOIN bio_pages b ON b.id = f.bio_page_id
    LEFT JOIN posts p ON p.id = f.post_id
    LEFT JOIN profiles u ON u.id = f.user_id
    ORDER BY f.created_at DESC LIMIT 200`).all<Record<string, any>>()
  return {
    rules: await getScanRules(event),
    defaults: DEFAULT_RULES,
    scan: state ? JSON.parse(state.value) : null,
    flags: (results ?? []).map(f => ({ ...f, matches: JSON.parse(f.matches) })),
  }
})
