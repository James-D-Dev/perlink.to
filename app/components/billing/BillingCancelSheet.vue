<template>
  <!-- Cancelling a card plan, with why (from the upgrade page), or only the
       why, once, for a plan cancelled in Creem's portal -->
  <AppSheet v-model:open="open" :title="title" no-autofocus :ui="{ content: 'max-w-md' }" @after:leave="reset">
    <template #content>
      <div class="px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-7 sm:pb-6">
        <template v-if="!done">
          <div class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-sand text-ink-soft">
            <UIcon name="i-lucide-heart-crack" class="size-7" />
          </div>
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
              <UButton block size="lg" class="justify-center" :label="t('dashboard.billing.cancel.keep', { plan: planName })" :disabled="busy" @click="open = false" />
              <UButton block size="lg" color="error" variant="soft" class="justify-center" :loading="busy" :label="t('dashboard.billing.cancel.confirm')" @click="send(false)" />
            </template>
            <template v-else>
              <UButton block size="lg" class="justify-center" :loading="busy" :disabled="!picked.length && !message.trim()" :label="t('dashboard.billing.cancel.send')" @click="send(false)" />
              <UButton block color="neutral" variant="ghost" class="justify-center" :disabled="busy" :label="t('dashboard.billing.cancel.skip')" @click="send(true)" />
            </template>
          </div>
        </template>

        <!-- Thanks -->
        <div v-else class="text-center">
          <div class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-pink-500 text-white">
            <UIcon name="i-lucide-heart-handshake" class="size-7" />
          </div>
          <h2 class="mt-4 text-lg font-semibold text-ink">{{ t('dashboard.billing.cancel.thanks') }}</h2>
          <p class="mt-2 text-sm text-ink-soft">{{ t('dashboard.billing.cancel.thanksText') }}</p>
          <p v-if="doneUntil" class="mt-3 rounded-2xl bg-sand/60 px-4 py-3 text-sm text-ink">
            {{ t(isTrial ? 'dashboard.billing.cancel.doneTrial' : 'dashboard.billing.cancel.done', { plan: planName, date: doneUntil }) }}
          </p>
          <UButton block size="lg" class="mt-5 justify-center" :label="t('dashboard.billing.cancel.close')" @click="open = false" />
        </div>
      </div>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
import { CANCEL_REASONS, type CancelReason } from '#shared/cancelReasons'
import { LANGUAGE_INFO, toAppLanguage } from '#shared/language'

const { t, locale } = useI18n()
const toast = useToast()
const { info, refresh } = useBilling()
const { request, close } = useCancelPlan()
const { track } = useAnalytics()

const open = computed({
  get: () => !!request.value,
  set: (value) => {
    if (value) return
    // Closed without answering: not asked again
    if (mode.value === 'ask' && !done.value && !busy.value) {
      $fetch('/api/billing/cancel', { method: 'POST', body: { cancel: false, skip: true } }).then(() => refresh()).catch(() => {})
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

const picked = ref<CancelReason[]>([])
const message = ref('')
const busy = ref(false)
const done = ref(false)
const doneUntil = ref('')

function toggle(reason: CancelReason) {
  picked.value = picked.value.includes(reason) ? picked.value.filter(r => r !== reason) : [...picked.value, reason]
}

async function send(skip: boolean) {
  busy.value = true
  const cancel = mode.value === 'cancel'
  try {
    const res = await $fetch<{ endsAt: string | null }>('/api/billing/cancel', {
      method: 'POST',
      body: { reasons: skip ? [] : picked.value, message: skip ? '' : message.value, cancel, skip },
    })
    track(cancel ? 'plan_cancelled' : skip ? 'cancel_reason_skipped' : 'cancel_reason_sent', {
      plan: sub.value?.plan, trial: isTrial.value, reasons: picked.value.join(','), wrote: !!message.value.trim(),
    })
    if (skip) {
      close()
    } else {
      doneUntil.value = cancel ? formatDate(res.endsAt) || until.value : ''
      done.value = true
    }
    await refresh()
  } catch (error: any) {
    toast.add({ title: t('dashboard.billing.cancel.failed'), description: error?.data?.statusMessage, color: 'error' })
  } finally {
    busy.value = false
  }
}

function reset() {
  picked.value = []
  message.value = ''
  done.value = false
  doneUntil.value = ''
}

// Cancelled in Creem's portal: ask why, once, when the dashboard opens
// (after a moment, and not over the "you're upgraded" screen)
watch(() => info.value?.askCancelReason, (ask) => {
  if (ask && !request.value && !info.value?.celebrate) setTimeout(() => { if (!request.value) request.value = 'ask' }, 1500)
}, { immediate: true })
</script>
