<template>
  <!-- perlink.to/showcase: pages whose owners said yes to being listed (their
       site's settings). Starts empty, and says so: no made-up entries -->
  <div class="bg-paper text-ink">
    <MarketingMkSection :ruled="false" :eyebrow="s.eyebrow" :title="s.title" :description="s.description">
      <div v-if="sites.length" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <a
          v-for="(site, i) in sites"
          :key="site.username"
          v-reveal="(i % 3) * 80"
          :href="`/${site.username}`"
          class="group flex flex-col overflow-hidden rounded-2xl bg-sand ring-1 ring-line transition hover:ring-ink/30"
        >
          <div class="relative aspect-[16/9] overflow-hidden" :style="{ background: site.background ?? (site.color ? `color-mix(in srgb, ${site.color} 28%, #F3EFEA)` : '#EDE8E1') }">
            <img v-if="site.roomPosterUrl" :src="site.roomPosterUrl" alt="" class="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy">
            <span v-if="site.roomPosterUrl" class="absolute left-3 top-3 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white">{{ s.room }}</span>
            <div class="absolute -bottom-7 left-5 size-14 overflow-hidden rounded-full bg-paper ring-4 ring-sand">
              <img v-if="site.avatarUrl" :src="site.avatarUrl" alt="" class="size-full object-cover" loading="lazy">
              <span v-else class="flex size-full items-center justify-center text-lg font-semibold" :style="{ color: site.color ?? '#1C1A17' }">{{ site.title.charAt(0).toUpperCase() }}</span>
            </div>
          </div>
          <div class="flex flex-1 flex-col px-5 pb-5 pt-9">
            <p class="truncate text-[15px] font-medium text-ink">{{ site.title }}</p>
            <p class="truncate text-xs text-ink-muted">perlink.to/{{ site.username }}</p>
            <p v-if="site.bio" class="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-soft">{{ site.bio }}</p>
            <span class="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-ink">
              {{ s.visit }}
              <UIcon name="i-lucide-arrow-up-right" class="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </div>
        </a>
      </div>

      <!-- Nobody listed yet: what the page is for and how to be first -->
      <div v-else class="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <div class="relative overflow-hidden rounded-2xl bg-sand p-6 md:p-10">
          <!-- Empty frames waiting for pages -->
          <div class="grid grid-cols-3 gap-3" aria-hidden="true">
            <div v-for="n in 6" :key="n" class="flex aspect-[3/4] flex-col items-center gap-2 rounded-xl border border-dashed border-ink/15 bg-paper/50 p-3 pt-5">
              <span class="size-8 rounded-full bg-ink/[0.06]" />
              <span class="h-1.5 w-2/3 rounded-full bg-ink/[0.06]" />
              <span class="mt-1 h-4 w-full rounded-md bg-ink/[0.05]" />
              <span class="h-4 w-full rounded-md bg-ink/[0.05]" />
            </div>
          </div>
          <div class="mt-8">
            <p class="text-lg font-medium text-ink">{{ s.emptyTitle }}</p>
            <p class="mt-1 max-w-md text-sm leading-relaxed text-ink-muted">{{ s.emptyText }}</p>
          </div>
        </div>
        <div class="flex flex-col rounded-2xl bg-paper p-6 ring-1 ring-line md:p-10">
          <p class="text-[15px] font-medium text-ink">{{ s.howTitle }}</p>
          <ol class="mt-5 flex flex-col gap-4">
            <li v-for="(step, i) in s.how" :key="step" class="flex items-center gap-3 text-sm text-ink-soft">
              <span class="flex size-7 shrink-0 items-center justify-center rounded-full bg-sand text-xs font-semibold text-ink">{{ i + 1 }}</span>
              {{ step }}
            </li>
          </ol>
          <div class="mt-auto pt-8">
            <MarketingMkButton to="/dashboard/new" trailing-icon="i-lucide-arrow-right">{{ s.start }}</MarketingMkButton>
          </div>
        </div>
      </div>
      <p class="mt-6 text-xs text-ink-muted">{{ s.note }}</p>
    </MarketingMkSection>
  </div>
</template>

<script setup lang="ts">
import { LANGUAGE_INFO } from '#shared/language'
import { alternateLinks } from '~/data/langPaths'
import { HOME_COPY } from '~/data/homeCopy'
import type { ShowcaseSite } from '#shared/showcase'

const { lang, local } = useMarketingLang()
const s = computed(() => HOME_COPY[lang.value].showcase)

const { data } = await useFetch<{ sites: ShowcaseSite[] }>('/api/showcase', { key: 'showcase' })
const sites = computed(() => data.value?.sites ?? [])

const SITE_URL = 'https://perlink.to'
const pageUrl = computed(() => `${SITE_URL}${local('/showcase')}`)
useSeoMeta({
  title: () => `${s.value.metaTitle} | Perlink`,
  description: () => s.value.metaDescription,
  ogTitle: () => s.value.metaTitle,
  ogDescription: () => s.value.metaDescription,
  ogUrl: () => pageUrl.value,
  ogImage: `${SITE_URL}/images/og.jpg`,
  // An empty list is a thin page: kept out of search until someone is on it
  robots: () => (sites.value.length ? 'index, follow' : 'noindex, follow'),
})
useHead({
  htmlAttrs: { lang: () => LANGUAGE_INFO[lang.value].html },
  link: () => [{ rel: 'canonical', href: pageUrl.value }, ...alternateLinks('/showcase')],
})
useSyncLocaleFromPage(lang)
</script>
