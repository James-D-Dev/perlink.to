<template>
  <!-- Features, each with the plan it comes with (lit.link marks its paid
       ones "lit.link+"). The plan is read from shared/plans, so a feature
       moving to another plan changes its label here too -->
  <MarketingMkSection id="features" :eyebrow="h.features.eyebrow" :title="h.features.title" :description="h.features.description">
    <div class="grid gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="(item, i) in items" :key="item.id" v-reveal="(i % 3) * 80" class="flex flex-col bg-paper p-6 md:p-7">
        <div class="flex items-center justify-between gap-3">
          <UIcon :name="item.icon" class="size-5 text-ink" />
          <span
            class="rounded-full px-2.5 py-0.5 text-xs font-medium"
            :class="item.plan === 'free' ? 'bg-sand text-ink-soft' : 'bg-perlink-blue/10 text-perlink-blue'"
          >{{ item.plan === 'free' ? h.features.free : h.features.plan(PLAN_NAMES[item.plan]) }}</span>
        </div>
        <p class="mt-4 text-sm font-medium text-ink">{{ item.title }}</p>
        <p class="mt-1 text-sm leading-relaxed text-ink-muted">{{ item.text }}</p>
      </div>
    </div>
    <div class="mt-8">
      <MarketingMkButton to="/pricing" variant="outline" trailing-icon="i-lucide-arrow-right">{{ h.features.pricing }}</MarketingMkButton>
    </div>
  </MarketingMkSection>
</template>

<script setup lang="ts">
import { HOME_COPY } from '~/data/homeCopy'
import { minPlanFor, type PlanId } from '#shared/plans'

const { lang } = useMarketingLang()
const h = computed(() => HOME_COPY[lang.value])

const PLAN_NAMES: Record<Exclude<PlanId, 'free'>, string> = { starter: 'Starter', plus: 'Plus', max: 'Max' }

const items = computed(() => {
  const f = h.value.features.items
  return [
    { id: 'domain', icon: 'i-lucide-globe', plan: minPlanFor('customDomain'), ...f.domain },
    { id: 'password', icon: 'i-lucide-lock', plan: minPlanFor('protect'), ...f.password },
    // Products and the Order button are free; following orders is the plan's
    { id: 'shop', icon: 'i-lucide-shopping-bag', plan: minPlanFor('orders'), ...f.shop },
    { id: 'stats', icon: 'i-lucide-chart-column', plan: 'free' as PlanId, ...f.stats },
    { id: 'qr', icon: 'i-lucide-qr-code', plan: 'free' as PlanId, ...f.qr },
    { id: 'forms', icon: 'i-lucide-inbox', plan: 'free' as PlanId, ...f.forms },
  ]
})
</script>
