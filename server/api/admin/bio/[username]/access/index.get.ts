import { requireOwnedSite } from '../../../../../utils/ownedSite'
import { getAccessHash, passwordLapse } from '../../../../../utils/siteAccess'

// Whether the site has a password (never the password itself), and whether
// the plan still covers it: gracedUntil while it works past the plan's end,
// paused once the site is hidden until the password is removed
export default defineEventHandler(async (event) => {
  const site = await requireOwnedSite(event)
  const hasPassword = !!(await getAccessHash(event, site.id))
  const lapse = hasPassword ? await passwordLapse(event, site.userId) : null
  return { hasPassword, paused: !!lapse?.paused, gracedUntil: lapse?.gracedUntil ?? null }
})
