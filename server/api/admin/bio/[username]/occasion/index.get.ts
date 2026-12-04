import { getDB } from '../../../../../utils/db'
import { requireOwnedSite } from '../../../../../utils/ownedSite'

// The day the site is for and whether its owner is reminded (shared/occasions)
export default defineEventHandler(async (event) => {
  const site = await requireOwnedSite(event)
  const row = await getDB(event)
    .prepare('SELECT occasion_kind AS kind, occasion_date AS date FROM bio_pages WHERE id = ?')
    .bind(site.id)
    .first<{ kind: string | null; date: string | null }>()
  return { kind: row?.kind ?? null, date: row?.date ?? null }
})
