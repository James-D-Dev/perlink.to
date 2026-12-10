<template>
  <footer class="border-t border-line bg-paper">
    <div class="mx-auto max-w-6xl border-x border-line px-5 py-14 sm:px-8">
      <div class="grid gap-10 sm:grid-cols-2 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div class="max-w-xs">
          <AppLogo :size="26" />
          <p class="mt-4 text-sm leading-relaxed text-ink-muted">
            {{ copy.footer.tagline }}
          </p>
        </div>
        <div v-for="column in columns" :key="column.title">
          <p class="mb-4 text-sm font-medium text-ink">{{ column.title }}</p>
          <ul class="space-y-2.5">
            <li v-for="link in column.links" :key="link.label">
              <NuxtLink :to="link.to" class="text-sm text-ink-muted transition-colors hover:text-ink">{{ link.label }}</NuxtLink>
            </li>
          </ul>
        </div>
      </div>
    </div>
    <div class="border-t border-line">
      <div class="mx-auto flex max-w-6xl flex-col gap-2 border-x border-line px-5 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>© {{ year }} Perlink. {{ copy.footer.rights }}</p>
        <div class="flex items-center gap-4">
          <p>{{ copy.footer.contact }}: <a :href="`mailto:${SUPPORT_EMAIL}`" class="hover:text-ink">{{ SUPPORT_EMAIL }}</a></p>
          <a :href="X_URL" target="_blank" rel="me noopener" aria-label="Perlink on X" title="Perlink on X" class="inline-flex size-5 items-center justify-center transition-colors hover:text-ink">
            <UIcon name="i-simple-icons-x" class="size-3.5" />
          </a>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { ABOUT_PAIR, GUIDES } from '~/data/guides'
import { USE_CASES } from '~/data/useCases'
import { COMPARE_TOPICS } from '~/data/compare'
import { HOME_COPY } from '~/data/homeCopy'

const year = new Date().getFullYear()

const { copy, anchor, lang, local } = useMarketingLang()
const columns = computed(() => {
  const f = copy.value.footer
  return [
    {
      title: f.product,
      links: [
        { label: f.templates, to: local('/templates') },
        { label: f.worlds, to: anchor('3d') },
        { label: f.trends, to: '/trends' },
        { label: f.pricing, to: '/pricing' },
      ],
    },
    {
      title: f.resources,
      links: [
        { label: f.start, to: '/login' },
        { label: f.portfolio3d, to: local('/3d-portfolio') },
        { label: f.roomPacks, to: '/3d-room-packs' },
        { label: f.faq, to: anchor('faq') },
        { label: f.affiliates, to: local('/affiliates') },
        { label: HOME_COPY[lang.value].showcase.eyebrow, to: local('/showcase') },
        ...GUIDES.map(guide => ({ label: guide[lang.value].title, to: local(guide.path.en) })),
        // Comparisons are in English and Vietnamese only
        ...COMPARE_TOPICS.map(topic => (lang.value === 'vi' ? { label: topic.vi.eyebrow, to: topic.path.vi } : { label: topic.en.eyebrow, to: topic.path.en })),
        { label: f.about, to: local(ABOUT_PAIR[0]) },
      ],
    },
    {
      title: f.make,
      links: USE_CASES.map(item => ({ label: item[lang.value].label, to: local(item.path.en) })),
    },
    {
      title: f.legal,
      links: [
        { label: f.terms, to: '/terms' },
        { label: f.privacy, to: '/privacy' },
        { label: f.cookies, to: '/cookie-notice' },
        { label: f.refund, to: '/refund' },
        { label: f.report, to: '/report' },
      ],
    },
  ]
})
</script>
