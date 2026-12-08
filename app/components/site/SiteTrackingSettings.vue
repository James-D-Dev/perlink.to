<template>
  <div class="space-y-4">
    <!-- Free plan: the fields show what's possible, the button opens the upgrade prompt -->
    <BillingLockedNote v-if="locked" feature="tracking" plan="starter" :text="t('dashboard.tracking.locked')" />

    <UFormField
      v-for="field in FIELDS"
      :key="field.key"
      :label="field.label"
      :help="t(`dashboard.tracking.help.${field.key}`)"
      :error="invalid[field.key] ? t('dashboard.tracking.invalid', { example: field.example }) : undefined"
    >
      <UInput
        :model-value="drafts[field.key]"
        :placeholder="field.example"
        :icon="field.icon"
        :disabled="locked"
        autocomplete="off"
        class="w-full"
        @update:model-value="drafts[field.key] = String($event)"
        @blur="commit(field.key)"
      />
    </UFormField>
    <p class="text-xs text-muted">{{ t('dashboard.tracking.note') }}</p>
  </div>
</template>

<script setup lang="ts">
import { TRACKING_FORMATS, normalizeTrackingId, type SiteTracking } from '#shared/tracking'
import type { BioData, ThemeConfig } from '~/types/bio'

const props = defineProps<{ bioData: BioData }>()
const emit = defineEmits<{ updateTheme: [patch: Partial<ThemeConfig>] }>()

const { t } = useI18n()
const { info, ensure } = useBilling()
onMounted(() => ensure())

const locked = computed(() => !!info.value && !info.value.limits.tracking)

type Key = keyof SiteTracking
const FIELDS: { key: Key; label: string; example: string; icon: string }[] = [
  { key: 'metaPixel', label: 'Facebook (Meta) Pixel ID', example: '1234567890123456', icon: 'i-simple-icons-meta' },
  { key: 'tiktokPixel', label: 'TikTok Pixel ID', example: 'C4ABCDEF123GHI456JKL', icon: 'i-simple-icons-tiktok' },
  { key: 'ga4', label: 'Google Analytics 4', example: 'G-ABC123XYZ9', icon: 'i-simple-icons-googleanalytics' },
  { key: 'gsc', label: 'Google Search Console', example: 'abcDEF123…', icon: 'i-simple-icons-googlesearchconsole' },
]

const saved = computed<SiteTracking>(() => props.bioData.themeConfig.tracking ?? {})
// What's typed, saved on blur once it's a valid ID (or empty)
const drafts = reactive<Record<Key, string>>({ metaPixel: '', tiktokPixel: '', ga4: '', gsc: '' })
const invalid = reactive<Record<Key, boolean>>({ metaPixel: false, tiktokPixel: false, ga4: false, gsc: false })
watch(saved, (value) => {
  for (const field of FIELDS) if (!invalid[field.key]) drafts[field.key] = value[field.key] ?? ''
}, { immediate: true })

function commit(key: Key) {
  // People paste whole snippets or meta tags: keep just the ID
  const id = normalizeTrackingId(key, drafts[key] ?? '')
  invalid[key] = !!id && !TRACKING_FORMATS[key].test(id)
  if (invalid[key]) return
  drafts[key] = id
  if ((saved.value[key] ?? '') === id) return
  const next: SiteTracking = { ...saved.value, [key]: id || undefined }
  emit('updateTheme', { tracking: next })
}
</script>
