<template>
  <!-- Cancelling a card plan, with why (from the upgrade page), or only the
       why, once, for a plan cancelled in Creem's portal -->
  <AppSheet v-model:open="open" :title="title" no-autofocus :ui="{ content: 'max-w-md' }" @after:leave="reset">
    <template #content>
      <div class="px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-7 sm:pb-6">
        <!-- 1. Why -->
        <template v-if="step === 'why'">
          <div class="mx-auto flex size-16 items-center justify-center text-5xl leading-none" aria-hidden="true">🙇</div>
          <h2 class="mt-4 text-center text-lg font-semibold text-ink">{{ title }}</h2>
          <p v-if="mode === 'cancel'" class="mt-1.5 text-center text-sm text-ink-muted">
            {{ until ? t(isTrial ? 'dashboard.billing.cancel.keepsTrial' : 'dashboard.billing.cancel.keeps', { plan: planName, date: until }) : t('dashboard.billing.cancel.noCharge') }}
          </p>

          <p class="mt-5 text-sm font-medium text-ink">{{ t('dashboard.billing.cancel.why') }}</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="reason in CANCEL_REASONS"
              :key="reason"
              type="button"
              class="rounded-full px-3 py-1.5 text-sm ring-1 transition-colors"
              :class="picked.includes(reason) ? 'bg-primary/10 text-primary ring-primary/40' : 'text-ink-soft ring-line hover:bg-sand/60'"
              :aria-pressed="picked.includes(reason)"
              @click="toggle(reason)"
            >
              {{ t(`dashboard.billing.cancel.reasons.${reason}`) }}
            </button>
          </div>
          <UTextarea
            v-model="message"
            class="mt-4 w-full"
            :rows="3"
            autoresize
            :maxlength="2000"
            :placeholder="t('dashboard.billing.cancel.placeholder')"
          />
          <p class="mt-2 text-xs text-ink-muted">{{ t('dashboard.billing.cancel.valued') }}</p>

          <div class="mt-5 flex flex-col gap-2">
            <template v-if="mode === 'cancel'">
              <UButton block size="lg" class="justify-center" :label="t('dashboard.billing.cancel.keep', { plan: planName })" :disabled="busy" @click="keep()" />
              <!-- A reason with an offer shows it first; otherwise this cancels -->
              <UButton
                block
                size="lg"
                :color="offer ? 'neutral' : 'error'"
                variant="soft"
                class="justify-center"
                :loading="busy"
                :label="offer ? t('dashboard.billing.cancel.continue') : t('dashboard.billing.cancel.confirm')"
                @click="offer ? (step = 'offer') : send('cancel')"
              />
            </template>
            <template v-else>
              <UButton block size="lg" class="justify-center" :loading="busy" :disabled="!picked.length && !message.trim()" :label="t('dashboard.billing.cancel.send')" @click="send('ask')" />
              <UButton block color="neutral" variant="ghost" class="justify-center" :disabled="busy" :label="t('dashboard.billing.cancel.skip')" @click="send('ask', true)" />
            </template>
          </div>
        </template>

        <!-- 2. One offer that fits the reason, before cancelling -->
        <template v-else-if="step === 'offer' && offer">
          <div class="mx-auto flex size-14 items-center justify-center rounded-2xl" :class="OFFER_STYLE[offer].tile">
            <UIcon :name="OFFER_STYLE[offer].icon" class="size-7" />
          </div>
          <h2 class="mt-4 text-center text-lg font-semibold text-ink">{{ t(`dashboard.billing.cancel.offers.${offer}.title`) }}</h2>

          <template v-if="offer === 'starter'">
            <p class="mt-2 text-center text-sm text-ink-soft">
              {{ t('dashboard.billing.cancel.offers.starter.text', { price: starterPrice, plan: planName, current: currentPrice }) }}
            </p>
            <ul class="mt-4 space-y-1.5 rounded-2xl bg-sand/60 px-4 py-3 text-sm text-ink">
              <li v-for="perk in starterPerks" :key="perk" class="flex gap-2">
                <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-emerald-600" />{{ perk }}
              </li>
            </ul>
            <p class="mt-3 text-center text-xs text-ink-muted">{{ t(isTrial ? 'dashboard.billing.cancel.offers.starter.trialNote' : 'dashboard.billing.cancel.offers.starter.note') }}</p>
          </template>

          <p v-else-if="offer === 'free'" class="mt-2 text-center text-sm text-ink-soft">
            {{ t('dashboard.billing.cancel.offers.free.text', { date: until || '—' }) }}
          </p>

          <template v-else-if="offer === 'feature'">
            <p class="mt-2 text-center text-sm text-ink-soft">{{ t('dashboard.billing.cancel.offers.feature.text') }}</p>
            <UTextarea
              v-model="feature"
              class="mt-4 w-full"
              :rows="3"
              autoresize
              :maxlength="2000"
              :placeholder="t('dashboard.billing.cancel.offers.feature.placeholder')"
            />
          </template>

          <p v-else-if="offer === 'help'" class="mt-2 text-center text-sm text-ink-soft">{{ t('dashboard.billing.cancel.offers.help.text') }}</p>

          <div class="mt-5 flex flex-col gap-2">
            <UButton v-if="offer === 'starter'" block size="lg" class="justify-center" :loading="busy && acting === 'switch'" :disabled="busy" :label="t('dashboard.billing.cancel.offers.starter.accept', { price: starterPrice })" @click="send('switch')" />
            <UButton v-else-if="offer === 'free'" block size="lg" class="justify-center" :disabled="busy" :label="t('dashboard.billing.cancel.keep', { plan: planName })" @click="keep()" />
            <UButton v-else-if="offer === 'feature'" block size="lg" class="justify-center" :loading="busy && acting === 'keep'" :disabled="busy || !feature.trim()" :label="t('dashboard.billing.cancel.offers.feature.accept', { plan: planName })" @click="send('keep')" />
            <UButton v-else-if="offer === 'help'" block size="lg" class="justify-center" icon="i-lucide-message-circle" :disabled="busy" :label="t('dashboard.billing.cancel.offers.help.accept')" @click="getHelp()" />
            <UButton
              block
              size="lg"
              color="error"
              variant="soft"
              class="justify-center"
              :loading="busy && acting === 'cancel'"
              :disabled="busy"
              :label="offer === 'free' ? t('dashboard.billing.cancel.offers.free.confirm') : t('dashboard.billing.cancel.anyway')"
              @click="send('cancel')"
            />
            <UButton block color="neutral" variant="ghost" class="justify-center" :disabled="busy" :label="t('dashboard.billing.cancel.back')" @click="step = 'why'" />
          </div>
        </template>

        <!-- 3. Done: thanks, or welcome to Starter -->
        <div v-else class="text-center">
          <div class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-pink-500 text-white">
            <UIcon :name="result === 'switched' ? 'i-lucide-rocket' : 'i-lucide-heart-handshake'" class="size-7" />
          </div>
          <template v-if="result === 'switched'">
            <h2 class="mt-4 text-lg font-semibold text-ink">{{ t('dashboard.billing.cancel.switched.title') }}</h2>
            <p class="mt-2 text-sm text-ink-soft">{{ t('dashboard.billing.cancel.switched.text', { price: starterPrice }) }}</p>
          </template>
          <template v-else-if="result === 'kept'">
            <h2 class="mt-4 text-lg font-semibold text-ink">{{ t('dashboard.billing.cancel.kept.title') }}</h2>
            <p class="mt-2 text-sm text-ink-soft">{{ t('dashboard.billing.cancel.kept.text') }}</p>
          </template>
          <template v-else>
            <h2 class="mt-4 text-lg font-semibold text-ink">{{ t('dashboard.billing.cancel.thanks') }}</h2>
            <p class="mt-2 text-sm text-ink-soft">{{ t('dashboard.billing.cancel.thanksText') }}</p>
            <p v-if="doneUntil" class="mt-3 rounded-2xl bg-sand/60 px-4 py-3 text-sm text-ink">
              {{ t(isTrial ? 'dashboard.billing.cancel.doneTrial' : 'dashboard.billing.cancel.done', { plan: planName, date: doneUntil }) }}
            </p>
          </template>
          <UButton block size="lg" class="mt-5 justify-center" :label="t('dashboard.billing.cancel.close')" @click="open = false" />
        </div>
      </div>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
import { CANCEL_REASONS, saveOfferFor, type CancelReason, type SaveOffer } from '#shared/cancelReasons'
import { LANGUAGE_INFO, toAppLanguage } from '#shared/language'
import { PLAN_LIMITS, PLAN_PRICES_USD, formatUsd, type BillingPeriod, type PaidPlanId } from '#shared/plans'

type Action = 'cancel' | 'switch' | 'keep' | 'ask'

const OFFER_STYLE: Record<SaveOffer, { icon: string; tile: string }> = {
  starter: { icon: 'i-lucide-piggy-bank', tile: 'bg-emerald-500/15 text-emerald-600' },
  free: { icon: 'i-lucide-house', tile: 'bg-sky-500/15 text-sky-600' },
  feature: { icon: 'i-lucide-lightbulb', tile: 'bg-amber-400/20 text-amber-600' },
  help: { icon: 'i-lucide-life-buoy', tile: 'bg-primary/15 text-primary' },
}

const { t, locale } = useI18n()
const toast = useToast()
const { info, refresh } = useBilling()
const { request, close } = useCancelPlan()
const supportOpen = useSupportChat()
const { track } = useAnalytics()

const open = computed({
  get: () => !!request.value,
  set: (value) => {
    if (value) return
    // Closed without answering: not asked again
    if (mode.value === 'ask' && step.value !== 'done' && !busy.value) {
      $fetch('/api/billing/cancel', { method: 'POST', body: { action: 'ask', skip: true } }).then(() => refresh()).catch(() => {})
    }
    close()
  },
})
const mode = ref<'cancel' | 'ask'>('cancel')
watch(request, (value) => {
  if (!value) return
  mode.value = value
  track(value === 'cancel' ? 'cancel_open' : 'cancel_ask', { plan: info.value?.subscription?.plan })
})

const sub = computed(() => info.value?.subscription)
const isTrial = computed(() => sub.value?.status === 'on_trial')
const plan = computed(() => sub.value?.plan ?? info.value?.askCancelReason)
const planName = computed(() => (plan.value ? t(`dashboard.billing.plans.${plan.value}.name`) : ''))
const title = computed(() => (mode.value === 'cancel'
  ? t('dashboard.billing.cancel.title', { plan: planName.value })
  : t('dashboard.billing.cancel.askTitle', { plan: planName.value })))

const intl = computed(() => { const lang = toAppLanguage(locale.value); return lang === 'en' ? 'en-GB' : LANGUAGE_INFO[lang].intl })
const formatDate = (iso: string | null | undefined) => (iso ? new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`).toLocaleDateString(intl.value) : '')
// The trial or the period paid for runs to this day
const until = computed(() => formatDate(sub.value?.renewsAt ?? sub.value?.endsAt))

// Card plans are charged in dollars, on the same period after a switch
const period = computed<BillingPeriod>(() => (sub.value?.period === 'annual' ? 'annual' : 'monthly'))
const perPeriod = (p: PaidPlanId) => t(period.value === 'annual' ? 'dashboard.billing.cancel.perYear' : 'dashboard.billing.cancel.perMonthPrice', { price: formatUsd(PLAN_PRICES_USD[p][period.value]) })
const starterPrice = computed(() => perPeriod('starter'))
const currentPrice = computed(() => (plan.value && plan.value !== 'free' ? perPeriod(plan.value) : ''))
// What Starter keeps, in the words people buy on
const starterPerks = computed(() => [
  t('dashboard.billing.features.sites', { n: PLAN_LIMITS.starter.sites }, PLAN_LIMITS.starter.sites),
  t('dashboard.billing.features.proThemes'),
  t('dashboard.billing.features.protect'),
  t('dashboard.billing.features.tracking'),
])

const step = ref<'why' | 'offer' | 'done'>('why')
const picked = ref<CancelReason[]>([])
const message = ref('')
const feature = ref('')
const busy = ref(false)
const acting = ref<Action | null>(null)
const result = ref<'cancelled' | 'switched' | 'kept' | 'answered'>('cancelled')
const doneUntil = ref('')

const offer = computed(() => (mode.value === 'cancel' ? saveOfferFor(picked.value, plan.value) : null))
watch(offer, (value) => {
  if (value) track('cancel_offer', { offer: value, plan: plan.value, trial: isTrial.value })
})

function toggle(reason: CancelReason) {
  picked.value = picked.value.includes(reason) ? picked.value.filter(r => r !== reason) : [...picked.value, reason]
}

async function send(action: Action, skip = false) {
  busy.value = true
  acting.value = action
  try {
    const res = await $fetch<{ endsAt: string | null }>('/api/billing/cancel', {
      method: 'POST',
      body: {
        action,
        skip,
        reasons: skip ? [] : picked.value,
        message: skip ? '' : message.value,
        offer: step.value === 'offer' ? offer.value : null,
        feature: step.value === 'offer' && offer.value === 'feature' ? feature.value : '',
      },
    })
    track(action === 'cancel' ? 'plan_cancelled' : action === 'switch' ? 'plan_saved_switch' : action === 'keep' ? 'plan_saved_keep' : skip ? 'cancel_reason_skipped' : 'cancel_reason_sent', {
      plan: sub.value?.plan, trial: isTrial.value, reasons: picked.value.join(','), wrote: !!message.value.trim(), offer: offer.value,
    })
    if (skip) {
      close()
    } else {
      doneUntil.value = action === 'cancel' ? formatDate(res.endsAt) || until.value : ''
      result.value = action === 'cancel' ? 'cancelled' : action === 'switch' ? 'switched' : action === 'keep' ? 'kept' : 'answered'
      step.value = 'done'
    }
    await refresh()
    // A switch reaches the plan through Creem's webhook, a few seconds later
    if (action === 'switch') setTimeout(() => refresh(), 5000)
  } catch (error: any) {
    toast.add({ title: t(action === 'switch' ? 'dashboard.billing.cancel.switchFailed' : 'dashboard.billing.cancel.failed'), description: error?.data?.statusMessage, color: 'error' })
  } finally {
    busy.value = false
    acting.value = null
  }
}

// Kept the plan: if they said why, that's still worth knowing
function keep() {
  if (picked.value.length || message.value.trim()) {
    $fetch('/api/billing/cancel', {
      method: 'POST',
      body: { action: 'keep', reasons: picked.value, message: message.value, offer: step.value === 'offer' ? offer.value : null },
    }).catch(() => {})
    track('plan_saved_keep', { plan: sub.value?.plan, trial: isTrial.value, reasons: picked.value.join(','), offer: offer.value })
  }
  open.value = false
}

// Something got in the way: the support chat instead of cancelling
function getHelp() {
  keep()
  supportOpen.value = true
}

function reset() {
  step.value = 'why'
  picked.value = []
  message.value = ''
  feature.value = ''
  result.value = 'cancelled'
  doneUntil.value = ''
}

// Cancelled in Creem's portal: ask why, once, when the dashboard opens
// (after a moment, and not over the "you're upgraded" screen)
watch(() => info.value?.askCancelReason, (ask) => {
  if (ask && !request.value && !info.value?.celebrate) setTimeout(() => { if (!request.value) request.value = 'ask' }, 1500)
}, { immediate: true })
</script>
