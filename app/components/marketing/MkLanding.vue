<template>
  <div class="bg-paper text-ink">
    <!-- ============ HERO ============ -->
    <MarketingMkSection :ruled="false" :padded="false">
      <div class="relative isolate px-5 pb-12 pt-16 sm:px-8 md:pb-16 md:pt-24">
        <MarketingMkHeroBackdrop />
        <div class="grid gap-10 md:grid-cols-[1.25fr_1fr] md:items-center lg:gap-14">
          <div>
            <!-- The mark, alive (the room builds itself, the pearl bounces), in a small label -->
            <!-- A div, not a p: the loader inside is a div -->
            <div class="mk-rise mb-6 inline-flex items-center gap-2.5 rounded-full bg-paper/70 py-1.5 pl-1.5 pr-4 text-sm text-ink-soft ring-1 ring-line backdrop-blur">
              <span aria-hidden="true" class="flex"><AppLoader :size="26" /></span>
              {{ c.hero.eyebrow }}
            </div>
            <!-- "A personal website for creators / cafés / couples / artists":
                 the word changes (no user counts, Linktree's "70M+" isn't ours
                 to claim); screen readers and search engines get all four -->
            <h1 class="mk-rise-solid mk-display text-[40px] sm:text-[52px] lg:text-[60px]">
              <span class="sr-only">{{ h.headline.before }}{{ h.headline.all }}{{ h.headline.after }}</span>
              <span aria-hidden="true">{{ h.headline.before }}<span class="mk-rotator">
                <span
                  v-for="(word, i) in h.headline.words"
                  :key="word"
                  class="mk-accent"
                  :class="i === wordAt ? 'mk-rotator-on' : 'mk-rotator-off'"
                >{{ word }}</span>
              </span>{{ h.headline.after }}</span><br>
              <span class="text-ink-muted">{{ heroLine2[0] }}<span class="mk-accent whitespace-nowrap">{{ c.hero.accent }}</span>{{ heroLine2[1] }}</span>
            </h1>
            <p class="mk-rise-solid mt-6 max-w-xl text-lg leading-relaxed text-ink-soft" style="--rise-delay: 120ms">
              {{ c.hero.lead }}
            </p>
            <div class="mk-rise mt-8 flex flex-col gap-4 sm:flex-row sm:items-center" style="--rise-delay: 300ms">
              <MarketingMkClaimForm place="hero" />
              <MarketingMkButton to="#3d" variant="outline" size="lg" class="sm:ml-1 md:hidden xl:inline-flex">{{ c.hero.explore }}</MarketingMkButton>
            </div>
            <p class="mk-rise mt-4 text-sm text-ink-muted" style="--rise-delay: 380ms">{{ c.hero.note }}</p>
          </div>
          <!-- A person's page, then the same page as a 3D room -->
          <MarketingMkHeroPerson class="mk-rise" style="--rise-delay: 200ms" />
        </div>
      </div>

      <!-- Showcase: switch between worlds -->
      <div class="px-5 pb-16 sm:px-8 md:pb-24">
        <div class="mk-rise-solid rounded-2xl bg-sand p-1.5" style="--rise-delay: 480ms">
          <div class="grid grid-cols-2 gap-1 sm:grid-cols-4" role="tablist" :aria-label="c.hero.worldsLabel">
            <button
              v-for="(world, i) in showcase"
              :key="world.id"
              type="button"
              role="tab"
              :aria-selected="active === i"
              class="flex h-11 items-center justify-center gap-2 rounded-2xl text-sm transition-colors"
              :class="active === i ? 'bg-paper text-ink shadow-[0_1px_2px_rgba(12,11,10,0.06)]' : 'text-ink-muted hover:text-ink'"
              @click="select(i)"
            >
              <MarketingMkOrb :palette="world.orb" :size="12" still />
              {{ world.title }}
            </button>
          </div>
          <div class="relative mt-1.5 aspect-[16/9] overflow-hidden rounded-2xl bg-ink md:aspect-[2/1]">
            <TransitionGroup
              enter-active-class="transition-opacity duration-700"
              enter-from-class="opacity-0"
              leave-active-class="transition-opacity duration-700 absolute inset-0"
              leave-to-class="opacity-0"
            >
              <img
                v-for="(world, i) in showcase"
                v-show="active === i"
                :key="world.id"
                :src="`${world.image}.webp`"
                :srcset="`${world.image}-720.webp 720w, ${world.image}-1080.webp 1080w, ${world.image}.webp 1440w`"
                width="1440"
                height="757"
                sizes="(min-width: 1280px) 1200px, 100vw"
                :alt="c.hero.worldAlt(world.title)"
                class="absolute inset-0 size-full object-cover"
                :loading="i === 0 ? 'eager' : 'lazy'"
                :fetchpriority="i === 0 ? 'high' : 'low'"
              >
            </TransitionGroup>
            <div class="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-gradient-to-t from-black/55 to-transparent p-5 text-white sm:flex-row sm:items-end sm:justify-between md:p-7">
              <div>
                <p class="text-lg font-medium">{{ showcase[active]!.title }}</p>
                <p class="text-sm text-white/75">{{ showcase[active]!.caption }}</p>
              </div>
              <p class="text-xs text-white/60">{{ c.hero.rendered }}</p>
            </div>
          </div>
        </div>
      </div>
    </MarketingMkSection>

    <!-- ============ MADE FOR ============ -->
    <MarketingMkSection :padded="false">
      <div class="flex flex-col gap-2 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p class="text-[15px] text-ink">{{ c.audiences.heading }}</p>
        <MarketingMkButton to="/trends" variant="outline" size="sm" trailing-icon="i-lucide-arrow-right">{{ c.audiences.trending }}</MarketingMkButton>
      </div>
      <div class="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
        <div v-for="(audience, i) in audiences" :key="audience.label" v-reveal="i * 60" class="flex flex-col items-center justify-center gap-2 bg-paper py-8 text-ink-muted">
          <UIcon :name="audience.icon" class="size-5" />
          <span class="text-sm">{{ audience.label }}</span>
        </div>
      </div>
    </MarketingMkSection>

    <!-- ============ TWO WAYS ============ -->
    <MarketingMkSection :title="c.twoWays.title" :description="c.twoWays.description">
      <div class="grid gap-4 md:grid-cols-2">
        <div v-reveal class="flex flex-col rounded-2xl bg-sand p-6 md:p-8">
          <p class="text-sm font-medium text-ink">{{ c.twoWays.site }}</p>
          <p class="mt-1 text-sm text-ink-muted">{{ c.twoWays.siteText }}</p>
          <div class="mt-8 flex flex-1 items-end justify-center">
            <div class="w-[62%] max-w-[260px] overflow-hidden rounded-t-[28px] border-x-[6px] border-t-[6px] border-ink bg-white shadow-[0_20px_50px_rgba(12,11,10,0.15)]">
              <div class="aspect-[3/4] w-full" role="img" :aria-label="c.twoWays.siteAlt">
                <LazySiteTemplateThumbnail hydrate-on-visible sample :template="showcaseTemplate" :scale="0.5" />
              </div>
            </div>
          </div>
        </div>
        <div v-reveal="120" class="flex flex-col rounded-2xl bg-sand p-6 md:p-8">
          <p class="text-sm font-medium text-ink">{{ c.twoWays.world }}</p>
          <p class="mt-1 text-sm text-ink-muted">{{ c.twoWays.worldText }}</p>
          <div class="mt-8 flex flex-1 items-end">
            <img src="/images/landing/sakura.webp" srcset="/images/landing/sakura-720.webp 720w, /images/landing/sakura-1080.webp 1080w, /images/landing/sakura.webp 1440w" width="1440" height="757" sizes="(min-width: 768px) 50vw, 100vw" :alt="c.twoWays.worldAlt" class="aspect-[4/3] w-full rounded-xl object-cover" loading="lazy">
          </div>
        </div>
      </div>
    </MarketingMkSection>

    <!-- ============ TEMPLATES ============ -->
    <MarketingMkSection
      id="templates"
      :eyebrow="c.templates.eyebrow"
      :title="c.templates.title"
      :description="c.templates.description"
    >
      <div class="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
        <article v-for="(template, i) in templates" :key="template.id" v-reveal="(i % 4) * 90" class="group">
          <div class="relative aspect-[3/4] overflow-hidden rounded-2xl bg-sand">
            <div class="absolute inset-x-4 top-4 bottom-0 overflow-hidden rounded-t-xl ring-1 ring-line transition-transform duration-500 group-hover:-translate-y-1">
              <LazySiteTemplateThumbnail hydrate-on-visible sample :template="template" :scale="0.38" />
            </div>
          </div>
          <h3 class="mt-3 text-sm font-medium text-ink">{{ c.templates.names[template.id]?.name ?? template.name }}</h3>
          <p class="mt-0.5 text-xs leading-relaxed text-ink-muted">{{ c.templates.names[template.id]?.description ?? template.description }}</p>
          <!-- Whose page it is: a made-up person, said to be one -->
          <p v-if="samplePeople[template.id]" class="mt-1.5 text-xs text-ink-faint">{{ samplePeople[template.id] }}</p>
        </article>
      </div>
      <div class="mt-10">
        <MarketingMkButton to="/login" trailing-icon="i-lucide-arrow-right" @click="claimClick('templates')">{{ c.templates.cta }}</MarketingMkButton>
      </div>
    </MarketingMkSection>
    <MarketingMkClaimBand v-bind="h.claimBand.templates" place="templates" />

    <!-- ============ 3D ============ -->
    <MarketingMkSection id="3d" :padded="false">
      <div class="grid md:grid-cols-[1fr_1.2fr]">
        <div v-reveal class="px-5 py-16 sm:px-8 md:py-24">
          <p class="mk-eyebrow mb-4">{{ c.worlds.eyebrow }}</p>
          <h2 class="mk-display text-3xl sm:text-4xl md:text-[44px]">{{ c.worlds.title }}</h2>
          <p class="mt-4 max-w-md text-base leading-relaxed text-ink-muted md:text-lg">
            {{ c.worlds.text }}
          </p>
          <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <MarketingMkButton to="/login" trailing-icon="i-lucide-arrow-right" @click="claimClick('worlds')">{{ c.worlds.cta }}</MarketingMkButton>
            <NuxtLink :to="local('/3d-portfolio')" class="text-sm font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">{{ c.worlds.portfolioLink }}</NuxtLink>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-px border-t border-line bg-line md:border-l md:border-t-0">
          <div v-for="(feature, i) in worldFeatures" :key="feature.title" v-reveal="i * 90" class="bg-paper p-6 md:p-8">
            <UIcon :name="feature.icon" class="size-5 text-ink" />
            <p class="mt-4 text-sm font-medium text-ink">{{ feature.title }}</p>
            <p class="mt-1 text-sm leading-relaxed text-ink-muted">{{ feature.text }}</p>
          </div>
        </div>
      </div>
    </MarketingMkSection>
    <MarketingMkClaimBand v-bind="h.claimBand.worlds" place="worlds" />

    <!-- ============ SHARING ============ -->
    <!-- Its QR card (qrcode-generator) loads only once it's near the screen -->
    <LazyMarketingMkShareSection hydrate-on-visible />

    <!-- ============ STATS ============ -->
    <MarketingMkStatsSection />

    <!-- ============ FEATURES AND PLANS ============ -->
    <MarketingMkFeaturePlans />

    <!-- ============ ON A PHONE ============ -->
    <MarketingMkMobileEdit />

    <!-- ============ TRENDS ============ -->
    <MarketingMkSection id="trends" :eyebrow="c.trends.eyebrow" :title="c.trends.title" :description="c.trends.description">
      <div class="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        <MarketingMkTrendCard v-for="(trend, i) in trends" :key="trend.id" v-reveal="(i % 3) * 100" :trend="trend" />
      </div>
      <div class="mt-10">
        <MarketingMkButton to="/trends" variant="outline" trailing-icon="i-lucide-arrow-right">{{ c.trends.all }}</MarketingMkButton>
      </div>
    </MarketingMkSection>

    <!-- ============ HOW IT WORKS ============ -->
    <MarketingMkSection :title="c.steps.title">
      <ol class="grid gap-4 md:grid-cols-3">
        <li v-for="(step, i) in c.steps.items" :key="step.title" v-reveal="i * 110" class="rounded-2xl bg-sand p-6 md:p-8">
          <span class="mk-display text-4xl text-ink-faint">0{{ i + 1 }}</span>
          <p class="mt-6 text-base font-medium text-ink">{{ step.title }}</p>
          <p class="mt-1 text-sm leading-relaxed text-ink-muted">{{ step.text }}</p>
        </li>
      </ol>
    </MarketingMkSection>

    <!-- ============ FAQ ============ -->
    <MarketingMkSection id="faq" :title="c.faq.title">
      <div class="divide-y divide-line border-y border-line">
        <details v-for="(item, i) in c.faq.items" :key="item.q" v-reveal="i * 50" class="group py-5">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-6 text-[15px] text-ink [&::-webkit-details-marker]:hidden">
            {{ item.q }}
            <UIcon name="i-lucide-plus" class="size-4 shrink-0 text-ink-muted transition-transform group-open:rotate-45" />
          </summary>
          <p class="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">{{ item.a }}</p>
        </details>
      </div>
    </MarketingMkSection>

    <!-- ============ CTA ============ -->
    <MarketingMkSection :padded="false">
      <div class="relative overflow-hidden px-5 py-20 text-center sm:px-8 md:py-28">
        <!-- Orbs sit in the margins, clear of the text -->
        <div class="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
          <span class="absolute left-12 top-16"><MarketingMkOrb palette="sakura" :size="120" /></span>
          <span class="absolute bottom-16 left-44"><MarketingMkOrb palette="sunset" :size="56" /></span>
          <span class="absolute right-48 top-14"><MarketingMkOrb palette="lagoon" :size="48" /></span>
          <span class="absolute bottom-14 right-12"><MarketingMkOrb palette="night" :size="130" /></span>
        </div>
        <div v-reveal class="relative">
          <h2 class="mk-display mx-auto max-w-2xl text-4xl sm:text-5xl">{{ c.cta.title }}</h2>
          <p class="mx-auto mt-4 max-w-md text-ink-muted">{{ c.cta.text }}</p>
          <div class="mt-8 flex justify-center">
            <MarketingMkClaimForm place="cta" />
          </div>
        </div>
      </div>
    </MarketingMkSection>
  </div>
</template>

<script setup lang="ts">
import { LANGUAGE_INFO } from '#shared/language'
import { HOME_CLAIM_EVENT, HOME_VERSION, type HomeClaimPlace } from '#shared/analytics'
import { alternateLinks } from '~/data/langPaths'
import { PAGE_TEMPLATES } from '~/data/pageTemplates'
import { TRENDS } from '~/data/trends'
import { HOME_COPY } from '~/data/homeCopy'
import { localizeTemplateContent } from '~/data/templateCopyVi'

// The landing page, in the language of its URL ("/" English, "/vi" Vietnamese)
const { lang, copy: c, local } = useMarketingLang()
// The parts added after lit.link and Linktree (data/homeCopy)
const h = computed(() => HOME_COPY[lang.value])

// The headline's audience word, a new one every 2.6 s; still with reduced motion
const wordAt = ref(0)
let wordTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  wordTimer = setInterval(() => (wordAt.value = (wordAt.value + 1) % h.value.headline.words.length), 2600)
})
onBeforeUnmount(() => wordTimer && clearInterval(wordTimer))

// Sign-up buttons count with the claim boxes (shared/analytics, home_claim)
const claimClick = (place: HomeClaimPlace) =>
  useAnalytics().track(HOME_CLAIM_EVENT, { place, result: 'button', lang: lang.value, home: HOME_VERSION })

// The hero's second line around its highlighted words ("3D world")
const heroLine2 = computed(() => {
  const { line2, accent } = c.value.hero
  const at = line2.indexOf(accent)
  return at < 0 ? [line2, ''] : [line2.slice(0, at), line2.slice(at + accent.length)]
})

// ---------- SEO ----------
const SITE_URL = 'https://perlink.to'
const pageUrl = computed(() => `${SITE_URL}${lang.value === 'en' ? '' : local('/')}`)

useSeoMeta({
  title: () => c.value.meta.title,
  description: () => c.value.meta.description,
  ogTitle: () => c.value.meta.title,
  ogDescription: () => c.value.meta.description,
  ogUrl: () => pageUrl.value,
  ogType: 'website',
  ogSiteName: 'Perlink',
  ogLocale: () => LANGUAGE_INFO[lang.value].og,
  ogImage: `${SITE_URL}/images/og.jpg`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  twitterCard: 'summary_large_image',
  twitterSite: X_HANDLE,
  twitterTitle: () => c.value.meta.title,
  twitterDescription: () => c.value.meta.description,
  twitterImage: `${SITE_URL}/images/og.jpg`,
})

useHead({
  htmlAttrs: { lang: () => LANGUAGE_INFO[lang.value].html },
  link: () => [
    { rel: 'canonical', href: pageUrl.value },
    // Tell search engines both languages are the same page
    ...alternateLinks('/'),
  ],
  script: () => [
    {
      type: 'application/ld+json',
      innerHTML: jsonLd([
        perlinkWebsite(),
        perlinkOrganization(c.value.meta.description),
        perlinkApp(c.value.meta.description),
      ]),
    },
  ],
})

// Visitors who come in through /vi get the dashboard in Vietnamese too
const { locale, setLocale } = useI18n()
onMounted(() => {
  if (lang.value !== 'en' && locale.value !== lang.value) setLocale(lang.value)
})

// ---------- Content ----------
// Sky island leads (the first is shown, and loaded, at once); the night city last
const SHOWCASE = [
  { id: 'island', image: '/images/landing/island', orb: 'lagoon' as const },
  { id: 'sakura', image: '/images/landing/sakura', orb: 'sakura' as const },
  { id: 'mars', image: '/images/landing/mars', orb: 'mars' as const },
  { id: 'city', image: '/images/landing/city-night', orb: 'night' as const },
] as const
const showcase = computed(() => SHOWCASE.map(world => ({ ...world, ...c.value.showcase[world.id] })))
const active = ref(0)
let timer: ReturnType<typeof setInterval> | undefined
function select(i: number) {
  active.value = i
  // A manual pick stops the slideshow
  if (timer) clearInterval(timer)
}
onMounted(() => {
  timer = setInterval(() => (active.value = (active.value + 1) % SHOWCASE.length), 5000)
})
onBeforeUnmount(() => timer && clearInterval(timer))

const audiences = computed(() => [
  { label: c.value.audiences.items.creators, icon: 'i-lucide-video' },
  { label: c.value.audiences.items.restaurants, icon: 'i-lucide-utensils' },
  { label: c.value.audiences.items.cafes, icon: 'i-lucide-coffee' },
  { label: c.value.audiences.items.hotels, icon: 'i-lucide-bed-double' },
  { label: c.value.audiences.items.portfolios, icon: 'i-lucide-palette' },
  { label: c.value.audiences.items.events, icon: 'i-lucide-calendar-heart' },
])

const templates = PAGE_TEMPLATES.slice(0, 8)
// "Sample: Mia Laurent, product designer" under each template with a sample person or place
const samplePeople = computed<Record<string, string>>(() => Object.fromEntries(templates.flatMap((template) => {
  const job = h.value.jobs[template.id]
  return job ? [[template.id, h.value.sampleOf(localizeTemplateContent(template.build(), lang.value).title, job)]] : []
})))
const showcaseTemplate = PAGE_TEMPLATES.find(t => t.id === 'restaurant')!

const worldFeatures = computed(() => {
  const f = c.value.worlds.features
  return [
    { icon: 'i-lucide-mountain-snow', ...f.lands },
    { icon: 'i-lucide-sun-moon', ...f.daynight },
    { icon: 'i-lucide-armchair', ...f.objects },
    { icon: 'i-lucide-mouse-pointer-click', ...f.clickable },
  ]
})

const trends = TRENDS.slice(0, 6)
</script>

<style>
/* "3D world": heavier, in the brand blue */
.mk-accent {
  font-weight: 600;
  color: var(--color-perlink-blue);
}

/* The headline's changing word: every word in one grid cell, so the line
   keeps the width of the longest and nothing below it moves */
.mk-rotator {
  display: inline-grid;
}
.mk-rotator > span {
  grid-area: 1 / 1;
  white-space: nowrap;
  transition: opacity 0.5s ease, transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}
.mk-rotator-off {
  opacity: 0;
  transform: translateY(0.3em);
}
@media (prefers-reduced-motion: reduce) {
  .mk-rotator > span { transition: none; }
}
</style>
