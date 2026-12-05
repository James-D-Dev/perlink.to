<template>
  <!-- A pass (Wedding, Birthday): paid once for an occasion's site, next to the monthly plans -->
  <section :id="`${product}-pass`" class="relative isolate scroll-mt-24 overflow-hidden rounded-3xl bg-paper p-5 ring-1 ring-line sm:p-7">
    <div class="pointer-events-none absolute inset-0 -z-10" :class="look.glow" />
    <div class="flex flex-col gap-6 lg:flex-row lg:items-center">
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br text-white" :class="look.mark">
            <UIcon :name="look.icon" class="size-4.5" />
          </span>
          <h2 class="text-lg font-semibold text-ink">{{ t(`${key}.title`) }}</h2>
          <span class="rounded-full px-2 py-0.5 text-xs font-medium" :class="look.badge">{{ t(`${key}.badge`) }}</span>
        </div>
        <p class="mt-2 max-w-xl text-sm text-ink-muted">{{ t(`${key}.text`) }}</p>
        <ul class="mt-4 grid gap-2 sm:grid-cols-2">
          <li v-for="(perk, i) in perks" :key="i" class="flex gap-2 text-sm text-ink">
            <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0" :class="look.check" />
            <span>{{ perk }}</span>
          </li>
        </ul>
      </div>
      <div class="flex shrink-0 flex-col items-start gap-3 lg:w-60 lg:items-stretch">
        <p class="text-3xl font-semibold tabular-nums text-ink">
          {{ price }}
          <span class="text-base font-normal text-ink-muted">/ {{ t('dashboard.billing.weddingPass.once') }}</span>
        </p>
        <p v-if="state?.included" class="text-sm text-ink-muted">{{ t(`${key}.included`) }}</p>
        <UButton
          v-else
          size="lg"
          block
          :icon="look.icon"
          :disabled="!canBuy"
          :label="t(`${key}.buy`)"
          @click="checkoutOpen = true"
        />
      </div>
    </div>

    <BillingCheckoutDialog v-model:open="checkoutOpen" :plan="pass.plan" :period="pass.period" :product="product" />
  </section>
</template>

<script setup lang="ts">
import { PASSES, formatUsd, formatVnd, type Product } from '#shared/plans'

// Opens on its own when the page is reached with ?pass=<product> (from an
// upgrade prompt or the occasion's pages)
const props = defineProps<{ product: Product; autoOpen?: boolean }>()

const { t, tm, rt, locale } = useI18n()
const { info } = useBilling()
const checkoutOpen = ref(false)

const LOOKS: Record<Product, { icon: string; glow: string; mark: string; badge: string; check: string }> = {
  wedding: {
    icon: 'i-lucide-gem',
    glow: 'bg-[radial-gradient(120%_90%_at_100%_0%,#fbe7ec_0%,transparent_55%),radial-gradient(90%_80%_at_0%_100%,#f6ecd9_0%,transparent_60%)]',
    mark: 'from-rose-400 to-amber-400',
    badge: 'bg-rose-100 text-rose-700',
    check: 'text-rose-500',
  },
  birthday: {
    icon: 'i-lucide-cake',
    glow: 'bg-[radial-gradient(120%_90%_at_100%_0%,#f3e8ff_0%,transparent_55%),radial-gradient(90%_80%_at_0%_100%,#fde7f3_0%,transparent_60%)]',
    mark: 'from-fuchsia-500 to-orange-400',
    badge: 'bg-fuchsia-100 text-fuchsia-700',
    check: 'text-fuchsia-500',
  },
}

const key = computed(() => `dashboard.billing.${props.product}Pass`)
const pass = computed(() => PASSES[props.product])
const look = computed(() => LOOKS[props.product])
const state = computed(() => info.value?.passes?.[props.product])
const perks = computed(() => (tm(`${key.value}.perks`) as unknown[]).map(p => rt(p as never)))
// Vietnamese pays in VND by bank transfer; every other language and card buyers see dollars
const usd = computed(() => locale.value !== 'vi' || (state.value && !state.value.bank))
const price = computed(() => (usd.value ? formatUsd(pass.value.priceUsd) : formatVnd(pass.value.price)))
const canBuy = computed(() => !!(state.value?.bank || state.value?.card))

watch(() => [props.autoOpen, canBuy.value] as const, ([auto, ready]) => {
  if (auto && ready && !state.value?.included) {
    checkoutOpen.value = true
    nextTick(() => document.getElementById(`${props.product}-pass`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }
}, { immediate: true })
</script>
