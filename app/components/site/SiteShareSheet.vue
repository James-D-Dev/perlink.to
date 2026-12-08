<template>
  <!-- Sharing a site: the link, the phone's own share sheet, the apps people
       use in each country, and a QR code. Shown right after a site goes live
       (sites that get shared get visitors, and every visitor sees the badge).
       Self-contained so other things can sit beside it after publishing. -->
  <AppSheet
    v-model:open="open"
    :title="view === 'instagram' ? t('dashboard.shareSheet.instagramTitle') : live ? t('dashboard.shareSheet.titleLive') : t('dashboard.shareSheet.title')"
    :description="view === 'instagram' ? undefined : t('dashboard.shareSheet.lead')"
    no-autofocus
    :ui="{ content: 'sm:max-w-[560px]', body: 'p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6' }"
    @after:leave="view = 'main'"
  >
    <template #body>
      <!-- Instagram has no share link: the steps to put it in the bio -->
      <div v-if="view === 'instagram'" class="flex flex-col gap-5">
        <ol class="flex flex-col gap-3">
          <li v-for="(step, i) in instagramSteps" :key="i" class="flex gap-3 text-sm">
            <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-elevated text-xs font-semibold">{{ i + 1 }}</span>
            <span class="pt-0.5">{{ step }}</span>
          </li>
        </ol>
        <div class="flex items-center gap-2 rounded-xl bg-elevated px-3 py-2 text-sm">
          <span class="min-w-0 flex-1 truncate font-medium">{{ display }}</span>
          <UButton size="sm" color="neutral" variant="soft" :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'" :label="copied ? t('dashboard.shareSheet.copied') : t('dashboard.shareSheet.copy')" @click="copy('instagram')" />
        </div>
        <div class="flex flex-col gap-2 sm:flex-row-reverse">
          <UButton icon="i-simple-icons-instagram" class="justify-center sm:flex-1" :label="t('dashboard.shareSheet.openInstagram')" href="https://www.instagram.com/accounts/edit/" target="_blank" rel="noopener" />
          <UButton color="neutral" variant="ghost" icon="i-lucide-arrow-left" class="justify-center" :label="t('dashboard.shareSheet.back')" @click="view = 'main'" />
        </div>
      </div>

      <div v-else class="flex flex-col gap-5">
        <!-- The link, and the phone's share sheet where there is one -->
        <div class="flex flex-col gap-2">
          <div class="flex items-center gap-2 rounded-xl bg-elevated py-1.5 pl-3 pr-1.5">
            <UIcon name="i-lucide-globe" class="size-4 shrink-0 text-muted" />
            <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ display }}</span>
            <UButton size="sm" :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'" :label="copied ? t('dashboard.shareSheet.copied') : t('dashboard.shareSheet.copy')" @click="copy('copy')" />
          </div>
          <UButton v-if="canShare" size="lg" color="neutral" variant="outline" icon="i-lucide-share" class="justify-center" :label="t('dashboard.shareSheet.native')" @click="nativeShare('native')" />
        </div>

        <!-- Apps, the ones most used in the dashboard's language first -->
        <div class="grid grid-cols-4 gap-2">
          <button
            v-for="target in targets"
            :key="target.id"
            type="button"
            class="flex flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-xs transition hover:bg-elevated"
            @click="shareTo(target)"
          >
            <span class="flex size-11 items-center justify-center rounded-full text-white" :style="{ background: target.color }">
              <UIcon :name="target.icon" class="size-5" />
            </span>
            <span class="w-full truncate text-center">{{ target.label }}</span>
          </button>
        </div>

        <!-- A QR code, ready to print -->
        <div class="flex items-center gap-4 rounded-2xl bg-elevated p-3">
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="w-16 shrink-0 overflow-hidden rounded-lg ring-1 ring-black/5" v-html="qrPreview" />
          <div class="min-w-0 flex-1">
            <p class="text-sm font-medium">{{ t('dashboard.shareSheet.qrTitle') }}</p>
            <p class="text-xs text-muted">{{ t('dashboard.shareSheet.qrText') }}</p>
          </div>
          <UButton size="sm" color="neutral" variant="outline" icon="i-lucide-download" :loading="exporting" :label="t('dashboard.shareSheet.qrDownload')" @click="downloadQr" />
        </div>

        <UButton color="neutral" variant="ghost" class="justify-center" :label="t('dashboard.shareSheet.done')" @click="open = false" />
      </div>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
import { QR_CARD_HEIGHT, QR_CARD_WIDTH, qrCardPng, qrCardSvg } from '~/utils/qrCard'
import { normalizeSiteLanguage, siteT } from '~/utils/siteI18n'

const props = defineProps<{
  username: string
  /** The site's name, for the message and the QR card */
  title?: string
  /** The site's language (themeConfig.language), for the QR card's words */
  language?: string
  /** Just published: say it's live */
  live?: boolean
}>()

const emit = defineEmits<{ shared: [method: string] }>()
const open = defineModel<boolean>('open', { default: false })

const { t, locale } = useI18n()
const toast = useToast()

const view = ref<'main' | 'instagram'>('main')
const url = computed(() => `https://perlink.to/${props.username}`)
const display = computed(() => `perlink.to/${props.username}`)
const name = computed(() => props.title || props.username)

// The phone's own share sheet (it lists every app installed)
const canShare = ref(false)
onMounted(() => (canShare.value = typeof navigator !== 'undefined' && 'share' in navigator))

function track(method: string) {
  useAnalytics().track('share_site', { from: 'share_sheet', method, live: !!props.live })
  emit('shared', method)
}

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined
async function copyLink() {
  try {
    await navigator.clipboard.writeText(url.value)
  } catch {
    // Older browsers: the link stays on screen to copy by hand
  }
  copied.value = true
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => (copied.value = false), 2000)
}
async function copy(method: string) {
  await copyLink()
  track(method)
}

async function nativeShare(method: string) {
  try {
    await navigator.share({ title: name.value, url: url.value })
    track(method)
  } catch {
    // Closed without picking an app
  }
}

interface Target { id: string; label: string; icon: string; color: string; href?: (u: string, text: string) => string }

// Apps without a share link (Kakao, Zalo, WeChat) get the phone's share sheet,
// or the link copied with a word on where to paste it
const ALL: Record<string, Target> = {
  instagram: { id: 'instagram', label: 'Instagram', icon: 'i-simple-icons-instagram', color: 'linear-gradient(45deg,#f9a825,#e1306c 50%,#833ab4)' },
  whatsapp: { id: 'whatsapp', label: 'WhatsApp', icon: 'i-simple-icons-whatsapp', color: '#25d366', href: (u, text) => `https://wa.me/?text=${encodeURIComponent(`${text} ${u}`)}` },
  facebook: { id: 'facebook', label: 'Facebook', icon: 'i-simple-icons-facebook', color: '#1877f2', href: u => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
  x: { id: 'x', label: 'X', icon: 'i-simple-icons-x', color: '#000000', href: (u, text) => `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(u)}` },
  line: { id: 'line', label: 'LINE', icon: 'i-simple-icons-line', color: '#06c755', href: u => `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(u)}` },
  kakaotalk: { id: 'kakaotalk', label: 'KakaoTalk', icon: 'i-simple-icons-kakaotalk', color: '#3c1e1e' },
  telegram: { id: 'telegram', label: 'Telegram', icon: 'i-simple-icons-telegram', color: '#26a5e4', href: (u, text) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(text)}` },
  zalo: { id: 'zalo', label: 'Zalo', icon: 'i-simple-icons-zalo', color: '#0068ff' },
  wechat: { id: 'wechat', label: 'WeChat', icon: 'i-simple-icons-wechat', color: '#07c160' },
}
const ORDER: Record<string, string[]> = {
  en: ['instagram', 'whatsapp', 'facebook', 'x', 'line', 'kakaotalk', 'telegram', 'zalo'],
  vi: ['facebook', 'zalo', 'instagram', 'x', 'whatsapp', 'telegram', 'line', 'kakaotalk'],
  ja: ['line', 'x', 'instagram', 'facebook', 'whatsapp', 'kakaotalk', 'telegram', 'wechat'],
  ko: ['kakaotalk', 'instagram', 'x', 'facebook', 'line', 'whatsapp', 'telegram', 'wechat'],
  zh: ['wechat', 'whatsapp', 'instagram', 'x', 'facebook', 'line', 'telegram', 'kakaotalk'],
}
const targets = computed(() => (ORDER[locale.value] ?? ORDER.en!).map(id => ALL[id]!))

async function shareTo(target: Target) {
  if (target.id === 'instagram') {
    await copy('instagram')
    view.value = 'instagram'
    return
  }
  if (target.href) {
    window.open(target.href(url.value, name.value), '_blank', 'noopener,width=600,height=640')
    track(target.id)
    return
  }
  if (canShare.value) return nativeShare(target.id)
  await copy(target.id)
  toast.add({ title: t('dashboard.shareSheet.pasteIn', { app: target.label }), icon: 'i-lucide-check', color: 'success' })
}

const instagramSteps = computed(() => [1, 2, 3, 4].map(n => t(`dashboard.shareSheet.instagramStep${n}`)))

// The same printable card as the QR dialog (?ref=qr counts scans apart)
const qrSvg = computed(() => qrCardSvg({
  url: `${url.value}?ref=qr`,
  title: name.value,
  cta: siteT(normalizeSiteLanguage(props.language), 'qrScan'),
  caption: display.value,
  background: '#fdfcfb',
  foreground: '#0c0b0a',
  muted: '#6b655e',
}))
const qrPreview = computed(() => (open.value
  ? qrSvg.value.replace(`width="${QR_CARD_WIDTH}" height="${QR_CARD_HEIGHT}"`, 'width="100%" style="display:block;height:auto"')
  : ''))

const exporting = ref(false)
async function downloadQr() {
  exporting.value = true
  try {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(await qrCardPng(qrSvg.value))
    link.download = `perlink-${props.username}-qr.png`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    track('qr')
  } finally {
    exporting.value = false
  }
}
</script>
