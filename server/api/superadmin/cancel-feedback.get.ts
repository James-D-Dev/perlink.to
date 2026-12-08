import { getDB } from '../../utils/db'
import { requireSuperadmin } from '../../utils/superadmin'

interface Row {
  id: number | string
  user_id: string
  email: string | null
  name: string | null
  plan: string | null
  period: string | null
  was_trial: number
  reasons: string
  message: string | null
  offer: string | null
  outcome: string
  created_at: string
}

// Superadmin → Payments: why people cancel, what the cancel sheet offered and
// whether they stayed. Read from cancel_feedback; before migration 0044 is
// applied, from the older feedback rows (type 'cancel'), which have no offer.
export default defineEventHandler(async (event) => {
  requireSuperadmin(event)
  const db = getDB(event)
  let rows: Row[]
  let source: 'cancel_feedback' | 'feedback' = 'cancel_feedback'
  try {
    rows = (await db.prepare(`SELECT c.id, c.user_id, p.email, p.name, c.plan, c.period, c.was_trial, c.reasons, c.message, c.offer, c.outcome, c.created_at
        FROM cancel_feedback c LEFT JOIN profiles p ON p.id = c.user_id
        WHERE c.outcome != 'skipped'
        ORDER BY c.created_at DESC LIMIT 100`).all<Row>()).results ?? []
  } catch {
    source = 'feedback'
    // Subject: "<sub id> · <plan> <period>[ · trial] · <reasons>"
    const old = (await db.prepare(`SELECT f.id, f.user_id, p.email, p.name, f.subject, f.message, f.created_at
        FROM feedback f LEFT JOIN profiles p ON p.id = f.user_id
        WHERE f.type = 'cancel' ORDER BY f.created_at DESC LIMIT 100`)
      .all<{ id: number; user_id: string; email: string | null; name: string | null; subject: string; message: string; created_at: string }>()).results ?? []
    rows = old.map((f) => {
      const parts = f.subject.split(' · ')
      const [plan = null, period = null] = (parts[1] ?? '').split(' ')
      const reasons = parts.at(-1) ?? ''
      return {
        id: f.id, user_id: f.user_id, email: f.email, name: f.name, plan, period,
        was_trial: parts.includes('trial') ? 1 : 0,
        reasons: reasons === '-' ? '' : reasons.replace(/, /g, ','),
        message: f.message === '-' ? null : f.message,
        offer: null, outcome: 'cancelled', created_at: f.created_at,
      }
    })
  }

  // How often each reason comes up, most common first
  const counts: Record<string, number> = {}
  for (const r of rows) for (const reason of r.reasons.split(',').filter(Boolean)) counts[reason] = (counts[reason] ?? 0) + 1

  return {
    source,
    reasons: Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([reason, n]) => ({ reason, n })),
    /** Stayed (kept or switched) after saying why, out of all who answered */
    saved: rows.filter(r => r.outcome === 'kept' || r.outcome === 'switched').length,
    items: rows.map(r => ({
      id: String(r.id),
      userId: r.user_id,
      email: r.email,
      name: r.name,
      plan: r.plan,
      period: r.period,
      trial: !!r.was_trial,
      reasons: r.reasons.split(',').filter(Boolean),
      message: r.message,
      offer: r.offer,
      outcome: r.outcome,
      createdAt: r.created_at,
    })),
  }
})
