import type { H3Event } from 'h3'
import { getDB } from './db'
import { getAccountPlan, grantPlan } from './plan'
import { creemCatalog, creemEnabled } from './creem'
import { PASSES, PLAN_ORDER, PRODUCTS, type Product } from '#shared/plans'

// Passes (shared/plans PASSES), the Wedding pass and the Birthday pass: paid
// once, months of Starter and the occasion's room pack, which stays after the
// months are up.

/** Someone on a bigger plan already has all of it but the pack */
export async function passBlocked(event: H3Event, userId: string, product: Product) {
  const { plan } = await getAccountPlan(event, userId)
  return PLAN_ORDER.indexOf(plan) > PLAN_ORDER.indexOf(PASSES[product].plan)
}

/** Turns a pass on: its months of Starter (added to a running Starter) and the pack. ref ties the pack to the payment */
export async function grantPass(event: H3Event, userId: string, product: Product, ref: string) {
  const pass = PASSES[product]
  const expiresAt = await grantPlan(event, userId, pass.plan, { months: pass.months })
  await getDB(event)
    .prepare(`INSERT INTO room_packs (user_id, pack_id, source, order_ref) VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id, pack_id) DO NOTHING`)
    .bind(userId, pass.pack, `${product}-pass`, ref)
    .run()
  return expiresAt
}

/** A refunded pass: the pack goes, and Starter ends if it came from the pass */
export async function revokePass(event: H3Event, userId: string, ref: string) {
  const db = getDB(event)
  await db.prepare('DELETE FROM room_packs WHERE user_id = ? AND order_ref = ?').bind(userId, ref).run()
  // Every pass is Starter
  await db.prepare(`UPDATE profiles SET plan_expires_at = datetime('now'), updated_at = CURRENT_TIMESTAMP WHERE id = ? AND plan = ?`)
    .bind(userId, PASSES.wedding.plan).run()
}

/** Which passes can be bought by card right now (a "<product>-pass" product on Creem) */
export async function passesByCard(event: H3Event): Promise<Record<Product, boolean>> {
  const catalog = creemEnabled(event) ? await creemCatalog(event).catch(() => null) : null
  return Object.fromEntries(PRODUCTS.map(p => [p, !!catalog?.passIds[p]])) as Record<Product, boolean>
}

/** Marks a payment as a pass (payment_products) */
export async function setPaymentProduct(event: H3Event, paymentId: string, product: Product) {
  try {
    await getDB(event).prepare('INSERT OR IGNORE INTO payment_products (payment_id, product) VALUES (?, ?)').bind(paymentId, product).run()
  } catch (error) {
    console.error('[billing] payment_products missing', error)
    throw createError({ statusCode: 503, statusMessage: 'Passes are not available yet' })
  }
}

/** What each payment bought besides its plan; none on a database without the table */
export async function paymentProducts(event: H3Event, ids: string[]) {
  const products = new Map<string, Product>()
  if (!ids.length) return products
  const rows = await getDB(event)
    .prepare(`SELECT payment_id, product FROM payment_products WHERE payment_id IN (${ids.map(() => '?').join(',')})`)
    .bind(...ids)
    .all<{ payment_id: string; product: Product }>()
    .then(r => r.results ?? [])
    .catch(() => [])
  for (const row of rows) products.set(row.payment_id, row.product)
  return products
}
