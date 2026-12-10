<template>
  <!-- Commissions open or closed and the slots left, changed from the
       dashboard without opening the editor: saved straight to the live page -->
  <AppSheet
    v-model:open="open"
    :title="t('dashboard.commission.title')"
    :description="t('dashboard.commission.lead')"
    no-autofocus
    :ui="{ content: 'sm:max-w-[440px]', body: 'p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6' }"
  >
    <template #body>
      <div class="flex flex-col gap-5">
        <BioCommissionControls :data="form" @update="patch => Object.assign(form, patch)" />
        <UFormField :label="t('blocks.commission.note')">
          <UTextarea v-model="form.note" :placeholder="t('blocks.commission.notePlaceholder')" :rows="2" autoresize :maxlength="300" class="w-full" />
        </UFormField>
        <UButton size="lg" block :loading="saving" icon="i-lucide-check" :label="t('dashboard.commission.save')" @click="save" />
      </div>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
import type { CommissionBlock } from '~/types/bio'

const props = defineProps<{
  username: string
  data: CommissionBlock['data']
}>()

const emit = defineEmits<{
  saved: [data: CommissionBlock['data']]
}>()

const open = defineModel<boolean>('open', { default: false })
const { t } = useI18n()
const toast = useToast()

const form = reactive<CommissionBlock['data']>({ status: 'open' })
// Each time it opens, from the site's current values
watch(open, (isOpen) => {
  if (!isOpen) return
  const slots = commissionSlots(props.data)
  Object.assign(form, { status: props.data.status ?? 'open', slots: slots.total, free: slots.free, note: props.data.note ?? '' })
}, { immediate: true })

const saving = ref(false)
async function save() {
  saving.value = true
  try {
    const slots = commissionSlots(form)
    const saved = await $fetch<{ status: CommissionBlock['data']['status']; slots: number; free: number; note?: string }>(`/api/admin/bio/${props.username}/commission`, {
      method: 'PATCH',
      body: { status: form.status, slots: slots.total, free: slots.free, note: form.note ?? '' },
    })
    emit('saved', { ...props.data, ...saved })
    toast.add({ title: t('dashboard.commission.saved'), color: 'success', icon: 'i-lucide-check' })
    open.value = false
  } catch (error: any) {
    toast.add({ title: t('dashboard.commission.failed'), description: error?.data?.statusMessage, color: 'error' })
  } finally {
    saving.value = false
  }
}
</script>
