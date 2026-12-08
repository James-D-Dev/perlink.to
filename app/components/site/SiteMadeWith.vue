<template>
  <!-- "Made with Perlink" on live sites (see showsBranding): every
       visitor is a chance to make their own. Absolute link, so it also works
       on custom domains; tagged (shared/signupSource) so signups from it are
       counted, and carries the site's template so the page it opens can offer it -->
  <a
    v-if="variant === 'card'"
    :href="href"
    target="_blank"
    rel="noopener"
    class="group flex w-full max-w-sm items-center gap-3 rounded-2xl bg-white/90 p-3 text-left text-[#0c0b0a] shadow-sm ring-1 ring-black/5 backdrop-blur transition hover:-translate-y-0.5 hover:bg-white hover:shadow-md"
  >
    <AppLogo variant="mark" :size="44" class="shrink-0" />
    <span class="min-w-0 flex-1">
      <span class="flex items-baseline gap-[0.3em] text-sm font-semibold" :aria-label="siteT(lang, 'madeWith')">
        <span v-if="before">{{ before }}</span>
        <AppLogo :size="20" :style="onBaseline(20)" />
        <span v-if="after">{{ after }}</span>
      </span>
      <span class="mt-0.5 block text-xs leading-snug text-black/55">{{ siteT(lang, 'madeWithCta') }}</span>
    </span>
    <!-- The invitation, said plainly: a small dark button -->
    <span class="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#0c0b0a] px-3 py-1.5 text-xs font-semibold text-white transition group-hover:bg-black">
      {{ siteT(lang, 'makeYoursFree') }}
      <UIcon name="i-lucide-arrow-up-right" class="size-3.5 transition group-hover:-translate-y-px group-hover:translate-x-px" />
    </span>
  </a>

  <a
    v-else
    :href="href"
    target="_blank"
    rel="noopener"
    :title="siteT(lang, 'madeWithCta')"
    :aria-label="`${siteT(lang, 'madeWith')}. ${siteT(lang, 'makeYoursFree')}`"
    class="group pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full bg-black/35 pl-3.5 pr-3 text-xs font-medium text-white shadow-lg ring-1 ring-white/15 backdrop-blur-xl transition hover:bg-black/50"
  >
    <!-- Words and logo share a baseline (see onBaseline) -->
    <span class="inline-flex items-baseline gap-1.5">
      <span v-if="before">{{ before }}</span>
      <AppLogo :size="17" inverted :style="onBaseline(17)" />
      <span v-if="after">{{ after }}</span>
    </span>
    <!-- Over the room it stays small: the invitation after a hairline -->
    <span class="h-3.5 w-px bg-white/25" aria-hidden="true" />
    <span class="text-white/85 transition group-hover:text-white">{{ siteT(lang, 'makeYoursFree') }}</span>
    <UIcon name="i-lucide-arrow-up-right" class="size-3.5 text-white/60 transition group-hover:text-white" />
  </a>
</template>

<script setup lang="ts">
import { PREFIXED_LANGUAGES } from '#shared/language'
import { BADGE_MEDIUM, TEMPLATE_ID } from '#shared/signupSource'
import { siteT, type SiteLanguage } from '~/utils/siteI18n'

const props = withDefaults(defineProps<{
  username: string
  lang?: SiteLanguage
  /** card: under a 2D page; pill: over the 3D room */
  variant?: 'card' | 'pill'
  /** The template the site was made from, if known */
  template?: string | null
}>(), {
  lang: 'en',
  variant: 'card',
  template: null,
})

// The brand name in the sentence is drawn as the logo
const parts = computed(() => siteT(props.lang, 'madeWith').split('Perlink'))
const before = computed(() => parts.value[0]?.trim() ?? '')
const after = computed(() => parts.value.slice(1).join('Perlink').trim())

// The wordmark is drawn 0.82 of `size` high, with its baseline 14.5% up from
// the drawing's bottom (viewBox -855…145). In a baseline row the drawing's
// bottom lands on the text's baseline, so it is moved down by that 14.5%
// (measured on a live site: the two baselines then meet)
const onBaseline = (size: number) => ({ transform: `translateY(${(size * 0.82 * 0.145).toFixed(2)}px)` })

// From a 3D room, to the page about 3D portfolios; from a page, to the home
// page. Both in the site's language where Perlink has one.
const isPrefixed = (lang: SiteLanguage) => (PREFIXED_LANGUAGES as readonly string[]).includes(lang)
const portfolioPage = (lang: SiteLanguage) => {
  if (lang === 'vi') return '/vi/portfolio-3d'
  if (isPrefixed(lang)) return `/${lang}/3d-portfolio`
  return '/3d-portfolio'
}
const homePage = (lang: SiteLanguage) => (lang === 'vi' || isPrefixed(lang) ? `/${lang}` : '/')
const target = computed(() => (props.variant === 'pill' ? portfolioPage(props.lang) : homePage(props.lang)))

// utm_* say where the visit came from (plugins/signup-source, affiliate);
// tpl and hl let the page opened say "made like <site>" in the site's
// language and offer the same template (marketing/MkFromSite)
const href = computed(() => {
  const params = new URLSearchParams({
    utm_source: 'site',
    utm_medium: props.variant === 'pill' ? BADGE_MEDIUM.room : BADGE_MEDIUM.page,
    utm_campaign: props.username,
  })
  if (props.template && TEMPLATE_ID.test(props.template)) params.set('tpl', props.template)
  if (props.lang !== 'en') params.set('hl', props.lang)
  return `https://perlink.to${target.value}?${params}`
})
</script>
