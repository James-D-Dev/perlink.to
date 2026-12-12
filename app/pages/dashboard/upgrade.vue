<template>
  <UDashboardPanel id="upgrade">
    <template #header>
      <DashboardNavbar :title="t('dashboard.upgrade.title')">
      </DashboardNavbar>
    </template>

    <template #body>
      <div class="mx-auto w-full max-w-6xl py-2 sm:py-6">
        <div class="mb-8 max-w-xl">
          <h1 class="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">{{ t('dashboard.upgrade.heading') }}</h1>
          <p class="mt-3 text-muted">{{ t('dashboard.upgrade.intro') }}</p>
        </div>

        <!-- The seasonal sale (Superadmin → Settings) -->
        <div v-if="promoView" class="mb-6 flex items-center gap-4 rounded-3xl bg-gradient-to-r from-rose-500/10 via-amber-400/10 to-emerald-500/10 p-5 ring-1 ring-rose-500/20">
          <span class="text-4xl leading-none" aria-hidden="true">{{ promoView.emoji }}</span>
          <div class="min-w-0">
            <p class="font-semibold text-ink">{{ promoView.title }}</p>
            <p class="mt-0.5 text-sm text-ink-soft">{{ promoView.text }} {{ t('dashboard.promo.applied') }}</p>
          </div>
        </div>

        <!-- Where the account stands -->
        <div v-if="info" class="mb-8 grid gap-3" :class="info.canTrial ? 'lg:grid-cols-2' : ''">
          <div class="flex flex-wrap items-center gap-4 rounded-3xl bg-paper ring-1 ring-line p-5 sm:flex-nowrap">
            <div class="flex size-11 shrink-0 items-center justify-center rounded-xl" :class="info.plan === 'free' ? 'bg-sand text-ink-muted' : 'bg-gradient-to-br from-amber-400 to-pink-500 text-white'">
              <UIcon :name="info.plan === 'free' ? 'i-lucide-user' : 'i-lucide-crown'" class="size-5" />
            </div>
            <div class="min-w-0 flex-1">
              <p class="font-medium text-ink">
                {{ info.plan === 'free' ? t('dashboard.billing.status.free') : t('dashboard.billing.status.paid', { plan: t(`dashboard.billing.plans.${info.plan}.name`) }) }}
                <span v-if="info.period === 'monthly' || info.period === 'annual'" class="ml-1 rounded-full bg-sand px-2 py-0.5 align-middle text-xs font-medium text-ink-muted">{{ t(`dashboard.billing.${info.period}`) }}</span>
              </p>
              <p class="mt-0.5 text-sm text-ink-muted">
                <template v-if="info.expiresAt">{{ t('dashboard.billing.status.until', { date: formatDate(info.expiresAt) }) }} · </template>
                {{ t('dashboard.billing.status.sites', { used: info.liveSites ?? info.sites, max: info.limits.sites >= 1000 ? '∞' : info.limits.sites }) }}
              </p>
              <!-- A card subscription: when it renews or ends, and where to manage it -->
              <p v-if="(info.liveSites ?? info.sites) > info.limits.sites" class="mt-1 text-sm text-warning">{{ t('dashboard.billing.status.overLimit', { used: info.liveSites ?? info.sites, max: info.limits.sites }) }}</p>
              <p v-if="subscriptionLine" class="mt-0.5 text-sm" :class="info.subscription?.status === 'past_due' ? 'text-error' : 'text-ink-muted'">{{ subscriptionLine }}</p>
              <button
                v-if="['on_trial', 'active', 'past_due'].includes(info.subscription?.status ?? '')"
                type="button"
                class="mt-1 text-sm text-ink-muted underline decoration-line underline-offset-2 hover:text-error"
                @click="cancelPlan()"
              >
                {{ t('dashboard.billing.cancel.open') }}
              </button>
            </div>
            <UButton
              v-if="info.subscription?.portalUrl"
              class="w-full justify-center sm:ml-auto sm:w-auto sm:shrink-0"
              size="sm"
              color="neutral"
              variant="outline"
              icon="i-lucide-settings-2"
              :to="info.subscription.portalUrl"
              external
              target="_blank"
              :label="t('dashboard.billing.subscription.manage')"
            />
          </div>

          <!-- One free trial for free accounts -->
          <div v-if="info.canTrial" class="relative isolate flex flex-wrap items-center gap-4 overflow-hidden rounded-3xl bg-paper ring-1 ring-line p-5">
            <MarketingMkHeroBackdrop :fade="false" />
            <div class="min-w-0 flex-1">
              <p class="font-medium text-ink">{{ t('dashboard.billing.trial.title') }}</p>
              <p class="mt-0.5 text-sm text-ink-muted">{{ t('dashboard.billing.trial.text', { price: formatUsd(PLAN_PRICES_USD[TRIAL_PLAN].monthly) }) }}</p>
              <p class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                <span class="inline-flex items-center gap-1"><UIcon name="i-lucide-lock" class="size-3.5 text-emerald-600" />{{ t('dashboard.billing.trust.secureShort') }}</span>
                <NuxtLink to="/refund" class="inline-flex items-center gap-1 underline decoration-line underline-offset-2 hover:text-ink"><UIcon name="i-lucide-badge-check" class="size-3.5 text-emerald-600" />{{ t('dashboard.billing.trust.refundLink') }}</NuxtLink>
              </p>
            </div>
            <UButton icon="i-lucide-sparkles" :loading="startingTrial" :label="t('dashboard.billing.trial.start')" @click="startTrial" />
          </div>
        </div>

        <!-- Came from a landing page (e.g. /founder-website) with a page to make next -->
        <div v-if="nextStep" class="-mt-4 mb-8 flex justify-end">
          <UButton :to="nextStep" color="neutral" variant="link" trailing-icon="i-lucide-arrow-right" :label="t('dashboard.upgrade.next')" />
        </div>

        <MarketingMkPricing :highlight="highlight" />

        <!-- Paid once, for an occasion's site (Wedding, Birthday): under the plans -->
        <div class="mt-12 space-y-4">
          <BillingPass v-for="product in PRODUCTS" :key="product" :product="product" :auto-open="route.query.pass === product" />
        </div>

        <!-- Payments -->
        <section v-if="info?.payments.length" class="mt-12">
          <h2 class="mb-3 text-sm font-medium text-ink">{{ t('dashboard.billing.history') }}</h2>
          <div class="divide-y divide-line overflow-hidden rounded-3xl bg-paper ring-1 ring-line text-sm">
            <div v-for="p in info.payments" :key="p.id" class="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div class="min-w-0">
                <p class="font-medium text-ink">
                  <template v-if="isProduct(p.product)">{{ t(`dashboard.billing.${p.product}Pass.history`) }}</template>
                  <template v-else>{{ t(`dashboard.billing.plans.${p.plan}.name`) }} · {{ t(p.period === 'annual' ? 'dashboard.billing.checkout.periodAnnual' : 'dashboard.billing.checkout.periodMonthly') }}</template>
                </p>
                <p class="text-xs text-ink-muted">{{ formatDate(p.paidAt || p.createdAt) }} · <span class="font-mono">{{ p.code }}</span></p>
              </div>
              <div class="flex items-center gap-3">
                <span class="font-medium text-ink">{{ (p.method === 'crypto' || p.method === 'lemon' || p.method === 'creem') && p.amountUsd ? `$${p.amountUsd}` : formatVnd(p.amount) }}</span>
                <UBadge :color="STATUS_COLOR[p.status] ?? 'neutral'" variant="soft" :label="t(`dashboard.billing.paymentStatus.${p.status}`)" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script setup lang="ts">
import { LANGUAGE_INFO, toAppLanguage } from '#shared/language'
import { PLAN_PRICES_USD, PRODUCTS, TRIAL_PLAN, formatUsd, formatVnd, isPlanId, isProduct } from '#shared/plans'

const STATUS_COLOR: Record<string, 'success' | 'warning' | 'error' | 'neutral'> = { paid: 'success', submitted: 'warning', rejected: 'error' }

definePageMeta({
  layout: 'admin',
  middleware: 'auth',
  colorMode: 'light',
})
const { t, locale } = useI18n()
const { view: promoView } = usePromo()
const toast = useToast()
const route = useRoute()
useSeoMeta({ title: () => t('dashboard.upgrade.seoTitle'), robots: 'noindex' })

const { info, refresh } = useBilling()
const { cancel: cancelPlan } = useCancelPlan()
onMounted(async () => {
  await refresh()
  // Signed in from the pricing page's "start free trial": straight on to it
  if (route.query.trial === '1') {
    navigateTo({ query: { ...route.query, trial: undefined } }, { replace: true })
    if (info.value?.canTrial) startTrial()
  }
})

const subscriptionLine = computed(() => {
  const sub = info.value?.subscription
  if (!sub) return ''
  if (sub.status === 'past_due' || sub.status === 'unpaid') return t('dashboard.billing.subscription.pastDue')
  if (sub.status === 'on_trial' && sub.renewsAt) return t('dashboard.billing.subscription.trial', { date: formatDate(sub.renewsAt) })
  if (sub.status === 'cancelled' && sub.endsAt) return t('dashboard.billing.subscription.ends', { date: formatDate(sub.endsAt) })
  if (sub.renewsAt) return t('dashboard.billing.subscription.renews', { date: formatDate(sub.renewsAt) })
  return ''
})

// Back from Creem's checkout: the webhook turns the plan on within
// seconds, so look again a few times (the "you're upgraded" screen follows)
let paidTimer: ReturnType<typeof setInterval> | null = null
onBeforeUnmount(() => { if (paidTimer) clearInterval(paidTimer) })
onMounted(() => {
  if (route.query.paid !== '1') return
  toast.add({ title: t('dashboard.billing.checkout.returned'), description: t('dashboard.billing.checkout.returnedText'), color: 'success' })
  navigateTo({ query: { ...route.query, paid: undefined } }, { replace: true })
  let tries = 0
  paidTimer = setInterval(async () => {
    tries++
    await refresh().catch(() => {})
    if ((info.value?.plan !== 'free' || tries >= 12) && paidTimer) clearInterval(paidTimer)
    // The trial is on: go on to the page they came to make
    const after = info.value?.plan !== 'free' ? takeAfterTrial() : null
    if (after) navigateTo(after)
  }, 3000)
})

// A page to make after the trial (?next=, from a landing page's "Start the
// trial"): kept across Creem's checkout, which comes back to this page
const AFTER_TRIAL_KEY = 'perlink:after-trial'
const safePath = (path: unknown) => (typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : null)
const nextStep = computed(() => safePath(route.query.next))
function takeAfterTrial() {
  try {
    const path = safePath(sessionStorage.getItem(AFTER_TRIAL_KEY))
    sessionStorage.removeItem(AFTER_TRIAL_KEY)
    return path
  } catch {
    return null
  }
}

// The plan an upgrade prompt pointed to
const highlight = computed(() => (isPlanId(route.query.plan) ? route.query.plan : undefined))

const formatDate = (iso: string) => new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`).toLocaleDateString(toAppLanguage(locale.value) === 'en' ? 'en-GB' : LANGUAGE_INFO[toAppLanguage(locale.value)].intl)

const startingTrial = ref(false)
async function startTrial() {
  startingTrial.value = true
  try {
    // Creem's checkout: the card is saved, nothing charged today
    const { url } = await $fetch<{ url: string }>('/api/billing/trial', { method: 'POST' })
    useAnalytics().track('trial_checkout', { from: nextStep.value ? 'landing' : 'upgrade' })
    if (nextStep.value) {
      try { sessionStorage.setItem(AFTER_TRIAL_KEY, nextStep.value) } catch {}
    }
    await navigateTo(url, { external: true })
  } catch (error: any) {
    toast.add({ title: t('dashboard.billing.trial.failed'), description: error?.data?.statusMessage, color: 'error' })
    startingTrial.value = false
  }
}
</script>
