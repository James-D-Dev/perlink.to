import { z } from 'zod'
import { BioRepository } from '../../../../repositories/bioRepository'
import { requireOwnedSite } from '../../../../utils/ownedSite'
import type { BioBlock, CommissionBlock } from '~/types/bio'

const MAX_SLOTS = 30

const bodySchema = z.object({
  status: z.enum(['open', 'waitlist', 'closed']),
  slots: z.number().int().min(0).max(MAX_SLOTS),
  free: z.number().int().min(0).max(MAX_SLOTS),
  note: z.string().max(300).optional(),
})

// The commission block's status, slots and note, from the dashboard's quick
// sheet on a phone. Written to the live page at once (no publishing), and to
// the unpublished edits too, so the editor doesn't bring back the old status.
export default defineEventHandler(async (event) => {
  const site = await requireOwnedSite(event)
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Check the status and slots' })
  const { status, slots, note } = body.data
  const free = Math.min(body.data.free, slots)

  const apply = (blocks: BioBlock[] | undefined) => {
    let found = false
    const next = (blocks ?? []).map((block) => {
      if (block.name !== 'commission') return block
      found = true
      const data: CommissionBlock['data'] = { ...block.data, status, slots, free }
      if (note !== undefined) data.note = note.trim()
      return { ...block, data }
    })
    return found ? next : null
  }

  const repo = new BioRepository(event)
  const live = apply(site.blocks)
  const draft = site.draft ? apply(site.draft.blocks) : null
  if (!live && !draft) throw createError({ statusCode: 404, statusMessage: 'This site has no commission block' })

  if (live) await repo.update(site.id, { blocks: live })
  if (draft && site.draft) await repo.saveDraft(site.id, { ...site.draft, blocks: draft })

  return { status, slots, free, note: note?.trim() }
})
