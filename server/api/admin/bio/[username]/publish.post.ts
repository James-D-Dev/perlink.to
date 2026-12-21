import { requireTemplatePackAllowed } from '../../../../utils/templatePacks'
import { pingIndexNow } from '../../../../utils/indexNow'
import { BioRepository, type CreateBioPageInput } from '../../../../repositories/bioRepository'
import { requireRoomPacksAllowed } from '../../../../utils/roomPacks'
import { requireRoomAllowed, requireRoomToPublish, requireThemeAllowed } from '../../../../utils/plan'
import { requireNotRemoved } from '../../../../utils/moderation'
import { checkBeforePublish, liveText } from '../../../../utils/linkCheck'

export default defineEventHandler(async (event) => {
  // Check auth
  const user = event.context.user
  
  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized'
    })
  }
  
  const username = getRouterParam(event, 'username')
  
  if (!username) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Username required'
    })
  }

  const bioRepo = new BioRepository(event)
  
  // Find bio by username
  const bioPage = await bioRepo.findByUsername(username)
  
  if (!bioPage) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Bio page not found'
    })
  }
  
  // Check ownership
  if (bioPage.userId !== user.id) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden'
    })
  }

  await requireNotRemoved(event, bioPage.id)
  // A new site goes live only if the plan has room for another live site
  await requireRoomToPublish(event, user.id, bioPage)
  // What goes live is the draft's theme, or the current one
  await requireThemeAllowed(event, user.id, (bioPage.draft?.themeConfig ?? bioPage.themeConfig) as { presetId?: string }, bioPage.isPublished ? bioPage.themeConfig as { presetId?: string } : null)
  await requireRoomPacksAllowed(event, user.id, (bioPage.draft?.themeConfig ?? bioPage.themeConfig) as any, bioPage.isPublished ? bioPage.themeConfig as any : null)
  await requireRoomAllowed(event, user.id, (bioPage.draft?.themeConfig ?? bioPage.themeConfig) as any, bioPage)
  await requireTemplatePackAllowed(event, user.id, bioPage)
  // Nothing on the scan's list goes live; its outside links get checked
  await checkBeforePublish(event, liveText(bioPage as any), bioPage.username)

  try {
    // Publishing applies any saved draft to the live site
    if (bioPage.draft) {
      await bioRepo.update(bioPage.id, bioPage.draft as Partial<CreateBioPageInput>)
      await bioRepo.clearDraft(bioPage.id)
    }
    const updated = await bioRepo.publish(bioPage.id)
    pingIndexNow(event, [`https://perlink.to/${username}`])

    return {
      success: true,
      bioPage: updated
    }
  } catch (error: any) {
    console.error('[POST /api/admin/bio/:username/publish]', error)
    throw createError({
      statusCode: 500,
      statusMessage: error?.message || 'Failed to publish bio page'
    })
  }
})
