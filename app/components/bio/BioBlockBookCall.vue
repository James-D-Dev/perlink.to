<template>
  <div class="bg-white dark:bg-white/[0.04] dark:backdrop-blur-xl rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
    <BioBlockItemHeader
      :is-active="isActive"
      :hidden="bookCallBlock?.hidden"
      :title="data.title || t('blocks.bookCall.title')"
      block="book-call"
      @toggle="$emit('toggle')"
      @toggle-hidden="toggleBlockHidden('book-call')"
    >
      <template #preview>
        <span v-if="providerName" class="mr-2 text-xs text-gray-500 dark:text-neutral-400">{{ providerName }}</span>
      </template>
    </BioBlockItemHeader>

    <div v-if="isActive" class="p-3 sm:p-4 border-t border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-white/[0.03] space-y-4">
      <UFormField
        :label="t('blocks.bookCall.url')"
        :help="link || !data.url?.trim() ? t('blocks.bookCall.urlHelp') : undefined"
        :error="data.url?.trim() && !link ? t('blocks.bookCall.urlInvalid') : undefined"
        required
      >
        <UInput :model-value="data.url" placeholder="https://cal.com/your-name/30min" icon="i-lucide-link" class="w-full" @update:model-value="update({ url: String($event) })" />
      </UFormField>
      <UFormField :label="t('blocks.bookCall.titleLabel')">
        <UInput :model-value="data.title" :placeholder="t('blocks.bookCall.titlePlaceholder')" class="w-full" @update:model-value="update({ title: String($event) })" />
      </UFormField>
      <UFormField :label="t('blocks.bookCall.text')">
        <UTextarea :model-value="data.text" :placeholder="t('blocks.bookCall.textPlaceholder')" :rows="2" autoresize class="w-full" @update:model-value="update({ text: String($event) })" />
      </UFormField>
      <UFormField :label="t('blocks.bookCall.label')">
        <UInput :model-value="data.label" :placeholder="t('blocks.bookCall.labelPlaceholder')" class="w-full" @update:model-value="update({ label: String($event) })" />
      </UFormField>

      <!-- Cal.com and Calendly can show the calendar on the page itself -->
      <label class="flex items-start gap-3" :class="link?.embed ? 'cursor-pointer' : 'opacity-60'">
        <USwitch :model-value="!!data.inline && !!link?.embed" :disabled="!link?.embed" @update:model-value="update({ inline: Boolean($event) })" />
        <span class="text-sm">
          <span class="font-medium text-highlighted">{{ t('blocks.bookCall.inline') }}</span>
          <span class="block text-muted">{{ t(link?.embed ? 'blocks.bookCall.inlineHint' : 'blocks.bookCall.inlineOnly') }}</span>
        </span>
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { BioBlock, BookCallBlock } from '~/types/bio'
import { useBioBlock } from '~/composables/useBioBlock'

const props = defineProps<{
  isActive: boolean
  blocks: BioBlock[]
}>()

const emit = defineEmits<{
  toggle: []
  remove: []
  update: [data: BookCallBlock['data']]
}>()

const { t } = useI18n()
const { getBlock, toggleBlockHidden } = useBioBlock({ blocks: toRef(props, 'blocks') })
const bookCallBlock = computed(() => getBlock<BookCallBlock>('book-call'))
const data = computed<BookCallBlock['data']>(() => ({ ...(bookCallBlock.value?.data || {}), url: bookCallBlock.value?.data?.url ?? '' }))

const link = computed(() => schedulingLink(data.value.url))
const providerName = computed(() => (link.value?.provider === 'cal' ? 'Cal.com' : link.value?.provider === 'calendly' ? 'Calendly' : ''))

function update(patch: Partial<BookCallBlock['data']>) {
  emit('update', { ...data.value, ...patch })
}
</script>
