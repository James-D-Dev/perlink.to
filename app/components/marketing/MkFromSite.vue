<template>
  <!-- For someone who tapped "Made with Perlink" on a site: the story goes on
       from that site (whose page it was, and the template it was made from) -->
  <div v-if="from && !closed" class="border-b border-line bg-sand/70">
    <div class="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-5 sm:px-8">
      <div class="flex min-w-0 flex-1 items-start gap-3">
        <AppLogo variant="mark" :size="36" class="shrink-0" />
        <div class="min-w-0">
          <p class="font-semibold text-ink">{{ siteT(lang, 'fromSiteTitle', { site: from.site }) }}</p>
          <p class="text-sm text-ink-soft">{{ siteT(lang, 'fromSiteLead') }}</p>
        </div>
        <button
          type="button"
          class="-mr-2 -mt-1 ml-auto flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-black/5 hover:text-ink sm:hidden"
          :aria-label="siteT(lang, 'fromSiteClose')"
          @click="close"
        >
          <UIcon name="i-lucide-x" class="size-4" />
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <MarketingMkButton :to="startLink" size="sm" trailing-icon="i-lucide-arrow-right" @click="track('start')">
          {{ from.template ? siteT(lang, 'fromSiteSameTemplate') : siteT(lang, 'makeYoursFree') }}
        </MarketingMkButton>
        <MarketingMkButton v-if="from.template" :to="`/templates/${from.template}`" size="sm" variant="ghost" icon="i-lucide-eye" @click="track('preview')">
          {{ siteT(lang, 'fromSitePreview') }}
        </MarketingMkButton>
        <button
          type="button"
          class="hidden size-9 items-center justify-center rounded-full text-ink-muted transition hover:bg-black/5 hover:text-ink sm:flex"
          :aria-label="siteT(lang, 'fromSiteClose')"
          @click="close"
        >
          <UIcon name="i-lucide-x" class="size-4" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BADGE_MEDIUM, TEMPLATE_ID } from '#shared/signupSource'
import { SITE_LANGUAGES, siteT, type SiteLanguage } from '~/utils/siteI18n'

// Read from the badge's link (components/site/SiteMadeWith): ?utm_source=site
// &utm_medium=badge|room-badge&utm_campaign=<site>&tpl=<template>&hl=<lang>.
// Kept for the visit, so it stays while they look around the other pages.
interface FromSite { site: string; template: string | null; lang: SiteLanguage | null }
const from = useState<FromSite | null>('from-site', () => null)
const closed = useState('from-site-closed', () => false)

const route = useRoute()
const { lang: pageLang } = useMarketingLang()
const { loggedIn } = useUserSession()

const one = (value: unknown) => (Array.isArray(value) ? value[0] : value)
function read() {
  const q = route.query
  const medium = one(q.utm_medium)
  const site = one(q.utm_campaign)
  if (one(q.utm_source) !== 'site' || !Object.values(BADGE_MEDIUM).includes(medium as never)) return
  if (typeof site !== 'string' || !/^[\w-]{1,60}$/.test(site)) return
  const tpl = one(q.tpl)
  const hl = one(q.hl)
  from.value = {
    site,
    template: typeof tpl === 'string' && TEMPLATE_ID.test(tpl) ? tpl : null,
    lang: SITE_LANGUAGES.some(item => item.code === hl) ? (hl as SiteLanguage) : null,
  }
  useAnalytics().track('from_site_banner', { action: 'shown', site, medium: String(medium), template: from.value.template ?? undefined })
}
// After mounting: pages may be served from a cache without their query
onMounted(() => {
  if (!from.value) read()
})

// The site's language, or else the page's
const lang = computed<SiteLanguage>(() => from.value?.lang ?? pageLang.value)

// Straight into "new site", with the template picked; sign in first if needed
const startLink = computed(() => {
  const target = from.value?.template ? `/dashboard/new?template=${encodeURIComponent(from.value.template)}` : '/dashboard/new'
  return loggedIn.value ? target : `/login?redirect=${encodeURIComponent(target)}`
})

function track(action: 'start' | 'preview' | 'close') {
  useAnalytics().track('from_site_banner', { action, site: from.value?.site, template: from.value?.template ?? undefined })
}
function close() {
  closed.value = true
  track('close')
}
</script>
