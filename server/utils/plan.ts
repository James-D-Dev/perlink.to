import type { H3Event } from 'h3'
import { getDB } from './db'
import { PERIOD_MONTHS, PLAN_LIMITS, PRO_THEME_IDS, effectivePlan, minPlanFor, showsRoom, type BillingPeriod, type PaidPlanId, type PlanFeature, type PlanId } from '#shared/plans'

export interface AccountPlan {
  plan: PlanId
  /** The plan stored on the account, even when it has ended */
  storedPlan: string
  expiresAt: string | null
  trialUsed: boolean
}

/** A user's plan as it counts right now */
export async function getAccountPlan(event: H3Event, userId: string): Promise<AccountPlan> {
  const row = await getDB(event)
    .prepare('SELECT plan, plan_expires_at, trial_used FROM profiles WHERE id = ?')
    .bind(userId)
    .first<{ plan: string | null; plan_expires_at: string | null; trial_used: number | null }>()
  let plan = effectivePlan(row?.plan, row?.plan_expires_at)
  let storedPlan = row?.plan || 'free'
  let expiresAt = row?.plan_expires_at ?? null
  if (row && plan === 'free') {
    // A higher plan (e.g. paid by bank) ran out while a Creem subscription is
    // still paid up (old Lemon rows are left out: nothing updates them now): the account moves onto the subscription's plan
    const sub = await getDB(event)
      .prepare(`SELECT plan, renews_at, ends_at FROM subscriptions WHERE user_id = ? AND id LIKE 'sub_%' AND status IN ('on_trial', 'active', 'past_due', 'cancelled')
        AND COALESCE(renews_at, ends_at) > ? ORDER BY COALESCE(renews_at, ends_at) DESC LIMIT 1`)
      .bind(userId, new Date().toISOString())
      .first<{ plan: string; renews_at: string | null; ends_at: string | null }>()
      .catch(() => null)
    if (sub) {
      const until = sub.renews_at ? new Date(Date.parse(sub.renews_at) + 3 * 86400000).toISOString() : sub.ends_at!
      plan = effectivePlan(sub.plan, until)
      storedPlan = sub.plan
      expiresAt = until
      await getDB(event).prepare('UPDATE profiles SET plan = ?, plan_expires_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .bind(sub.plan, until, userId).run().catch(() => {})
    }
  }
  return { plan, storedPlan, expiresAt, trialUsed: !!row?.trial_used }
}

/**
 * Stops a request the plan doesn't cover, with a 402 the app turns into an
 * upgrade prompt ({ code: 'PLAN_REQUIRED', feature, plan: cheapest plan that has it })
 */
export function planRequired(feature: PlanFeature, count = 0): never {
  throw createError({
    statusCode: 402,
    statusMessage: 'Upgrade required',
    data: { code: 'PLAN_REQUIRED', feature, plan: minPlanFor(feature, count) },
  })
}

export async function requirePlanFeature(event: H3Event, userId: string, feature: Exclude<PlanFeature, 'sites' | 'models'>) {
  const { plan } = await getAccountPlan(event, userId)
  if (!PLAN_LIMITS[plan][feature]) planRequired(feature)
  return plan
}

/**
 * Plans count live sites: anyone can make and edit drafts, and only going
 * live needs room on the plan. This cap only stops runaway accounts.
 */
export const MAX_SITES_PER_ACCOUNT = 100

/** Before creating a site (a draft) */
export async function requireRoomForDraft(event: H3Event, userId: string) {
  const count = await getDB(event).prepare('SELECT COUNT(*) AS n FROM bio_pages WHERE user_id = ?').bind(userId).first<{ n: number }>()
  if ((count?.n ?? 0) >= MAX_SITES_PER_ACCOUNT) {
    throw createError({ statusCode: 429, statusMessage: 'You have reached the maximum number of sites. Delete a few to make more.' })
  }
}

/** Before a site goes live: does the plan have room for one more live site? Re-publishing a live site is always fine */
export async function requireRoomToPublish(event: H3Event, userId: string, site: { id: string; isPublished: boolean }) {
  if (site.isPublished) return
  const { plan } = await getAccountPlan(event, userId)
  const count = await getDB(event)
    .prepare('SELECT COUNT(*) AS n FROM bio_pages WHERE user_id = ? AND is_published = 1 AND id != ?')
    .bind(userId, site.id)
    .first<{ n: number }>()
  const n = count?.n ?? 0
  if (n >= PLAN_LIMITS[plan].sites) planRequired('sites', n + 1)
}

/**
 * Puts a paid plan on the account. Buying the plan you already have adds the
 * time to what's left; any other plan starts from today.
 */
export async function grantPlan(event: H3Event, userId: string, plan: PaidPlanId, duration: { period: BillingPeriod } | { months: number } | { days: number }) {
  const current = await getAccountPlan(event, userId)
  const now = Date.now()
  const start = current.plan === plan && current.expiresAt && Date.parse(current.expiresAt) > now ? new Date(current.expiresAt) : new Date(now)
  const end = new Date(start)
  if ('period' in duration) end.setMonth(end.getMonth() + PERIOD_MONTHS[duration.period])
  else if ('months' in duration) end.setMonth(end.getMonth() + duration.months)
  else end.setDate(end.getDate() + duration.days)
  const expiresAt = end.toISOString()
  await getDB(event)
    .prepare('UPDATE profiles SET plan = ?, plan_expires_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .bind(plan, expiresAt, userId)
    .run()
  return expiresAt
}

type Themed = { presetId?: string } | null | undefined

/**
 * Before publishing: a Pro theme needs a plan that includes Pro themes. A
 * site that is already live with that Pro theme keeps it (Pro themes were
 * free at launch), so only switching to a Pro theme asks for a plan.
 */
export async function requireThemeAllowed(event: H3Event, userId: string, next: Themed, live?: Themed) {
  const presetId = next?.presetId
  if (!presetId || !PRO_THEME_IDS.has(presetId) || live?.presetId === presetId) return
  await requirePlanFeature(event, userId, 'proThemes')
}

type RoomTheme = { pageMode?: string; roomButton?: boolean } | null | undefined

/**
 * Before publishing: the 3D room (first, or behind its button) needs a paid
 * plan. Sites that opened in 3D before it went paid keep it (roomKept)
 */
export async function requireRoomAllowed(event: H3Event, userId: string, next: RoomTheme, site: { roomKept?: boolean }) {
  if (!showsRoom(next) || site.roomKept) return
  await requirePlanFeature(event, userId, 'room')
}
