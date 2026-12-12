import { z } from 'zod'
import { getDB } from '../../utils/db'
import { cryptoWallet, newPaymentCode, paymentMethods, transferDetails } from '../../utils/billing'
import { PAID_PLANS, PASSES, PLAN_PRICES, PLAN_PRICES_USD, PRODUCTS, type PaidPlanId } from '#shared/plans'
import { passBlocked, setPaymentProduct } from '../../utils/weddingPass'
import { CRYPTO_NETWORKS } from '#shared/crypto'
import { TEMPLATE_PACK_BY_ID, TEMPLATE_PACK_IDS, templatePackProduct, type TemplatePackId } from '#shared/templatePacks'
import { templatePackAccess } from '../../utils/templatePacks'

const bodySchema = z.object({
  plan: z.enum(PAID_PLANS as [string, ...string[]]).optional(),
  period: z.enum(['monthly', 'annual']).optional(),
  /** A pass instead of a plan (Wedding, Birthday): its plan, period and price are fixed */
  product: z.enum(PRODUCTS as [string, ...string[]]).optional(),
  /** A template pack (shared/templatePacks): bank transfer only, its own price */
  templatePack: z.enum(TEMPLATE_PACK_IDS as [string, ...string[]]).optional(),
  method: z.enum(['bank', 'crypto']).default('bank'),
}).refine(body => body.product || body.templatePack || (body.plan && body.period))

// Start buying a plan: a pending payment and how to pay it, by bank transfer
// (VietQR, in VND) or in USDT / USDC to the crypto wallet (in USD). Asking
// again for the same plan and way of paying reuses the open payment, so a
// scanned QR stays valid.
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Choose a plan' })
  const { method } = body.data
  if (body.data.templatePack) return templatePackCheckout(event, user.id, body.data.templatePack as TemplatePackId, method)
  const product = (body.data.product ?? null) as keyof typeof PASSES | null
  const pass = product ? PASSES[product] : null
  const plan = pass ? pass.plan : body.data.plan as PaidPlanId
  const period = pass ? pass.period : body.data.period!
  if (!(await paymentMethods(event))[method]) throw createError({ statusCode: 503, statusMessage: 'This way of paying is not available yet' })
  if (product && await passBlocked(event, user.id, product)) {
    throw createError({ statusCode: 409, statusMessage: 'Your plan already includes everything in this pass' })
  }
  const amount = pass ? pass.price : PLAN_PRICES[plan][period]
  const amountUsd = pass ? pass.priceUsd : PLAN_PRICES_USD[plan][period]

  const db = getDB(event)
  let payment = await db
    .prepare(`SELECT id, code, amount, status FROM payments
      WHERE user_id = ? AND plan = ? AND period = ? AND amount = ? AND method = ? AND status IN ('pending', 'submitted') AND created_at > datetime('now', '-2 days')
      ORDER BY created_at DESC LIMIT 1`)
    .bind(user.id, plan, period, amount, method)
    .first<{ id: string; code: string; amount: number; status: string }>()
  if (!payment) {
    payment = { id: crypto.randomUUID(), code: newPaymentCode(), amount, status: 'pending' }
    // The pass is marked first: without it the payment would only be the plan
    // (the pass's price never matches a plan's, so an open one is found above)
    if (product) await setPaymentProduct(event, payment.id, product)
    await db.prepare('INSERT INTO payments (id, user_id, plan, period, amount, code, method, amount_usd) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(payment.id, user.id, plan, period, amount, payment.code, method, amountUsd)
      .run()
  }
  const crypto_ = method === 'crypto'
    ? {
        address: cryptoWallet(event)!,
        amountUsd,
        networks: CRYPTO_NETWORKS.map(n => ({ id: n.id, name: n.name, tokens: Object.keys(n.tokens) })),
      }
    : null
  return {
    id: payment.id,
    plan,
    period,
    product,
    method,
    status: payment.status,
    code: payment.code,
    transfer: method === 'bank' ? transferDetails(event, payment) : null,
    crypto: crypto_,
  }
})

/**
 * A template pack by bank transfer: a pending payment marked with the pack
 * (payment_products). The plan and period columns are placeholders, never
 * granted: approvePayment adds the pack instead
 */
async function templatePackCheckout(event: Parameters<typeof getDB>[0], userId: string, pack: TemplatePackId, method: 'bank' | 'crypto') {
  if (method !== 'bank' || !(await paymentMethods(event)).bank) throw createError({ statusCode: 503, statusMessage: 'This way of paying is not available yet' })
  if ((await templatePackAccess(event, userId)).packs.has(pack)) throw createError({ statusCode: 409, statusMessage: 'You already have this pack' })
  const { price, priceUsd } = TEMPLATE_PACK_BY_ID[pack]
  const product = templatePackProduct(pack)
  const db = getDB(event)
  let payment = await db
    .prepare(`SELECT p.id, p.code, p.amount, p.status FROM payments p JOIN payment_products pp ON pp.payment_id = p.id
      WHERE p.user_id = ? AND pp.product = ? AND p.method = 'bank' AND p.status IN ('pending', 'submitted') AND p.created_at > datetime('now', '-2 days')
      ORDER BY p.created_at DESC LIMIT 1`)
    .bind(userId, product)
    .first<{ id: string; code: string; amount: number; status: string }>()
  if (!payment) {
    payment = { id: crypto.randomUUID(), code: newPaymentCode(), amount: price, status: 'pending' }
    // celebrated_at: no "you're on Starter" screen for it
    await db.prepare('INSERT INTO payment_products (payment_id, product) VALUES (?, ?)').bind(payment.id, product).run()
    await db.prepare(`INSERT INTO payments (id, user_id, plan, period, amount, code, method, amount_usd, celebrated_at) VALUES (?, ?, 'starter', 'monthly', ?, ?, 'bank', ?, datetime('now'))`)
      .bind(payment.id, userId, price, payment.code, priceUsd)
      .run()
  }
  return {
    id: payment.id,
    plan: 'starter',
    period: 'monthly',
    product: null,
    templatePack: pack,
    method: 'bank',
    status: payment.status,
    code: payment.code,
    transfer: transferDetails(event, payment),
    crypto: null,
  }
}
