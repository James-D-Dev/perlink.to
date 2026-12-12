<template>
  <!-- A paid template (shared/templatePacks) the account doesn't have yet: say
       so on its card, before anyone spends time on it -->
  <span
    v-if="pack && locked"
    :title="t('dashboard.templatePacks.title', { name: t(`dashboard.templatePacks.names.${pack}`) })"
    class="pointer-events-none absolute inset-x-1.5 bottom-1.5 z-10 flex items-center justify-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-r from-amber-400 to-pink-500 px-2 py-1 text-[10px] font-semibold tracking-tight sm:text-[11px] leading-none text-white shadow-md ring-1 ring-white/40"
  >
    <UIcon name="i-lucide-lock" class="size-3" />
    <span class="truncate">{{ props.compact ? price : t('dashboard.templatePacks.badge', { price }) }}</span>
  </span>
</template>

<script setup lang="ts">
import { TEMPLATE_PACK_BY_ID, templatePackOf } from '#shared/templatePacks'
import { formatUsd, formatVnd } from '#shared/plans'

/** Narrow cards (the editor's picker): the price alone */
const props = defineProps<{ templateId: string; compact?: boolean }>()
const { t, locale } = useI18n()
const { state, ensure } = useTemplatePacks()

const pack = computed(() => templatePackOf(props.templateId))
// Shown once the account is known to need it: not before it loads, not for
// accounts that keep every template (signed up earlier, a paid plan) or own the pack
const locked = computed(() => !!state.value?.signedIn && !state.value.all && !state.value.packs.find(p => p.id === pack.value)?.owned)
const price = computed(() => {
  const info = pack.value ? TEMPLATE_PACK_BY_ID[pack.value] : null
  if (!info) return ''
  return locale.value === 'vi' ? formatVnd(info.price) : formatUsd(info.priceUsd)
})

onMounted(() => { if (pack.value) ensure() })
</script>
