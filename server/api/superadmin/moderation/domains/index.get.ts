import { getDB } from '../../../../utils/db'
import { requireSuperadmin } from '../../../../utils/superadmin'

// Sites that Perlink pages link to (utils/linkCheck): suspect ones first
export default defineEventHandler(async (event) => {
  requireSuperadmin(event)
  const db = getDB(event)
  const status = String(getQuery(event).status ?? 'suspect')
  const where = status === 'all' ? '' : 'WHERE status = ?'
  const statement = db.prepare(`SELECT domain, status, sample_url, sample_site, categories, signals, score, verdict, checked_at, decided_at, created_at
    FROM link_domains ${where} ORDER BY COALESCE(checked_at, created_at) DESC LIMIT 300`)
  const { results = [] } = await (status === 'all' ? statement : statement.bind(status)).all<Record<string, any>>()
  const { results: counts = [] } = await db.prepare('SELECT status, COUNT(*) AS n FROM link_domains GROUP BY status').all<{ status: string; n: number }>()
  const parse = (v: string | null) => { try { return v ? JSON.parse(v) : null } catch { return null } }
  return {
    counts: Object.fromEntries(counts.map(c => [c.status, c.n])),
    domains: results.map(d => ({ ...d, categories: parse(d.categories) ?? [], signals: parse(d.signals) ?? [], verdict: parse(d.verdict) })),
  }
})
