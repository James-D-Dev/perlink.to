import { getDB } from '../../../../../utils/db'
import { requireOwnedSite } from '../../../../../utils/ownedSite'

// Whether the owner lists this site on perlink.to/showcase
export default defineEventHandler(async (event) => {
  const site = await requireOwnedSite(event)
  try {
    const row = await getDB(event)
      .prepare('SELECT showcase_opt_in_at AS at FROM bio_pages WHERE id = ?')
      .bind(site.id)
      .first<{ at: string | null }>()
    return { listed: !!row?.at }
  } catch {
    // Column missing before migration 0051
    return { listed: false }
  }
})
