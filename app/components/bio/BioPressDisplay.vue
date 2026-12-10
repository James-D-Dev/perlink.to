<template>
  <!-- "As featured in": a strip of logos (or names, without one), each
       linking to the story. On phones the strip wraps onto more rows, or
       stays one row to swipe -->
  <section>
    <h2 class="mb-3 text-center text-xs font-semibold uppercase tracking-[0.18em] opacity-60" :style="{ fontFamily: headingStyle?.fontFamily }">{{ data.title || t('featuredIn') }}</h2>
    <ul
      class="press-strip flex items-center gap-x-7 gap-y-4"
      :class="scroll ? 'press-strip--scroll -mx-4 snap-x snap-mandatory overflow-x-auto px-4 pb-1' : 'flex-wrap justify-center'"
    >
      <li v-for="item in items" :key="item.id" class="shrink-0" :class="scroll && 'snap-start'">
        <component
          :is="item.url ? 'a' : 'span'"
          :href="item.url ? safeWebUrl(item.url) : undefined"
          :target="item.url ? '_blank' : undefined"
          :rel="item.url ? 'noopener noreferrer nofollow ugc' : undefined"
          :aria-label="item.url ? t('pressRead', { name: item.name || '' }) : undefined"
          class="press-item flex h-9 items-center"
          :class="mono && 'press-item--mono'"
        >
          <img v-if="item.logoUrl" :src="item.logoUrl" :alt="item.name" class="max-h-7 w-auto max-w-[120px] object-contain" loading="lazy" decoding="async">
          <span v-else class="whitespace-nowrap text-[15px] font-semibold tracking-tight" :style="{ fontFamily: headingStyle?.fontFamily }">{{ item.name }}</span>
        </component>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { PressBlock } from '~/types/bio'

const props = defineProps<{
  data: PressBlock['data']
  headingStyle?: CSSProperties
}>()

const { t } = useSiteI18n()
const items = computed(() => (props.data.items ?? []).filter(item => item.name || item.logoUrl))
const mono = computed(() => props.data.mono !== false)
const scroll = computed(() => props.data.layout === 'scroll')
</script>

<style scoped>
.press-item { transition: opacity 0.2s ease, filter 0.2s ease; }
/* Grey and quiet, in colour on hover; names fade the same way */
.press-item--mono { opacity: 0.6; filter: grayscale(1); }
.press-item--mono:hover, .press-item--mono:focus-visible { opacity: 1; filter: none; }
a.press-item:not(.press-item--mono):hover { opacity: 0.75; }
.press-strip--scroll { scrollbar-width: none; -webkit-overflow-scrolling: touch; }
.press-strip--scroll::-webkit-scrollbar { display: none; }
</style>
