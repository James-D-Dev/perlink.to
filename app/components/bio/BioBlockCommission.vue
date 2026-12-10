<template>
  <div class="bg-white dark:bg-white/[0.04] dark:backdrop-blur-xl rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
    <BioBlockItemHeader
      :is-active="isActive"
      :hidden="commissionBlock?.hidden"
      :title="t('blocks.commission.title')"
      block="commission"
      @toggle="$emit('toggle')"
      @toggle-hidden="toggleBlockHidden('commission')"
    >
      <template #preview>
        <span class="mr-2 max-w-40 truncate text-xs text-gray-500 dark:text-neutral-400">
          {{ t(`blocks.commission.${data.status ?? 'open'}`) }}<template v-if="slots.total"> · {{ slots.free }}/{{ slots.total }}</template>
        </span>
      </template>
    </BioBlockItemHeader>

    <div v-if="isActive" class="p-3 sm:p-4 border-t border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-white/[0.03] space-y-4">
      <BioCommissionControls :data="data" @update="update" />

      <UFormField :label="t('blocks.commission.note')">
        <UTextarea :model-value="data.note" :placeholder="t('blocks.commission.notePlaceholder')" :rows="2" autoresize class="w-full" @update:model-value="update({ note: String($event) })" />
      </UFormField>
      <UFormField :label="t('blocks.commission.heading')">
        <UInput :model-value="data.title" :placeholder="t('blocks.commission.headingPlaceholder')" class="w-full" @update:model-value="update({ title: String($event) })" />
      </UFormField>

      <!-- Where the quick switch lives, and what the button goes to -->
      <p class="flex items-start gap-2 rounded-lg bg-elevated px-3 py-2 text-xs text-muted">
        <UIcon name="i-lucide-smartphone" class="mt-0.5 size-4 shrink-0" />
        {{ t('blocks.commission.quickHint') }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { BioBlock, CommissionBlock } from '~/types/bio'
import { useBioBlock } from '~/composables/useBioBlock'

const props = defineProps<{
  isActive: boolean
  blocks: BioBlock[]
}>()

const emit = defineEmits<{
  toggle: []
  remove: []
  update: [data: CommissionBlock['data']]
}>()

const { t } = useI18n()
const { getBlock, toggleBlockHidden } = useBioBlock({ blocks: toRef(props, 'blocks') })
const commissionBlock = computed(() => getBlock<CommissionBlock>('commission'))
const data = computed<CommissionBlock['data']>(() => ({ status: 'open', ...(commissionBlock.value?.data || {}) }))
const slots = computed(() => commissionSlots(data.value))

function update(patch: Partial<CommissionBlock['data']>) {
  emit('update', { ...data.value, ...patch })
}
</script>
