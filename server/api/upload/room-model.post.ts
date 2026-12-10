import { getDB } from '../../utils/db'
import { planRequired } from '../../utils/plan'
import { checkGlb, isThumbImage, roomModelAllowance, roomModelView, type RoomModelRow } from '../../utils/roomModels'
import { MAX_MODEL_BYTES, MAX_ROOM_MODELS } from '#shared/plans'

const MAX_THUMB_BYTES = 512 * 1024

// The owner's own .glb model for the 3D room, with the picture of it the
// editor drew (shown on phones too weak to draw the model). Stored under
// rooms/<user id>/ like room photos, served same-origin by /media/rooms so
// WebGL can load it. The plan limits how many an account keeps.
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const env = event.context.cloudflare?.env as unknown as { AVATARS_BUCKET?: R2Bucket } | undefined
  if (!env?.AVATARS_BUCKET) throw createError({ statusCode: 503, statusMessage: 'Storage not configured' })

  // Before reading 15 MB: is there room on the plan?
  const allowance = await roomModelAllowance(event, user.id)
  if (allowance.used >= allowance.limit) {
    if (allowance.used >= MAX_ROOM_MODELS) throw createError({ statusCode: 429, statusMessage: `You can keep up to ${MAX_ROOM_MODELS} models. Delete one to upload another.` })
    planRequired('models', allowance.used + 1)
  }

  const formData = await readFormData(event)
  const file = formData.get('file')
  const thumb = formData.get('thumb')
  if (!(file instanceof File)) throw createError({ statusCode: 400, statusMessage: 'No file provided' })
  if (file.size > MAX_MODEL_BYTES) throw createError({ statusCode: 400, statusMessage: 'File too large. Max 15 MB' })

  // The extension and type say little (browsers send .glb as anything); the header decides
  const bytes = await file.arrayBuffer()
  const problem = checkGlb(bytes)
  if (problem) throw createError({ statusCode: 400, statusMessage: problem })

  let thumbBytes: ArrayBuffer | null = null
  let thumbType: string | null = null
  if (thumb instanceof File && thumb.size > 0 && thumb.size <= MAX_THUMB_BYTES) {
    thumbBytes = await thumb.arrayBuffer()
    thumbType = isThumbImage(thumbBytes)
    if (!thumbType) thumbBytes = null
  }

  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  const modelKey = `rooms/${user.id}/${id}.glb`
  const thumbKey = thumbBytes ? `rooms/${user.id}/${id}-thumb.${thumbType === 'image/png' ? 'png' : 'webp'}` : null
  // Only letters, numbers and a few marks of the original name, for the list
  const name = (file.name || 'model.glb').replace(/\.glb$/i, '').replace(/[^\p{L}\p{N} _.()-]/gu, '').trim().slice(0, 60) || 'Model'

  const cache = 'public, max-age=31536000, immutable'
  await env.AVATARS_BUCKET.put(modelKey, bytes, {
    httpMetadata: { contentType: 'model/gltf-binary', cacheControl: cache },
    customMetadata: { uploadedBy: String(user.id) },
  })
  if (thumbBytes && thumbKey) {
    await env.AVATARS_BUCKET.put(thumbKey, thumbBytes, {
      httpMetadata: { contentType: thumbType!, cacheControl: cache },
      customMetadata: { uploadedBy: String(user.id) },
    })
  }

  // Counted again as it's written, so two uploads at once can't both take the last place
  const db = getDB(event)
  await db.prepare(`INSERT INTO room_models (id, user_id, model_key, thumb_key, name, size)
    SELECT ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM room_models WHERE user_id = ?) < ?`)
    .bind(id, user.id, modelKey, thumbKey, name, bytes.byteLength, user.id, allowance.limit)
    .run()
  const row = await db.prepare('SELECT id, model_key, thumb_key, name, size, created_at FROM room_models WHERE id = ?').bind(id).first<RoomModelRow>()
  if (!row) {
    await env.AVATARS_BUCKET.delete([modelKey, ...(thumbKey ? [thumbKey] : [])])
    planRequired('models', allowance.limit + 1)
  }
  return { model: roomModelView(row) }
})
