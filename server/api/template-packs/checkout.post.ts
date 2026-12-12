import { z } from 'zod'
import { createCreemCheckout, creemCatalog, creemEnabled, templatePackKey } from '../../utils/creem'
import { templatePackAccess } from '../../utils/templatePacks'
import { checkoutAffiliate } from '../../utils/affiliate'
import { activePromo } from '../../utils/promo'
import { TEMPLATE_PACK_IDS, type TemplatePackId } from '#shared/templatePacks'

const bodySchema = z.object({
  pack: z.enum(TEMPLATE_PACK_IDS as [string, ...string[]]),
  /** Where to come back to after paying (a path on this site) */
  back: z.string().startsWith('/').max(300).optional(),
})

// Buying a template pack by card: a one-time Creem checkout. The checkout
// webhook adds the pack to the account. (By bank: /api/billing/checkout)
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  if (!creemEnabled(event)) throw createError({ statusCode: 503, statusMessage: 'Card payments are not available yet' })
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Choose a pack' })
  const pack = body.data.pack as TemplatePackId

  if ((await templatePackAccess(event, user.id)).packs.has(pack)) return { owned: true }

  const siteUrl = useRuntimeConfig(event).public.siteUrl
  const back = body.data.back && !body.data.back.startsWith('//') ? body.data.back : '/dashboard'
  const redirect = new URL(back, siteUrl)
  redirect.searchParams.set('templatePack', pack)
  try {
    const productId = (await creemCatalog(event)).byKey[templatePackKey(pack)]
    if (!productId) throw createError({ statusCode: 503, statusMessage: 'This pack is not on sale by card yet' })
    const url = await createCreemCheckout(event, {
      discountCode: (await activePromo(event))?.code,
      productId,
      userId: user.id,
      email: user.email,
      successUrl: redirect.toString(),
      metadata: { user_id: user.id, template_pack: pack },
      affiliate: await checkoutAffiliate(event, user.id),
    })
    return { url }
  } catch (error: any) {
    if (error?.statusCode) throw error
    console.error('[creem] template pack checkout failed:', error?.message)
    throw createError({ statusCode: 502, statusMessage: 'Could not open the checkout, please try again' })
  }
})
