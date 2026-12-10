<template>
  <!-- A visitor sharing a live page: the apps people use in the site's
       language first, the link to copy, and the phone's own share sheet for
       everything else. Always light, whatever the page's theme. -->
  <UModal
    v-model:open="open"
    :title="siteT(lang, 'sharePage')"
    :ui="{
      overlay: 'bg-black/40 backdrop-blur-[2px]',
      // A sheet from the bottom on phones, a card in the middle on bigger screens
      content: 'inset-x-0 bottom-0 top-auto left-0 w-full max-w-none translate-x-0 translate-y-0 max-h-[90dvh] rounded-b-none rounded-t-3xl bg-white text-neutral-900 ring-0 divide-y-0 sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:w-[calc(100vw-2rem)] sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl',
      header: 'border-0 px-5 pb-0 pt-5',
      title: 'text-base font-semibold text-neutral-900',
      body: 'px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4',
    }"
    :close="{ color: 'neutral', variant: 'ghost', class: 'text-neutral-500 hover:bg-black/5', 'aria-label': siteT(lang, 'fromSiteClose') }"
  >
    <template #body>
      <div class="grid grid-cols-4 gap-x-1 gap-y-3">
        <button
          v-for="target in targets"
          :key="target.id"
          type="button"
          class="flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2 text-xs text-neutral-700 transition hover:bg-black/5"
          @click="shareTo(target)"
        >
          <span class="flex size-12 items-center justify-center rounded-full text-white" :style="{ background: target.color }">
            <UIcon :name="target.icon" class="size-[22px]" />
          </span>
          <span class="w-full truncate text-center">{{ target.label }}</span>
        </button>
      </div>

      <!-- A page with a 3D room: a 10-second clip of it to post (RoomClipRecorder) -->
      <button
        v-if="roomClip"
        type="button"
        class="mt-4 flex w-full items-center gap-3 rounded-2xl bg-neutral-900 py-2.5 pl-2.5 pr-4 text-left text-sm font-medium text-white transition hover:bg-black"
        @click="recordClip"
      >
        <span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15">
          <UIcon name="i-lucide-clapperboard" class="size-[18px]" />
        </span>
        <span class="min-w-0 flex-1">{{ siteT(lang, 'roomClipShareAction') }}</span>
        <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-white/60" />
      </button>

      <!-- The link, to copy -->
      <div class="mt-5 flex items-center gap-2 rounded-2xl bg-neutral-100 py-1.5 pl-4 pr-1.5">
        <span class="min-w-0 flex-1 truncate text-sm text-neutral-700">{{ display }}</span>
        <button
          type="button"
          class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-neutral-900 px-4 text-sm font-medium text-white transition hover:bg-black"
          @click="copy"
        >
          <UIcon :name="copied ? 'i-lucide-check' : 'i-lucide-copy'" class="size-4" />
          {{ copied ? siteT(lang, 'linkCopied') : siteT(lang, 'shareCopy') }}
        </button>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { siteT, type SiteLanguage } from '~/utils/siteI18n'

const props = defineProps<{
  /** The page's name, for the message */
  title?: string
  lang: SiteLanguage
  /** The page has a 3D room: offer a 10-second clip of it */
  roomClip?: boolean
}>()
const emit = defineEmits<{ recordClip: [] }>()

const open = defineModel<boolean>('open', { default: false })

function recordClip() {
  open.value = false
  emit('recordClip')
}

// The page being looked at, on whatever address it was opened (custom domains too)
const url = ref('')
watch(open, (isOpen) => {
  if (isOpen) url.value = `${window.location.origin}${window.location.pathname}`
})
const display = computed(() => url.value.replace(/^https?:\/\/(www\.)?/, ''))
const text = computed(() => props.title || '')

const canShare = ref(false)
onMounted(() => (canShare.value = 'share' in navigator))

interface Target { id: string; label: string; icon: string; color: string; href?: (u: string, text: string) => string }

const e = encodeURIComponent
const ALL: Record<string, Target> = {
  facebook: { id: 'facebook', label: 'Facebook', icon: 'i-simple-icons-facebook', color: '#1877f2', href: u => `https://www.facebook.com/sharer/sharer.php?u=${e(u)}` },
  whatsapp: { id: 'whatsapp', label: 'WhatsApp', icon: 'i-simple-icons-whatsapp', color: '#25d366', href: (u, t) => `https://wa.me/?text=${e(t ? `${t} ${u}` : u)}` },
  x: { id: 'x', label: 'X', icon: 'i-simple-icons-x', color: '#000000', href: (u, t) => `https://x.com/intent/post?url=${e(u)}${t ? `&text=${e(t)}` : ''}` },
  telegram: { id: 'telegram', label: 'Telegram', icon: 'i-simple-icons-telegram', color: '#26a5e4', href: (u, t) => `https://t.me/share/url?url=${e(u)}${t ? `&text=${e(t)}` : ''}` },
  line: { id: 'line', label: 'LINE', icon: 'i-simple-icons-line', color: '#06c755', href: u => `https://social-plugins.line.me/lineit/share?url=${e(u)}` },
  linkedin: { id: 'linkedin', label: 'LinkedIn', icon: 'i-simple-icons-linkedin', color: '#0a66c2', href: u => `https://www.linkedin.com/sharing/share-offsite/?url=${e(u)}` },
  threads: { id: 'threads', label: 'Threads', icon: 'i-simple-icons-threads', color: '#000000', href: (u, t) => `https://www.threads.net/intent/post?text=${e(t ? `${t} ${u}` : u)}` },
  reddit: { id: 'reddit', label: 'Reddit', icon: 'i-simple-icons-reddit', color: '#ff4500', href: (u, t) => `https://www.reddit.com/submit?url=${e(u)}${t ? `&title=${e(t)}` : ''}` },
  email: { id: 'email', label: '', icon: 'i-lucide-mail', color: '#6b7280', href: (u, t) => `mailto:?subject=${e(t)}&body=${e(u)}` },
  // No share link: the phone's share sheet, or the link copied
  zalo: { id: 'zalo', label: 'Zalo', icon: 'i-simple-icons-zalo', color: '#0068ff' },
  kakaotalk: { id: 'kakaotalk', label: 'KakaoTalk', icon: 'i-simple-icons-kakaotalk', color: '#3c1e1e' },
  wechat: { id: 'wechat', label: 'WeChat', icon: 'i-simple-icons-wechat', color: '#07c160' },
  more: { id: 'more', label: '', icon: 'i-lucide-ellipsis', color: '#a3a3a3' },
}

// Seven apps people use where the site's language is spoken, then "More"
// (the phone's own list) or, without one, email
const ORDER: Partial<Record<SiteLanguage, string[]>> = {
  en: ['whatsapp', 'facebook', 'x', 'telegram', 'linkedin', 'threads', 'reddit'],
  vi: ['facebook', 'zalo', 'telegram', 'x', 'whatsapp', 'threads', 'linkedin'],
  ja: ['line', 'x', 'facebook', 'threads', 'whatsapp', 'linkedin', 'telegram'],
  ko: ['kakaotalk', 'x', 'facebook', 'threads', 'line', 'whatsapp', 'telegram'],
  zh: ['wechat', 'whatsapp', 'x', 'facebook', 'telegram', 'line', 'linkedin'],
  th: ['line', 'facebook', 'x', 'whatsapp', 'telegram', 'threads', 'linkedin'],
  id: ['whatsapp', 'facebook', 'x', 'telegram', 'line', 'threads', 'linkedin'],
  es: ['whatsapp', 'facebook', 'x', 'telegram', 'linkedin', 'threads', 'reddit'],
  pt: ['whatsapp', 'facebook', 'x', 'telegram', 'linkedin', 'threads', 'reddit'],
  fr: ['whatsapp', 'facebook', 'x', 'telegram', 'linkedin', 'threads', 'reddit'],
  de: ['whatsapp', 'facebook', 'x', 'telegram', 'linkedin', 'threads', 'reddit'],
}
const targets = computed(() => [
  ...(ORDER[props.lang] ?? ORDER.en!).map(id => ALL[id]!),
  canShare.value
    ? { ...ALL.more!, label: siteT(props.lang, 'shareMore') }
    : { ...ALL.email!, label: siteT(props.lang, 'shareEmail') },
])

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined
async function copy() {
  try {
    await navigator.clipboard.writeText(url.value)
  } catch {
    // Older browsers: the link stays on screen to copy by hand
  }
  copied.value = true
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => (copied.value = false), 2000)
}

async function nativeShare() {
  try {
    await navigator.share({ title: text.value || undefined, url: url.value })
  } catch {
    // Closed without picking an app
  }
}

async function shareTo(target: Target) {
  if (target.href) {
    if (target.id === 'email') window.location.href = target.href(url.value, text.value)
    else window.open(target.href(url.value, text.value), '_blank', 'noopener,width=600,height=640')
    return
  }
  if (canShare.value) return nativeShare()
  await copy()
}
</script>
