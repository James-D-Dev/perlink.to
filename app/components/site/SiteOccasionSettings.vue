<template>
  <!-- The day this site is for: its owner is emailed two weeks before it
       comes round again (server/utils/occasionReminders) -->
  <div class="space-y-3">
    <div class="grid gap-2 sm:grid-cols-[1fr_8rem_6rem]">
      <UFormField :label="t('dashboard.occasion.kind')">
        <USelect v-model="kind" :items="kindItems" class="w-full" />
      </UFormField>
      <UFormField :label="t('dashboard.occasion.month')">
        <USelect v-model="month" :items="monthItems" class="w-full" />
      </UFormField>
      <UFormField :label="t('dashboard.occasion.day')">
        <USelect v-model="day" :items="dayItems" class="w-full" />
      </UFormField>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <UButton icon="i-lucide-bell" :loading="saving" :disabled="!month || !day || (saved === monthDay && savedKind === kind)" :label="t('dashboard.occasion.save')" @click="save" />
      <UButton v-if="saved" color="neutral" variant="ghost" :loading="stopping" :label="t('dashboard.occasion.stop')" @click="stop" />
      <UBadge v-if="saved" color="success" variant="subtle" icon="i-lucide-bell-ring" :label="t('dashboard.occasion.on')" class="ml-auto" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { OCCASION_KINDS, REMIND_DAYS_BEFORE, nextOccurrence, todayVietnam, type OccasionKind } from '#shared/occasions'

const props = defineProps<{ username: string }>()
const { t, locale } = useI18n()
const toast = useToast()
const { track } = useAnalytics()

const api = computed(() => `/api/admin/bio/${props.username}/occasion`)
const kind = ref<OccasionKind>('birthday')
const month = ref<number | undefined>()
const day = ref<number | undefined>()
const saved = ref<string | null>(null)
const savedKind = ref<OccasionKind | null>(null)
const saving = ref(false)
const stopping = ref(false)

const pad = (n: number) => String(n).padStart(2, '0')
const monthDay = computed(() => (month.value && day.value ? `${pad(month.value)}-${pad(day.value)}` : null))

const kindItems = computed(() => OCCASION_KINDS.map(value => ({ value, label: t(`dashboard.occasion.kinds.${value}`) })))
const monthItems = computed(() => Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: new Date(Date.UTC(2024, i, 1)).toLocaleDateString(locale.value, { month: 'long', timeZone: 'UTC' }),
})))
const dayItems = computed(() => {
  const last = month.value ? new Date(Date.UTC(2024, month.value, 0)).getUTCDate() : 31
  return Array.from({ length: last }, (_, i) => ({ value: i + 1, label: String(i + 1) }))
})
watch(month, () => { if (day.value && !dayItems.value.some(d => d.value === day.value)) day.value = undefined })

onMounted(async () => {
  try {
    const res = await $fetch<{ kind: OccasionKind | null; date: string | null }>(api.value)
    if (res.date) {
      const [m, d] = res.date.split('-').map(Number)
      month.value = m
      day.value = d
      kind.value = res.kind ?? 'other'
      saved.value = res.date
      savedKind.value = kind.value
    }
  } catch {
    // Not saved yet (new site)
  }
})

/** The day the reminder goes out, for the toast (a day already inside the
 * window this year is reminded about next year) */
function remindOn(date: string) {
  const DAY = 86400000
  const today = todayVietnam()
  let next = nextOccurrence(date, today)
  if (next.getTime() - today.getTime() <= REMIND_DAYS_BEFORE * DAY) next = nextOccurrence(date, new Date(next.getTime() + DAY))
  return new Date(next.getTime() - REMIND_DAYS_BEFORE * DAY).toLocaleDateString(locale.value, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

async function save() {
  if (!monthDay.value) return
  saving.value = true
  try {
    await $fetch(api.value, { method: 'PUT', body: { kind: kind.value, date: monthDay.value } })
    saved.value = monthDay.value
    savedKind.value = kind.value
    track('occasion_set', { kind: kind.value })
    toast.add({ title: t('dashboard.occasion.saved', { date: remindOn(monthDay.value) }), color: 'success' })
  } catch (error: any) {
    toast.add({ title: t('common.error'), description: error?.data?.statusMessage, color: 'error' })
  } finally {
    saving.value = false
  }
}

async function stop() {
  stopping.value = true
  try {
    await $fetch(api.value, { method: 'PUT', body: { kind: null, date: null } })
    saved.value = null
    savedKind.value = null
    toast.add({ title: t('dashboard.occasion.stopped') })
  } finally {
    stopping.value = false
  }
}
</script>
