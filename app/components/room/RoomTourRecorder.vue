<template>
  <!-- The capture scene renders out of sight at 540x960 (1080x1920 pixels),
       only while recording -->
  <Teleport to="body">
    <div v-if="open && phase === 'recording'" ref="sceneBox" class="pointer-events-none fixed -left-[10000px] top-0 h-[960px] w-[540px]" aria-hidden="true" />
  </Teleport>

  <!-- Full-screen studio over the paused editor: set up, record, share. It
       closes only through Back, which returns to the site editor -->
  <Teleport to="body">
    <Transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0" leave-active-class="transition duration-200 ease-in" leave-to-class="opacity-0">
      <div
        v-if="open"
        class="fixed inset-0 z-[150] flex flex-col bg-neutral-950/80 text-white backdrop-blur-2xl"
        role="dialog"
        aria-modal="true"
        :aria-label="t('room.tour.title')"
      >
        <!-- Top: title, or the recording status -->
        <header class="flex h-16 shrink-0 items-center justify-center px-4">
          <div v-if="phase === 'recording'" class="flex w-full max-w-sm items-center gap-3 rounded-full bg-white/10 py-2 pl-4 pr-2 ring-1 ring-white/10">
            <span class="relative flex size-3 shrink-0">
              <span v-if="!preparing" class="absolute inset-0 animate-ping rounded-full bg-red-500/70" />
              <span class="relative size-3 rounded-full" :class="preparing ? 'bg-white/30' : 'bg-red-500'" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-semibold">{{ stage === 'loading' ? t('room.tour.preparing') : stage === 'drawing' ? t('room.tour.drawing') : t('room.tour.recordingNow') }}</p>
              <div class="mt-1 h-1 overflow-hidden rounded-full bg-white/15">
                <div class="h-full rounded-full" :class="stage === 'recording' ? 'bg-red-500' : 'bg-white/70'" :style="{ width: `${Math.round(progress * 100)}%` }" />
              </div>
            </div>
            <span class="shrink-0 text-sm font-semibold tabular-nums text-white/70">{{ stage === 'drawing' ? `${Math.round(progress * 100)}%` : `${clock(progress * duration)} / ${clock(duration)}` }}</span>
          </div>
          <h2 v-else class="text-[17px] font-semibold tracking-tight">{{ phase === 'done' ? t('room.tour.ready') : t('room.tour.title') }}</h2>
        </header>

        <div class="flex min-h-0 flex-1 flex-col items-center gap-5 overflow-y-auto px-4 pb-4 sm:flex-row sm:justify-center sm:gap-10 sm:px-8">
          <!-- The video frame: a still of the editor's view while setting up,
               the live frame while recording, the finished video after -->
          <div class="relative aspect-[9/16] h-[min(62dvh,720px)] shrink-0 overflow-hidden rounded-[30px] bg-black shadow-2xl ring-1 ring-white/10 sm:h-[min(78dvh,760px)]">
            <video v-if="phase === 'done' && videoUrl" :src="videoUrl" class="size-full object-cover" controls autoplay loop playsinline />
            <div v-show="phase === 'recording'" ref="liveBox" class="size-full [&>canvas]:size-full" />
            <canvas v-show="phase === 'setup'" ref="frameCanvas" :width="WIDTH" :height="HEIGHT" class="size-full" />
            <div v-if="phase === 'setup' && !stillReady" class="absolute inset-0 flex items-center justify-center bg-black/40">
              <UIcon name="i-lucide-loader-circle" class="size-8 animate-spin text-white" />
            </div>
            <!-- While the video is made its frames come one by one, stuttering:
                 frosted over, with how far it has got -->
            <div v-if="phase === 'recording'" class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/45 px-8 text-center backdrop-blur-2xl">
              <UIcon name="i-lucide-loader-circle" class="size-9 animate-spin text-white/90" />
              <p v-if="stage !== 'loading'" class="text-3xl font-semibold tabular-nums">{{ Math.round(progress * 100) }}%</p>
              <p class="text-sm text-white/65">{{ t('room.tour.makingHint') }}</p>
            </div>
          </div>

          <!-- Controls -->
          <div class="flex w-full max-w-sm flex-col gap-4">
            <template v-if="phase === 'setup'">
              <UInput v-model="caption" maxlength="40" size="xl" class="w-full" :placeholder="t('room.tour.caption')" :aria-label="t('room.tour.caption')" />
              <div class="flex items-center gap-2">
                <UTooltip :text="timeOfDay === 'day' ? t('room.tour.day') : t('room.tour.night')">
                  <UButton :icon="timeOfDay === 'day' ? 'i-lucide-sun' : 'i-lucide-moon'" color="neutral" variant="soft" size="lg" :aria-label="timeOfDay === 'day' ? t('room.tour.day') : t('room.tour.night')" @click="timeOfDay = timeOfDay === 'day' ? 'night' : 'day'" />
                </UTooltip>
                <UTooltip :text="t('room.tour.length')">
                  <UButton icon="i-lucide-timer" :label="`${duration}s`" color="neutral" variant="soft" size="lg" class="tabular-nums" :aria-label="`${t('room.tour.length')}: ${duration}s`" @click="cycleDuration" />
                </UTooltip>
                <!-- How the camera moves -->
                <UDropdownMenu :items="styleItems" :content="{ align: 'start' }" :ui="{ content: 'z-[160]' }">
                  <UButton :icon="STYLE_ICONS[tourStyle]" :label="t(`room.tour.styles.${tourStyle}`)" trailing-icon="i-lucide-chevron-down" color="neutral" variant="soft" size="lg" :aria-label="`${t('room.tour.style')}: ${t(`room.tour.styles.${tourStyle}`)}`" />
                </UDropdownMenu>
                <UTooltip v-if="track" :text="withMusic ? `${track.title} · ${track.artist}` : t('room.tour.music')">
                  <UButton :icon="withMusic ? 'i-lucide-music' : 'i-lucide-volume-x'" color="neutral" :variant="withMusic ? 'soft' : 'ghost'" size="lg" :class="!withMusic && 'opacity-60'" :aria-label="t('room.tour.music')" :aria-pressed="withMusic" @click="withMusic = !withMusic" />
                </UTooltip>
              </div>
              <!-- The "remove it" offer: paid plans record without it -->
              <p v-if="watermark" class="flex items-start gap-2 text-xs text-white/60">
                <UIcon name="i-lucide-crown" class="mt-0.5 size-3.5 shrink-0 text-amber-400" />
                <span>{{ t('room.tour.watermark') }} <button type="button" class="font-medium text-white underline" @click="upgradePrompt.open('cleanVideo', 'starter')">{{ t('room.tour.removeWatermark') }}</button></span>
              </p>
              <p v-if="withMusic && track?.contentId" class="flex items-start gap-2 text-xs text-amber-300">
                <UIcon name="i-lucide-triangle-alert" class="mt-0.5 size-3.5 shrink-0" />
                <span>{{ t('room.tour.musicClaim') }}</span>
              </p>
              <!-- The link in the video must open this room: offer to put it live -->
              <div v-if="liveIssue" class="rounded-2xl bg-amber-400/15 p-3 ring-1 ring-amber-300/30">
                <p class="flex items-start gap-2 text-sm text-amber-100">
                  <UIcon name="i-lucide-eye-off" class="mt-0.5 size-4 shrink-0 text-amber-300" />
                  <span>{{ t(`room.tour.notLive.${liveIssue}`) }}</span>
                </p>
                <UButton v-if="goLive" class="mt-2.5" size="sm" color="warning" icon="i-lucide-globe" :loading="goingLive" :label="t('room.tour.goLive')" @click="putLive" />
              </div>
              <p v-else-if="wentLive" class="flex items-start gap-2 text-sm text-emerald-300">
                <UIcon name="i-lucide-circle-check" class="mt-0.5 size-4 shrink-0" />
                <span>{{ t('room.tour.wentLive') }}</span>
              </p>
              <p v-if="!supported" class="text-sm text-red-400">{{ t('room.tour.unsupported') }}</p>
              <div class="mt-2 flex gap-2">
                <UButton size="xl" color="neutral" variant="soft" icon="i-lucide-arrow-left" :label="t('room.tour.back')" @click="close" />
                <UButton size="xl" icon="i-lucide-clapperboard" class="flex-1 justify-center" :disabled="!supported || !stillReady" :label="t('room.tour.record')" @click="record" />
              </div>
            </template>

            <template v-else-if="phase === 'recording'">
              <UButton size="xl" color="neutral" variant="soft" icon="i-lucide-square" class="justify-center" :label="t('room.tour.cancel')" @click="cancelRecording" />
            </template>

            <!-- Done: back to the options, share (the post text and link go
                 with it), download -->
            <template v-else>
              <p class="text-sm text-white/70">{{ t('room.tour.readyText') }}</p>
              <!-- TikTok drops text sent with a shared video: the caption is copied for pasting -->
              <div class="rounded-2xl bg-white/10 p-3 ring-1 ring-white/10">
                <p class="text-xs text-white/50">{{ t('room.tour.captionHint') }}</p>
                <p class="mt-1 whitespace-pre-line break-words text-sm text-white/90">{{ postText }}</p>
                <UButton class="mt-2" size="sm" color="neutral" variant="soft" :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'" :label="copied ? t('room.tour.captionCopied') : t('room.tour.copyCaption')" @click="copyCaption" />
              </div>
              <div class="flex gap-2">
                <UButton size="xl" color="neutral" variant="soft" icon="i-lucide-arrow-left" :label="t('room.tour.back')" @click="reset" />
                <UButton v-if="canShare" size="xl" icon="i-lucide-share" class="flex-1 justify-center" :label="t('room.tour.share')" @click="share" />
                <UButton
                  size="xl"
                  icon="i-lucide-download"
                  :color="canShare ? 'neutral' : 'primary'"
                  :variant="canShare ? 'soft' : 'solid'"
                  :class="!canShare && 'flex-1 justify-center'"
                  :label="canShare ? undefined : t('room.tour.download')"
                  :aria-label="t('room.tour.download')"
                  @click="download"
                />
              </div>
            </template>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import type { RoomConfig } from '~/types/room'
import { RoomScene, TOUR_STYLES, type TourStyle } from '~/utils/room/RoomScene'
import { getDaylight, type DaylightState } from '~/utils/room/daylight'
import { MUSIC_BY_ID } from '~/data/roomMusic'
import { PLAN_LIMITS } from '#shared/plans'
import { canMakeVideo, drawTourTitles, makeTourVideo, videoBitrate } from '~/utils/room/tourVideo'

// Records a vertical "room tour" video (1080x1920) for TikTok, Reels and
// Shorts: the camera sweeps through the room, with the site's name, its
// perlink.to address and the room's music. Made in the browser; nothing is
// uploaded.
const props = defineProps<{
  room: RoomConfig
  username: string
  siteName: string
  /** A picture of the editor's current view in a light (the preview) */
  still: (light: DaylightState) => Promise<Blob | null>
  /** The site's address as visitors type it: its own domain, or perlink.to/username */
  link?: string
  /** Why the link wouldn't show this room yet (null: it would) */
  liveIssue?: 'unpublished' | 'hidden' | 'draft' | null
  /** Saves, switches the room on for visitors and publishes; false if it failed */
  goLive?: () => Promise<boolean>
}>()
/** Open: the editor pauses and hides behind the studio; closing goes back */
const open = defineModel<boolean>('open', { default: false })

const { t } = useI18n()
const { info: billing, ensure: ensureBilling } = useBilling()

const WIDTH = 1080
const HEIGHT = 1920

const sceneBox = ref<HTMLElement | null>(null)
const frameCanvas = ref<HTMLCanvasElement | null>(null)
const caption = ref('')
const timeOfDay = ref<'day' | 'night'>('day')
const duration = ref(12)
const tourStyle = ref<TourStyle>('sweep')
const STYLE_ICONS: Record<TourStyle, string> = {
  sweep: 'i-lucide-move-horizontal',
  orbit: 'i-lucide-rotate-3d',
  dive: 'i-lucide-plane-landing',
  crane: 'i-lucide-move-diagonal',
  ground: 'i-lucide-sprout',
}
const styleItems = computed(() => TOUR_STYLES.map(style => ({
  label: t(`room.tour.styles.${style}`),
  icon: STYLE_ICONS[style],
  type: 'checkbox' as const,
  checked: tourStyle.value === style,
  onUpdateChecked: () => (tourStyle.value = style),
})))
const withMusic = ref(true)
const goingLive = ref(false)
const wentLive = ref(false)
const copied = ref(false)
// setup: choosing options; recording: dialog hidden, recording; done: the video
const phase = ref<'setup' | 'recording' | 'done'>('setup')
const preparing = ref(false)
// While recording: the scene getting ready, the frames being drawn, then recorded
const stage = ref<'loading' | 'drawing' | 'recording'>('loading')
const progress = ref(0)
const stillReady = ref(false)
const liveBox = ref<HTMLElement | null>(null)
const videoBlob = ref<Blob | null>(null)
const videoUrl = ref('')

const track = computed(() => (props.room.music?.trackId ? MUSIC_BY_ID[props.room.music.trackId] : undefined))
// Free plans carry a small Perlink mark
// Paid plans record without the "Made with Perlink" watermark
const watermark = computed(() => !PLAN_LIMITS[billing.value?.plan ?? 'free'].cleanVideo)
// The upgrade prompt (it leads with the free trial), instead of leaving the recorder for the plans page
const upgradePrompt = useUpgradePrompt()
const link = computed(() => props.link || `perlink.to/${props.username}`)
const postText = computed(() => t('room.tour.postText', { link: link.value }))

const DURATIONS = [8, 12, 15]
function cycleDuration() {
  duration.value = DURATIONS[(DURATIONS.indexOf(duration.value) + 1) % DURATIONS.length]!
}

// MP4 frame by frame (WebCodecs), or MediaRecorder (utils/room/tourVideo)
const supported = import.meta.client && canMakeVideo()
/** The finished video's file extension */
const extension = () => (videoBlob.value?.type.includes('mp4') ? 'mp4' : 'webm')
const canShare = ref(false)

let scene: RoomScene | null = null
/** Video frames are drawn here; shown in the frame while recording */
let recordCanvas: HTMLCanvasElement | null = null
let stillImage: HTMLImageElement | null = null

watch(open, (isOpen) => {
  if (isOpen) {
    caption.value ||= props.siteName
    // A track registered with Content ID gets videos muted or claimed: off by default
    withMusic.value = !track.value?.contentId
    wentLive.value = false
    ensureBilling()
    loadStill()
  } else {
    stopScene()
    reset()
  }
}, { immediate: true })
onBeforeUnmount(stopScene)

function close() {
  open.value = false
}

// ---------- Preview: a still of the editor's view, no second 3D scene ----------

async function loadStill() {
  stillReady.value = false
  const blob = await props.still(videoLight()).catch(() => null)
  if (!blob) return
  const url = URL.createObjectURL(blob)
  const img = new Image()
  img.onload = () => {
    stillImage = img
    stillReady.value = true
    drawPreview()
    URL.revokeObjectURL(url)
  }
  img.src = url
}

/** The still cropped to fill a 9:16 frame, with the titles over it */
function drawPreview() {
  const canvas = frameCanvas.value
  const ctx = canvas?.getContext('2d')
  if (!ctx || !stillImage) return
  const scale = Math.max(WIDTH / stillImage.width, HEIGHT / stillImage.height)
  const w = stillImage.width * scale
  const h = stillImage.height * scale
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  ctx.drawImage(stillImage, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h)
  drawTitles(ctx, 0)
}
watch(timeOfDay, loadStill)
watch(caption, drawPreview)

// ---------- Recording scene: made when recording starts, gone after ----------

function startScene() {
  if (!sceneBox.value || scene) return
  scene = new RoomScene(sceneBox.value, { editable: false, capture: true })
  scene.setRoom(props.room)
  applyTime()
}

function stopScene() {
  scene?.dispose()
  scene = null
}

/** The light the video is recorded in; the preview uses the same */
function videoLight() {
  return getDaylight({ ...props.room.environment, mode: timeOfDay.value })
}

function applyTime() {
  scene?.setDaylightOverride(videoLight())
}
watch(timeOfDay, applyTime)

// ---------- Drawing ----------

/** Name, link, watermark and the closing card (utils/room/tourVideo) */
function drawTitles(ctx: CanvasRenderingContext2D, p: number) {
  drawTourTitles(ctx, {
    title: caption.value || props.siteName,
    link: link.value,
    visit: t('room.tour.visit'),
    madeWith: watermark.value ? t('room.tour.madeWith') : null,
    seconds: duration.value,
  }, p)
}

// ---------- Recording ----------

let cancelled = false

const clock = (seconds: number) => `0:${String(Math.min(Math.floor(seconds), 59)).padStart(2, '0')}`

function cancelRecording() {
  cancelled = true
}

/**
 * A scene of its own (the editor's stays paused) is prepared (models, film
 * look, shaders) while the music decodes; then the frames are drawn and the
 * video made (makeTourVideo: straight to MP4 where the browser can, else
 * drawn ahead and played back into a recorder, so phones record as smoothly
 * as computers)
 */
async function record() {
  useAnalytics().track('room_video_start', { seconds: duration.value, music: withMusic.value, style: tourStyle.value })
  if (phase.value !== 'setup') return
  // Created inside the click, so the browser lets it play
  const audioContext = withMusic.value && track.value ? new AudioContext() : null
  cancelled = false
  progress.value = 0
  preparing.value = true
  stage.value = 'loading'
  phase.value = 'recording'

  recordCanvas ??= Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT })
  await nextTick()
  startScene()
  liveBox.value?.replaceChildren(recordCanvas)

  const music = audioContext && track.value
    ? fetch(track.value.src).then(r => r.arrayBuffer()).then(b => audioContext.decodeAudioData(b)).catch(() => null)
    : Promise.resolve(null)
  const [, buffer] = await Promise.all([scene?.prepareTour(tourStyle.value), music])
  if (cancelled || !scene) return finish(audioContext, null)

  const blob = await makeTourVideo({
    width: WIDTH,
    height: HEIGHT,
    seconds: duration.value,
    style: tourStyle.value,
    // Under 10 MB at every length, so every app takes it
    bitrate: videoBitrate(duration.value),
    scene: () => scene,
    freeScene: stopScene,
    restartScene: async () => {
      startScene()
      await scene?.prepareTour(tourStyle.value)
      return cancelled ? null : scene
    },
    drawOver: drawTitles,
    canvas: recordCanvas,
    music: buffer,
    audioContext,
    volume: props.room.music?.volume ?? 0.6,
    cancelled: () => cancelled,
    onStage: (next) => {
      stage.value = next
      if (next === 'recording') preparing.value = false
    },
    onProgress: value => (progress.value = value),
  }).catch((error) => {
    console.warn('[tour] recording failed', error)
    return null
  })
  finish(audioContext, cancelled ? null : blob)
}

function finish(audioContext: AudioContext | null, blob: Blob | null) {
  audioContext?.close().catch(() => {})
  preparing.value = false
  // The recording scene's work is done; free it
  stopScene()
  if (!blob) {
    phase.value = 'setup'
    progress.value = 0
    return
  }
  videoBlob.value = blob
  videoUrl.value = URL.createObjectURL(blob)
  useAnalytics().track('room_video_done', { seconds: duration.value, mb: Math.round(blob.size / 1e5) / 10, type: blob.type.split(';')[0] })
  canShare.value = !!navigator.canShare?.({ files: [videoFile()] })
  phase.value = 'done'
}

function videoFile() {
  return new File([videoBlob.value!], `perlink-${props.username}.${extension()}`, { type: videoBlob.value!.type })
}

function download() {
  useAnalytics().track('room_video_save', { how: 'download' })
  const a = document.createElement('a')
  a.href = videoUrl.value
  a.download = `perlink-${props.username}.${extension()}`
  a.click()
}

async function copyCaption() {
  try {
    await navigator.clipboard.writeText(postText.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 4000)
  } catch {}
}

async function putLive() {
  if (!props.goLive) return
  goingLive.value = true
  try {
    wentLive.value = await props.goLive()
  } finally {
    goingLive.value = false
  }
}

async function share() {
  useAnalytics().track('room_video_save', { how: 'share' })
  // Copied first (not awaited, so the share sheet still opens from the tap):
  // TikTok and Reels drop the text that comes with a shared video
  copyCaption()
  try {
    await navigator.share({ files: [videoFile()], text: postText.value })
  } catch {
    // Closed the share sheet
  }
}


function reset() {
  if (videoUrl.value) URL.revokeObjectURL(videoUrl.value)
  videoUrl.value = ''
  videoBlob.value = null
  copied.value = false
  progress.value = 0
  phase.value = 'setup'
  nextTick(drawPreview)
}
</script>
