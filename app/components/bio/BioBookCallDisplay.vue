<template>
  <!-- A call on the owner's own scheduling page (Cal.com, Calendly...). It
       opens in a new tab; with "on the page" on, a Cal.com or Calendly
       calendar opens under the button instead, loaded only once tapped -->
  <section class="space-y-3 p-5" :style="cardStyle">
    <div class="flex items-start gap-3">
      <span class="flex size-10 shrink-0 items-center justify-center rounded-full" :style="iconStyle">
        <UIcon name="i-lucide-calendar-clock" class="size-5" />
      </span>
      <div class="min-w-0">
        <h2 class="text-[17px]" :style="headingStyle">{{ data.title || t('bookCall') }}</h2>
        <p v-if="data.text" class="mt-0.5 whitespace-pre-line text-sm opacity-75">{{ data.text }}</p>
      </div>
    </div>

    <button
      v-if="inline"
      type="button"
      class="flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold"
      :style="buttonStyle"
      :aria-expanded="open"
      @click="toggle"
    >
      <UIcon :name="open ? 'i-lucide-chevron-up' : 'i-lucide-calendar-check'" class="size-4" />
      {{ data.label || t('bookCall') }}
    </button>
    <a
      v-else
      :href="link.href"
      target="_blank"
      rel="noopener noreferrer nofollow ugc"
      class="flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold"
      :style="buttonStyle"
      @click="track"
    >
      <UIcon name="i-lucide-calendar-check" class="size-4" />
      {{ data.label || t('bookCall') }}
      <UIcon name="i-lucide-arrow-up-right" class="size-4 opacity-70" />
    </a>

    <template v-if="inline && open">
      <div class="overflow-hidden bg-white" :style="{ borderRadius: buttonStyle?.borderRadius }">
        <iframe
          :src="embedSrc"
          :title="data.title || t('bookCall')"
          class="h-[640px] w-full"
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          referrerpolicy="strict-origin-when-cross-origin"
        />
      </div>
      <a :href="link.href" target="_blank" rel="noopener noreferrer nofollow ugc" class="flex items-center justify-center gap-1 text-xs opacity-70 hover:underline">
        {{ t('bookCallNewTab') }}
        <UIcon name="i-lucide-arrow-up-right" class="size-3.5" />
      </a>
    </template>
  </section>
</template>

<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { BookCallBlock } from '~/types/bio'

const props = defineProps<{
  data: BookCallBlock['data']
  cardStyle?: CSSProperties
  buttonStyle?: CSSProperties
  accentStyle?: CSSProperties
  headingStyle?: CSSProperties
  username?: string
  mode?: string
}>()

const { t } = useSiteI18n()
// Shown only for a valid link (BioPageView checks), so never null here
const link = computed(() => schedulingLink(props.data.url)!)
const inline = computed(() => !!props.data.inline && !!link.value.embed)
const iconStyle = computed<CSSProperties>(() => ({
  backgroundColor: String(props.accentStyle?.backgroundColor || 'currentColor'),
  color: String(props.accentStyle?.color || '#fff'),
}))

// Calendly wants the domain it sits on: perlink.to or the owner's own
const embedSrc = ref('')
const open = ref(false)
function toggle() {
  if (!open.value) {
    embedSrc.value = schedulingLink(props.data.url, window.location.hostname)?.embed ?? ''
    track()
  }
  open.value = !open.value
}

// Bookings show up in the owner's analytics
const track = () => trackVisitorAction(props.username ?? '', 'book', props.mode ?? 'preview')
</script>
