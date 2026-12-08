<template>
  <!-- A setting the plan doesn't have: what it is, and a way in (the upgrade
       prompt, which leads with the free trial when there is one) -->
  <div class="flex flex-wrap items-center gap-3 rounded-lg bg-elevated/60 px-3 py-2">
    <UIcon name="i-lucide-lock" class="size-4 shrink-0 text-muted" />
    <p class="min-w-0 flex-1 text-sm text-muted">{{ text }}</p>
    <UButton
      size="xs"
      icon="i-lucide-sparkles"
      :label="trial ? t('dashboard.billing.nudge.tryFree') : t('dashboard.tracking.upgrade')"
      @click="upgrade.open(feature, plan)"
    />
  </div>
</template>

<script setup lang="ts">
import type { PlanId } from '#shared/plans'
import type { UpgradeFeature } from '~/composables/useBilling'

const props = defineProps<{
  feature: UpgradeFeature
  /** The cheapest plan that has it */
  plan: PlanId
  text: string
}>()

const { t } = useI18n()
const upgrade = useUpgradePrompt()
const { info } = useBilling()
const trial = computed(() => trialCoversPlan(info.value?.canTrial, props.plan))
</script>
