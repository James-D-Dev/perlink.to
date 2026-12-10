import type { RoomScene, TourStyle } from './RoomScene'

// Making a room video in the browser, shared by the owner's studio
// (components/room/RoomTourRecorder) and the visitors' 10-second clip
// (components/room/RoomClipRecorder). Nothing is uploaded: the video is a
// Blob to download or hand to the phone's share sheet.
//
// Two ways, best first:
// - WebCodecs (Chrome, Edge, recent Safari): every frame is drawn at its own
//   moment and encoded at once into an MP4, however slow the device.
// - Otherwise: every frame is drawn ahead of time and kept as a JPEG, then
//   played back in real time into a MediaRecorder (MP4 where the browser can,
//   else WebM).

export const TOUR_FPS = 30

/** Social apps take videos up to this size without trouble; videos are made a little under it */
export const MAX_VIDEO_BYTES = 10_000_000

/** The best format MediaRecorder makes here: MP4 where possible (TikTok, iPhone), else WebM ('' without one) */
export function recorderMimeType() {
  if (typeof MediaRecorder === 'undefined') return ''
  return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(type => MediaRecorder.isTypeSupported(type)) ?? ''
}

/** Whether this browser can make a video at all */
export function canMakeVideo() {
  return !!recorderMimeType() || typeof VideoEncoder !== 'undefined'
}

/**
 * Video bits per second for a video of this length: at most `max`, and low
 * enough that the whole file (music included) stays under 10 MB
 */
export function videoBitrate(seconds: number, max = 8_000_000) {
  const audio = 160_000
  // 5% for the container and encoders overshooting
  const budget = (MAX_VIDEO_BYTES * 8 * 0.95) / (seconds + 0.5) - audio
  return Math.max(1_500_000, Math.min(max, Math.floor(budget)))
}

/** Seconds into a track where the sound starts (within its first 3 s) */
export function firstSound(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0)
  const end = Math.min(data.length, buffer.sampleRate * 3)
  for (let i = 0; i < end; i++) {
    if (Math.abs(data[i]!) > 0.01) return Math.max(0, i / buffer.sampleRate - 0.02)
  }
  return 0
}

// ---------- Titles (drawn on a 1080-wide frame; smaller frames scale the context) ----------

/** Text cut with an ellipsis to fit `max` pixels */
export function fitText(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text
  let cut = text
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1)
  return `${cut}…`
}

/** White rounded label with dark text */
export function drawPill(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  ctx.font = `600 ${size}px Inter, system-ui, sans-serif`
  const w = ctx.measureText(text).width + size * 1.4
  const h = size * 1.9
  ctx.fillStyle = 'rgba(255,255,255,0.94)'
  ctx.beginPath()
  ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2)
  ctx.fill()
  ctx.fillStyle = '#0c0b0a'
  ctx.textAlign = 'center'
  ctx.fillText(text, x, y + 2)
}

/** The wordmark's letters, the same drawing as AppLogo ("per" in the tint, the rest white) */
let wordmark: { per: Path2D; link: Path2D } | null = null
function wordmarkPaths() {
  wordmark ??= {
    per: new Path2D('M70 150L70 -534L193 -534L196 -420L183 -426Q203 -485 248.5 -515.5Q294 -546 355 -546Q431 -546 481.5 -508Q532 -470 557 -407Q582 -344 582 -267Q582 -190 556.5 -127Q531 -64 480.5 -26Q430 12 354 12Q314 12 279.5 -2Q245 -16 220.5 -42Q196 -68 186 -103L198 -113L198 150ZM324 -92Q382 -92 415.5 -138.5Q449 -185 449 -267Q449 -349 415.5 -395.5Q382 -442 324 -442Q285 -442 257 -422.5Q229 -403 213.5 -364Q198 -325 198 -267Q198 -209 213 -170Q228 -131 256.5 -111.5Q285 -92 324 -92ZM877 12Q797 12 738 -22.5Q679 -57 647 -120Q615 -183 615 -267Q615 -351 647 -413.5Q679 -476 737.5 -511Q796 -546 874 -546Q950 -546 1007.5 -512Q1065 -478 1096 -414Q1127 -350 1127 -260L1127 -231L748 -231Q752 -161 786.5 -125.5Q821 -90 878 -90Q921 -90 949.5 -109.5Q978 -129 989 -164L1120 -156Q1098 -78 1033.5 -33Q969 12 877 12ZM748 -317L995 -317Q991 -382 958 -413.5Q925 -445 874 -445Q823 -445 789.5 -412Q756 -379 748 -317ZM1192 0L1192 -534L1312 -534L1317 -386L1306 -388Q1318 -465 1351.5 -499.5Q1385 -534 1443 -534L1492 -534L1492 -424L1442 -424Q1401 -424 1374 -412Q1347 -400 1333.5 -374.5Q1320 -349 1320 -308L1320 0Z'),
    link: new Path2D('M1684 0Q1626 0 1591 -30Q1556 -60 1556 -126L1556 -710L1684 -710L1684 -139Q1684 -119 1694.5 -109Q1705 -99 1724 -99L1763 -99L1763 0ZM1808 0L1808 -534L1936 -534L1936 0ZM2032 0L2032 -534L2148 -534L2153 -384L2138 -390Q2146 -446 2171 -480Q2196 -514 2232 -530Q2268 -546 2311 -546Q2370 -546 2410.5 -520Q2451 -494 2472 -448.5Q2493 -403 2493 -343L2493 0L2365 0L2365 -302Q2365 -347 2356 -378Q2347 -409 2326.5 -425.5Q2306 -442 2272 -442Q2221 -442 2190.5 -406Q2160 -370 2160 -302L2160 0ZM2588 0L2588 -710L2716 -710L2716 -293L2935 -534L3093 -534L2884 -312L3100 0L2956 0L2800 -236L2716 -147L2716 0Z'),
  }
  return wordmark
}

/**
 * "Made with" and the Perlink wordmark, small and centred on `width`: the
 * wordmark's middle (its lowercase letters') level with the words' middle.
 * `text` is the translated "Made with Perlink"
 */
export function drawMadeWith(ctx: CanvasRenderingContext2D, text: string, width: number, y: number, alpha: number) {
  const [before = '', after = ''] = text.split('Perlink').map(part => part.trim())
  const FONT = 32
  const GAP = 10
  // The wordmark's units: 1000 per em, lowercase 546 high, 3146 wide
  const scale = 0.042
  const markWidth = 3146 * scale
  const paths = wordmarkPaths()
  ctx.globalAlpha = alpha
  ctx.font = `600 ${FONT}px Inter, system-ui, sans-serif`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  const widthOf = (part: string) => (part ? ctx.measureText(part).width + GAP : 0)
  let x = width / 2 - (widthOf(before) + markWidth + widthOf(after)) / 2
  // Words sit on this line; their lowercase middle is ~0.27 em above it
  const baseline = y + FONT * 0.27
  ctx.shadowColor = 'rgba(0,0,0,0.45)'
  ctx.shadowBlur = 12
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  if (before) {
    ctx.fillText(before, x, baseline)
    x += widthOf(before)
  }
  ctx.save()
  ctx.translate(x, baseline - FONT * 0.27 + 273 * scale)
  ctx.scale(scale, scale)
  ctx.fillStyle = '#3d95ff'
  ctx.fill(paths.per)
  ctx.beginPath()
  ctx.arc(1872.5, -662, 75, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.fill(paths.link)
  ctx.restore()
  x += markWidth + GAP
  if (after) ctx.fillText(after, x, baseline)
  ctx.shadowBlur = 0
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
}

export interface TourTitles {
  /** The big line at the top (the site's name or the owner's caption) */
  title: string
  /** The address on the white pill: perlink.to/name or the site's own domain */
  link: string
  /** The closing card's line ("Visit my 3D room 👇") */
  visit: string
  /** The translated "Made with Perlink", or null for none */
  madeWith: string | null
  seconds: number
}

/**
 * Name, link, watermark and the closing card over a 1080x1920 frame (scale
 * the context first for a smaller one). p: 0..1 through the video
 */
export function drawTourTitles(ctx: CanvasRenderingContext2D, titles: TourTitles, p: number) {
  const WIDTH = 1080
  const HEIGHT = 1920
  // Top shade so the text reads on any sky
  // (TikTok, Reels and Shorts cover the top ~280 px with their tabs and
  // icons, the right edge with buttons and the bottom with the caption, so
  // everything sits below that, centred)
  const shade = ctx.createLinearGradient(0, 0, 0, 760)
  shade.addColorStop(0, 'rgba(0,0,0,0.5)')
  shade.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, WIDTH, 760)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ffffff'
  ctx.shadowColor = 'rgba(0,0,0,0.35)'
  ctx.shadowBlur = 24
  ctx.font = '700 76px Inter, system-ui, sans-serif'
  ctx.fillText(fitText(ctx, titles.title, WIDTH - 260), WIDTH / 2, 380)
  ctx.shadowBlur = 0
  drawPill(ctx, titles.link, WIDTH / 2, 480, 40)

  if (titles.madeWith) drawMadeWith(ctx, titles.madeWith, WIDTH, 572, 1)

  // Closing card over the last second and a half
  const total = titles.seconds
  const end = total ? Math.max(0, Math.min(1, (p * total - (total - 1.5)) / 0.6)) : 0
  if (end > 0) {
    ctx.fillStyle = `rgba(12,11,10,${0.55 * end})`
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.globalAlpha = end
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffffff'
    ctx.font = '600 58px Inter, system-ui, sans-serif'
    ctx.fillText(fitText(ctx, titles.visit, WIDTH - 160), WIDTH / 2, HEIGHT / 2 - 70)
    drawPill(ctx, titles.link, WIDTH / 2, HEIGHT / 2 + 40, 52)
    if (titles.madeWith) drawMadeWith(ctx, titles.madeWith, WIDTH, HEIGHT / 2 + 160, end)
    ctx.globalAlpha = 1
  }
}

// ---------- Making the video ----------

export interface TourVideoJob {
  width: number
  height: number
  seconds: number
  style: TourStyle
  /** Video bits per second (videoBitrate) */
  bitrate: number
  /** The recording scene (capture mode), ready (prepareTour) */
  scene: () => RoomScene | null
  /** Frees the recording scene once its frames are drawn */
  freeScene: () => void
  /** Sets the recording scene up again (if the first way failed after freeing it) */
  restartScene: () => Promise<RoomScene | null>
  /** Draws the titles over a frame, at p 0..1 through the video */
  drawOver: (ctx: CanvasRenderingContext2D, p: number) => void
  /** The frame the person sees while it's made (width x height) */
  canvas: HTMLCanvasElement
  /** The room's music, decoded, or null for none; its context was made in the click */
  music: AudioBuffer | null
  audioContext: AudioContext | null
  volume: number
  cancelled: () => boolean
  onStage: (stage: 'drawing' | 'recording') => void
  onProgress: (progress: number) => void
}

/** H.264 profiles to try, best first (1080x1920 needs level 4) */
const AVC_CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.420028']

interface EncodingSetup { codec: string; audio: AudioEncoderConfig | null }

/**
 * Whether this browser can encode the video (and its music, if it has some)
 * itself; null: record it with MediaRecorder instead
 */
async function encodingSupport(job: TourVideoJob): Promise<EncodingSetup | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null
  let codec = ''
  for (const candidate of AVC_CODECS) {
    try {
      const { supported } = await VideoEncoder.isConfigSupported({ codec: candidate, width: job.width, height: job.height, bitrate: job.bitrate, framerate: TOUR_FPS })
      if (supported) {
        codec = candidate
        break
      }
    } catch {}
  }
  if (!codec) return null
  const music = job.music
  if (!music) return { codec, audio: null }
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null
  const audio: AudioEncoderConfig = { codec: 'mp4a.40.2', sampleRate: music.sampleRate, numberOfChannels: Math.min(2, music.numberOfChannels), bitrate: 160_000 }
  try {
    if (!(await AudioEncoder.isConfigSupported(audio)).supported) return null
  } catch {
    return null
  }
  return { codec, audio }
}

/**
 * The whole video, frame by frame: each frame is drawn at its own moment,
 * with every effect, and encoded at once with that exact timestamp; the
 * music is cut, faded and encoded straight from the decoded track. However
 * slow the device, the video is exactly 30 fps and in sync.
 */
async function encodeVideo(job: TourVideoJob, setup: EncodingSetup): Promise<Blob | null> {
  const { Muxer, ArrayBufferTarget } = await import('mp4-muxer')
  const { width, height } = job
  const count = Math.round(job.seconds * TOUR_FPS)
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width, height, frameRate: TOUR_FPS },
    audio: setup.audio ? { codec: 'aac', numberOfChannels: setup.audio.numberOfChannels, sampleRate: setup.audio.sampleRate } : undefined,
    // The index at the front, so players start it at once
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  })

  let failure: unknown = null
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (error) => {
      failure = error
    },
  })
  encoder.configure({ codec: setup.codec, width, height, bitrate: job.bitrate, framerate: TOUR_FPS, avc: { format: 'avc' } })

  const ctx = job.canvas.getContext('2d')!
  const start = performance.now()
  for (let i = 0; i < count; i++) {
    const scene = job.scene()
    if (job.cancelled() || !scene) {
      encoder.close()
      return null
    }
    if (failure) throw failure
    const p = i / (count - 1)
    // Drawn into the frame box too, so the video shows taking shape
    ctx.drawImage(scene.renderTour(p, job.style, start + (i * 1000) / TOUR_FPS), 0, 0, width, height)
    job.drawOver(ctx, p)
    const frame = new VideoFrame(job.canvas, { timestamp: Math.round((i * 1_000_000) / TOUR_FPS), duration: Math.round(1_000_000 / TOUR_FPS) })
    // A key frame every two seconds
    encoder.encode(frame, { keyFrame: i % (TOUR_FPS * 2) === 0 })
    frame.close()
    job.onProgress((i + 1) / count)
    // Let the encoder keep up (and the page breathe)
    while (encoder.encodeQueueSize > 3) await new Promise(r => setTimeout(r, 5))
    if (i % 4 === 3) await new Promise(r => setTimeout(r, 0))
  }
  await encoder.flush()
  encoder.close()
  if (failure) throw failure
  job.freeScene()

  if (setup.audio && job.music) await encodeMusic(job, setup.audio, job.music, muxer)
  muxer.finalize()
  return new Blob([muxer.target.buffer], { type: 'video/mp4' })
}

/** The track from its first sound, looped to the video's length, at the room's volume, fading over the last second */
async function encodeMusic(job: TourVideoJob, config: AudioEncoderConfig, music: AudioBuffer, muxer: { addAudioChunk: (chunk: EncodedAudioChunk, meta?: EncodedAudioChunkMetadata) => void }) {
  const rate = music.sampleRate
  const channels = config.numberOfChannels
  const length = Math.round(job.seconds * rate)
  const offset = Math.round(firstSound(music) * rate)
  const loop = Math.max(1, music.length - offset)
  const fadeFrom = length - rate
  const sources = Array.from({ length: channels }, (_, c) => music.getChannelData(Math.min(c, music.numberOfChannels - 1)))

  let failure: unknown = null
  const encoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (error) => {
      failure = error
    },
  })
  encoder.configure(config)
  // A second at a time, planar float
  for (let at = 0; at < length; at += rate) {
    const frames = Math.min(rate, length - at)
    const data = new Float32Array(frames * channels)
    for (let c = 0; c < channels; c++) {
      const source = sources[c]!
      for (let i = 0; i < frames; i++) {
        const n = at + i
        const fade = n > fadeFrom ? Math.max(0, (length - n) / rate) : 1
        data[c * frames + i] = source[offset + (n % loop)]! * job.volume * fade
      }
    }
    const chunk = new AudioData({ format: 'f32-planar', sampleRate: rate, numberOfFrames: frames, numberOfChannels: channels, timestamp: Math.round((at / rate) * 1_000_000), data })
    encoder.encode(chunk)
    chunk.close()
  }
  await encoder.flush()
  encoder.close()
  if (failure) throw failure
}

/** A canvas's picture as a JPEG */
function jpeg(canvas: HTMLCanvasElement) {
  return new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88))
}

/**
 * The video, or null if it was cancelled or couldn't be made. Straight to an
 * MP4 where the browser can encode it (and its music); otherwise two steps,
 * so phones record as smoothly as computers, with every effect:
 *
 * 1. Drawing: every frame is drawn at its own moment of the video (not the
 *    clock's), however long each takes, and kept as a JPEG. A slow phone
 *    only takes longer here.
 * 2. Recording: the frames are played back in real time into the recorder,
 *    with the titles and the music. Playing pictures back is light, so
 *    nothing stutters. The next few frames are decoded ahead of time.
 */
export async function makeTourVideo(job: TourVideoJob): Promise<Blob | null> {
  const mimeType = recorderMimeType()
  const { width, height, seconds } = job

  const encoding = await encodingSupport(job)
  if (encoding) {
    job.onStage('drawing')
    let blob: Blob | null = null
    try {
      blob = await encodeVideo(job, encoding)
    } catch (error) {
      console.warn('[tour] encoding failed', error)
    }
    if (blob || job.cancelled() || !mimeType) return blob
    // Encoding failed midway: record the other way instead (with the scene
    // set up again if it was already freed)
    job.onProgress(0)
    if (!job.scene() && !(await job.restartScene())) return null
    if (job.cancelled()) return null
  }
  if (!mimeType) return null

  // 1. Draw every frame
  const count = Math.round(seconds * TOUR_FPS) + 1
  const frames: Blob[] = []
  const shot = Object.assign(document.createElement('canvas'), { width, height })
  const shotCtx = shot.getContext('2d')!
  const liveCtx = job.canvas.getContext('2d')!
  const start = performance.now()
  job.onStage('drawing')
  for (let i = 0; i < count; i++) {
    const scene = job.scene()
    if (job.cancelled() || !scene) return null
    const p = i / (count - 1)
    // Copied at once: the WebGL picture is only there until the next frame
    shotCtx.drawImage(scene.renderTour(p, job.style, start + (i * 1000) / TOUR_FPS), 0, 0, width, height)
    const blob = await jpeg(shot)
    if (!blob) return null
    frames.push(blob)
    // The frame box shows the video taking shape
    liveCtx.drawImage(shot, 0, 0)
    job.drawOver(liveCtx, p)
    job.onProgress((i + 1) / count)
  }
  // The scene's work is done: free the GPU before playing back
  job.freeScene()

  // 2. Play the frames back into the recorder, in real time
  let stream = job.canvas.captureStream(0)
  const videoTrack = stream.getVideoTracks()[0] as (MediaStreamTrack & { requestFrame?: () => void }) | undefined
  if (!videoTrack?.requestFrame) stream = job.canvas.captureStream(TOUR_FPS)

  // Music, with a fade over the last second scheduled ahead
  let source: AudioBufferSourceNode | null = null
  let musicOffset = 0
  const { audioContext, music } = job
  if (audioContext && music) {
    await audioContext.resume()
    const destination = audioContext.createMediaStreamDestination()
    const gain = audioContext.createGain()
    source = audioContext.createBufferSource()
    source.buffer = music
    source.loop = true
    // Skip a quiet intro so the video has sound from the first second
    musicOffset = firstSound(music)
    source.loopStart = musicOffset
    source.connect(gain).connect(destination)
    destination.stream.getAudioTracks().forEach(t => stream.addTrack(t))
    const at = audioContext.currentTime
    gain.gain.setValueAtTime(job.volume, at)
    gain.gain.setValueAtTime(job.volume, at + seconds - 1)
    gain.gain.linearRampToValueAtTime(0, at + seconds)
  }

  // Frames decoded a little ahead of when they're shown
  const decoded = new Map<number, Promise<ImageBitmap>>()
  const decode = (i: number) => {
    if (i >= count || decoded.has(i)) return
    decoded.set(i, createImageBitmap(frames[i]!))
  }
  for (let i = 0; i < 8; i++) decode(i)
  const first = await decoded.get(0)!

  const chunks: Blob[] = []
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: job.bitrate, audioBitsPerSecond: 160_000 })
  recorder.ondataavailable = event => event.data.size && chunks.push(event.data)
  const stopped = new Promise<void>(resolve => (recorder.onstop = () => resolve()))

  const show = (bitmap: ImageBitmap, i: number) => {
    liveCtx.drawImage(bitmap, 0, 0, width, height)
    job.drawOver(liveCtx, i / (count - 1))
    videoTrack?.requestFrame?.()
  }
  job.onStage('recording')
  job.onProgress(0)
  show(first, 0)
  recorder.start(1000)
  source?.start(0, musicOffset)
  const startedAt = performance.now()
  await new Promise<void>((resolve) => {
    let shown = 0
    let pending = false
    const tick = (now: number) => {
      if (job.cancelled()) return resolve()
      const due = Math.min(Math.floor(((now - startedAt) / 1000) * TOUR_FPS), count - 1)
      // The frame due now, once it's decoded (until then the last one stays)
      if (due > shown && !pending) {
        pending = true
        decoded.get(due)?.then((bitmap) => {
          pending = false
          if (job.cancelled()) return
          show(bitmap, due)
          shown = due
          job.onProgress(due / (count - 1))
          // Frames passed over and this one are no longer needed
          for (const [i, p] of decoded) {
            if (i <= due) {
              p.then(b => b.close())
              decoded.delete(i)
            }
          }
        })
        for (let i = due; i < due + 8; i++) decode(i)
      }
      if (shown < count - 1) requestAnimationFrame(tick)
      else resolve()
    }
    requestAnimationFrame(tick)
  })
  first.close()
  // Hold the last frame a moment so it isn't cut
  if (!job.cancelled()) await new Promise(r => setTimeout(r, 150))
  recorder.stop()
  await stopped
  stream.getTracks().forEach(t => t.stop())
  return job.cancelled() ? null : new Blob(chunks, { type: mimeType.split(';')[0] })
}
