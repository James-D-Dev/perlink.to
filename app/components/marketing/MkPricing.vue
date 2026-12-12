<template>
  <div>
    <div class="mb-8 flex flex-col items-center gap-2">
      <div class="inline-flex rounded-full bg-sand p-1" role="radiogroup" :aria-label="t('dashboard.billing.annual')">
        <button
          v-for="option in periods"
          :key="option"
          type="button"
          role="radio"
          :aria-checked="period === option"
          class="h-9 rounded-full px-4 text-sm transition-colors"
          :class="period === option ? 'bg-paper text-ink shadow-[0_1px_2px_rgba(12,11,10,0.06)]' : 'text-ink-muted hover:text-ink'"
          @click="period = option"
        >
          {{ t(`dashboard.billing.${option}`) }}
          <span v-if="option === 'annual'" class="ml-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">{{ t('dashboard.billing.annualSave') }}</span>
        </button>
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-2" :class="shownPlans.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'">
      <article
        v-for="plan in shownPlans"
        :key="plan"
        class="relative flex flex-col rounded-3xl p-6 transition"
        :class="[
          isPopular(plan) ? 'bg-ink text-paper' : 'bg-sand text-ink',
          highlight === plan && 'ring-2 ring-amber-400 ring-offset-2 ring-offset-paper',
        ]"
      >
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-base font-medium">{{ t(`dashboard.billing.plans.${plan}.name`) }}</h3>
          <span v-if="currentPlan === plan" class="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium" :class="isPopular(plan) ? 'text-emerald-300' : 'text-emerald-800'">{{ t('dashboard.billing.current') }}</span>
          <span v-else-if="isPopular(plan)" class="rounded-full bg-paper/15 px-2.5 py-0.5 text-xs">{{ t('dashboard.billing.recommended') }}</span>
          <!-- Starter: the affordable way in to the paid features -->
          <span v-else-if="plan === 'starter'" class="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-800">{{ t('dashboard.billing.entry') }}</span>
        </div>
        <p class="mt-1 text-sm" :class="muted(plan)">{{ t(`dashboard.billing.plans.${plan}.description`) }}</p>
        <p class="mt-6 flex items-baseline gap-1">
          <span class="mk-display text-4xl" :class="isPopular(plan) && 'text-paper'">{{ monthlyPrice(plan) }}</span>
          <span class="text-sm" :class="muted(plan)">{{ t('dashboard.billing.perMonth') }}</span>
        </p>
        <!-- Paying yearly: the amount the checkout charges, plainly, and what it saves -->
        <p class="mt-1 min-h-5 text-sm" :class="isPopular(plan) ? 'text-paper/60' : 'text-ink-muted'">
          <template v-if="plan !== 'free' && period === 'annual'">
            {{ t('dashboard.billing.billedYearly', { amount: price(PLAN_PRICES_USD[plan].annual, PLAN_PRICES[plan].annual) }) }}
            · <span class="font-medium" :class="isPopular(plan) ? 'text-emerald-300' : 'text-emerald-700'">{{ t('dashboard.billing.saveYearly', { amount: yearlySaving(plan) }) }}</span>
          </template>
          <template v-else-if="plan !== 'free'">{{ t('dashboard.billing.saveWithYearly', { amount: yearlySaving(plan) }) }}</template>
        </p>

        <ul class="mt-6 flex-1 space-y-2.5">
          <li v-for="feature in features(plan)" :key="feature" class="flex items-start gap-2 text-sm">
            <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0" :class="isPopular(plan) ? 'text-paper/70' : 'text-ink-muted'" />
            {{ feature }}
          </li>
        </ul>

        <div class="mt-8">
          <template v-if="plan === 'free'">
            <MarketingMkButton v-if="!loggedIn" to="/login" variant="outline" block>{{ t('dashboard.billing.startFree') }}</MarketingMkButton>
          </template>
          <!-- The trial plan, for anyone who can still take it: the free trial first -->
          <template v-else-if="plan === TRIAL_PLAN && trialOffered">
            <MarketingMkButton v-if="!loggedIn" :to="`/login?redirect=${encodeURIComponent('/dashboard/upgrade?trial=1')}`" variant="inverse" icon="i-lucide-sparkles" block>
              {{ t('dashboard.billing.trialCta', { n: TRIAL_DAYS }) }}
            </MarketingMkButton>
            <MarketingMkButton v-else variant="inverse" icon="i-lucide-sparkles" block :disabled="startingTrial" @click="startTrial">
              {{ t('dashboard.billing.trialCta', { n: TRIAL_DAYS }) }}
            </MarketingMkButton>
            <p class="mt-2 text-center text-xs text-paper/70">{{ t('dashboard.billing.trialFine', { price: formatUsd(PLAN_PRICES_USD[TRIAL_PLAN].monthly) }) }}</p>
            <p class="mt-1 text-center text-xs">
              <NuxtLink v-if="!loggedIn" :to="`/login?redirect=${encodeURIComponent(`/dashboard/upgrade?plan=${plan}`)}`" class="text-paper/60 underline underline-offset-2 hover:text-paper">{{ t('dashboard.billing.payNow') }}</NuxtLink>
              <button v-else type="button" class="text-paper/60 underline underline-offset-2 hover:text-paper" :disabled="opening" @click="buy(plan)">{{ t('dashboard.billing.payNow') }}</button>
            </p>
          </template>
          <MarketingMkButton v-else-if="!loggedIn" :to="`/login?redirect=${encodeURIComponent(`/dashboard/upgrade?plan=${plan}`)}`" :variant="isPopular(plan) ? 'inverse' : 'solid'" block>
            {{ t('dashboard.billing.choose', { plan: t(`dashboard.billing.plans.${plan}.name`) }) }}
          </MarketingMkButton>
          <MarketingMkButton v-else-if="checkoutEnabled" :variant="isPopular(plan) ? 'inverse' : 'solid'" block :disabled="opening" @click="buy(plan)">
            {{ currentPlan === plan ? t('dashboard.billing.renew') : t('dashboard.billing.choose', { plan: t(`dashboard.billing.plans.${plan}.name`) }) }}
          </MarketingMkButton>
          <MarketingMkButton v-else :href="upgradeMail(plan)" :variant="isPopular(plan) ? 'inverse' : 'solid'" block>
            {{ t('dashboard.billing.contact') }}
          </MarketingMkButton>
        </div>
      </article>
    </div>

    <!-- Why it's safe to pay: only what's true (Creem, cancelling, the refund policy) -->
    <ul class="mx-auto mt-6 flex max-w-4xl flex-col items-center justify-center gap-x-6 gap-y-2 text-sm text-ink-muted sm:flex-row sm:flex-wrap">
      <li class="flex items-center gap-1.5">
        <UIcon name="i-lucide-lock" class="size-4 shrink-0 text-emerald-600" />{{ t('dashboard.billing.trust.secure') }}
      </li>
      <li class="flex items-center gap-1.5">
        <UIcon name="i-lucide-calendar-x" class="size-4 shrink-0 text-emerald-600" />{{ t('dashboard.billing.trust.cancel') }}
      </li>
      <li class="flex items-center gap-1.5">
        <UIcon name="i-lucide-badge-check" class="size-4 shrink-0 text-emerald-600" />
        <span>{{ t('dashboard.billing.trust.refund') }} · <NuxtLink to="/refund" class="underline underline-offset-2 hover:text-ink">{{ t('dashboard.billing.trust.refundLink') }}</NuxtLink></span>
      </li>
    </ul>

    <!-- The plans side by side, on what people actually pay for -->
    <div class="mx-auto mt-12 max-w-4xl">
      <h3 class="mb-4 text-center text-lg font-medium text-ink">{{ t('dashboard.billing.compare.title') }}</h3>
      <div class="overflow-x-auto rounded-3xl ring-1 ring-line">
        <table class="w-full min-w-[520px] text-sm">
          <thead>
            <tr class="bg-sand/60 text-left">
              <th class="px-4 py-3 font-medium text-ink-muted" scope="col"><span class="sr-only">{{ t('dashboard.billing.compare.title') }}</span></th>
              <th v-for="plan in shownPlans" :key="plan" scope="col" class="px-3 py-3 text-center font-medium" :class="isPopular(plan) ? 'text-primary' : 'text-ink'">
                {{ t(`dashboard.billing.plans.${plan}.name`) }}
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="row in compareRows" :key="row.key">
              <th scope="row" class="px-4 py-3 text-left font-normal text-ink">{{ row.label }}</th>
              <td v-for="plan in shownPlans" :key="plan" class="px-3 py-3 text-center" :class="isPopular(plan) && 'bg-primary/5'">
                <template v-if="row.cell(plan) === true">
                  <UIcon name="i-lucide-check" class="size-4 text-emerald-600" />
                  <span class="sr-only">{{ t('dashboard.billing.compare.yes') }}</span>
                </template>
                <template v-else-if="row.cell(plan) === false">
                  <span class="text-ink-faint" aria-hidden="true">—</span>
                  <span class="sr-only">{{ t('dashboard.billing.compare.no') }}</span>
                </template>
                <span v-else class="text-ink">{{ row.cell(plan) }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <p class="mt-6 text-center text-xs text-ink-faint">
      {{ loggedIn && !checkoutEnabled && info ? t('dashboard.billing.contactNote') : t('dashboard.billing.payNote') }}
      <template v-if="usd"><br>{{ t(methods?.bank ? 'dashboard.billing.usdNoteBank' : 'dashboard.billing.usdNote') }}</template>
    </p>

    <BillingCheckoutDialog v-if="buying" v-model:open="checkoutOpen" :plan="buying" :period="period" />
  </div>
</template>

<script setup lang="ts">
import {
  BRANDING_FOR_ALL, CUSTOM_DOMAINS_LIVE, PLAN_LIMITS, PLAN_ORDER, PLAN_PRICES, PLAN_PRICES_USD, TRIAL_DAYS, TRIAL_PLAN,
  formatUsd, formatVnd, type BillingPeriod, type PaidPlanId, type PlanId,
} from '#shared/plans'

// Plan cards for /pricing and the dashboard upgrade page. Signed in, a paid
// plan opens Creem's checkout, or a dialog to choose how to pay when
// VietQR bank transfers are on too. The trial plan leads with its free
// trial for anyone who can still take it.
const props = defineProps<{
  /** Plan to draw attention to, e.g. the one an upgrade prompt asked for */
  highlight?: PlanId
}>()

const { t, locale } = useI18n()
const toast = useToast()
const { loggedIn } = useUserSession()
const { info, ensure } = useBilling()

const periods: BillingPeriod[] = ['monthly', 'annual']
// Annual first: it's the better deal (2 months free)
const period = ref<BillingPeriod>('annual')
const buying = ref<PaidPlanId | null>(null)
const checkoutOpen = ref(false)

// The account's billing info arrives after the server has drawn the cards,
// so anything that depends on it waits for the browser; otherwise the page
// would keep the server's "contact us" buttons after it starts
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
  if (loggedIn.value) ensure()
})

const currentPlan = computed(() => (mounted.value && loggedIn.value ? info.value?.plan : undefined))
const checkoutEnabled = computed(() => mounted.value && !!info.value?.checkoutEnabled)
const highlight = computed(() => props.highlight)

// Which ways to pay are on, for the note under the cards (signed out too)
const { data: methods } = useFetch<{ card: boolean; bank: boolean }>('/api/billing/methods', { key: 'billing-methods' })

// The free trial takes a card: offered signed out when cards are on, and
// signed in while the account can still take it
const trialOffered = computed(() => (loggedIn.value ? mounted.value && !!info.value?.canTrial : !!methods.value?.card))

const shownPlans = PLAN_ORDER
const isPopular = (plan: PlanId) => plan === 'plus'
const muted = (plan: PlanId) => (isPopular(plan) ? 'text-paper/60' : 'text-ink-muted')

// Dollars, what Creem charges, for everyone but Vietnamese visitors while
// VietQR bank transfers (in VND) are on. Visitors from Korea, Japan, India…
// pay by card in USD, so they never see đồng.
const usd = computed(() => locale.value !== 'vi' || methods.value?.bank === false)
const price = (dollars: number, dong: number) => (usd.value ? formatUsd(dollars) : formatVnd(dong))

function monthlyPrice(plan: PlanId) {
  if (plan === 'free') return usd.value ? '$0' : '0đ'
  if (usd.value) {
    const p = PLAN_PRICES_USD[plan]
    return formatUsd(period.value === 'annual' ? Math.round((p.annual / 12) * 100) / 100 : p.monthly)
  }
  const p = PLAN_PRICES[plan]
  return formatVnd(period.value === 'annual' ? Math.round(p.annual / 12 / 1000) * 1000 : p.monthly)
}

/** What paying yearly saves over twelve monthly payments */
function yearlySaving(plan: PaidPlanId) {
  const u = PLAN_PRICES_USD[plan]
  const v = PLAN_PRICES[plan]
  return price(u.monthly * 12 - u.annual, v.monthly * 12 - v.annual)
}

const features = (plan: PlanId) => planFeatures(plan, t)

// What people compare plans on. Anything not live yet says "soon" instead of
// a tick (the badge stays on every plan while BRANDING_FOR_ALL is set).
const compareRows = computed(() => {
  const soon = t('dashboard.billing.compare.soon')
  const years = (days: number) => Math.round(days / 365)
  return [
    { key: 'sites', label: t('dashboard.billing.compare.liveSites'), cell: (p: PlanId) => String(PLAN_LIMITS[p].sites) },
    { key: 'room', label: t('dashboard.billing.compare.room'), cell: (p: PlanId) => PLAN_LIMITS[p].room },
    { key: 'proThemes', label: t('dashboard.billing.compare.proThemes'), cell: (p: PlanId) => PLAN_LIMITS[p].proThemes },
    { key: 'password', label: t('dashboard.billing.compare.password'), cell: (p: PlanId) => PLAN_LIMITS[p].protect },
    {
      key: 'domain',
      label: t('dashboard.billing.compare.customDomain'),
      cell: (p: PlanId) => (!PLAN_LIMITS[p].customDomain ? false : CUSTOM_DOMAINS_LIVE ? String(PLAN_LIMITS[p].domains) : soon),
    },
    {
      key: 'badge',
      label: t('dashboard.billing.compare.badge'),
      cell: (p: PlanId) => (!PLAN_LIMITS[p].removeBranding ? false : BRANDING_FOR_ALL ? soon : true),
    },
    { key: 'tracking', label: t('dashboard.billing.compare.tracking'), cell: (p: PlanId) => PLAN_LIMITS[p].tracking },
    {
      key: 'analytics',
      label: t('dashboard.billing.compare.analytics'),
      cell: (p: PlanId) => {
        const days = PLAN_LIMITS[p].analyticsDays
        return days >= 365 ? t('dashboard.billing.compare.years', { n: years(days) }, years(days)) : t('dashboard.billing.compare.days', { n: days })
      },
    },
  ] as { key: string; label: string; cell: (p: PlanId) => string | boolean }[]
})

// With card as the only way to pay, the button goes straight to Creem's
// checkout; otherwise the dialog lets them pick
const { opening, payByCard } = useCardCheckout()
function buy(plan: PaidPlanId) {
  const available = info.value?.paymentMethods
  if (available?.card && !available.bank && !available.crypto) {
    payByCard(plan, period.value)
    return
  }
  buying.value = plan
  checkoutOpen.value = true
}

// Creem's checkout for the trial: the card is saved, nothing charged today
const startingTrial = ref(false)
async function startTrial() {
  startingTrial.value = true
  try {
    const { url } = await $fetch<{ url: string }>('/api/billing/trial', { method: 'POST' })
    useAnalytics().track('trial_checkout', { from: 'pricing' })
    await navigateTo(url, { external: true })
  } catch (error: any) {
    toast.add({ title: t('dashboard.billing.trial.failed'), description: error?.data?.statusMessage, color: 'error' })
    startingTrial.value = false
  }
}

function upgradeMail(plan: PlanId) {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Upgrade to Perlink ${plan}`)}`
}
</script>
