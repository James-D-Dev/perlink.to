<template>
  <!-- The capture scene renders out of sight at 360x640 (720x1280 pixels),
       only while the clip is made -->
  <Teleport to="body">
    <div v-if="open && phase === 'making'" ref="sceneBox" class="pointer-events-none fixed -left-[10000px] top-0 h-[640px] w-[360px]" aria-hidden="true" />
  </Teleport>

  <!-- A visitor's 10-second clip of the room: a word on what it is, the
       clip being made, then share or download. Light, whatever the page -->
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0">
      <div
        v-if="open"
        class="fixed inset-0 z-[150] flex flex-col items-center justify-center gap-4 overflow-y-auto bg-neutral-950/75 p-4 text-white backdrop-blur-2xl"
        role="dialog"
        aria-modal="true"
        :aria-label="t('roomClipTitle')"
      >
        <!-- Before: what it makes, music on or off, Record -->
        <div v-if="phase === 'intro'" class="w-full max-w-sm rounded-3xl bg-white p-5 text-neutral-900 shadow-2xl">
          <div class="flex items-start gap-3">
            <span class="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-neutral-900 text-white">
              <UIcon name="i-lucide-clapperboard" class="size-5" />
            </span>
            <div class="min-w-0">
              <h2 class="text-base font-semibold">{{ t('roomClipTitle') }}</h2>
              <p class="mt-1 text-sm text-neutral-600">{{ t('roomClipIntro') }}</p>
            </div>
          </div>
          <button
            v-if="track"
            type="button"
            class="mt-4 flex w-full items-center gap-2 rounded-2xl bg-neutral-100 px-4 py-2.5 text-left text-sm"
            :aria-pressed="withMusic"
            @click="withMusic = !withMusic"
          >
            <UIcon :name="withMusic ? 'i-lucide-music' : 'i-lucide-volume-x'" class="size-4 shrink-0" />
            <span class="min-w-0 flex-1 truncate">{{ t('roomClipMusic') }} · {{ track.title }}</span>
            <span class="relative h-5 w-9 shrink-0 rounded-full transition" :class="withMusic ? 'bg-neutral-900' : 'bg-neutral-300'">
              <span class="absolute top-0.5 size-4 rounded-full bg-white shadow transition-all" :class="withMusic ? 'left-[18px]' : 'left-0.5'" />
            </span>
          </button>
          <p v-if="!supported" class="mt-4 text-sm text-red-600">{{ t('roomClipFailed') }}</p>
          <div class="mt-5 flex gap-2">
            <button type="button" class="h-11 rounded-full bg-neutral-100 px-5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-200" @click="close">
              {{ t('roomClipCancel') }}
            </button>
            <button
              type="button"
              class="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 text-sm font-semibold text-white transition hover:bg-black disabled:opacity-40"
              :disabled="!supported"
              @click="record"
            >
              <span class="size-2.5 rounded-full bg-red-500" />
              {{ t('roomClipRecord') }}
            </button>
          </div>
        </div>

        <template v-else>
          <!-- The frame: the clip taking shape, then the clip -->
          <div class="relative aspect-[9/16] h-[min(68dvh,640px)] shrink-0 overflow-hidden rounded-[28px] bg-black shadow-2xl ring-1 ring-white/10">
            <video v-if="phase === 'done' && videoUrl" :src="videoUrl" class="size-full object-cover" controls autoplay loop playsinline muted />
            <div v-show="phase === 'making'" ref="liveBox" class="size-full [&>canvas]:size-full" />
            <div v-if="phase === 'making'" class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/45 px-8 text-center backdrop-blur-xl">
              <UIcon name="i-lucide-loader-circle" class="size-9 animate-spin text-white/90" />
              <p class="text-sm font-semibold">{{ t('roomClipMaking') }}</p>
              <p v-if="progress > 0" class="text-3xl font-semibold tabular-nums">{{ Math.round(progress * 100) }}%</p>
              <p class="text-xs text-white/65">{{ t('roomClipKeepOpen') }}</p>
            </div>
          </div>

          <div class="flex w-full max-w-sm flex-col gap-3">
            <template v-if="phase === 'making'">
              <button type="button" class="h-11 rounded-full bg-white/15 text-sm font-semibold ring-1 ring-white/15 transition hover:bg-white/25" @click="cancel">
                {{ t('roomClipCancel') }}
              </button>
            </template>
            <template v-else-if="phase === 'failed'">
              <p class="text-center text-sm text-white/80">{{ t('roomClipFailed') }}</p>
              <button type="button" class="h-11 rounded-full bg-white text-sm font-semibold text-neutral-900" @click="close">
                {{ t('fromSiteClose') }}
              </button>
            </template>
            <template v-else>
              <p class="text-center text-sm text-white/80">
                <span class="font-semibold text-white">{{ t('roomClipReady') }}.</span> {{ t('roomClipReadyText') }}
              </p>
              <div class="flex gap-2">
                <button type="button" class="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/15 transition hover:bg-white/25" :aria-label="t('fromSiteClose')" @click="close">
                  <UIcon name="i-lucide-x" class="size-5" />
                </button>
                <button
                  v-if="canShare"
                  type="button"
                  class="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-neutral-900"
                  @click="share"
                >
                  <UIcon name="i-lucide-share" class="size-4" />
                  {{ t('roomClipShare') }}
                </button>
                <button
                  type="button"
                  class="flex h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold transition"
                  :class="canShare ? 'w-11 shrink-0 bg-white/15 ring-1 ring-white/15 hover:bg-white/25' : 'flex-1 bg-white text-neutral-900'"
                  :aria-label="t('roomClipDownload')"
                  @click="download"
                >
                  <UIcon name="i-lucide-download" class="size-4" />
                  <span v-if="!canShare">{{ t('roomClipDownload') }}</span>
                </button>
              </div>
            </template>
          </div>
        </template>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import type { RoomConfig } from '~/types/room'
import type { DaylightState } from '~/utils/room/daylight'
import { RoomScene } from '~/utils/room/RoomScene'
import { canMakeVideo, drawTourTitles, makeTourVideo, videoBitrate } from '~/utils/room/tourVideo'
import { MUSIC_BY_ID, ROOM_MUSIC_ENABLED } from '~/data/roomMusic'
import { ROOM_CLIP_EVENTS } from '#shared/analytics'
import type { SiteLanguage, SiteMessageKey } from '~/utils/siteI18n'

// A visitor's 10-second clip of the room (P3): the camera sweeps through it
// with the page's name and address on top, vertical 720x1280 for TikTok,
// Reels and X, under 10 MB. Made on the visitor's device with the owner's
// studio's machinery (utils/room/tourVideo); nothing is uploaded. Every clip
// posted carries the page's address, so it brings people to it (and to
// Perlink).
const props = defineProps<{
  room: RoomConfig
  username: string
  /** The page's name, the clip's title */
  title: string
  lang: SiteLanguage
  /** The light the visitor sees the room in */
  light: DaylightState
  /** "Made with Perlink" in the clip (pages that show the badge) */
  branding?: boolean
}>()
/** Open: the live room pauses behind it (RoomViewer) */
const open = defineModel<boolean>('open', { default: false })

const t = (key: SiteMessageKey, params?: Record<string, string | number>) => siteT(props.lang, key, params)

const WIDTH = 720
const HEIGHT = 1280
const SECONDS = 10

const sceneBox = ref<HTMLElement | null>(null)
const liveBox = ref<HTMLElement | null>(null)
const phase = ref<'intro' | 'making' | 'done' | 'failed'>('intro')
const progress = ref(0)
const videoUrl = ref('')
const canShare = ref(false)
let videoBlob: Blob | null = null

const track = computed(() => (ROOM_MUSIC_ENABLED && props.room.music?.trackId ? MUSIC_BY_ID[props.room.music.trackId] : undefined))
// A track registered with Content ID gets clips muted or claimed: off by default
const withMusic = ref(!track.value?.contentId)
const supported = import.meta.client && canMakeVideo()

/** The address the visitor is on: perlink.to/name, or the site's own domain */
const link = computed(() => (import.meta.client ? `${location.host}${location.pathname}`.replace(/^www\./, '').replace(/\/$/, '') : `perlink.to/${props.username}`))

let scene: RoomScene | null = null
let canvas: HTMLCanvasElement | null = null
let cancelled = false

function startScene() {
  if (!sceneBox.value || scene) return
  scene = new RoomScene(sceneBox.value, { editable: false, capture: true })
  scene.setRoom(props.room)
  scene.setDaylightOverride(props.light)
}

function stopScene() {
  scene?.dispose()
  scene = null
}

/** Titles drawn for a 1080-wide frame, scaled to this one */
function drawOver(ctx: CanvasRenderingContext2D, p: number) {
  ctx.save()
  ctx.scale(WIDTH / 1080, HEIGHT / 1920)
  drawTourTitles(ctx, {
    title: props.title,
    link: link.value,
    visit: t('roomClipVisit'),
    madeWith: props.branding ? t('madeWith') : null,
    seconds: SECONDS,
  }, p)
  ctx.restore()
}

async function record() {
  if (phase.value !== 'intro' || !supported) return
  // Made (and started) inside the tap, so the browser lets it play
  const audioContext = withMusic.value && track.value ? new AudioContext() : null
  audioContext?.resume().catch(() => {})
  cancelled = false
  progress.value = 0
  phase.value = 'making'
  canvas ??= Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT })
  await nextTick()
  startScene()
  liveBox.value?.replaceChildren(canvas)

  const music = audioContext && track.value
    ? fetch(track.value.src).then(r => r.arrayBuffer()).then(b => audioContext.decodeAudioData(b)).catch(() => null)
    : Promise.resolve(null)
  // A visitor waits less for slow models than the owner does
  const [, buffer] = await Promise.all([scene?.prepareTour('sweep', 8000), music])
  let blob: Blob | null = null
  if (!cancelled && scene) {
    blob = await makeTourVideo({
      width: WIDTH,
      height: HEIGHT,
      seconds: SECONDS,
      style: 'sweep',
      bitrate: videoBitrate(SECONDS, 5_000_000),
      scene: () => scene,
      freeScene: stopScene,
      restartScene: async () => {
        startScene()
        await scene?.prepareTour('sweep', 8000)
        return cancelled ? null : scene
      },
      drawOver,
      canvas,
      music: buffer,
      audioContext,
      volume: props.room.music?.volume ?? 0.6,
      cancelled: () => cancelled,
      onStage: () => {},
      onProgress: value => (progress.value = value),
    }).catch((error) => {
      console.warn('[clip] failed', error)
      return null
    })
  }
  audioContext?.close().catch(() => {})
  stopScene()
  if (cancelled) return
  if (!blob) {
    phase.value = 'failed'
    return
  }
  videoBlob = blob
  videoUrl.value = URL.createObjectURL(blob)
  canShare.value = !!navigator.canShare?.({ files: [clipFile()] })
  phase.value = 'done'
  trackVisitorAction(props.username, ROOM_CLIP_EVENTS.recorded, 'view')
}

function clipFile() {
  const type = videoBlob!.type
  return new File([videoBlob!], `perlink-${props.username}.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type })
}

async function share() {
  try {
    await navigator.share({ files: [clipFile()], text: t('roomClipPostText', { link: link.value }) })
    trackVisitorAction(props.username, ROOM_CLIP_EVENTS.shared, 'view')
  } catch {
    // Closed the share sheet
  }
}

function download() {
  const file = clipFile()
  const a = document.createElement('a')
  a.href = videoUrl.value
  a.download = file.name
  a.click()
  // Saved to post later: counts as shared
  trackVisitorAction(props.username, ROOM_CLIP_EVENTS.shared, 'view')
}

function cancel() {
  cancelled = true
  stopScene()
  phase.value = 'intro'
}

function close() {
  cancelled = true
  open.value = false
}

watch(open, (isOpen) => {
  if (isOpen) return
  stopScene()
  if (videoUrl.value) URL.revokeObjectURL(videoUrl.value)
  videoUrl.value = ''
  videoBlob = null
  progress.value = 0
  phase.value = 'intro'
})
onBeforeUnmount(() => {
  cancelled = true
  stopScene()
  if (videoUrl.value) URL.revokeObjectURL(videoUrl.value)
})
</script>
