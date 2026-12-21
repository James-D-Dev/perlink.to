import { requireTemplatePackAllowed } from '../../utils/templatePacks'
import { BioRepository } from '../../repositories/bioRepository'
import { requireRoomPacksAllowed } from '../../utils/roomPacks'
import { requireRoomAllowed, requireRoomToPublish, requireThemeAllowed } from '../../utils/plan'
import { requireNotRemoved } from '../../utils/moderation'
import { checkBeforePublish, liveText } from '../../utils/linkCheck'

export default defineEventHandler(async (event) => {
  const user = event.context.user
  
  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized'
    })
  }

  const bioRepo = new BioRepository(event)
  const existing = await bioRepo.findByUserId(user.id)

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Bio page not found'
    })
  }

  await requireNotRemoved(event, existing.id)
  await requireRoomToPublish(event, user.id, existing)
  await requireThemeAllowed(event, user.id, (existing.draft?.themeConfig ?? existing.themeConfig) as { presetId?: string }, existing.isPublished ? existing.themeConfig as { presetId?: string } : null)
  await requireRoomPacksAllowed(event, user.id, (existing.draft?.themeConfig ?? existing.themeConfig) as any, existing.isPublished ? existing.themeConfig as any : null)
  await requireRoomAllowed(event, user.id, (existing.draft?.themeConfig ?? existing.themeConfig) as any, existing)
  await requireTemplatePackAllowed(event, user.id, existing)
  await checkBeforePublish(event, liveText(existing as any), existing.username)
  const bioPage = await bioRepo.publish(existing.id)

  return {
    success: true,
    bioPage
  }
})
