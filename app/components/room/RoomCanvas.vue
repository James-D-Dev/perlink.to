<template>
  <div ref="containerRef" class="absolute inset-0 overflow-hidden" />
</template>

<script setup lang="ts">
import type { RoomConfig, WallSide } from '~/types/room'
import { RoomScene, type ObjectPatch, type RoomSceneStats } from '~/utils/room/RoomScene'
import { loadGpuKit } from '~/utils/room/gpu'
import { setRoomLoadStep, setRoomSceneVisible } from '~/utils/room/loadProgress'
import { daylightAtHour, getDaylight, type DaylightState } from '~/utils/room/daylight'
import type { GuestGiftType } from '#shared/guestbook'
import type { ShopProduct } from '~/utils/room/productCard'

const props = withDefaults(defineProps<{
  room: RoomConfig
  editable?: boolean
  selectedId?: string | null
  /** Preview a fixed hour (0-24) instead of the configured day/night mode */
  previewHour?: number | null
  /** Force day or night regardless of the configured mode */
  forceMode?: 'day' | 'night' | null
  /** Small thumbnail-style preview: renders at a low frame rate and quality */
  preview?: boolean
  /** Fly-in opening shot (live page) */
  intro?: boolean
  /** Guestbook gifts in front of the room, newest first */
  guests?: { id: string; gift: GuestGiftType }[]
  /** Products the product stands show; accent colour for prices */
  products?: ShopProduct[]
  shopAccent?: string
  soldOutLabel?: string
  buyLabel?: string
}>(), {
  editable: false,
  preview: false,
  intro: false,
  selectedId: null,
  previewHour: null,
  forceMode: null,
})

const emit = defineEmits<{
  select: [id: string | null]
  objectChange: [changes: { id: string; patch: ObjectPatch }[]]
  hover: [id: string | null, x: number, y: number, productId?: string]
  activate: [id: string, productId?: string]
  stats: [stats: RoomSceneStats]
  guestActivate: [id: string]
  guestHover: [id: string | null, x: number, y: number]
  /** The land is built and on screen */
  ready: []
}>()

const containerRef = ref<HTMLElement | null>(null)
let scene: RoomScene | null = null

let unmounted = false
onMounted(async () => {
  // WebGPU (with ?gpu=1) or WebGL: the renderer kit loads first (./gpu.ts)
  await loadGpuKit()
  if (props.intro) setRoomLoadStep(45, 55)
  // Let the page paint first (its loader): building the scene holds the main
  // thread for a while, on phones for a second or more
  await new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)))
  if (!containerRef.value || unmounted) return
  scene = new RoomScene(containerRef.value, {
    editable: props.editable,
    preview: props.preview,
    intro: props.intro,
    onSelect: id => emit('select', id),
    onObjectChange: changes => emit('objectChange', changes),
    onHover: (id, x, y, productId) => emit('hover', id, x, y, productId),
    onActivate: (id, productId) => emit('activate', id, productId),
    onStats: stats => emit('stats', stats),
    onGuestActivate: id => emit('guestActivate', id),
    onGuestHover: (id, x, y) => emit('guestHover', id, x, y),
    onFirstFrame: () => {
      if (!props.intro) return
      setRoomSceneVisible()
      setRoomLoadStep(80, 97)
    },
    onReady: () => {
      if (props.intro) setRoomLoadStep(100)
      emit('ready')
    },
  })
  if (props.products) scene.setProducts(props.products, props.shopAccent, props.soldOutLabel, props.buyLabel)
  scene.setRoom(props.room)
  if (props.guests) scene.setGuests(props.guests)
  scene.select(props.selectedId)
  applyPreview()
  // Built; the land's shaders compile next
  if (props.intro) setRoomLoadStep(70, 96)
})

onBeforeUnmount(() => {
  unmounted = true
  scene?.dispose()
  scene = null
})

watch(() => props.room, room => scene?.setRoom(room), { deep: true })
watch(() => props.selectedId, id => scene?.select(id))
// Gifts added after the room opened pop in
watch(() => props.guests, guests => scene?.setGuests(guests ?? [], true))
watch(() => [props.products, props.shopAccent] as const, ([products, accent]) => scene?.setProducts(products ?? [], accent, props.soldOutLabel, props.buyLabel), { deep: true })
watch(() => [props.previewHour, props.forceMode], applyPreview)

function applyPreview() {
  if (props.forceMode) {
    scene?.setDaylightOverride(getDaylight({ ...props.room.environment, mode: props.forceMode }))
  } else {
    scene?.setDaylightOverride(props.previewHour === null ? null : daylightAtHour(props.previewHour))
  }
}

defineExpose({
  snapshot(light?: number | DaylightState, maxWidth?: number) {
    return scene?.snapshot(light, maxWidth) ?? Promise.resolve(null)
  },
  /** true while models are still loading (or the scene isn't made yet) */
  isLoading() {
    return !scene || scene.loading
  },
  resetView() {
    scene?.resetView()
  },
  zoomBy(factor: number) {
    scene?.zoomBy(factor)
  },
  ridersOf(id: string) {
    return scene?.ridersOf(id) ?? []
  },
  focusObject(id: string) {
    scene?.focusObject(id)
  },
  focusGuest(id: string) {
    scene?.focusGuest(id)
  },
  setPaused(paused: boolean) {
    scene?.setPaused(paused)
  },
  /** The owner's character waves */
  greet(id: string) {
    scene?.greet(id)
  },
  /** Above an object on screen (the greeting bubble's place), in canvas pixels */
  screenPoint(id: string) {
    return scene?.screenPoint(id) ?? null
  },
  getDropTarget(clientX: number, clientY: number, wallMounted: boolean): { position: [number, number, number]; wall?: WallSide } | null {
    return scene?.getDropTarget(clientX, clientY, wallMounted) ?? null
  },
})
</script>
