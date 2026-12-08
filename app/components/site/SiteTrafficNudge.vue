<template>
  <!-- Real people visiting a free site: the moment owning it fully matters.
       Shown once there's traffic, until it's closed (remembered per site). -->
  <div v-if="visible" class="relative isolate mb-4 overflow-hidden rounded-3xl bg-paper p-5 ring-1 ring-line">
    <MarketingMkHeroBackdrop :fade="false" />
    <UButton
      class="absolute right-2 top-2"
      size="xs"
      color="neutral"
      variant="ghost"
      icon="i-lucide-x"
      :aria-label="t('dashboard.traffic.dismiss')"
      @click="dismiss"
    />
    <div class="flex flex-wrap items-center gap-4 pr-6">
      <span class="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-pink-500 text-white shadow-md">
        <UIcon name="i-lucide-trending-up" class="size-5" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="font-semibold text-ink">{{ t('dashboard.traffic.title', { n: views }, views) }}</p>
        <p class="mt-0.5 text-sm text-ink-muted">{{ t('dashboard.traffic.text') }}</p>
      </div>
      <div class="flex shrink-0 flex-col items-stretch gap-1 sm:items-end">
        <UButton
          v-if="info?.canTrial"
          icon="i-lucide-sparkles"
          :loading="trialStarting"
          :label="t('dashboard.billing.prompt.trial')"
          @click="startTrial('traffic', 'customDomain')"
        />
        <UButton v-else icon="i-lucide-crown" :label="t('dashboard.billing.prompt.seePlans')" to="/dashboard/upgrade?plan=plus" />
        <p v-if="info?.canTrial" class="text-center text-[11px] text-ink-muted sm:text-right">{{ t('dashboard.billing.prompt.trialNote') }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Enough visits to say people are coming (bots aren't counted)
const MIN_VIEWS = 10

const props = defineProps<{ bioPageId: string; username: string }>()

const { t } = useI18n()
const { info, ensure } = useBilling()
const { starting: trialStarting, start: startTrial } = useTrialCheckout()

const views = ref(0)
const dismissed = ref(true)
const momentKey = computed(() => `traffic:${props.username}`)

const visible = computed(() => !dismissed.value && info.value?.plan === 'free' && views.value >= MIN_VIEWS)

onMounted(async () => {
  dismissed.value = momentSeen(momentKey.value)
  if (dismissed.value) return
  const [billing, overview] = await Promise.all([
    ensure(),
    $fetch<{ success: boolean; data?: { total_clicks: number } }>(`/api/analytics/${props.bioPageId}/overview`, { query: { period: 'all' } }).catch(() => null),
  ])
  views.value = overview?.data?.total_clicks ?? 0
  if (billing?.plan === 'free' && views.value >= MIN_VIEWS) useAnalytics().track('upgrade_moment', { moment: 'traffic', views: views.value })
})

function dismiss() {
  dismissed.value = true
  markMomentSeen(momentKey.value)
  useAnalytics().track('upgrade_moment_dismissed', { moment: 'traffic' })
}
</script>
