<template>
  <!-- Open / waitlist / closed and the slots, with big targets for a thumb.
       Shared by the block editor and the dashboard's quick sheet -->
  <div class="space-y-4">
    <div class="grid grid-cols-3 gap-1.5" role="radiogroup" :aria-label="t('blocks.commission.status')">
      <button
        v-for="option in STATUSES"
        :key="option.id"
        type="button"
        role="radio"
        :aria-checked="status === option.id"
        class="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-sm font-medium ring-1 transition"
        :class="status === option.id ? option.active : 'bg-default text-muted ring-default hover:text-highlighted'"
        @click="emit('update', { status: option.id })"
      >
        <span class="size-2.5 rounded-full" :class="option.dot" />
        {{ t(`blocks.commission.${option.id}`) }}
      </button>
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div>
        <p class="mb-1.5 text-sm font-medium text-highlighted">{{ t('blocks.commission.free') }}</p>
        <div class="flex items-center gap-1.5">
          <UButton icon="i-lucide-minus" color="neutral" variant="outline" size="lg" square :disabled="slots.free <= 0" :aria-label="t('blocks.commission.less')" @click="setFree(slots.free - 1)" />
          <span class="min-w-12 flex-1 text-center text-lg font-semibold tabular-nums text-highlighted">{{ slots.free }}<span class="text-sm font-normal text-muted">/{{ slots.total }}</span></span>
          <UButton icon="i-lucide-plus" color="neutral" variant="outline" size="lg" square :disabled="slots.free >= slots.total" :aria-label="t('blocks.commission.more')" @click="setFree(slots.free + 1)" />
        </div>
      </div>
      <div>
        <p class="mb-1.5 text-sm font-medium text-highlighted">{{ t('blocks.commission.slots') }}</p>
        <div class="flex items-center gap-1.5">
          <UButton icon="i-lucide-minus" color="neutral" variant="outline" size="lg" square :disabled="slots.total <= 0" :aria-label="t('blocks.commission.less')" @click="setTotal(slots.total - 1)" />
          <span class="min-w-12 flex-1 text-center text-lg font-semibold tabular-nums text-highlighted">{{ slots.total }}</span>
          <UButton icon="i-lucide-plus" color="neutral" variant="outline" size="lg" square :disabled="slots.total >= MAX_COMMISSION_SLOTS" :aria-label="t('blocks.commission.more')" @click="setTotal(slots.total + 1)" />
        </div>
      </div>
    </div>
    <p class="text-xs text-muted">{{ slots.total ? t('blocks.commission.slotsHint') : t('blocks.commission.noSlotsHint') }}</p>
  </div>
</template>

<script setup lang="ts">
import type { CommissionBlock, CommissionStatus } from '~/types/bio'

const props = defineProps<{
  data: Pick<CommissionBlock['data'], 'status' | 'slots' | 'free'>
}>()

const emit = defineEmits<{
  update: [patch: Partial<CommissionBlock['data']>]
}>()

const { t } = useI18n()

const STATUSES: { id: CommissionStatus; dot: string; active: string }[] = [
  { id: 'open', dot: 'bg-emerald-500', active: 'bg-emerald-50 text-emerald-800 ring-emerald-300 dark:bg-emerald-400/10 dark:text-emerald-200 dark:ring-emerald-300/30' },
  { id: 'waitlist', dot: 'bg-amber-500', active: 'bg-amber-50 text-amber-800 ring-amber-300 dark:bg-amber-400/10 dark:text-amber-200 dark:ring-amber-300/30' },
  { id: 'closed', dot: 'bg-neutral-400', active: 'bg-elevated text-highlighted ring-accented' },
]

const status = computed(() => props.data.status ?? 'open')
const slots = computed(() => commissionSlots(props.data))

function setFree(free: number) {
  emit('update', { free: Math.max(0, Math.min(slots.value.total, free)) })
}

// Fewer slots never leaves more free than there are; a new slot starts free
function setTotal(total: number) {
  const next = Math.max(0, Math.min(MAX_COMMISSION_SLOTS, total))
  const grew = next > slots.value.total
  emit('update', { slots: next, free: grew ? slots.value.free + (next - slots.value.total) : Math.min(slots.value.free, next) })
}
</script>
