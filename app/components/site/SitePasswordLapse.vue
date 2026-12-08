<template>
  <!-- A password the plan no longer covers: works for a few days after the
       plan ends, then the site is hidden until it's removed or the plan is back -->
  <div
    v-if="state && (state.paused || state.gracedUntil)"
    class="mb-4 flex flex-wrap items-center gap-x-3 gap-y-3 rounded-2xl p-3.5 ring-1"
    :class="state.paused ? 'bg-red-50 ring-red-200' : 'bg-amber-50 ring-amber-200'"
  >
    <span
      class="flex size-9 shrink-0 items-center justify-center self-start rounded-full sm:self-center"
      :class="state.paused ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'"
    >
      <UIcon :name="state.paused ? 'i-lucide-eye-off' : 'i-lucide-lock'" class="size-[18px]" />
    </span>
    <div class="min-w-0 flex-1 basis-48">
      <p class="text-sm font-semibold" :class="state.paused ? 'text-red-950' : 'text-amber-950'">
        {{ state.paused ? t('dashboard.privacy.lapsePausedTitle') : t('dashboard.privacy.lapseGraceTitle') }}
      </p>
      <p class="mt-0.5 text-[13px] leading-snug" :class="state.paused ? 'text-red-900/80' : 'text-amber-900/80'">
        {{ state.paused ? t('dashboard.privacy.lapsePausedText') : t('dashboard.privacy.lapseGraceText', { date: graceLabel }) }}
      </p>
    </div>
    <div class="flex w-full gap-2 sm:w-auto">
      <UButton
        :label="t('dashboard.privacy.lapseRemove')"
        color="neutral"
        variant="outline"
        icon="i-lucide-lock-open"
        class="flex-1 justify-center sm:flex-none"
        :loading="removing"
        @click="remove"
      />
      <UButton
        :label="t('dashboard.tracking.upgrade')"
        icon="i-lucide-sparkles"
        class="flex-1 justify-center sm:flex-none"
        @click="upgrade.open('protect', 'starter')"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ username: string }>()
const emit = defineEmits<{ removed: [] }>()

const { t, locale } = useI18n()
const toast = useToast()
const upgrade = useUpgradePrompt()

const api = computed(() => `/api/admin/bio/${props.username}/access`)
const state = ref<{ hasPassword: boolean; paused: boolean; gracedUntil: string | null } | null>(null)

async function load() {
  try {
    state.value = await $fetch(api.value)
  } catch {
    state.value = null
  }
}
onMounted(load)
watch(() => props.username, load)
// Set or removed in the site's privacy settings
watch(useState('site-password-changed', () => 0), load)

const graceLabel = computed(() =>
  state.value?.gracedUntil ? new Date(state.value.gracedUntil).toLocaleDateString(locale.value, { day: 'numeric', month: 'long' }) : '',
)

const removing = ref(false)
async function remove() {
  removing.value = true
  try {
    await $fetch(api.value, { method: 'PUT', body: { password: null } })
    state.value = null
    useState('site-password-changed', () => 0).value++
    toast.add({ title: t('dashboard.privacy.removed'), color: 'success' })
    emit('removed')
  } catch (error: any) {
    toast.add({ title: t('common.error'), description: error?.data?.statusMessage, color: 'error' })
  } finally {
    removing.value = false
  }
}

defineExpose({ load })
</script>
