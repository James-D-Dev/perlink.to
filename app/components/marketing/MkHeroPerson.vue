<template>
  <!-- The hero's person: a phone with a sample person's page, which then
       steps into the same page's 3D room, and back. Plain HTML (no page
       render, no 3D) so it paints with the server's HTML; the room picture
       comes after the page has loaded. Reduced motion: no turns on its own,
       the switch still shows either. -->
  <figure class="relative">
    <div class="relative aspect-square overflow-hidden rounded-[28px] bg-sand ring-1 ring-line sm:aspect-[5/4] md:aspect-[4/5]">
      <!-- The room: the sakura land, behind the phone -->
      <img
        v-if="roomLoaded"
        src="/images/landing/sakura-720.webp"
        srcset="/images/landing/sakura-720.webp 720w, /images/landing/sakura-1080.webp 1080w"
        sizes="(min-width: 768px) 45vw, 100vw"
        width="720"
        height="379"
        :alt="h.person.roomAlt"
        :aria-hidden="!room"
        class="absolute inset-0 size-full object-cover transition-[opacity,transform] duration-1000 ease-out motion-reduce:transition-none"
        :class="room ? 'scale-100 opacity-100' : 'scale-110 opacity-0'"
        fetchpriority="low"
      >
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent transition-opacity duration-1000 motion-reduce:transition-none" :class="room ? 'opacity-100' : 'opacity-0'" aria-hidden="true" />

      <!-- The phone, with the person's page -->
      <div
        class="absolute left-1/2 top-[8%] w-[50%] max-w-[250px] sm:w-[56%] origin-bottom transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
        :class="room ? 'translate-x-[8%] translate-y-[34%] scale-[0.6] sm:translate-x-[24%]' : '-translate-x-1/2'"
        role="img"
        :aria-label="h.person.pageAlt"
        :aria-hidden="room"
      >
        <div class="overflow-hidden rounded-[30px] border-[6px] border-ink bg-[#F7F5F2] shadow-[0_24px_60px_rgba(12,11,10,0.22)]">
          <div class="flex flex-col items-center px-4 pb-5 pt-6 text-center">
            <img
              src="/images/templates/photos/personal-avatar-xs.webp"
              srcset="/images/templates/photos/personal-avatar-xs.webp 1x, /images/templates/photos/personal-avatar-sm.webp 2x"
              width="64"
              height="64"
              alt=""
              class="size-16 rounded-full object-cover"
            >
            <p class="mt-3 font-display text-[19px] font-medium leading-tight tracking-tight text-[#1C1A17]">Mia Laurent</p>
            <p class="mt-0.5 text-xs text-[#1C1A17]/60">{{ h.person.job }}</p>
            <div class="mt-3 flex gap-2 text-[#1C1A17]">
              <span v-for="icon in SOCIAL" :key="icon" class="flex size-7 items-center justify-center rounded-full ring-1 ring-[#E8E4DF]">
                <UIcon :name="icon" class="size-3.5" />
              </span>
            </div>
            <div class="mt-4 flex w-full flex-col gap-2">
              <span v-for="link in h.person.links" :key="link" class="rounded-[10px] bg-white px-3 py-2.5 text-[12px] font-medium text-[#1C1A17] ring-1 ring-[#E8E4DF]">{{ link }}</span>
            </div>
            <div class="mt-3 grid w-full grid-cols-3 gap-1.5">
              <span v-for="n in 3" :key="n" class="aspect-square rounded-md bg-[#E8E4DF]" />
            </div>
          </div>
        </div>
      </div>

      <!-- Page / 3D room -->
      <div class="absolute right-3 top-3 flex rounded-full bg-paper/85 p-1 text-xs ring-1 ring-line backdrop-blur" role="group" :aria-label="h.person.switchLabel">
        <button
          v-for="view in (['page', 'room'] as const)"
          :key="view"
          type="button"
          class="h-7 rounded-full px-3 transition-colors"
          :class="(view === 'room') === room ? 'bg-ink text-paper' : 'text-ink-muted hover:text-ink'"
          :aria-pressed="(view === 'room') === room"
          @click="pick(view === 'room')"
        >
          {{ view === 'room' ? h.person.room : h.person.page }}
        </button>
      </div>

      <!-- Who it is, marked as a sample -->
      <figcaption class="absolute bottom-3 left-3 right-3 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span class="inline-flex items-center gap-2 rounded-full bg-paper/90 py-1 pl-1 pr-3 text-[13px] text-ink ring-1 ring-line backdrop-blur">
          <img src="/images/templates/photos/personal-avatar-xs.webp" width="24" height="24" alt="" class="size-6 rounded-full object-cover">
          <span><span class="font-medium">Mia Laurent</span> · {{ h.person.job }}</span>
        </span>
        <span class="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white">{{ h.person.sample }}</span>
        <span v-if="room" class="w-full text-xs text-white/90 sm:w-auto">{{ h.person.roomCaption }}</span>
      </figcaption>
    </div>
  </figure>
</template>

<script setup lang="ts">
import { HOME_COPY } from '~/data/homeCopy'

const { lang } = useMarketingLang()
const h = computed(() => HOME_COPY[lang.value])

const SOCIAL = ['i-simple-icons-instagram', 'i-simple-icons-linkedin', 'i-simple-icons-github', 'i-lucide-mail']

const room = ref(false)
// The room's picture waits until the page has loaded, so it never competes
// with what the visitor sees first
const roomLoaded = ref(false)
let timer: ReturnType<typeof setInterval> | undefined

function pick(toRoom: boolean) {
  roomLoaded.value = true
  room.value = toRoom
  // A pick of their own stops the turns
  if (timer) clearInterval(timer)
  timer = undefined
}

onMounted(() => {
  const start = () => {
    roomLoaded.value = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    timer = setInterval(() => (room.value = !room.value), 4500)
  }
  if (document.readyState === 'complete') setTimeout(start, 1200)
  else window.addEventListener('load', () => setTimeout(start, 1200), { once: true })
})
onBeforeUnmount(() => timer && clearInterval(timer))
</script>
