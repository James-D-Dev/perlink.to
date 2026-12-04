import { requireSuperadmin } from '../../../utils/superadmin'
import { storedPromo } from '../../../utils/promo'

// The seasonal sale, for Superadmin → Settings
export default defineEventHandler(async (event) => {
  requireSuperadmin(event)
  const promo = await storedPromo(event)
  return { promo, active: !!promo && new Date(`${promo.endsOn}T23:59:59+07:00`).getTime() > Date.now() }
})
