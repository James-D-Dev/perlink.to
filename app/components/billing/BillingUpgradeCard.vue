<template>
  <!-- The "go Pro" card: free accounts only. One card for the side menu
       (narrow) and the dashboard home on phones (wide), so they always match. -->
  <NuxtLink
    v-if="show"
    to="/dashboard/upgrade"
    class="pro-card group relative isolate block shrink-0 overflow-hidden rounded-3xl text-white shadow-[0_18px_40px_-18px_rgb(76_29_149/0.65)] ring-1 ring-white/10 transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.99]"
    :class="wide ? 'p-5 sm:p-6' : 'p-4'"
  >
    <!-- Night sky: deep violet into ember, with a faint aurora -->
    <span class="absolute inset-0 -z-20 bg-[linear-gradient(135deg,#1b1035_0%,#3b1d6e_45%,#8a2f5b_80%,#d9653b_120%)]" />
    <span class="pro-aurora absolute -inset-1/2 -z-10 opacity-70" />
    <span class="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_0%_0%,rgb(255_255_255/0.14),transparent_60%)]" />
    <!-- Stars -->
    <span class="pro-stars absolute inset-0 -z-10 opacity-60" />

    <!-- Floating planets, echoing the 3D lands -->
    <span class="pointer-events-none absolute -z-10" :class="wide ? '-right-6 -top-8' : '-right-7 -top-7'" aria-hidden="true">
      <MarketingMkOrb palette="sunset" :size="wide ? 110 : 76" />
    </span>
    <span class="pointer-events-none absolute -z-10" :class="wide ? 'bottom-7 right-24' : 'bottom-16 right-4'" aria-hidden="true">
      <MarketingMkOrb palette="sakura" :size="wide ? 34 : 22" />
    </span>
    <span v-if="wide" class="pointer-events-none absolute -bottom-10 right-8 -z-10" aria-hidden="true">
      <MarketingMkOrb palette="lagoon" :size="64" />
    </span>

    <!-- A band of light sweeps across now and then -->
    <span class="pro-sheen pointer-events-none absolute inset-y-0 -left-1/2 w-1/2" aria-hidden="true" />

    <!-- A seasonal sale takes the headline while it's on -->
    <p class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/90 ring-1 ring-white/20 backdrop-blur">
      <span v-if="promoView" aria-hidden="true">{{ promoView.emoji }}</span>
      <UIcon v-else name="i-lucide-sparkles" class="size-3.5 text-amber-200" />
      {{ promoView ? promoView.title : t('nav.proTitle') }}
    </p>
    <p class="mt-3 font-semibold leading-snug" :class="wide ? 'max-w-[14rem] text-xl sm:max-w-md sm:text-2xl' : 'pr-8 text-[15px]'">
      {{ promoView ? promoView.short : t('nav.proHeadline') }}
    </p>

    <ul class="mt-3 flex flex-wrap gap-1.5" :class="!wide && 'flex-col gap-1'">
      <li
        v-for="perk in perks"
        :key="perk.key"
        class="inline-flex items-center gap-1.5 text-white/85"
        :class="wide ? 'rounded-full bg-white/10 px-2.5 py-1 text-xs ring-1 ring-white/10' : 'text-xs'"
      >
        <UIcon :name="perk.icon" class="size-3.5 shrink-0 text-amber-200" />
        {{ t(`nav.proPerks.${perk.key}`) }}
      </li>
    </ul>

    <span
      class="mt-4 inline-flex items-center justify-center gap-1.5 rounded-full bg-white font-semibold text-[#3b1d6e] shadow-lg shadow-black/20 transition-[gap] group-hover:gap-2.5"
      :class="wide ? 'h-11 px-5 text-sm' : 'h-9 w-full text-[13px]'"
    >
      {{ t('nav.seePlans') }}
      <UIcon name="i-lucide-arrow-right" class="size-4" />
    </span>
  </NuxtLink>
</template>

<script setup lang="ts">
defineProps<{
  /** The wide banner (dashboard home on phones) rather than the side menu card */
  wide?: boolean
}>()

const { t } = useI18n()
const { loggedIn } = useUserSession()
const { view: promoView } = usePromo()

// Free accounts only, and only once we know (no flash for paying owners)
const { info: billing, ensure } = useBilling()
const show = computed(() => !!billing.value && billing.value.plan === 'free')
onMounted(() => { if (loggedIn.value) ensure() })

const perks = [
  { key: 'sites', icon: 'i-lucide-layers' },
  { key: 'room', icon: 'i-lucide-box' },
  { key: 'templates', icon: 'i-lucide-layout-template' },
]
</script>

<style scoped>
.pro-aurora {
  background:
    radial-gradient(40% 35% at 30% 70%, rgb(244 114 182 / 0.45), transparent 70%),
    radial-gradient(35% 30% at 75% 40%, rgb(129 140 248 / 0.45), transparent 70%),
    radial-gradient(30% 30% at 55% 90%, rgb(251 146 60 / 0.4), transparent 70%);
  animation: pro-aurora 14s ease-in-out infinite alternate;
}
.pro-stars {
  background-image:
    radial-gradient(1px 1px at 12% 22%, #fff, transparent),
    radial-gradient(1px 1px at 38% 12%, #fff, transparent),
    radial-gradient(1.5px 1.5px at 62% 30%, #fff, transparent),
    radial-gradient(1px 1px at 82% 62%, #fff, transparent),
    radial-gradient(1px 1px at 22% 78%, #fff, transparent),
    radial-gradient(1.5px 1.5px at 48% 58%, #fff, transparent),
    radial-gradient(1px 1px at 90% 18%, #fff, transparent);
  animation: pro-twinkle 4s ease-in-out infinite alternate;
}
.pro-sheen {
  background: linear-gradient(100deg, transparent 20%, rgb(255 255 255 / 0.18) 50%, transparent 80%);
  transform: skewX(-18deg);
  animation: pro-sheen 6s ease-in-out infinite;
}
.pro-card:hover .pro-sheen { animation-duration: 2.2s; }

@keyframes pro-aurora {
  from { transform: translate3d(-6%, 4%, 0) rotate(0deg); }
  to { transform: translate3d(6%, -4%, 0) rotate(20deg); }
}
@keyframes pro-twinkle {
  from { opacity: 0.35; }
  to { opacity: 0.75; }
}
@keyframes pro-sheen {
  0%, 60% { left: -60%; }
  100% { left: 130%; }
}
@media (prefers-reduced-motion: reduce) {
  .pro-aurora, .pro-stars, .pro-sheen { animation: none; }
  .pro-sheen { display: none; }
}
</style>
