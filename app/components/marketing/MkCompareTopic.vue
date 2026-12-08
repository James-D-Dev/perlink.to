<template>
  <div class="bg-paper text-ink">
    <MarketingMkSection :ruled="false">
      <nav class="mb-8 text-sm text-ink-muted" :aria-label="more.breadcrumb">
        <NuxtLink :to="home" class="hover:text-ink">Perlink</NuxtLink>
        <span class="mx-2" aria-hidden="true">/</span>
        <span>{{ text.eyebrow }}</span>
      </nav>
      <div class="max-w-3xl">
        <p class="mk-eyebrow mb-4">{{ text.eyebrow }} · {{ more.read(topic.readMinutes) }}</p>
        <h1 class="mk-display text-[40px] sm:text-6xl">{{ text.title }}</h1>
        <p class="mt-5 text-lg leading-relaxed text-ink-muted">{{ text.intro }}</p>
        <p class="mt-4 text-sm text-ink-muted">
          {{ more.by }} <NuxtLink :to="aboutPath" class="underline decoration-line underline-offset-4 hover:text-ink">Perlink</NuxtLink>
          · {{ more.updated }} <time :datetime="topic.updated">{{ updatedLabel }}</time>
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <MarketingMkButton to="/login" trailing-icon="i-lucide-arrow-right">{{ more.start }}</MarketingMkButton>
          <MarketingMkButton :to="pricingPath" variant="outline">{{ more.pricing }}</MarketingMkButton>
        </div>
      </div>
    </MarketingMkSection>

    <!-- Side by side, first: what most readers came for -->
    <MarketingMkSection v-if="text.table" :title="text.table.title">
      <div class="overflow-x-auto rounded-2xl ring-1 ring-line">
        <table class="w-full min-w-[560px] text-left text-sm">
          <thead class="bg-sand text-ink">
            <tr>
              <th v-for="(column, i) in text.table.columns" :key="i" scope="col" class="px-4 py-3 font-medium sm:px-6">{{ column }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="row in text.table.rows" :key="row[0]">
              <th scope="row" class="px-4 py-3 align-top font-normal text-ink sm:px-6">{{ row[0] }}</th>
              <td class="px-4 py-3 align-top text-ink sm:px-6">{{ row[1] }}</td>
              <td class="px-4 py-3 align-top text-ink-muted sm:px-6">{{ row[2] }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="text.table.note" class="mt-3 text-xs text-ink-muted">{{ text.table.note }}</p>
    </MarketingMkSection>

    <!-- The article -->
    <MarketingMkSection>
      <article class="max-w-3xl">
        <section v-for="(section, i) in text.sections" :key="section.title" :class="i > 0 && 'mt-14'">
          <h2 class="mk-display text-2xl sm:text-3xl">{{ section.title }}</h2>
          <p v-for="(paragraph, j) in section.paragraphs" :key="j" class="mt-4 text-base leading-relaxed text-ink-muted">{{ paragraph }}</p>
          <ul v-if="section.bullets" class="mt-4 space-y-2.5">
            <li v-for="bullet in section.bullets" :key="bullet" class="flex gap-3 text-base leading-relaxed text-ink-muted">
              <UIcon name="i-lucide-check" class="mt-1 size-4 shrink-0 text-tint" />
              <span>{{ bullet }}</span>
            </li>
          </ul>
        </section>
      </article>
    </MarketingMkSection>

    <!-- Starting points -->
    <MarketingMkSection :title="more.templatesTitle" :description="more.templatesText">
      <div class="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
        <NuxtLink v-for="template in templates" :key="template.id" :to="`/templates/${template.id}`" class="group block">
          <div class="relative aspect-[3/4] overflow-hidden rounded-2xl bg-sand">
            <div class="absolute inset-x-4 top-4 bottom-0 overflow-hidden rounded-t-xl ring-1 ring-line transition-transform duration-500 group-hover:-translate-y-1">
              <LazySiteTemplateThumbnail hydrate-on-visible sample :template="template" :scale="0.38" />
            </div>
          </div>
          <h3 class="mt-3 text-sm font-medium text-ink">{{ copy.templates.names[template.id]?.name ?? template.name }}</h3>
        </NuxtLink>
      </div>
    </MarketingMkSection>

    <!-- Questions -->
    <MarketingMkSection :title="more.faqTitle">
      <div class="divide-y divide-line border-y border-line">
        <details v-for="item in text.faq" :key="item.q" class="group py-5">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-6 text-[15px] text-ink [&::-webkit-details-marker]:hidden">
            {{ item.q }}
            <UIcon name="i-lucide-plus" class="size-4 shrink-0 text-ink-muted transition-transform group-open:rotate-45" />
          </summary>
          <p class="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">{{ item.a }}</p>
        </details>
      </div>
    </MarketingMkSection>

    <!-- Start, and the other comparisons -->
    <MarketingMkSection>
      <div class="max-w-2xl">
        <h2 class="mk-display text-3xl sm:text-4xl">{{ text.ctaTitle }}</h2>
        <p class="mt-4 text-base leading-relaxed text-ink-muted md:text-lg">{{ text.ctaText }}</p>
        <div class="mt-8">
          <MarketingMkClaimForm topic="link-in-bio" />
        </div>
      </div>
      <template v-if="others.length">
        <p class="mt-14 text-sm font-medium text-ink">{{ more.related }}</p>
        <ul class="mt-4 flex flex-wrap gap-2">
          <li v-for="other in others" :key="other.id">
            <NuxtLink :to="other.path[lang]" class="inline-flex rounded-full bg-sand px-4 py-2 text-sm text-ink transition-colors hover:bg-line">{{ other[lang].eyebrow }}</NuxtLink>
          </li>
        </ul>
      </template>
    </MarketingMkSection>
  </div>
</template>

<script setup lang="ts">
import { ABOUT_PAIR } from '~/data/guides'
import { PAGE_TEMPLATES } from '~/data/pageTemplates'
import { COMPARE_TOPICS, type CompareTopic } from '~/data/compare'

// A comparison page (data/compare): Perlink next to a tool people search for
// by name, the table first, then the honest long answer
const props = defineProps<{ topic: CompareTopic }>()

// Comparison pages exist in English and Vietnamese only
const { lang: pageLang, home, copy } = useMarketingLang()
const lang = computed<'en' | 'vi'>(() => (pageLang.value === 'vi' ? 'vi' : 'en'))
const topic = computed(() => props.topic)
const text = computed(() => topic.value[lang.value])
const others = computed(() => COMPARE_TOPICS.filter(item => item.id !== topic.value.id))
const templates = computed(() => topic.value.templates.map(id => PAGE_TEMPLATES.find(item => item.id === id)).filter(item => !!item))
const aboutPath = computed(() => (lang.value === 'vi' ? ABOUT_PAIR[1] : ABOUT_PAIR[0]))
const pricingPath = '/pricing'

const MORE = {
  en: {
    breadcrumb: 'Breadcrumb',
    read: (n: number) => `${n} min read`,
    by: 'By',
    updated: 'Updated',
    start: 'Start free',
    pricing: 'See Perlink’s prices',
    templatesTitle: 'Templates to start from',
    templatesText: 'Every template comes with sample content, a matching theme and a 3D room.',
    faqTitle: 'Questions',
    related: 'More comparisons',
  },
  vi: {
    breadcrumb: 'Đường dẫn',
    read: (n: number) => `${n} phút đọc`,
    by: 'Bởi',
    updated: 'Cập nhật',
    start: 'Bắt đầu miễn phí',
    pricing: 'Xem bảng giá Perlink',
    templatesTitle: 'Mẫu để bắt đầu',
    templatesText: 'Mỗi mẫu có sẵn nội dung mẫu, giao diện phù hợp và một phòng 3D.',
    faqTitle: 'Câu hỏi',
    related: 'So sánh khác',
  },
}
const more = computed(() => MORE[lang.value])
const updatedLabel = computed(() =>
  new Date(`${topic.value.updated}T00:00:00Z`).toLocaleDateString(lang.value === 'vi' ? 'vi-VN' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }),
)

// ---------- SEO ----------
const pageUrl = computed(() => `${PERLINK_URL}${topic.value.path[lang.value]}`)
useSeoMeta({
  title: () => text.value.seoTitle,
  description: () => text.value.description,
  ogTitle: () => text.value.seoTitle,
  ogDescription: () => text.value.description,
  ogUrl: () => pageUrl.value,
  ogType: 'article',
  ogSiteName: 'Perlink',
  ogImage: `${PERLINK_URL}/images/og.jpg`,
  twitterCard: 'summary_large_image',
  twitterSite: X_HANDLE,
  articleModifiedTime: () => topic.value.updated,
})
useHead({
  htmlAttrs: { lang: () => lang.value },
  link: () => [
    { rel: 'canonical', href: pageUrl.value },
    { rel: 'alternate', hreflang: 'en', href: `${PERLINK_URL}${topic.value.path.en}` },
    { rel: 'alternate', hreflang: 'vi', href: `${PERLINK_URL}${topic.value.path.vi}` },
    { rel: 'alternate', hreflang: 'x-default', href: `${PERLINK_URL}${topic.value.path.en}` },
  ],
  script: () => [{
    type: 'application/ld+json',
    innerHTML: jsonLd([
      perlinkOrganization(),
      {
        '@type': 'Article',
        '@id': `${pageUrl.value}#article`,
        headline: text.value.title,
        description: text.value.description,
        inLanguage: lang.value,
        url: pageUrl.value,
        mainEntityOfPage: pageUrl.value,
        image: `${PERLINK_URL}/images/og.jpg`,
        datePublished: topic.value.updated,
        dateModified: topic.value.updated,
        author: { '@id': PERLINK_ORG_ID },
        publisher: { '@id': PERLINK_ORG_ID },
        about: { '@id': PERLINK_APP_ID },
      },
      {
        '@type': 'FAQPage',
        '@id': `${pageUrl.value}#faq`,
        mainEntity: text.value.faq.map(item => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })),
      },
      breadcrumbs([
        { name: 'Perlink', url: `${PERLINK_URL}${home.value === '/' ? '' : home.value}` },
        { name: text.value.eyebrow, url: pageUrl.value },
      ]),
    ]),
  }],
})

const { setLocale } = useI18n()
onMounted(() => {
  if (lang.value === 'vi') setLocale('vi')
})
</script>
