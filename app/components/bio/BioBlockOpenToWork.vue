<template>
  <div class="bg-white dark:bg-white/[0.04] dark:backdrop-blur-xl rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
    <BioBlockItemHeader
      :is-active="isActive"
      :hidden="workBlock?.hidden"
      :title="t('blocks.openToWork.title')"
      block="open-to-work"
      @toggle="$emit('toggle')"
      @toggle-hidden="toggleBlockHidden('open-to-work')"
    >
      <template #preview>
        <span v-if="data.role" class="mr-2 max-w-40 truncate text-xs text-gray-500 dark:text-neutral-400">{{ data.role }}</span>
      </template>
    </BioBlockItemHeader>

    <div v-if="isActive" class="p-3 sm:p-4 border-t border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-white/[0.03] space-y-4">
      <UFormField :label="t('blocks.openToWork.role')" required>
        <UInput :model-value="data.role" :placeholder="t('blocks.openToWork.rolePlaceholder')" :maxlength="80" class="w-full" @update:model-value="update({ role: String($event) })" />
      </UFormField>
      <UFormField :label="t('blocks.openToWork.location')">
        <UInput :model-value="data.location" :placeholder="t('blocks.openToWork.locationPlaceholder')" :maxlength="80" icon="i-lucide-map-pin" class="w-full" @update:model-value="update({ location: String($event) || undefined })" />
      </UFormField>

      <UFormField :label="t('blocks.openToWork.workMode')">
        <div class="flex flex-wrap gap-1.5">
          <UButton
            v-for="option in modeOptions"
            :key="option.value ?? 'any'"
            size="sm"
            :color="data.workMode === option.value ? 'primary' : 'neutral'"
            :variant="data.workMode === option.value ? 'solid' : 'soft'"
            :label="option.label"
            :aria-pressed="data.workMode === option.value"
            @click="update({ workMode: option.value })"
          />
        </div>
      </UFormField>

      <UFormField :label="t('blocks.openToWork.availableFrom')" :help="t('blocks.openToWork.availableHelp')">
        <UInput type="date" :model-value="data.availableFrom" class="w-full" @update:model-value="update({ availableFrom: String($event) || undefined })" />
      </UFormField>
      <UFormField :label="t('blocks.openToWork.cvUrl')">
        <UInput :model-value="data.cvUrl" placeholder="https://…" icon="i-lucide-file-text" class="w-full" @update:model-value="update({ cvUrl: String($event).trim() || undefined })" />
      </UFormField>
      <UFormField :label="t('blocks.openToWork.contact')" :help="t('blocks.openToWork.contactHelp')">
        <UInput :model-value="data.contact" :placeholder="t('blocks.openToWork.contactPlaceholder')" icon="i-lucide-send" class="w-full" @update:model-value="update({ contact: String($event).trim() || undefined })" />
      </UFormField>
      <UFormField :label="t('blocks.openToWork.note')">
        <UTextarea :model-value="data.note" :placeholder="t('blocks.openToWork.notePlaceholder')" :rows="2" :maxlength="300" autoresize class="w-full" @update:model-value="update({ note: String($event) || undefined })" />
      </UFormField>

      <div class="flex items-start gap-2 rounded-lg bg-elevated/60 p-3 text-xs text-muted">
        <UIcon name="i-lucide-box" class="mt-0.5 size-4 shrink-0" />
        <span>{{ t('blocks.openToWork.roomNote') }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { BioBlock, OpenToWorkBlock, WorkMode } from '~/types/bio'
import { useBioBlock } from '~/composables/useBioBlock'

const props = defineProps<{
  isActive: boolean
  blocks: BioBlock[]
}>()

const emit = defineEmits<{
  toggle: []
  remove: []
  update: [data: OpenToWorkBlock['data']]
}>()

const { t } = useI18n()
const { getBlock, toggleBlockHidden } = useBioBlock({ blocks: toRef(props, 'blocks') })
const workBlock = computed(() => getBlock<OpenToWorkBlock>('open-to-work'))
const data = computed<OpenToWorkBlock['data']>(() => ({ role: '', ...(workBlock.value?.data || {}) }))

const modeOptions = computed<{ value: WorkMode | undefined; label: string }[]>(() => [
  ...(['remote', 'hybrid', 'onsite'] as const).map(value => ({ value, label: t(`blocks.openToWork.modes.${value}`) })),
  { value: undefined, label: t('blocks.openToWork.anyMode') },
])

function update(patch: Partial<OpenToWorkBlock['data']>) {
  emit('update', { ...data.value, ...patch })
}
</script>
