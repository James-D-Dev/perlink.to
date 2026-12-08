<template>
  <div class="bg-paper text-ink">
    <MarketingMkSection :ruled="false" center>
      <div class="mx-auto max-w-2xl text-center">
        <p class="mk-eyebrow mb-4">{{ t('pricingPage.eyebrow') }}</p>
        <h1 class="mk-display text-[44px] sm:text-6xl">{{ t('pricingPage.title') }}</h1>
        <p class="mt-5 text-lg text-ink-muted">{{ t('pricingPage.intro') }}</p>
      </div>
      <div class="mt-14">
        <MarketingMkPricing />
      </div>

      <!-- Paid once, for an occasion's site (Wedding, Birthday) -->
      <div class="mx-auto mt-10 grid max-w-4xl gap-5">
        <div
          v-for="pass in passCards"
          :id="`${pass.product}-pass`"
          :key="pass.product"
          class="flex scroll-mt-24 flex-col gap-5 rounded-3xl bg-gradient-to-br p-6 text-left ring-1 sm:flex-row sm:items-center sm:p-8"
          :class="pass.look.card"
        >
          <div class="min-w-0 flex-1">
            <p class="flex flex-wrap items-center gap-2 text-lg font-semibold text-ink">
              <UIcon :name="pass.look.icon" class="size-5" :class="pass.look.accent" />
              {{ t(`${pass.key}.title`) }}
              <span class="rounded-full bg-white px-2 py-0.5 text-xs font-medium ring-1" :class="pass.look.badge">{{ t(`${pass.key}.badge`) }}</span>
            </p>
            <p class="mt-2 text-sm text-ink-muted">{{ t(`${pass.key}.text`) }}</p>
            <ul class="mt-3 space-y-1.5">
              <li v-for="(perk, i) in pass.perks" :key="i" class="flex gap-2 text-sm text-ink">
                <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0" :class="pass.look.accent" />{{ perk }}
              </li>
            </ul>
          </div>
          <div class="shrink-0 sm:w-64">
            <p class="text-3xl font-semibold tabular-nums text-ink">{{ pass.price }} <span class="text-base font-normal text-ink-muted">/ {{ t('dashboard.billing.weddingPass.once') }}</span></p>
            <UButton class="mt-3" block size="lg" :to="`/dashboard/upgrade?pass=${pass.product}`" :icon="pass.look.icon" :label="t(`${pass.key}.buy`)" />
          </div>
        </div>
      </div>
    </MarketingMkSection>

    <MarketingMkSection :title="t('pricingPage.faqTitle')">
      <div class="divide-y divide-line border-y border-line">
        <details v-for="item in faq" :key="item.q" class="group py-5">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-6 text-[15px] text-ink [&::-webkit-details-marker]:hidden">
            {{ item.q }}
            <UIcon name="i-lucide-plus" class="size-4 shrink-0 text-ink-muted transition-transform group-open:rotate-45" />
          </summary>
          <p class="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">{{ item.a }}</p>
        </details>
      </div>
    </MarketingMkSection>
  </div>
</template>

<script setup lang="ts">
import { PASSES, PRODUCTS, formatUsd, formatVnd, type Product } from '#shared/plans'

definePageMeta({ layout: 'default', colorMode: 'light' })

const { t, tm, rt, locale } = useI18n()

// Passes (Wedding, Birthday), next to the monthly plans
const PASS_LOOKS: Record<Product, { icon: string; card: string; accent: string; badge: string }> = {
  wedding: { icon: 'i-lucide-gem', card: 'from-rose-50 to-amber-50 ring-rose-100', accent: 'text-rose-500', badge: 'text-rose-700 ring-rose-100' },
  birthday: { icon: 'i-lucide-cake', card: 'from-fuchsia-50 to-orange-50 ring-fuchsia-100', accent: 'text-fuchsia-500', badge: 'text-fuchsia-700 ring-fuchsia-100' },
}
const passCards = computed(() => PRODUCTS.map((product) => {
  const key = `dashboard.billing.${product}Pass`
  return {
    product,
    key,
    look: PASS_LOOKS[product],
    perks: (tm(`${key}.perks`) as unknown[]).map(p => rt(p as never)),
    price: locale.value === 'vi' ? formatVnd(PASSES[product].price) : formatUsd(PASSES[product].priceUsd),
  }
}))

const title = computed(() => t('pricingPage.seoTitle'))
const description = computed(() => t('pricingPage.seoDescription'))
useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogUrl: 'https://perlink.to/pricing',
  ogImage: 'https://perlink.to/images/og.jpg',
  twitterCard: 'summary_large_image',
  twitterSite: X_HANDLE,
})
useHead({
  link: [{ rel: 'canonical', href: 'https://perlink.to/pricing' }],
  // The app with each plan's price, and the questions below
  script: () => [{
    type: 'application/ld+json',
    innerHTML: jsonLd([
      perlinkOrganization(),
      perlinkApp(description.value),
      breadcrumbs([{ name: 'Perlink', url: PERLINK_URL }, { name: title.value, url: `${PERLINK_URL}/pricing` }]),
      { '@type': 'WebPage', '@id': `${PERLINK_URL}/pricing`, url: `${PERLINK_URL}/pricing`, name: title.value, description: description.value, about: { '@id': PERLINK_APP_ID }, isPartOf: { '@id': PERLINK_WEBSITE_ID } },
    ]),
  }],
})

// Questions and answers in the visitor's language
const faq = computed(() =>
  (tm('pricingPage.faq') as unknown as { q: unknown; a: unknown }[]).map(item => ({ q: rt(item.q as any), a: rt(item.a as any) })),
)
</script>
