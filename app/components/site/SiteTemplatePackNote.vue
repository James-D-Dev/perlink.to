<template>
  <!-- The template picked needs a pack the account doesn't have: its price,
       said as soon as it's picked, not first when they press Publish -->
  <p
    v-if="pack && locked"
    class="flex items-center gap-2 text-sm"
    :class="props.bar ? 'justify-center border-b border-line px-4 py-2 text-ink-muted' : 'rounded-2xl bg-amber-50 p-4 text-amber-950 ring-1 ring-amber-200 dark:bg-amber-400/10 dark:text-amber-100 dark:ring-amber-300/25'"
  >
    <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-amber-400 to-pink-500 text-white">
      <UIcon name="i-lucide-lock" class="size-3.5" />
    </span>
    <span class="min-w-0" :class="props.bar ? 'truncate' : ''">
      <span class="font-semibold text-ink">{{ t('dashboard.templatePacks.selected', { name: t(`dashboard.templatePacks.names.${pack}`), price }) }}</span>
      <span>{{ ' ' }}{{ t('dashboard.templatePacks.selectedText') }}</span>
    </span>
  </p>
</template>

<script setup lang="ts">
import { TEMPLATE_PACK_BY_ID, templatePackOf } from '#shared/templatePacks'
import { formatUsd, formatVnd } from '#shared/plans'

/** bar: one line, for the footer next to the button */
const props = defineProps<{ templateId: string | null | undefined; bar?: boolean }>()
const { t, locale } = useI18n()
const { state, ensure } = useTemplatePacks()

const pack = computed(() => templatePackOf(props.templateId))
// Like the card badge: only once the account is known to need it
const locked = computed(() => !!state.value?.signedIn && !state.value.all && !state.value.packs.find(p => p.id === pack.value)?.owned)
const price = computed(() => {
  const info = pack.value ? TEMPLATE_PACK_BY_ID[pack.value] : null
  if (!info) return ''
  return locale.value === 'vi' ? formatVnd(info.price) : formatUsd(info.priceUsd)
})

watch(pack, (value) => { if (value) ensure() }, { immediate: true })
</script>
