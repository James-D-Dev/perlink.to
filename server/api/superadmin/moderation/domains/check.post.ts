import { requireSuperadmin } from '../../../../utils/superadmin'
import { runLinkChecks } from '../../../../utils/linkCheck'

// Check the next linked sites waiting now, without waiting for the hourly job
export default defineEventHandler(async (event) => {
  requireSuperadmin(event)
  return { result: await runLinkChecks(event) }
})
