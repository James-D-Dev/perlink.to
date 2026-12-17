import { aiEnabled, buildsLeftToday } from '../../utils/aiSite/builder'

// Whether the AI site builder is on, and how many sites it can still build today
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  if (!aiEnabled(event)) return { enabled: false, left: 0, limit: 0 }
  const { left, limit } = await buildsLeftToday(event, user.id)
  return { enabled: true, left, limit }
})
