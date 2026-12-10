<template>
  <!-- Stats per page and per link, as the dashboard shows them, with made-up
       numbers that say so (Linktree shows big numbers; ours are labelled
       examples, never results) -->
  <MarketingMkSection id="stats" :eyebrow="h.stats.eyebrow" :title="h.stats.title" :description="h.stats.description">
    <div class="relative rounded-2xl bg-sand p-4 sm:p-6 md:p-8">
      <p class="mb-4 inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1 text-xs font-medium text-ink ring-1 ring-line">
        <UIcon name="i-lucide-info" class="size-3.5" />
        {{ h.stats.example }} · {{ h.stats.period }}
      </p>
      <!-- Big numbers for the page -->
      <div class="grid gap-3 sm:grid-cols-3">
        <div v-for="(tile, i) in tiles" :key="tile.label" v-reveal="i * 80" class="rounded-2xl bg-paper p-5 ring-1 ring-line">
          <p class="text-sm text-ink-muted">{{ tile.label }}</p>
          <p class="mk-display mt-2 text-5xl tabular-nums text-ink md:text-6xl">{{ format(tile.value) }}</p>
          <!-- A week, as bars -->
          <div class="mt-4 flex h-10 items-end gap-1" aria-hidden="true">
            <span v-for="(bar, b) in tile.week" :key="b" class="flex-1 rounded-sm bg-ink/80" :style="{ height: `${bar}%`, opacity: b === tile.week.length - 1 ? 1 : 0.35 }" />
          </div>
        </div>
      </div>
      <!-- Per link and per source -->
      <div class="mt-3 grid gap-3 md:grid-cols-2">
        <div v-for="list in lists" :key="list.title" v-reveal class="rounded-2xl bg-paper p-5 ring-1 ring-line">
          <p class="text-sm font-medium text-ink">{{ list.title }}</p>
          <ul class="mt-4 flex flex-col gap-3">
            <li v-for="row in list.rows" :key="row.label" class="text-sm">
              <div class="flex items-center justify-between gap-3">
                <span class="text-ink-soft">{{ row.label }}</span>
                <span class="tabular-nums font-medium text-ink">{{ format(row.value) }}</span>
              </div>
              <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand" aria-hidden="true">
                <div class="h-full rounded-full bg-perlink-blue" :style="{ width: `${(row.value / list.max) * 100}%` }" />
              </div>
            </li>
          </ul>
        </div>
      </div>
      <p class="mt-4 text-xs text-ink-muted">{{ h.stats.note }}</p>
    </div>
  </MarketingMkSection>
</template>

<script setup lang="ts">
import { HOME_COPY } from '~/data/homeCopy'
import { LANGUAGE_INFO } from '#shared/language'

const { lang } = useMarketingLang()
const h = computed(() => HOME_COPY[lang.value])
const format = (n: number) => n.toLocaleString(LANGUAGE_INFO[lang.value].html)

// Example numbers (a small café's week), the same in every language
const tiles = computed(() => [
  { label: h.value.stats.views, value: 2418, week: [40, 52, 48, 61, 58, 83, 100] },
  { label: h.value.stats.visitors, value: 1906, week: [38, 50, 47, 60, 55, 80, 100] },
  { label: h.value.stats.clicks, value: 731, week: [30, 44, 41, 66, 52, 78, 100] },
])
const lists = computed(() => {
  const links = [312, 207, 138, 74]
  const sources = [884, 517, 296, 209]
  return [
    { title: h.value.stats.linksTitle, max: links[0]!, rows: h.value.stats.links.map((label, i) => ({ label, value: links[i]! })) },
    { title: h.value.stats.sourcesTitle, max: sources[0]!, rows: h.value.stats.sources.map((label, i) => ({ label, value: sources[i]! })) },
  ]
})
</script>
