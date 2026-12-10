import { getDB } from '../../utils/db'
import { roomModelAllowance, roomModelView, type RoomModelRow } from '../../utils/roomModels'

// The signed-in owner's uploaded 3D models, newest first, and how many the plan keeps
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const [rows, allowance] = await Promise.all([
    getDB(event).prepare('SELECT id, model_key, thumb_key, name, size, created_at FROM room_models WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all<RoomModelRow>(),
    roomModelAllowance(event, user.id),
  ])
  return { models: (rows.results ?? []).map(roomModelView), used: allowance.used, limit: allowance.limit, plan: allowance.plan }
})
