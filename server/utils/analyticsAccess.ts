import type { H3Event } from 'h3'
import { getDB } from './db'
import { getAccountPlan } from './plan'
import { isSuperadmin } from './superadmin'
import { PLAN_LIMITS } from '#shared/plans'

/** Ranges past 90 days, open only to plans that keep a year of analytics */
const LONG_PERIODS = new Set(['365d', 'all'])

/**
 * Before showing a site's or a short link's analytics: only its owner (or the
 * superadmin) may see them, and the year-long ranges need a plan that keeps
 * a year of analytics. The id is a bio_pages id or a links id.
 */
export async function requireAnalyticsAccess(event: H3Event, id: string, period: string) {
  if (isSuperadmin(event)) return
  const user = event.context.user as { id?: string } | undefined
  if (!user?.id) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const owner = await getDB(event)
    .prepare('SELECT user_id FROM bio_pages WHERE id = ?1 UNION ALL SELECT user_id FROM links WHERE id = ?1 LIMIT 1')
    .bind(id)
    .first<{ user_id: string }>()
  if (!owner) throw createError({ statusCode: 404, statusMessage: 'Not found' })
  if (owner.user_id !== user.id) throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  if (LONG_PERIODS.has(period)) {
    const { plan } = await getAccountPlan(event, user.id)
    if (PLAN_LIMITS[plan].analyticsDays < 365) {
      throw createError({ statusCode: 402, statusMessage: 'Upgrade required', data: { code: 'PLAN_REQUIRED', feature: 'analytics', plan: 'plus' } })
    }
  }
}
