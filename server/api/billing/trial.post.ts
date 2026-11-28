import { getDB } from '../../utils/db'
import { getAccountPlan } from '../../utils/plan'
import { createCreemCheckout, creemCatalog, creemEnabled, planKey } from '../../utils/creem'
import { checkoutAffiliate } from '../../utils/affiliate'
import { TRIAL_DAYS, TRIAL_PLAN } from '#shared/plans'

// The one free trial, with a card: a Creem checkout for monthly Plus that
// charges nothing today (the card is checked and saved) and the plan's price
// after TRIAL_DAYS unless it's cancelled first. The webhook turns the plan on
// and marks the trial as used once the subscription starts, so a checkout
// left unfinished doesn't use it up.
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  if (!creemEnabled(event)) throw createError({ statusCode: 503, statusMessage: 'Card payments are not available yet' })
  const account = await getAccountPlan(event, user.id)
  if (account.trialUsed) throw createError({ statusCode: 409, statusMessage: 'The free trial was already used' })
  if (account.plan !== 'free') throw createError({ statusCode: 409, statusMessage: 'You already have a paid plan' })
  // Accounts that have subscribed or paid before don't get a trial
  const before = await getDB(event)
    .prepare(`SELECT (SELECT COUNT(*) FROM subscriptions WHERE user_id = ?1) + (SELECT COUNT(*) FROM payments WHERE user_id = ?1 AND status IN ('paid', 'refunded')) AS n`)
    .bind(user.id)
    .first<{ n: number }>()
  if (before?.n) throw createError({ statusCode: 409, statusMessage: 'The free trial is for new subscribers' })

  const siteUrl = useRuntimeConfig(event).public.siteUrl
  try {
    const productId = (await creemCatalog(event)).byKey[planKey(TRIAL_PLAN, 'monthly')]
    if (!productId) throw createError({ statusCode: 503, statusMessage: 'This plan is not on sale by card yet' })
    const url = await createCreemCheckout(event, {
      productId,
      userId: user.id,
      email: user.email,
      successUrl: `${siteUrl}/dashboard/upgrade?paid=1`,
      metadata: { user_id: user.id, plan: TRIAL_PLAN, period: 'monthly', trial: '1' },
      affiliate: await checkoutAffiliate(event, user.id),
      trialDays: TRIAL_DAYS,
    })
    return { url }
  } catch (error: any) {
    if (error?.statusCode) throw error
    console.error('[creem] trial checkout failed:', error?.message)
    throw createError({ statusCode: 502, statusMessage: 'Could not open the checkout, please try again' })
  }
})
