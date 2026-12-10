<template>
  <!-- Commissions open, a waitlist or closed, with a dot per slot (filled
       ones are taken) and a button down to the page's order form -->
  <section class="p-5" :style="cardStyle">
    <div class="flex items-center justify-between gap-3">
      <h2 class="text-[17px]" :style="headingStyle">{{ data.title || t('commissions') }}</h2>
      <span
        class="flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
        :class="tone === 'open' ? 'bg-emerald-500/15' : tone === 'waitlist' ? 'bg-amber-500/20' : 'bg-current/10'"
        role="status"
      >
        <span class="relative flex size-2">
          <span v-if="tone !== 'closed'" class="absolute inline-flex size-full animate-ping rounded-full opacity-60" :class="tone === 'open' ? 'bg-emerald-500' : 'bg-amber-500'" />
          <span class="relative inline-flex size-2 rounded-full" :class="tone === 'open' ? 'bg-emerald-500' : tone === 'waitlist' ? 'bg-amber-500' : 'bg-current opacity-50'" />
        </span>
        {{ statusLabel }}
      </span>
    </div>

    <div v-if="slots.total && tone !== 'closed'" class="mt-4">
      <div class="flex flex-wrap gap-1.5" aria-hidden="true">
        <span
          v-for="n in slots.total"
          :key="n"
          class="size-3.5 rounded-full"
          :style="n <= slots.total - slots.free ? accentDot : emptyDot"
        />
      </div>
      <p class="mt-2 text-sm font-medium tabular-nums">
        {{ slots.free ? t('commissionSlotsFree', { n: slots.free, total: slots.total }) : t('commissionSlotsFull', { total: slots.total }) }}
      </p>
    </div>

    <p v-if="data.note" class="mt-3 whitespace-pre-line text-sm opacity-75">{{ data.note }}</p>

    <a
      v-if="formHref && tone !== 'closed'"
      :href="formHref"
      class="mt-4 flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98]"
      :style="accentStyle"
      @click="scrollToForm"
    >
      <UIcon :name="tone === 'open' ? 'i-lucide-brush' : 'i-lucide-list-plus'" class="size-4" />
      {{ tone === 'open' ? t('commissionRequest') : t('commissionJoinWaitlist') }}
    </a>
  </section>
</template>

<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { CommissionBlock } from '~/types/bio'

const props = defineProps<{
  data: CommissionBlock['data']
  cardStyle?: CSSProperties
  accentStyle?: CSSProperties
  headingStyle?: CSSProperties
  /** The page's order form (#block-…), if it has one */
  formHref?: string
}>()

const { t } = useSiteI18n()

const slots = computed(() => commissionSlots(props.data))

// Open with every slot taken reads as a waitlist
const tone = computed(() => {
  const status = props.data.status ?? 'open'
  if (status === 'open' && slots.value.total && !slots.value.free) return 'waitlist'
  return status
})

const statusLabel = computed(() =>
  tone.value === 'open' ? t('commissionsOpen') : tone.value === 'waitlist' ? t('commissionsWaitlist') : t('commissionsClosed'),
)

const accentDot = computed<CSSProperties>(() => ({ background: props.accentStyle?.background ?? props.accentStyle?.backgroundColor ?? 'currentColor' }))
const emptyDot: CSSProperties = { boxShadow: 'inset 0 0 0 1.5px currentColor', opacity: 0.35 }

// A smooth scroll to the form instead of a jump
function scrollToForm(event: MouseEvent) {
  const target = props.formHref ? document.querySelector(props.formHref) : null
  if (!target) return
  event.preventDefault()
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>
