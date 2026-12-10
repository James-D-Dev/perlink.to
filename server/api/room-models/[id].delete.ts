import { getDB } from '../../utils/db'
import type { RoomModelRow } from '../../utils/roomModels'

// Delete one of your models: its row and its files. Only the owner's own
// rows match, so another account's id finds nothing.
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const id = getRouterParam(event, 'id') || ''
  if (!/^[a-f0-9]{16}$/.test(id)) throw createError({ statusCode: 404, statusMessage: 'Not found' })

  const db = getDB(event)
  const row = await db.prepare('SELECT model_key, thumb_key FROM room_models WHERE id = ? AND user_id = ?').bind(id, user.id).first<Pick<RoomModelRow, 'model_key' | 'thumb_key'>>()
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Not found' })
  await db.prepare('DELETE FROM room_models WHERE id = ? AND user_id = ?').bind(id, user.id).run()

  // The upload wrote them under this owner's rooms/ folder; nothing else is touched
  const keys = [row.model_key, row.thumb_key].filter((key): key is string => !!key && key.startsWith(`rooms/${user.id}/`))
  const bucket = (event.context.cloudflare?.env as unknown as { AVATARS_BUCKET?: R2Bucket } | undefined)?.AVATARS_BUCKET
  if (bucket && keys.length) {
    try {
      await bucket.delete(keys)
    } catch (error) {
      console.error('[DELETE /api/room-models] files', error)
    }
  }
  return { success: true }
})
