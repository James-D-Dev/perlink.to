<template>
  <!-- "Edit from your phone" (lit.link's "Easy editing with just a mobile
       phone"): the editor's phone layout drawn in HTML, the tabs, blocks and
       Publish button it has, with no numbers or data in it -->
  <MarketingMkSection id="mobile" :padded="false">
    <div class="grid md:grid-cols-[1.1fr_1fr]">
      <div v-reveal class="px-5 py-16 sm:px-8 md:py-24">
        <p class="mk-eyebrow mb-4">{{ h.mobile.eyebrow }}</p>
        <h2 class="mk-display text-3xl sm:text-4xl md:text-[44px]">{{ h.mobile.title }}</h2>
        <p class="mt-4 max-w-md text-base leading-relaxed text-ink-muted md:text-lg">{{ h.mobile.text }}</p>
        <ul class="mt-8 flex flex-col gap-3">
          <li v-for="point in h.mobile.points" :key="point" class="flex items-center gap-3 text-[15px] text-ink">
            <UIcon name="i-lucide-check" class="size-4 shrink-0 text-perlink-blue" />
            {{ point }}
          </li>
        </ul>
      </div>
      <div class="flex items-end justify-center bg-sand px-5 pt-12 md:border-l md:border-line">
        <div v-reveal="120" class="w-[250px] overflow-hidden rounded-t-[34px] border-x-[7px] border-t-[7px] border-ink bg-paper shadow-[0_24px_60px_rgba(12,11,10,0.18)]" role="img" :aria-label="h.mobile.mockAlt">
          <div aria-hidden="true">
            <!-- Top bar: the site and Publish -->
            <div class="flex items-center gap-2 border-b border-line px-3 py-2.5">
              <span class="flex size-6 items-center justify-center rounded-full bg-[#6B4F3A] text-[11px] font-semibold text-white">M</span>
              <span class="min-w-0 flex-1 truncate text-[12px] font-medium text-ink">Moka Café</span>
              <span class="rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-paper">{{ h.mobile.publish }}</span>
            </div>
            <!-- Tabs -->
            <div class="flex gap-1 px-3 pt-3">
              <span
                v-for="(tab, i) in h.mobile.tabs"
                :key="tab"
                class="rounded-full px-2.5 py-1 text-[11px]"
                :class="i === 0 ? 'bg-ink text-paper' : 'text-ink-muted'"
              >{{ tab }}</span>
            </div>
            <!-- Blocks, one being dragged -->
            <div class="flex flex-col gap-2 p-3">
              <div
                v-for="(block, i) in h.mobile.blocks"
                :key="block"
                class="flex items-center gap-2.5 rounded-xl bg-paper px-2.5 py-2.5 ring-1 ring-line"
                :class="i === 1 && 'mk-drag relative z-10 shadow-[0_10px_24px_rgba(12,11,10,0.16)] ring-ink/30'"
              >
                <UIcon name="i-lucide-grip-vertical" class="size-3.5 shrink-0 text-ink-faint" />
                <span class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-sand">
                  <UIcon :name="BLOCK_ICONS[i]!" class="size-3.5 text-ink" />
                </span>
                <span class="min-w-0 flex-1 truncate text-[12px] font-medium text-ink">{{ block }}</span>
                <UIcon name="i-lucide-eye" class="size-3.5 shrink-0 text-ink-faint" />
              </div>
              <div class="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-line py-2.5 text-[11px] font-medium text-ink-muted">
                <UIcon name="i-lucide-plus" class="size-3.5" />
                {{ h.mobile.add }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </MarketingMkSection>
</template>

<script setup lang="ts">
import { HOME_COPY } from '~/data/homeCopy'

const { lang } = useMarketingLang()
const h = computed(() => HOME_COPY[lang.value])

const BLOCK_ICONS = ['i-lucide-link', 'i-lucide-utensils', 'i-lucide-clock', 'i-lucide-images']
</script>

<style>
/* The lifted block bobs a little, as if held */
.mk-drag {
  animation: mk-drag 2.4s ease-in-out infinite;
}
@keyframes mk-drag {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  50% { transform: translate3d(4px, -3px, 0) rotate(-1deg); }
}
@media (prefers-reduced-motion: reduce) {
  .mk-drag { animation: none; }
}
</style>
