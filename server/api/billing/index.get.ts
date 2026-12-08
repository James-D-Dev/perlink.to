import { rememberReferral } from '../../utils/affiliate'
import { getDB } from '../../utils/db'
import { getAccountPlan } from '../../utils/plan'
import { paymentMethods } from '../../utils/billing'
import { PASSES, PLAN_LIMITS, PLAN_ORDER, PRODUCTS } from '#shared/plans'
import { passesByCard, paymentProducts } from '../../utils/weddingPass'

// The signed-in user's plan, what it allows, and their recent payments.
// A 'pending' payment is only an opened checkout (e.g. a look at the crypto
// tab), so history leaves those out; it's kept so a late transfer still matches.
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const db = getDB(event)
  const account = await getAccountPlan(event, user.id)
  // A new account remembers the affiliate link it came through
  await rememberReferral(event, user.id)
  const methods = await paymentMethods(event)
  const [sites, payments, celebrate, subscription, passByCard] = await Promise.all([
    db.prepare('SELECT COUNT(*) AS n, SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS live FROM bio_pages WHERE user_id = ?').bind(user.id).first<{ n: number; live: number | null }>(),
    db.prepare(`SELECT id, plan, period, amount, amount_usd, method, code, status, created_at, paid_at FROM payments WHERE user_id = ? AND status != 'pending' ORDER BY created_at DESC LIMIT 10`)
      .bind(user.id)
      .all<{ id: string; plan: string; period: string; amount: number; amount_usd: number | null; method: string; code: string; status: string; created_at: string; paid_at: string | null }>(),
    // An approved payment whose "you're upgraded" screen hasn't been shown yet
    db.prepare(`SELECT id, plan FROM payments WHERE user_id = ? AND status = 'paid' AND celebrated_at IS NULL AND paid_at > datetime('now', '-30 days') ORDER BY paid_at DESC LIMIT 1`)
      .bind(user.id)
      .first<{ id: string; plan: string }>()
      .catch(() => null),
    // The latest card subscription (Creem), to manage it
    db.prepare('SELECT id, plan, period, status, renews_at, ends_at, portal_url FROM subscriptions WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1')
      .bind(user.id)
      .first<{ id: string; plan: string; period: string; status: string; renews_at: string | null; ends_at: string | null; portal_url: string | null }>()
      .catch(() => null),
    passesByCard(event),
  ])
  // Cancelled outside the dashboard (Creem's portal) and not asked why yet:
  // the dashboard asks once
  const askCancelReason = !!subscription && subscription.id.startsWith('sub_') && ['cancelled', 'expired'].includes(subscription.status)
    && !(await db.prepare(`SELECT 1 FROM feedback WHERE user_id = ? AND type IN ('cancel', 'cancel_skipped') AND subject LIKE ? LIMIT 1`)
      .bind(user.id, `${subscription.id} %`).first().catch(() => true))
  const products = await paymentProducts(event, (payments.results ?? []).map(p => p.id))
  return {
    plan: account.plan,
    expiresAt: account.plan === 'free' ? null : account.expiresAt,
    // Monthly or annual: the running subscription's, else the latest payment for this plan (bank transfers)
    period: account.plan === 'free'
      ? null
      : (subscription && subscription.status !== 'expired' && subscription.plan === account.plan
          ? subscription.period
          : (payments.results ?? []).find(p => p.status === 'paid' && p.plan === account.plan)?.period ?? null),
    limits: PLAN_LIMITS[account.plan],
    sites: sites?.n ?? 0,
    // The plan's site limit counts live sites
    liveSites: sites?.live ?? 0,
    // The free trial (by card): new subscribers only
    canTrial: methods.card && !account.trialUsed && account.plan === 'free' && !subscription
      && !(payments.results ?? []).some(p => p.status === 'paid' || p.status === 'refunded'),
    checkoutEnabled: Object.values(methods).some(Boolean),
    // Passes, paid once: how each can be paid, and whether this account would gain from it
    passes: Object.fromEntries(PRODUCTS.map(product => [product, {
      bank: methods.bank,
      card: passByCard[product],
      included: PLAN_ORDER.indexOf(account.plan) > PLAN_ORDER.indexOf(PASSES[product].plan),
    }])),
    paymentMethods: methods,
    /** The plan to ask about */
    askCancelReason: askCancelReason ? subscription!.plan : null,
    celebrate: celebrate ? { paymentId: celebrate.id, plan: celebrate.plan } : null,
    subscription: subscription && subscription.status !== 'expired'
      ? { plan: subscription.plan, period: subscription.period, status: subscription.status, renewsAt: subscription.renews_at, endsAt: subscription.ends_at, portalUrl: subscription.id.startsWith('sub_') ? '/api/billing/portal' : subscription.portal_url }
      : null,
    payments: (payments.results ?? []).map(p => ({
      id: p.id, plan: p.plan, period: p.period, amount: p.amount, amountUsd: p.amount_usd, method: p.method, code: p.code, status: p.status, createdAt: p.created_at, paidAt: p.paid_at, product: products.get(p.id) ?? null,
    })),
  }
})
