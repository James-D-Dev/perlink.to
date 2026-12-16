import { requireSuperadmin } from '../../../utils/superadmin'
import { runContentScan, startScanNow } from '../../../utils/contentScan'

// Start a full scan now instead of waiting for the week; this request runs its first batch
export default defineEventHandler(async (event) => {
  requireSuperadmin(event)
  await startScanNow(event)
  return { result: await runContentScan(event) }
})
