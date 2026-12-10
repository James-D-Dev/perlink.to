<template>
  <!-- A yes to listing the site on perlink.to/showcase (off by default);
       the page shows only published sites without a password -->
  <div class="flex items-start justify-between gap-4">
    <div class="min-w-0">
      <h3 class="font-semibold text-highlighted dark:text-white mb-1">{{ t('dashboard.showcase.heading') }}</h3>
      <p class="text-sm text-muted dark:text-neutral-400">{{ t('dashboard.showcase.text') }}</p>
      <NuxtLink to="/showcase" target="_blank" class="mt-2 inline-flex items-center gap-1 text-sm font-medium text-highlighted underline decoration-line underline-offset-4 hover:decoration-ink">
        {{ t('dashboard.showcase.see') }}
        <UIcon name="i-lucide-arrow-up-right" class="size-3.5" />
      </NuxtLink>
    </div>
    <USwitch :model-value="listed" :loading="saving" :disabled="!loaded" :aria-label="t('dashboard.showcase.heading')" @update:model-value="save($event as boolean)" />
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ username: string }>()
const { t } = useI18n()
const toast = useToast()

const api = computed(() => `/api/admin/bio/${props.username}/showcase`)
const listed = ref(false)
const loaded = ref(false)
const saving = ref(false)

onMounted(async () => {
  try {
    listed.value = (await $fetch<{ listed: boolean }>(api.value)).listed
  } catch {
    // Off until it loads
  } finally {
    loaded.value = true
  }
})

async function save(value: boolean) {
  saving.value = true
  try {
    await $fetch(api.value, { method: 'PUT', body: { listed: value } })
    listed.value = value
    useAnalytics().track('showcase_opt_in', { listed: value })
    toast.add({ title: value ? t('dashboard.showcase.on') : t('dashboard.showcase.off'), color: value ? 'success' : 'neutral' })
  } catch (error: any) {
    toast.add({ title: t('common.error'), description: error?.data?.statusMessage, color: 'error' })
  } finally {
    saving.value = false
  }
}
</script>
