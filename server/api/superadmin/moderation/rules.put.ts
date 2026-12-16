import { z } from 'zod'
import { requireSuperadmin } from '../../../utils/superadmin'
import { getScanRules, saveScanRules } from '../../../utils/contentScan'

const bodySchema = z.object({
  domains: z.array(z.string().max(253)).max(1000),
  keywords: z.array(z.string().max(100)).max(1000),
})

// Domains and phrases the scan looks for, on top of the built-in ones
export default defineEventHandler(async (event) => {
  requireSuperadmin(event)
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Check the rules' })
  await saveScanRules(event, body.data)
  return { rules: await getScanRules(event) }
})
