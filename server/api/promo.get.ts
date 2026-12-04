import { activePromo, publicPromo } from '../utils/promo'

// The seasonal sale on now, if any (the upgrade page and dashboard banner)
export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'public, max-age=300')
  return { promo: publicPromo(await activePromo(event)) }
})
