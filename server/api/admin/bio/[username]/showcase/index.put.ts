import { z } from 'zod'
import { getDB } from '../../../../../utils/db'
import { requireOwnedSite } from '../../../../../utils/ownedSite'

const bodySchema = z.object({ listed: z.boolean() })

// The owner's yes (or no) to listing the site on perlink.to/showcase. A yes
// again keeps the first date, so the site keeps its place on the page.
export default defineEventHandler(async (event) => {
  const site = await requireOwnedSite(event)
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Invalid request' })
  const db = getDB(event)
  if (body.data.listed) {
    await db.prepare('UPDATE bio_pages SET showcase_opt_in_at = COALESCE(showcase_opt_in_at, ?) WHERE id = ?').bind(new Date().toISOString(), site.id).run()
  } else {
    await db.prepare('UPDATE bio_pages SET showcase_opt_in_at = NULL WHERE id = ?').bind(site.id).run()
  }
  return { listed: body.data.listed }
})
