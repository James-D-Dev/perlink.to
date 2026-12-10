<template>
  <div class="bg-white dark:bg-white/[0.04] dark:backdrop-blur-xl rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
    <BioBlockItemHeader
      :is-active="isActive"
      :hidden="pressBlock?.hidden"
      :title="data.title || t('blocks.press.title')"
      block="press"
      @toggle="$emit('toggle')"
      @toggle-hidden="toggleBlockHidden('press')"
    >
      <template #preview>
        <span class="mr-2 text-xs text-gray-500 dark:text-neutral-400">{{ t('blocks.press.count', { n: data.items.length }, data.items.length) }}</span>
      </template>
    </BioBlockItemHeader>

    <div v-if="isActive" class="p-3 sm:p-4 border-t border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-white/[0.03] space-y-4">
      <UFormField :label="t('blocks.press.titleLabel')">
        <UInput :model-value="data.title" :placeholder="t('blocks.press.titlePlaceholder')" class="w-full" @update:model-value="update({ title: String($event) })" />
      </UFormField>

      <div v-for="(item, index) in data.items" :key="item.id" class="space-y-2 rounded-lg border border-default bg-default p-3 dark:border-white/10">
        <div class="flex items-center gap-2">
          <!-- Logo: upload, or the name stands in for it -->
          <label class="relative flex h-10 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-dashed border-accented bg-default text-muted hover:border-inverted dark:border-white/15" :title="t('blocks.press.logo')">
            <img v-if="item.logoUrl" :src="item.logoUrl" alt="" class="max-h-full max-w-full object-contain p-1">
            <UIcon v-else-if="uploadingItem === item.id" name="i-lucide-loader-circle" class="size-4 animate-spin" />
            <UIcon v-else name="i-lucide-image-plus" class="size-4" />
            <input type="file" accept="image/*" class="hidden" @change="onLogo($event, index, item.id)">
          </label>
          <UInput :model-value="item.name" :placeholder="t('blocks.press.namePlaceholder')" class="min-w-0 flex-1" @update:model-value="updateItem(index, { name: String($event) })" />
          <UButton variant="ghost" color="neutral" size="xs" icon="i-lucide-arrow-up" :disabled="index === 0" :aria-label="t('blocks.timeline.moveUp')" @click="move(index, -1)" />
          <UButton variant="ghost" color="neutral" size="xs" icon="i-lucide-arrow-down" :disabled="index === data.items.length - 1" :aria-label="t('blocks.timeline.moveDown')" @click="move(index, 1)" />
          <UButton variant="ghost" color="neutral" size="xs" icon="i-lucide-x" :aria-label="t('common.delete')" @click="removeItem(index)" />
        </div>
        <UInput :model-value="item.url" :placeholder="t('blocks.press.urlPlaceholder')" icon="i-lucide-link" class="w-full" @update:model-value="updateItem(index, { url: String($event) })" />
        <div class="flex items-center gap-2">
          <UButton v-if="item.logoUrl" variant="ghost" color="neutral" size="xs" :label="t('blocks.press.removeLogo')" @click="updateItem(index, { logoUrl: undefined })" />
          <span v-else class="text-xs text-muted">{{ t('blocks.press.logoHint') }}</span>
        </div>
      </div>

      <UButton size="sm" variant="soft" color="neutral" icon="i-lucide-plus" :label="t('blocks.press.add')" @click="addItem" />

      <UFormField :label="t('blocks.press.layout')">
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="option in layouts"
            :key="option.id"
            type="button"
            class="flex items-center gap-2 rounded-lg border p-2 text-sm transition-all"
            :class="(data.layout || 'wrap') === option.id ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-gray-300 dark:border-white/10 dark:hover:border-white/20'"
            @click="update({ layout: option.id })"
          >
            <UIcon :name="option.icon" class="size-4 shrink-0" />
            {{ option.label }}
          </button>
        </div>
      </UFormField>

      <label class="flex cursor-pointer items-start gap-3">
        <USwitch :model-value="data.mono !== false" @update:model-value="update({ mono: Boolean($event) })" />
        <span class="text-sm">
          <span class="font-medium text-highlighted">{{ t('blocks.press.mono') }}</span>
          <span class="block text-muted">{{ t('blocks.press.monoHint') }}</span>
        </span>
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nanoid } from 'nanoid'
import type { BioBlock, PressBlock, PressItem } from '~/types/bio'
import { useBioBlock } from '~/composables/useBioBlock'

const props = defineProps<{
  isActive: boolean
  blocks: BioBlock[]
  bioPageId?: string
}>()

const emit = defineEmits<{
  toggle: []
  remove: []
  update: [data: PressBlock['data']]
}>()

const { t } = useI18n()
const toast = useToast()
const { getBlock, toggleBlockHidden } = useBioBlock({ blocks: toRef(props, 'blocks') })
const pressBlock = computed(() => getBlock<PressBlock>('press'))
const data = computed<PressBlock['data']>(() => ({ ...(pressBlock.value?.data || {}), items: pressBlock.value?.data?.items ?? [] }))

const layouts = computed(() => [
  { id: 'wrap' as const, label: t('blocks.press.layoutWrap'), icon: 'i-lucide-layout-grid' },
  { id: 'scroll' as const, label: t('blocks.press.layoutScroll'), icon: 'i-lucide-gallery-horizontal' },
])

function update(patch: Partial<PressBlock['data']>) {
  emit('update', { ...data.value, ...patch })
}
function updateItem(index: number, patch: Partial<PressItem>) {
  update({ items: data.value.items.map((item, i) => (i === index ? { ...item, ...patch } : item)) })
}
function addItem() {
  update({ items: [...data.value.items, { id: nanoid(6), name: '' }] })
}
function removeItem(index: number) {
  update({ items: data.value.items.filter((_, i) => i !== index) })
}
function move(index: number, by: number) {
  const items = [...data.value.items]
  const [item] = items.splice(index, 1)
  items.splice(index + by, 0, item!)
  update({ items })
}

// Logos go through the same resize + upload as gallery images (WebP keeps
// a transparent background)
const { uploadImage } = useImageAlbumUpload()
const uploadingItem = ref<string | null>(null)
async function onLogo(event: Event, index: number, itemId: string) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !props.bioPageId) return
  uploadingItem.value = itemId
  try {
    updateItem(index, { logoUrl: await uploadImage(file, props.bioPageId) })
  } catch {
    toast.add({ title: t('blocks.press.logoFailed'), color: 'error' })
  } finally {
    uploadingItem.value = null
  }
}
</script>
