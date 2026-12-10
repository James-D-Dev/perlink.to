<template>
  <!-- Looking for work: a green chip, the role, where and from when, then
       the CV and a way to get in touch. Also the 3D room's "Open to work" sheet -->
  <section class="px-5 py-6 sm:px-6" :style="cardStyle">
    <p class="flex justify-center">
      <!-- Solid green, so it reads on light and dark themes alike -->
      <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
        <span class="relative flex size-1.5">
          <span class="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-70 motion-reduce:hidden" />
          <span class="relative inline-flex size-1.5 rounded-full bg-white" />
        </span>
        {{ t('openToWork') }}
      </span>
    </p>
    <h3 class="mt-3 text-center text-xl font-semibold leading-snug" :style="titleStyle">{{ data.role }}</h3>

    <ul class="mt-4 flex flex-col items-center gap-1.5 text-sm">
      <li v-if="data.location" class="inline-flex items-center gap-1.5">
        <UIcon name="i-lucide-map-pin" class="size-4 shrink-0 opacity-60" />{{ data.location }}
      </li>
      <li v-if="data.workMode" class="inline-flex items-center gap-1.5">
        <UIcon :name="MODE_ICON[data.workMode]" class="size-4 shrink-0 opacity-60" />{{ t(MODE_LABEL[data.workMode]) }}
      </li>
      <li class="inline-flex items-center gap-1.5 font-medium">
        <UIcon name="i-lucide-calendar-check" class="size-4 shrink-0 opacity-60" />{{ availability }}
      </li>
    </ul>
    <p v-if="data.note" class="mt-3 whitespace-pre-line text-center text-sm leading-relaxed opacity-80">{{ data.note }}</p>

    <div v-if="cvHref || contactLink" class="mt-5 grid gap-2" :class="cvHref && contactLink && 'grid-cols-2'">
      <a
        v-if="contactLink"
        :href="contactLink"
        :target="contactLink.startsWith('mailto:') ? undefined : '_blank'"
        rel="noopener noreferrer nofollow ugc"
        class="press flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold"
        :style="buttonStyle"
      >
        <UIcon :name="contactLink.startsWith('mailto:') ? 'i-lucide-mail' : 'i-lucide-send'" class="size-4" />
        {{ t('contactMe') }}
      </a>
      <a
        v-if="cvHref"
        :href="cvHref"
        target="_blank"
        rel="noopener noreferrer nofollow ugc"
        class="press flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold"
        :style="outlineStyle"
      >
        <UIcon name="i-lucide-file-text" class="size-4" />
        {{ t('viewCv') }}
      </a>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { OpenToWorkBlock, WorkMode } from '~/types/bio'
import type { SiteMessageKey } from '~/utils/siteI18n'

const props = defineProps<{
  data: OpenToWorkBlock['data']
  cardStyle?: CSSProperties
  /** The page's filled button */
  accentStyle?: CSSProperties
  headingStyle?: CSSProperties
}>()

const { t, lang } = useSiteI18n()

const MODE_LABEL: Record<WorkMode, SiteMessageKey> = { remote: 'workRemote', onsite: 'workOnsite', hybrid: 'workHybrid' }
const MODE_ICON: Record<WorkMode, string> = { remote: 'i-lucide-wifi', onsite: 'i-lucide-building-2', hybrid: 'i-lucide-arrow-left-right' }

const cvHref = computed(() => (props.data.cvUrl?.trim() ? safeWebUrl(props.data.cvUrl.trim()) : ''))
const contactLink = computed(() => contactHref(props.data.contact))

// A date with no time of day reads the same on the server and in the browser;
// whether it has passed is decided by the visitor's clock, after mount
const today = ref<Date | null>(null)
onMounted(() => {
  const now = new Date()
  today.value = new Date(now.getFullYear(), now.getMonth(), now.getDate())
})
const from = computed(() => {
  const [year, month, day] = (props.data.availableFrom || '').split('-').map(Number)
  return year && month && day ? new Date(year, month - 1, day) : null
})
const availability = computed(() => {
  if (!from.value || (today.value && from.value <= today.value)) return t('availableNow')
  return t('availableFrom', { date: from.value.toLocaleDateString(lang.value, { day: 'numeric', month: 'long', year: 'numeric' }) })
})

// ---------- Looks ----------
const accent = computed(() => String(props.accentStyle?.backgroundColor || 'currentColor'))
const titleStyle = computed<CSSProperties>(() => ({ fontFamily: props.headingStyle?.fontFamily }))
const radius = computed(() => `calc(${String(props.cardStyle?.borderRadius || '16px')} * 0.7)`)
const buttonStyle = computed<CSSProperties>(() => ({ ...props.accentStyle, borderRadius: radius.value }))
const outlineStyle = computed<CSSProperties>(() => ({ border: `1.5px solid ${accent.value}`, color: accent.value, borderRadius: radius.value }))
</script>

<style scoped>
.press { transition: transform 0.15s ease, filter 0.15s ease; -webkit-tap-highlight-color: transparent; }
.press:active { transform: scale(0.97); filter: brightness(0.95); }
@media (prefers-reduced-motion: reduce) {
  .press { transition: none; }
}
</style>
