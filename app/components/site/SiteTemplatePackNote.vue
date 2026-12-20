<template>
  <!-- In the editor: the site's template needs a pack the account doesn't
       have yet. Its price and a way to unlock it, before they press Publish -->
  <div
    v-if="pack && locked"
    class="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-gradient-to-r from-amber-50 to-pink-50 py-2.5 pl-3 pr-2.5 ring-1 ring-amber-200 dark:from-amber-400/10 dark:to-pink-400/10 dark:ring-amber-300/25"
  >
    <span class="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-amber-400 to-pink-500 text-white shadow-sm">
      <UIcon name="i-lucide-lock" class="size-3.5" />
    </span>
    <p class="min-w-0 flex-1 text-sm text-amber-950 dark:text-amber-100">
      <span class="font-semibold">{{ t('dashboard.templatePacks.selected', { name: t(`dashboard.templatePacks.names.${pack}`), price }) }}</span>
      {{ ' ' }}{{ t('dashboard.templatePacks.selectedText') }}
    </p>
    <UButton
      size="sm"
      icon="i-lucide-sparkles"
      class="shrink-0 bg-gradient-to-r from-amber-500 to-pink-500 text-white hover:opacity-90"
      :label="t('dashboard.templatePacks.unlock', { price })"
      @click="unlock"
    />
  </div>
</template>

<script setup lang="ts">
import { TEMPLATE_PACK_BY_ID, templatePackOf } from '#shared/templatePacks'
import { formatUsd, formatVnd } from '#shared/plans'

const props = defineProps<{ templateId: string | null | undefined }>()
const { t, locale } = useI18n()
const { state, ensure } = useTemplatePacks()
const { open } = useTemplatePackPrompt()

const pack = computed(() => templatePackOf(props.templateId))
// Only once the account is known to need it (not early accounts, paid plans or owners of the pack)
const locked = computed(() => !!state.value?.signedIn && !state.value.all && !state.value.packs.find(p => p.id === pack.value)?.owned)
const price = computed(() => {
  const info = pack.value ? TEMPLATE_PACK_BY_ID[pack.value] : null
  if (!info) return ''
  return locale.value === 'vi' ? formatVnd(info.price) : formatUsd(info.priceUsd)
})

function unlock() {
  if (!pack.value) return
  useAnalytics().track('template_pack_cta', { pack: pack.value })
  open(pack.value)
}

watch(pack, (value) => { if (value) ensure() }, { immediate: true })
</script>
