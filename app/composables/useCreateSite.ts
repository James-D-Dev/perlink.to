import { PAGE_TEMPLATES } from '~/data/pageTemplates'
import { localizeTemplateContent } from '~/data/templateCopyVi'
import { PLAN_LIMITS } from '#shared/plans'

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'

function randomSuffix(length = 5) {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, b => ALPHABET[b % ALPHABET.length]).join('')
}

async function isFree(username: string) {
  try {
    const res = await $fetch<{ success: boolean }>('/api/check_bio_username_exists', { method: 'POST', body: { username } })
    return res.success
  } catch {
    return false
  }
}

/** A free temporary address like "spa-k3x9q", named after the template */
async function temporaryAddress(base: string) {
  const prefix = base.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20) || 'site'
  for (let i = 0; i < 5; i++) {
    const candidate = `${prefix}-${randomSuffix()}`
    if (await isFree(candidate)) return candidate
  }
  throw new Error('No free address')
}

/**
 * Creates a site and fills it from a template. Without an address, the site
 * gets a temporary one (marked in its theme) that the editor asks to change
 * before publishing.
 */
export function useCreateSite() {
  const { locale } = useI18n()
  const billing = useBilling()
  const { upload } = useAvatarUpload()

  async function createSite(options: {
    username?: string
    templateId?: string
    /** The owner's own name, intro and photo (the create flow), over the template's samples */
    title?: string
    bio?: string
    avatarFile?: File | null
    /** The AI builder's own blocks and page language, over the template's samples (its look stays) */
    blocks?: import('~/types/bio').BioBlock[]
    language?: string
  }) {
    const template = options.templateId ? PAGE_TEMPLATES.find(t => t.id === options.templateId) : undefined
    const username = options.username || await temporaryAddress(template?.id ?? 'site')
    const tempAddress = !options.username
    const personal = options.title !== undefined

    const created = await $fetch<{ bioPage?: { id: string } }>('/api/bio', { method: 'POST', body: { username, sourceTemplate: template?.id } })

    // Their photo goes up once the site exists (uploads are kept per site);
    // without one the page shows their initial, not a stranger's sample photo
    let avatarUrl: string | undefined
    if (options.avatarFile && created?.bioPage?.id) {
      avatarUrl = await upload(options.avatarFile, created.bioPage.id).catch(() => undefined)
    }

    if (template) {
      // Vietnamese users get Vietnamese sample content and site language
      const content = localizeTemplateContent(template.build(), locale.value)
      // The 3D room is for paid plans: on Free a 3D template opens as its
      // page, its room kept for when they upgrade (the editor offers it)
      const plan = (await billing.ensure().catch(() => null))?.plan ?? 'free'
      const room = PLAN_LIMITS[plan].room
      await $fetch(`/api/admin/bio/${username}`, {
        method: 'PUT' as const,
        body: {
          title: personal ? options.title : content.title,
          bio: personal ? options.bio ?? '' : content.bio,
          avatarUrl: personal ? avatarUrl ?? '' : content.avatarUrl,
          blocks: options.blocks ?? content.blocks,
          themeConfig: {
            ...content.themeConfig,
            ...(options.language ? { language: options.language } : {}),
            pageMode: room ? content.themeConfig.pageMode ?? '2d' : '2d',
            roomButton: room ? content.themeConfig.roomButton : false,
            room: content.room,
            fromTemplate: template.id,
            ...(tempAddress ? { tempAddress: true } : {}),
          },
        },
      })
    } else if (tempAddress) {
      await $fetch(`/api/admin/bio/${username}`, { method: 'PUT' as const, body: { themeConfig: { tempAddress: true } } })
    }

    return username
  }

  return { createSite }
}
