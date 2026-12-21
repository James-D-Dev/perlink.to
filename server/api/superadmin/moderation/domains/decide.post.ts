import { z } from 'zod'
import { requireSuperadmin } from '../../../../utils/superadmin'
import { decideDomain } from '../../../../utils/linkCheck'

const bodySchema = z.object({
  domain: z.string().trim().toLowerCase().regex(/^([a-z0-9-]+\.)+[a-z0-9-]{2,}$/).max(253),
  action: z.enum(['block', 'allow']),
})

// Block a linked site (it joins the scan's list) or let it through
export default defineEventHandler(async (event) => {
  requireSuperadmin(event)
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Check the domain' })
  await decideDomain(event, body.data.domain, body.data.action)
  return { ok: true }
})
