<template>
  <!-- Sharing: the share sheet (Zalo, LINE, KakaoTalk… first in their
       countries, as in SiteShareSheet) and the printable QR card. A picture
       of both, nothing to tap; the QR card is drawn once it's on screen
       (the home page loads this part lazily, hydrate-on-visible) -->
  <MarketingMkSection id="share" :eyebrow="h.share.eyebrow" :title="h.share.title" :description="h.share.description">
    <div class="grid gap-10 md:grid-cols-[1fr_1.1fr] md:items-center">
      <ul class="flex flex-col gap-6">
        <li v-for="(point, i) in h.share.points" :key="point.title" v-reveal="i * 90" class="flex gap-4">
          <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-sand text-ink">
            <UIcon :name="POINT_ICONS[i]!" class="size-5" />
          </span>
          <div>
            <p class="text-[15px] font-medium text-ink">{{ point.title }}</p>
            <p class="mt-1 text-sm leading-relaxed text-ink-muted">{{ point.text }}</p>
          </div>
        </li>
      </ul>

      <div v-reveal="120" class="relative rounded-2xl bg-sand p-5 sm:p-8" role="img" :aria-label="h.share.sheetTitle">
        <span class="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white">{{ h.share.sample }}</span>
        <div class="flex flex-col gap-5 sm:flex-row sm:items-end">
          <!-- The share sheet -->
          <div class="min-w-0 flex-1 rounded-2xl bg-paper p-4 shadow-[0_12px_40px_rgba(12,11,10,0.10)] ring-1 ring-line" aria-hidden="true">
            <p class="text-sm font-medium text-ink">{{ h.share.sheetTitle }}</p>
            <div class="mt-3 flex items-center gap-2 rounded-xl bg-sand py-1.5 pl-3 pr-1.5">
              <UIcon name="i-lucide-globe" class="size-4 shrink-0 text-ink-muted" />
              <span class="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">{{ h.share.qrCaption }}</span>
              <span class="rounded-full bg-ink px-3 py-1 text-xs font-medium text-paper">{{ h.share.copy }}</span>
            </div>
            <div class="mt-4 grid grid-cols-4 gap-x-1 gap-y-3">
              <span v-for="app in apps" :key="app.id" class="flex flex-col items-center gap-1.5 text-[11px] text-ink-soft">
                <span class="flex size-10 items-center justify-center rounded-full text-white" :style="{ background: app.color }">
                  <UIcon :name="app.icon" class="size-5" />
                </span>
                <span class="w-full truncate text-center">{{ app.label }}</span>
              </span>
            </div>
          </div>
          <!-- The QR card, as it prints -->
          <div class="mx-auto w-40 shrink-0 overflow-hidden rounded-xl shadow-[0_12px_40px_rgba(12,11,10,0.14)] ring-1 ring-line sm:mx-0 sm:w-44" aria-hidden="true">
            <img v-if="qr" :src="qr" :width="QR_CARD_WIDTH" :height="QR_CARD_HEIGHT" alt="" class="block h-auto w-full">
            <div v-else class="aspect-[600/846] bg-paper" />
          </div>
        </div>
      </div>
    </div>
  </MarketingMkSection>
</template>

<script setup lang="ts">
import { HOME_COPY } from '~/data/homeCopy'
import { QR_CARD_HEIGHT, QR_CARD_WIDTH, qrCardSvg } from '~/utils/qrCard'
import type { MarketingLang } from '~/data/marketingCopy'

const { lang } = useMarketingLang()
const h = computed(() => HOME_COPY[lang.value])

const POINT_ICONS = ['i-lucide-message-circle', 'i-lucide-qr-code', 'i-lucide-link']

const APPS = {
  zalo: { label: 'Zalo', icon: 'i-simple-icons-zalo', color: '#0068ff' },
  line: { label: 'LINE', icon: 'i-simple-icons-line', color: '#06c755' },
  kakaotalk: { label: 'KakaoTalk', icon: 'i-simple-icons-kakaotalk', color: '#3c1e1e' },
  wechat: { label: 'WeChat', icon: 'i-simple-icons-wechat', color: '#07c160' },
  facebook: { label: 'Facebook', icon: 'i-simple-icons-facebook', color: '#1877f2' },
  whatsapp: { label: 'WhatsApp', icon: 'i-simple-icons-whatsapp', color: '#25d366' },
  telegram: { label: 'Telegram', icon: 'i-simple-icons-telegram', color: '#26a5e4' },
  x: { label: 'X', icon: 'i-simple-icons-x', color: '#0c0b0a' },
}
type AppId = keyof typeof APPS
// The apps most used where each language is spoken first; Zalo, LINE and
// KakaoTalk always in view
const ORDER: Record<MarketingLang, AppId[]> = {
  en: ['whatsapp', 'facebook', 'zalo', 'line', 'kakaotalk', 'telegram', 'x', 'wechat'],
  vi: ['zalo', 'facebook', 'telegram', 'x', 'whatsapp', 'line', 'kakaotalk', 'wechat'],
  zh: ['wechat', 'whatsapp', 'line', 'telegram', 'facebook', 'x', 'zalo', 'kakaotalk'],
  ja: ['line', 'x', 'facebook', 'whatsapp', 'telegram', 'kakaotalk', 'zalo', 'wechat'],
  ko: ['kakaotalk', 'x', 'facebook', 'line', 'whatsapp', 'telegram', 'zalo', 'wechat'],
}
const apps = computed(() => ORDER[lang.value].map(id => ({ id, ...APPS[id] })))

// The card leads to Perlink itself: a sample must never send a scan to
// somebody's real address
const qr = ref('')
onMounted(() => {
  qr.value = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrCardSvg({
    url: 'https://perlink.to',
    title: 'Mia Laurent',
    cta: h.value.share.qrCta,
    caption: h.value.share.qrCaption,
    background: '#F7F5F2',
    foreground: '#1C1A17',
    muted: '#7A746C',
  }))}`
})
</script>
