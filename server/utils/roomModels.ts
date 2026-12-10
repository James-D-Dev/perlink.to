import type { H3Event } from 'h3'
import { getDB } from './db'
import { getAccountPlan } from './plan'
import { MAX_ROOM_MODELS, PLAN_LIMITS, type PlanId } from '#shared/plans'

// The owner's own .glb models for the 3D room (0047_room_models.sql)

export interface RoomModelRow {
  id: string
  model_key: string
  thumb_key: string | null
  name: string
  size: number
  created_at: string
}

/** As the editor lists them: same-origin /media paths the room can load */
export function roomModelView(row: RoomModelRow) {
  return {
    id: row.id,
    url: `/media/${row.model_key}`,
    thumb: row.thumb_key ? `/media/${row.thumb_key}` : null,
    name: row.name,
    size: row.size,
    createdAt: row.created_at,
  }
}

/** How many models the plan keeps; plans without a limit stop at MAX_ROOM_MODELS */
export const modelLimit = (plan: PlanId) => Math.min(PLAN_LIMITS[plan].models, MAX_ROOM_MODELS)

export async function countRoomModels(event: H3Event, userId: string) {
  const row = await getDB(event).prepare('SELECT COUNT(*) AS n FROM room_models WHERE user_id = ?').bind(userId).first<{ n: number }>()
  return row?.n ?? 0
}

export async function roomModelAllowance(event: H3Event, userId: string) {
  const [{ plan }, used] = await Promise.all([getAccountPlan(event, userId), countRoomModels(event, userId)])
  return { plan, used, limit: modelLimit(plan) }
}

const GLB_MAGIC = 0x46546C67 // "glTF"
const CHUNK_JSON = 0x4E4F534A // "JSON"

/**
 * Checks a file is a binary glTF 2.0 (.glb) before it's kept: the header's
 * magic, version and length, and a JSON chunk that parses. Resources must be
 * inside the file: a model that pointed at another address would make every
 * visitor's browser fetch it. Returns an error message, or null when fine.
 */
export function checkGlb(bytes: ArrayBuffer): string | null {
  if (bytes.byteLength < 20) return 'Not a .glb file'
  const view = new DataView(bytes)
  if (view.getUint32(0, true) !== GLB_MAGIC) return 'Not a .glb file (binary glTF)'
  if (view.getUint32(4, true) !== 2) return 'Only glTF 2.0 models are supported'
  if (view.getUint32(8, true) !== bytes.byteLength) return 'The .glb file is incomplete or damaged'
  const jsonLength = view.getUint32(12, true)
  if (view.getUint32(16, true) !== CHUNK_JSON || 20 + jsonLength > bytes.byteLength) return 'The .glb file is damaged'
  let json: { buffers?: { uri?: string }[]; images?: { uri?: string }[]; scenes?: unknown[]; meshes?: unknown[] }
  try {
    json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, jsonLength)))
  } catch {
    return 'The .glb file is damaged'
  }
  if (!json || typeof json !== 'object' || !Array.isArray(json.meshes) || !json.meshes.length) return 'The .glb file has no 3D model in it'
  const external = [...(json.buffers ?? []), ...(json.images ?? [])].some(part => typeof part?.uri === 'string' && !part.uri.startsWith('data:'))
  if (external) return 'The model uses separate files. Export it as a single .glb with textures included'
  return null
}

/** PNG or WebP, by their first bytes */
export function isThumbImage(bytes: ArrayBuffer) {
  const b = new Uint8Array(bytes.slice(0, 12))
  const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47
  const webp = String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP'
  return png ? 'image/png' : webp ? 'image/webp' : null
}
