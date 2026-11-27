<template>
  <!-- While a 3D room loads (the room editor, and sites' 3D views): the
       animated Perlink mark on the room's dark screen, with how far it has
       got on live pages. Live pages: once the scene draws, the screen turns
       see-through, a frosted pane over the room as it comes in, clearing as
       the number rises -->
  <div
    class="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-5 overflow-hidden transition-colors duration-700"
    :class="clear ? 'bg-transparent' : 'bg-[#0a0a0a]'"
    aria-busy="true"
  >
    <!-- The room as it was last pictured, at once (it's in the page's HTML) -->
    <template v-if="poster">
      <img
        :src="poster"
        alt=""
        fetchpriority="high"
        decoding="async"
        class="absolute inset-0 size-full scale-110 object-cover blur-[6px] transition-opacity duration-700"
        :class="clear ? 'opacity-0' : 'opacity-100'"
      >
    </template>
    <!-- Frosted over the room: dimmer and blurrier at the start, clear at 100 -->
    <div v-if="progress" class="absolute inset-0" :style="paneStyle" />
    <AppLoader :size="clear ? 56 : 76" class="relative transition-all duration-500" />
    <div
      v-if="progress"
      class="relative flex w-32 flex-col items-center gap-2 transition-opacity duration-300"
      :class="shown === null ? 'opacity-0' : 'opacity-100'"
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="shown ?? 0"
    >
      <span class="text-[15px] font-semibold tabular-nums text-white drop-shadow">{{ shown ?? 0 }}%</span>
      <span class="h-[3px] w-full overflow-hidden rounded-full bg-white/15">
        <span class="block h-full origin-left rounded-full bg-[#2f8fff]" :style="{ transform: `scaleX(${exact / 100})` }" />
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { roomLoadStep, roomSceneVisible } from '~/utils/room/loadProgress'

const props = defineProps<{
  /** Show the percentage (live pages, where the room's steps report in) */
  progress?: boolean
  /** A picture of the room, shown behind while it loads */
  poster?: string | null
}>()
/** The number has reached 100 (live pages): the page takes the loader away then */
const emit = defineEmits<{ finished: [] }>()
let finished = false

// The scene shows through only on live pages (the editor keeps its dark screen)
const clear = computed(() => props.progress && roomSceneVisible.value)

// Not rendered on the server (the number is the browser's): it fades in
const shown = ref<number | null>(null)
const exact = ref(0)
let value = 0
let frame = 0
let last = 0
// A number that keeps running: it catches up quickly (but visibly, never in
// one jump) when a step is reached, and between steps it keeps climbing
// towards the step's ceiling, slower the closer it gets, never stalling
function tick(now: number) {
  const dt = Math.min(0.1, (now - (last || now)) / 1000)
  last = now
  const { floor, ceiling } = roomLoadStep.value
  const top = Math.max(floor, ceiling)
  const speed = value < floor
    ? Math.max(45, (floor - value) * 4)
    : Math.max(1.5, (top - value) * 0.7)
  // Short of the ceiling until the step after it is reached (or it's 100)
  const cap = top >= 100 ? 100 : top - 0.5
  value = Math.min(cap, value + speed * dt)
  exact.value = value
  shown.value = Math.floor(value)
  if (value >= 100 && !finished) {
    finished = true
    emit('finished')
  }
  frame = requestAnimationFrame(tick)
}
onMounted(() => {
  if (props.progress) frame = requestAnimationFrame(tick)
})
onBeforeUnmount(() => cancelAnimationFrame(frame))

const paneStyle = computed(() => {
  if (!clear.value) return {}
  const left = 1 - exact.value / 100
  return {
    backdropFilter: `blur(${(2 + 10 * left).toFixed(1)}px)`,
    WebkitBackdropFilter: `blur(${(2 + 10 * left).toFixed(1)}px)`,
    background: `rgba(10, 10, 10, ${(0.12 + 0.4 * left).toFixed(3)})`,
  }
})
</script>
