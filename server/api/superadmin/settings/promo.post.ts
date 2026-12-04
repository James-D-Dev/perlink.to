import { z } from 'zod'
import { requireSuperadmin } from '../../../utils/superadmin'
import { startPromo, stopPromo } from '../../../utils/promo'
import { creemEnabled, CreemError } from '../../../utils/creem'
import { PROMO_OCCASIONS } from '#shared/promo'

// Starts the seasonal sale (makes its Creem code) or ends it ({ stop: true })
const bodySchema = z.union([
  z.object({ stop: z.literal(true) }),
  z.object({
    occasion: z.enum(PROMO_OCCASIONS),
    percent: z.number().int().min(5).max(90),
    endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
])

export default defineEventHandler(async (event) => {
  requireSuperadmin(event)
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Choose the season, the percentage (5–90) and the last day' })
  if ('stop' in body.data) {
    await stopPromo(event)
    return { promo: null }
  }
  if (!creemEnabled(event)) throw createError({ statusCode: 503, statusMessage: 'Creem is not set up' })
  if (new Date(`${body.data.endsOn}T23:59:59+07:00`).getTime() <= Date.now()) {
    throw createError({ statusCode: 400, statusMessage: 'The last day has passed' })
  }
  try {
    return { promo: await startPromo(event, body.data) }
  } catch (error: any) {
    console.error('[promo] start failed:', error?.message)
    throw createError({ statusCode: 502, statusMessage: error instanceof CreemError ? `Creem: ${error.message}` : 'Could not start the sale' })
  }
})
