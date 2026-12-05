import { createCreemCheckout, creemCatalog, creemEnabled } from '../../utils/creem'
import { checkoutAffiliate } from '../../utils/affiliate'
import { passBlocked } from '../../utils/weddingPass'
import { activePromo } from '../../utils/promo'
import { isProduct } from '#shared/plans'

// Paying for a pass (Wedding, Birthday) by card: a one-time Creem checkout
// (product "<product>-pass"). The checkout webhook turns it on.
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const product = (await readBody(event).catch(() => null))?.product ?? 'wedding'
  if (!isProduct(product)) throw createError({ statusCode: 400, statusMessage: 'Unknown pass' })
  if (!creemEnabled(event)) throw createError({ statusCode: 503, statusMessage: 'Card payments are not available yet' })
  if (await passBlocked(event, user.id, product)) {
    throw createError({ statusCode: 409, statusMessage: 'Your plan already includes everything in this pass' })
  }
  const siteUrl = useRuntimeConfig(event).public.siteUrl
  try {
    const productId = (await creemCatalog(event)).passIds[product]
    if (!productId) throw createError({ statusCode: 503, statusMessage: 'This pass is not on sale by card yet' })
    const url = await createCreemCheckout(event, {
      discountCode: (await activePromo(event))?.code,
      productId,
      userId: user.id,
      email: user.email,
      successUrl: `${siteUrl}/dashboard/upgrade?paid=1`,
      metadata: { user_id: user.id, product },
      affiliate: await checkoutAffiliate(event, user.id),
    })
    return { url }
  } catch (error: any) {
    if (error?.statusCode) throw error
    console.error('[creem] pass checkout failed:', product, error?.message)
    throw createError({ statusCode: 502, statusMessage: 'Could not open the checkout, please try again' })
  }
})
