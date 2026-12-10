import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import type { LandId, RoomConfig, RoomObject, RoomStyle, WallSide } from '~/types/room'
import { CATALOG_BY_TYPE, type CatalogItem } from './catalog'
import { daylightAtHour, getDaylight, type DaylightState } from './daylight'
import { buildLand, createStarSphere, type LandInstance } from './lands'
import { buildRoomShell, FLOOR_THICKNESS } from './shell'
import { flameFlicker, flameTime } from './flame'
import { compileOffscreen, createRoomRenderer, gpuKit, maxAnisotropy } from './gpu'
import { lighten, lightMaterialsOn, setLightMaterials } from './lightMaterials'
import { warmDraco } from './draco'
import { clearSceneryPreparer, setSceneryPreparer } from './natureModels'
import type { Cinematic } from './cinematic'
import type { LiveLook } from './liveLook'
import { animateGuestGift, buildGuestGift, guestGiftSpot } from './guestGifts'
import { drawProductCard, drawProductSlide, productSignature, type ShopProduct } from './productCard'
import { isRoomModelThumb, isRoomModelUrl } from './customModelUrls'
import type { GuestGiftType } from '#shared/guestbook'

export { createFloorTexture, createWallTexture } from './shell'

export type ObjectPatch = Pick<RoomObject, 'position' | 'rotation'> & { wall?: WallSide }

export interface RoomSceneOptions {
  editable: boolean
  /** Small, non-interactive preview: low frame rate and quality */
  preview?: boolean
  /** Opening shot: start far away with the land tiny, then fly in to the widest zoom */
  intro?: boolean
  onSelect?: (id: string | null) => void
  /** Objects moved by a drag: the dragged one plus anything resting on it */
  onObjectChange?: (changes: { id: string; patch: ObjectPatch }[]) => void
  /** productId: the product card or slide under the pointer, on objects that show several */
  onHover?: (id: string | null, x: number, y: number, productId?: string) => void
  onActivate?: (id: string, productId?: string) => void
  /** Called about once a second with rendering stats (editor FPS readout) */
  onStats?: (stats: RoomSceneStats) => void
  /** A visitor's guestbook gift was clicked (live page) */
  onGuestActivate?: (id: string) => void
  /** The pointer is over a guestbook gift (null when it leaves) */
  onGuestHover?: (id: string | null, x: number, y: number) => void
  /** Once, when the land is built, compiled and on screen (a page's loader waits for it) */
  onReady?: () => void
  /** Once, when the first frame is drawn (the room, maybe not yet the land) */
  onFirstFrame?: () => void
  /**
   * Video recording: best quality at a fixed 2x pixel ratio, no input, and
   * no frames of its own; the recorder draws each frame with renderTour()
   */
  capture?: boolean
}

/** Camera paths for the room video */
export const TOUR_STYLES = ['sweep', 'orbit', 'dive', 'crane', 'ground'] as const
export type TourStyle = (typeof TOUR_STYLES)[number]

export interface RoomSceneStats {
  /** Frames actually rendered in the last second */
  fps: number
  /** Frame rate cap currently in effect (60 interacting, 30 idle, 24 long idle, 15 preview) */
  cap: number
  drawCalls: number
  triangles: number
  /** 'webgl' (classic), 'webgpu', or 'webgl2' (WebGPURenderer's fallback) */
  renderer: string
}

interface ObjectEntry {
  data: RoomObject
  item: CatalogItem
  root: THREE.Group
  /** Borrowed from the fixed light pool */
  light?: THREE.PointLight
  glowMaterials: THREE.MeshStandardMaterial[]
  skyMaterials: THREE.MeshStandardMaterial[]
  signature: string
  /** When the object appeared (after loading and shader compilation); null while loading */
  revealedAt: number | null
  /** Still playing the pop-in animation */
  popping?: boolean
  /** Moving parts (premium items): called every frame with the time and lamp level */
  ticks: ((time: number, lamps: number) => void)[]
}

/** Quality steps used by the adaptive renderer, best first */
const QUALITY_LEVELS = [
  // Desktop
  { pixelRatio: 2, shadowSize: 2048, shadows: true },
  // Phones start here: sharp on 3x screens at about half the pixels of 2x;
  // smaller shadow maps pay for it
  { pixelRatio: 1.75, shadowSize: 1024, shadows: true },
  // Steps down gently on devices that can't keep up
  { pixelRatio: 1.5, shadowSize: 1024, shadows: true },
  { pixelRatio: 1.25, shadowSize: 1024, shadows: true },
  // Small previews
  { pixelRatio: 1, shadowSize: 1024, shadows: true },
  // Weakest phones, last resort: a coarser shadow map
  { pixelRatio: 1, shadowSize: 512, shadows: true },
]
/**
 * The everyday look (ambient occlusion, glow) runs at this quality level and
 * better: desktops only. On phones it cost a first visit seconds of frozen
 * screen compiling its shaders (5.8 s on an M-series Mac with a cold shader
 * cache, several times that on a phone) and drew the scene three times a
 * frame instead of once (208 draws a frame instead of 72)
 */
const LIVE_LOOK_MAX_QUALITY = 0
/** Phones' Lambert materials: how much of the sky's image-based light the hemisphere light makes up (?fill= to tune) */
const LAMBERT_SKY_FILL = 16
let fillCache: number | null = null
/** Phones: extra daylight exposure, saturation and contrast (?grade=0 to compare) */
const PHONE_LIFT = 0.12
const PHONE_SATURATION = 1.18
const PHONE_CONTRAST = 1.08
let graded = false
/**
 * Neutral tone mapping, then the everyday look's grading (a little more
 * saturation and contrast) in the same shader: phones run without it
 */
function phoneGrade(): boolean {
  if (graded) return true
  if (new URLSearchParams(window.location.search).get('grade') === '0') return false
  const stub = 'vec3 CustomToneMapping( vec3 color ) { return color; }'
  const chunk = THREE.ShaderChunk.tonemapping_pars_fragment
  // A three.js without the stub: stay on plain Neutral
  if (!chunk.includes(stub)) return false
  graded = true
  THREE.ShaderChunk.tonemapping_pars_fragment = chunk.replace(stub, `vec3 CustomToneMapping( vec3 color ) {
  color = NeutralToneMapping( color );
  float luma = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
  color = max( mix( vec3( luma ), color, ${PHONE_SATURATION.toFixed(2)} ), 0.0 );
  // Contrast around mid grey (0.214 linear is 0.5 on screen)
  color = 0.214 * pow( color / 0.214, vec3( ${PHONE_CONTRAST.toFixed(2)} ) );
  return clamp( color, 0.0, 1.0 );
}`)
  return true
}
function skyFill() {
  if (fillCache === null) fillCache = Number(new URLSearchParams(window.location.search).get('fill')) || LAMBERT_SKY_FILL
  return fillCache
}
/** Where small previews start */
const PREVIEW_QUALITY = 4
/** Widest zoom (camera distance from the room) */
const MAX_ZOOM_DISTANCE = 30
/** Intro: start distance, pause before flying, and flight time (ms) */
const INTRO_DISTANCE = 1400
const INTRO_HOLD = 700
const INTRO_DURATION = 3200

/** Only this many lamps cast real light; the rest just glow (each light costs shading on every surface) */
const MAX_POINT_LIGHTS = 8

/** Phones draw this many of the owner's own models; the rest show their picture */
const PHONE_MODEL_LIMIT = 3

/** Guestbook gifts are drawn a bit larger than life so they read from the default view */
const GIFT_SCALE = 1.3

const SUN_COLOR = new THREE.Color('#ffe6bf')
const MOON_COLOR = new THREE.Color('#9fb4ff')

// Load timings in the console with ?perf=1 (where the first visit's seconds go)
const perfOn = typeof location !== 'undefined' && /[?&]perf=1/.test(location.search)
let perfStart = 0
function perf(label: string) {
  if (!perfOn) return
  const now = performance.now()
  if (!perfStart) perfStart = now
  console.info(`[room perf] ${label}: +${Math.round(now - perfStart)} ms (page ${Math.round(now)} ms)`)
}

export class RoomScene {
  private container: HTMLElement
  private options: RoomSceneOptions
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private controls: OrbitControls
  private raycaster = new THREE.Raycaster()
  private pointer = new THREE.Vector2()
  private resizeObserver: ResizeObserver
  private frame = 0
  /** False until the renderer can draw (WebGPU sets up asynchronously) */
  private canRender = false
  private backend: () => string = () => 'webgl'
  /** For the console: how long until the first frame was drawn */
  private firstFrameLogged = false
  private rendererReady: Promise<void>
  /** Film look for the room video (./cinematic); only the recorder's scene has one */
  private cinematic: Cinematic | null = null
  /** Settles once the recorder's film look is set up (or failed to) */
  private filmReady: Promise<void> = Promise.resolve()
  /** Everyday look (./liveLook): ambient occlusion, glow, grading; capable devices only */
  private liveLook: LiveLook | null = null
  private liveLookStarted = false
  private lightenedAt = -Infinity
  /** The lens for the current frame shape (narrow frames get a wider one) */
  private baseFov = 32
  /** Pace of recent video frames (renderTour), to drop the film look if it can't keep up */
  private lastTourFrame = 0
  private tourGap = 0
  private tourFrames = 0
  /** Compiles new scenery before it joins the scene (see natureModels) */
  private prepareScenery = (object: THREE.Object3D) =>
    this.rendererReady.then(() => compileOffscreen(this.renderer, object, this.camera, this.scene))
  private disposed = false

  private shell = new THREE.Group()
  private objectsGroup = new THREE.Group()
  private outdoor = new THREE.Group()
  /** Guestbook gifts on the lawn, newest first */
  private guestsGroup = new THREE.Group()
  private guests = new Map<string, { group: THREE.Group; seed: number; bornAt: number }>()
  private guestOrder: string[] = []
  private hoveredGuest: string | null = null
  /** Products shown on product stands, by id; accent colour of their price */
  private products = new Map<string, ShopProduct>()
  private shopAccent = '#e8457a'
  private soldOutLabel = 'Sold out'
  private buyLabel = 'Buy now'
  /** The product card hit by the last pickObject, if any */
  private pickedProduct: string | undefined
  private entries = new Map<string, ObjectEntry>()
  private style?: RoomStyle
  private styleSignature = ''
  private room?: RoomConfig

  private hemi = new THREE.HemisphereLight('#ffffff', '#7a8f52', 0.6)
  private ambient = new THREE.AmbientLight('#ffffff', 0.2)
  private sun = new THREE.DirectionalLight('#ffffff', 2)
  private sunDisc: THREE.Mesh
  private moonDisc: THREE.Mesh
  private stars = createStarSphere()
  /**
   * Lamp lights are a fixed pool: changing the number of lights would make
   * three.js recompile every material in the scene, freezing the page
   */
  private lightPool: THREE.PointLight[] = []
  /** Pulsing marker shown where an object is still loading */
  private loadingMarkers = new Map<string, THREE.Mesh>()
  private loadingMarkerGeometry = new THREE.SphereGeometry(0.14, 16, 12)
  private loadingMarkerMaterial = new THREE.MeshBasicMaterial({ color: '#5aa9ff', transparent: true, opacity: 0.6, depthWrite: false, fog: false })
  private land?: LandInstance
  private landKey = ''
  /** Frame clock (THREE.Clock is deprecated); advanced with each frame's timestamp */
  private timer = new THREE.Timer()
  private lamps = 0
  /** Visible sky: gradient dome (the camera mostly sees below the horizon) */
  // TSL versions on WebGPU (./gpu.ts), GLSL otherwise
  private skyDome = gpuKit()?.createSkyDome() ?? createSkyDome()
  /** Physical sky, used only to light the scene through the environment map */
  private envScene = new THREE.Scene()
  private envSky = gpuKit()?.createSky() ?? new Sky()
  private pmrem: THREE.PMREMGenerator
  private envTarget?: THREE.WebGLRenderTarget
  private envKey = ''
  private walls: THREE.Mesh[] = []
  private floor?: THREE.Mesh

  private selectedId: string | null = null
  private selectionBox = new THREE.Box3Helper(new THREE.Box3(), new THREE.Color('#38bdf8'))
  private hoveredId: string | null = null
  private daylightOverride: DaylightState | null = null
  /** Camera glide toward a focused object (target point and camera position) */
  private cameraGlide: { target: THREE.Vector3; position: THREE.Vector3 } | null = null
  /** Fly-in opening shot (live page); start is set on the first frame */
  private intro: { start: number | null } | null = null
  /** The camera follows renderTour() instead of the orbit controls */
  private touring = false
  /** Stops drawing frames (e.g. the editor's scene while a video records) */
  private paused = false
  /** Daylight actually shown; eases toward the target for smooth day/night switches */
  private shownDaylight: number | null = null
  private skyColor = new THREE.Color()

  // Performance: render on demand at a frame rate that matches what's happening
  private visibilityObserver: IntersectionObserver
  private onScreen = true
  private lastRender = 0
  private statsFrames = 0
  private statsSince = 0
  private statsCap = 60
  private activeUntil = 0
  /** Objects with moving parts in the room (their shadows follow them) */
  private movingObjects = 0
  private quality = 0
  private frameRatios: number[] = []
  /** Frame times at the 60 fps cap, to see whether a lowered quality can step back up */
  private activeRatios: number[] = []
  /** The level the device started at: stepping back up stops there */
  private startQuality = 0
  /** Quality levels that already proved too slow once after stepping back up: the device stays below them */
  private qualityFailed = new Set<number>()
  /** Last time something was touched or changed (the deep idle frame rate starts a while after it) */
  private touchedAt = performance.now()
  // The sun's shadow map is redrawn only when something casting a shadow may have moved
  private shadowsUntil = 0
  private shadowedAt = 0
  private shadowSun = new THREE.Vector3(Infinity, 0, 0)
  private shadowFrames = 0
  private startedAt = performance.now()
  private pointerDown = { x: 0, y: 0 }
  /** Object being dragged directly in the editor */
  private drag: {
    id: string
    startX: number
    startY: number
    active: boolean
    /** Grab point offset so the object doesn't jump to the cursor */
    offset: THREE.Vector3
    /** Objects resting on the dragged one, carried along at a fixed offset */
    riders: { entry: ObjectEntry; offset: THREE.Vector3 }[]
  } | null = null

  constructor(container: HTMLElement, options: RoomSceneOptions) {
    perf('scene start')
    // The models' decoder gets ready while the land is built
    if (!options.preview) warmDraco()
    this.container = container
    this.options = options

    // MSAA stays on everywhere: without it the cut-out grass and leaves shimmer as they sway.
    // WebGPURenderer when the rooms run on WebGPU (./gpu.ts); it sets up
    // asynchronously, so frames wait for it
    const created = createRoomRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    this.renderer = created.renderer
    this.backend = created.backend
    // Scenery that loads later is compiled before it's added (./natureModels)
    setSceneryPreparer(this.prepareScenery)
    this.rendererReady = created.ready.then(() => {
      perf('renderer ready')
      this.canRender = true
      if (gpuKit()) console.info(`[room] renderer: ${created.backend()}`)
      this.markActive()
    })
    // The video's film look (depth of field, glow, vignette), recorder only
    if (options.capture && !gpuKit()) {
      this.filmReady = this.rendererReady
        .then(() => import('./cinematic'))
        .then(m => m.createCinematic(this.renderer, this.scene, this.camera))
        .then((cinematic) => {
          if (this.disposed) cinematic.dispose()
          else this.cinematic = cinematic
        })
        .catch(error => console.warn('[room] film look unavailable', error))
    }
    this.renderer.shadowMap.enabled = true
    // Newer three.js removed PCFSoftShadowMap (it fell back to this anyway)
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    // Neutral keeps colours saturated (ACES and AgX wash out this pastel scenery)
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.domElement.style.display = 'block'
    this.renderer.domElement.style.touchAction = 'none'
    // Claim every touch on the scene outright (the controls use pointer
    // events, which don't), so the app around an in-app browser (TikTok,
    // Instagram, iOS's swipe from the edge) doesn't take a sideways drag that
    // orbits the room as its swipe back. Nothing here listens for clicks
    const claim = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault()
    }
    this.renderer.domElement.addEventListener('touchstart', claim, { passive: false })
    this.renderer.domElement.addEventListener('touchmove', claim, { passive: false })
    container.appendChild(this.renderer.domElement)

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200)
    this.camera.position.set(9.5, 7.5, 9.5)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.target.set(0, 1, 0)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.minDistance = 3
    this.controls.maxDistance = MAX_ZOOM_DISTANCE
    this.controls.minPolarAngle = 0.25
    this.controls.maxPolarAngle = 1.45
    // Keep the camera on the open side of the room so the walls stay behind
    this.controls.minAzimuthAngle = 0.05
    this.controls.maxAzimuthAngle = Math.PI / 2 - 0.05
    if (options.intro && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.intro = { start: null }
      this.controls.enabled = false
      this.controls.maxDistance = Infinity
      this.placeIntroCamera(0)
    }
    // Left drag orbits, right drag / two fingers pan, wheel / pinch zoom
    this.controls.enablePan = true
    this.controls.screenSpacePanning = true
    this.controls.panSpeed = 0.9
    this.controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }
    this.controls.addEventListener('change', this.clampTarget)
    this.controls.addEventListener('change', this.markActive)

    this.scene.add(this.hemi, this.ambient, this.sun, this.sun.target)
    this.pmrem = gpuKit()?.createPmrem(this.renderer) ?? new THREE.PMREMGenerator(this.renderer)
    // Newer three.js skies have clouds by default; this one only lights the scene
    this.envSky.material.uniforms.cloudCoverage!.value = 0
    this.scene.add(this.skyDome.mesh)
    this.envSky.scale.setScalar(50)
    this.envScene.add(this.envSky)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.camera.left = -14
    this.sun.shadow.camera.right = 14
    this.sun.shadow.camera.top = 14
    this.sun.shadow.camera.bottom = -14
    this.sun.shadow.camera.far = 80
    this.sun.shadow.bias = -0.0005
    this.sun.shadow.normalBias = 0.02
    // Redrawn on demand (updateShadows); a recording redraws them every frame
    this.sun.shadow.autoUpdate = !!options.capture

    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 24, 16),
      new THREE.MeshBasicMaterial({ color: '#ffe8a3', fog: false }),
    )
    this.moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 16),
      new THREE.MeshBasicMaterial({ color: '#e8ecff', fog: false }),
    )
    this.scene.add(this.sunDisc, this.moonDisc, this.stars.points, this.shell, this.objectsGroup, this.outdoor, this.guestsGroup)
    for (let i = 0; i < MAX_POINT_LIGHTS; i++) {
      const light = new THREE.PointLight('#ffffff', 0, 2, 1.6)
      this.lightPool.push(light)
      this.scene.add(light)
    }

    this.selectionBox.visible = false
    this.scene.add(this.selectionBox)

    if (options.editable) {
      // Capture phase runs before OrbitControls, so grabbing an object doesn't orbit
      this.renderer.domElement.addEventListener('pointerdown', this.handleEditPointerDown, { capture: true })
    }

    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown)
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp)
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove)
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave)
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerCancel)

    // Phones and low-memory devices start a step or two lighter, previews lightest
    const coarse = window.matchMedia?.('(pointer: coarse)').matches
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
    this.quality = options.capture ? 0 : options.preview ? PREVIEW_QUALITY : memory < 4 ? 2 : coarse ? 1 : 0
    this.startQuality = this.quality
    // Phones and low-memory devices (and ?light=1 to compare on a desktop):
    // lighter materials (one setting for the page, previews included)
    const lightParam = new URLSearchParams(window.location.search).get('light')
    // (the video recorder's scene follows the page's setting, it doesn't set it)
    if (!options.capture) setLightMaterials(!gpuKit() && lightParam !== '0' && (coarse || memory < 4 || lightParam === '1'))
    if (options.capture) this.controls.enabled = false
    // Phones never get the everyday look's grading (contrast, saturation):
    // the same lift folded into tone mapping, no extra pass
    if (lightMaterialsOn() && phoneGrade()) this.renderer.toneMapping = THREE.CustomToneMapping
    this.applyQuality()

    // Stop rendering while the canvas is scrolled out of view
    this.visibilityObserver = new IntersectionObserver(([entry]) => {
      // A recording renders off-screen
      this.onScreen = !!entry?.isIntersecting || !!options.capture
      if (this.onScreen) this.markActive()
    })
    this.visibilityObserver.observe(container)

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(container)
    this.resize()
    this.animate()
  }

  // ---------- Public API ----------

  setRoom(room: RoomConfig) {
    this.room = room
    this.markActive()
    this.markShadows()
    const signature = JSON.stringify(room.style)
    if (signature !== this.styleSignature) {
      this.styleSignature = signature
      this.style = room.style
      this.buildShell(room.style)
      perf('shell built')
      // Wall objects depend on room size
      for (const entry of this.entries.values()) this.applyTransform(entry)
    }
    const landId: LandId = room.land ?? 'island'
    const landKey = `${landId}|${signature}`
    if (landKey !== this.landKey) {
      this.landKey = landKey
      this.buildOutdoor(landId, room.style)
      perf('land built')
    }
    this.syncObjects(room.objects)
    perf('objects queued')
  }

  /**
   * Picture of the current view (site thumbnail, room video preview), without
   * the selection box, lit at the given hour or light (midday by default)
   */
  async snapshot(light: number | DaylightState = 12, maxWidth = 960): Promise<Blob | null> {
    await this.rendererReady
    const boxWasVisible = this.selectionBox.visible
    this.selectionBox.visible = false
    // Always pictured at midday, whatever the time is now; the next frame
    // eases back from the light that was showing
    const shownBefore = this.shownDaylight
    this.shownDaylight = null
    this.applyDaylight(typeof light === 'number' ? daylightAtHour(light) : light)
    this.land?.update(this.timer.getElapsed(), 0, this.shownDaylight ?? 1, this.lamps)
    // Shadows from the snapshot's sun, then back to the current one's
    this.sun.shadow.needsUpdate = true
    this.renderer.render(this.scene, this.camera)
    this.shownDaylight = shownBefore
    this.markShadows()
    // Copy the frame now, before the WebGL buffer is cleared, at thumbnail size
    const source = this.renderer.domElement
    const width = Math.min(maxWidth, source.width)
    const small = document.createElement('canvas')
    small.width = width
    small.height = Math.round(source.height * (width / source.width))
    small.getContext('2d')?.drawImage(source, 0, 0, small.width, small.height)
    this.selectionBox.visible = boxWasVisible
    return new Promise<Blob | null>(resolve => small.toBlob(resolve, 'image/webp', 0.82))
  }

  /** Products the stands can show (from the site's products block) */
  setProducts(products: ShopProduct[], accent?: string, soldOutLabel?: string, buyLabel?: string) {
    this.products = new Map(products.map(p => [p.id, p]))
    if (accent) this.shopAccent = accent
    if (soldOutLabel) this.soldOutLabel = soldOutLabel
    if (buyLabel) this.buyLabel = buyLabel
    // Stands whose product changed get redrawn
    if (this.room) this.syncObjects(this.room.objects)
    this.markActive()
    this.markShadows()
  }

  /**
   * Guestbook gifts to show, newest first. New ones pop in (animate = true
   * after the first load); ones no longer listed are removed.
   */
  setGuests(list: { id: string; gift: GuestGiftType }[], animate = false) {
    const keep = new Set(list.map(g => g.id))
    for (const [id, guest] of this.guests) {
      if (keep.has(id)) continue
      this.guestsGroup.remove(guest.group)
      this.clearGroup(guest.group)
      this.guests.delete(id)
    }
    for (const { id, gift } of list) {
      if (this.guests.has(id)) continue
      const seed = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
      const group = buildGuestGift(gift, seed)
      group.userData.guestId = id
      group.scale.setScalar(GIFT_SCALE)
      this.guestsGroup.add(group)
      this.guests.set(id, { group, seed, bornAt: animate ? performance.now() : 0 })
    }
    this.guestOrder = list.map(g => g.id)
    this.placeGuests()
    this.markActive()
    this.markShadows()
  }

  /** Glide the camera to a guestbook gift */
  focusGuest(id: string) {
    const guest = this.guests.get(id)
    if (!guest) return
    const target = guest.group.position.clone().setY(guest.group.position.y + 0.3)
    const offset = this.camera.position.clone().sub(this.controls.target).setLength(6)
    this.cameraGlide = { target, position: target.clone().add(offset) }
    this.markActive()
  }

  /** Stand each gift on the ground at its spot (also after the land or room size changes) */
  private placeGuests() {
    if (!this.style) return
    const down = new THREE.Raycaster()
    const ground = this.land?.ground
    this.guestOrder.forEach((id, index) => {
      const guest = this.guests.get(id)
      if (!guest) return
      const spot = guestGiftSpot(index, this.style!)
      let y = -FLOOR_THICKNESS
      if (ground) {
        down.set(new THREE.Vector3(spot.x, 30, spot.z), new THREE.Vector3(0, -1, 0))
        const hit = down.intersectObject(ground, true)[0]
        if (hit) y = hit.point.y
      }
      guest.group.position.set(spot.x, y, spot.z)
      guest.group.rotation.y = spot.rotation + ((guest.seed % 60) - 30) * 0.01
    })
  }

  private updateGuests(now: number, time: number) {
    for (const guest of this.guests.values()) {
      animateGuestGift(guest.group, time, guest.seed % 100)
      if (!guest.bornAt) continue
      const t = Math.min((now - guest.bornAt) / 700, 1)
      // Pop in with a small overshoot
      const scale = t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2
      guest.group.scale.setScalar(Math.max(scale, 0.001) * GIFT_SCALE)
      if (t >= 1) guest.bornAt = 0
      else this.markActive()
    }
  }

  private pickGuest(clientX: number, clientY: number): string | null {
    if (!this.guests.size) return null
    this.setPointer(clientX, clientY)
    const hit = this.raycaster.intersectObjects(this.guestsGroup.children, true)[0]
    let obj: THREE.Object3D | null = hit?.object ?? null
    while (obj && !obj.userData.guestId) obj = obj.parent
    return (obj?.userData.guestId as string) ?? null
  }

  /** The owner's character waves (a visitor tapped it) */
  greet(id: string) {
    const entry = this.entries.get(id)
    if (!entry) return
    entry.root.traverse((obj) => {
      if (typeof obj.userData.greet === 'function') obj.userData.greet()
    })
    this.markActive()
  }

  /**
   * Where above an object's head (the character's) or top it is on screen, in
   * pixels from the canvas's top left; null when it's behind the camera
   */
  screenPoint(id: string): { x: number; y: number } | null {
    const entry = this.entries.get(id)
    if (!entry || !entry.root.visible) return null
    const point = new THREE.Vector3()
    let head: THREE.Object3D | undefined
    entry.root.traverse((obj) => {
      head ??= obj.userData.head as THREE.Object3D | undefined
    })
    if (head) {
      head.updateWorldMatrix(true, false)
      head.localToWorld(point.set(0, 0.42, 0))
    } else {
      const box = boundsOf(entry.root, new THREE.Box3())
      box.getCenter(point).setY(box.max.y + 0.1)
    }
    point.project(this.camera)
    if (point.z > 1) return null
    const rect = this.renderer.domElement.getBoundingClientRect()
    return { x: ((point.x + 1) / 2) * rect.width, y: ((1 - point.y) / 2) * rect.height }
  }

  /** Pause drawing to free the GPU for something else, e.g. recording a video */
  setPaused(paused: boolean) {
    this.paused = paused
    if (!paused) this.markActive()
  }

  /** Objects or land still loading (a recording waits for them) */
  /** Models still loading, or the renderer not set up yet (WebGPU) */
  get loading() {
    return this.loadingMarkers.size > 0 || !this.canRender
  }

  /**
   * One frame of the room tour, progress 0..1, in one of the camera styles
   * (TOUR_STYLES). Returns the canvas with the frame on it, to copy right away.
   */
  /**
   * Everything a recording needs, before its first frame: the renderer, the
   * film look, the models (up to `maxWait` ms), then a few frames drawn and
   * thrown away so every shader is compiled
   */
  async prepareTour(style: TourStyle = 'sweep', maxWait = 20000) {
    await this.rendererReady
    await this.filmReady
    const until = performance.now() + maxWait
    while (this.loading && performance.now() < until && !this.disposed) await new Promise(r => setTimeout(r, 150))
    for (let i = 0; i < 3 && !this.disposed; i++) {
      this.renderTour(i * 0.3, style)
      await new Promise(r => setTimeout(r, 30))
    }
  }

  renderTour(progress: number, style: TourStyle = 'sweep', frameAt?: number): HTMLCanvasElement {
    this.touring = true
    // In real time, the film look is dear on weak devices: if frames come too
    // slowly, drop it rather than record a stuttering video. Frames drawn
    // ahead of time (`frameAt`, the frame's own moment in ms) take as long as
    // they need, so they keep it
    const now = performance.now()
    const gap = now - this.lastTourFrame
    this.lastTourFrame = now
    if (frameAt === undefined && this.cinematic && gap < 500) {
      this.tourGap = this.tourFrames++ ? this.tourGap * 0.85 + gap * 0.15 : gap
      if (this.tourFrames > 20 && this.tourGap > 45) {
        console.info(`[room] film look off: ${Math.round(this.tourGap)} ms a frame`)
        this.cinematic.dispose()
        this.cinematic = null
      }
    }
    const p = THREE.MathUtils.clamp(progress, 0, 1)
    const ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)
    const smooth = (x: number) => x * x * (3 - 2 * x)
    const lerp = THREE.MathUtils.lerp
    const size = Math.max(this.style?.width ?? 6, this.style?.depth ?? 6)
    const height = this.style?.height ?? 3.2
    // The room's open sides face azimuth 0..π/2; the middle looks straight in
    const middle = Math.PI / 4
    let distance: number
    let polar: number
    let azimuth: number
    let lookHeight = 0.32

    // Low angle: the camera among the grass tips, looking up (a wider lens
    // than the frame's own, which the other styles keep)
    const lens = style === 'ground' ? Math.max(this.baseFov, 44) + 8 : this.baseFov
    if (this.camera.fov !== lens) {
      this.camera.fov = lens
      this.camera.updateProjectionMatrix()
    }
    if (style === 'ground') {
      const ground = this.land?.heightAt ?? (() => 0)
      const halfW = (this.style?.width ?? 6) / 2 + 0.7
      const halfD = (this.style?.depth ?? 6) / 2 + 0.7
      const focus = this.land?.focus
      const target = new THREE.Vector3()
      const at = new THREE.Vector3()
      const sharp = new THREE.Vector3()
      const roomTarget = new THREE.Vector3(0, height * 0.35, 0)
      let lift: number
      let range: number
      if (focus) {
        // First under the landmark: round it from beside it (the room off to
        // one side), moving in and tilting up from the trunk to the crown
        const split = 0.42
        const tA = ease(Math.min(p / split, 1))
        const towardMiddle = Math.atan2(-focus.position.z, -focus.position.x)
        // (Further round is the hillside behind the walls, which hides the tree)
        const angle = lerp(towardMiddle + 1.2, towardMiddle + 0.98, tA)
        const reach = lerp(0.9, 0.78, tA) * focus.height
        at.set(focus.position.x + Math.cos(angle) * reach, 0, focus.position.z + Math.sin(angle) * reach)
        // Aimed a little to the side of the trunk away from the room: the
        // trunk sits to one side, sky and crown fill the other
        const look = new THREE.Vector3().subVectors(focus.position, at).setY(0).normalize()
        const aside = new THREE.Vector3(-look.z, 0, look.x)
        if (aside.dot(new THREE.Vector3(-focus.position.x, 0, -focus.position.z)) > 0) aside.negate()
        const past = lerp(0.12, 0.22, tA) * focus.height
        target.copy(focus.position).addScaledVector(aside, past).setY(focus.position.y + lerp(0.32, 0.45, tA) * focus.height)
        sharp.copy(focus.position).setY(focus.position.y + focus.height * 0.3)
        lift = lerp(0.62, 0.85, tA)
        range = focus.height * 0.18

        // Then out round the room's open side, still low, turning from the
        // tree to the room and rising just enough to see in, the crown above
        const tB = ease(THREE.MathUtils.clamp((p - split) / (1 - split), 0, 1))
        if (tB > 0) {
          const fromAngle = Math.atan2(at.z, at.x)
          const fromRadius = Math.hypot(at.x, at.z)
          // Ending in front of the open corner; going round the open sides
          let toAngle = Math.PI / 4
          if (fromAngle - toAngle > Math.PI) toAngle += Math.PI * 2
          if (toAngle - fromAngle > Math.PI) toAngle -= Math.PI * 2
          const a = lerp(fromAngle, toAngle, tB)
          // Swinging wide round the walls' corner, so it never brushes past it
          const r = Math.max(lerp(fromRadius, 1.12 * size, tB) + Math.sin(Math.PI * tB) * 1.3, Math.hypot(halfW, halfD) + 0.4)
          at.set(Math.cos(a) * r, 0, Math.sin(a) * r)
          target.lerp(roomTarget, tB)
          sharp.lerp(roomTarget, tB)
          lift = lerp(lift, 1.25, tB)
          range = lerp(range, size * 0.5, tB)
        }
      } else {
        // Round the room's open side at ground level, looking up at it
        const t = ease(p)
        const angle = lerp(0.25, Math.PI / 2 - 0.25, smooth(p))
        // Inside the land's edge (it's about 1.1 room sizes out)
        const reach = lerp(1.05, 0.85, t) * size
        at.set(Math.cos(angle) * reach, 0, Math.sin(angle) * reach)
        target.set(0, height * lerp(0.55, 0.8, t), 0)
        sharp.set(0, height * 0.5, 0)
        lift = lerp(0.62, 0.85, t)
        range = size * 0.4
      }
      // Never inside the room
      if (Math.abs(at.x) < halfW && Math.abs(at.z) < halfD) at.setLength(Math.hypot(halfW, halfD))
      // Level with the grass tips: a band of blades along the bottom of the frame
      at.y = ground(at.x, at.z) + lift
      // Sharp on the trunk, then the room; the grass in front and the far land soft
      this.cinematic?.focus(sharp, range, 6)
      this.controls.target.copy(target)
      this.camera.position.copy(at)
      this.camera.lookAt(target)
      this.renderFrame(frameAt ?? performance.now())
      return this.renderer.domElement
    }

    if (style === 'orbit') {
      // An even arc from one open side to the other, higher up (any further
      // round and a wall would be in the way)
      const t = smooth(p)
      azimuth = lerp(0.02, Math.PI / 2 - 0.02, t)
      polar = 0.8
      distance = lerp(2.9, 2.6, t) * size
    } else if (style === 'dive') {
      // A drone shot: high above the land, then down and in to the room
      const t = ease(Math.min(p / 0.85, 1))
      azimuth = lerp(middle - 0.6, middle + 0.15, t)
      polar = lerp(0.32, 1.12, t)
      distance = lerp(5.6, 1.95, t) * size
    } else if (style === 'crane') {
      // Close at eye level, then up and out to show the whole land
      const hold = smooth(Math.min(p / 0.35, 1))
      const out = ease(Math.max((p - 0.3) / 0.7, 0))
      azimuth = lerp(middle + 0.35, middle - 0.35, hold * 0.4 + out * 0.6)
      polar = lerp(1.28, 0.62, out)
      distance = lerp(lerp(1.55, 1.4, hold), 4.4, out) * size
      lookHeight = lerp(0.42, 0.25, out)
    } else {
      // Sweep: across the open side while moving in, then rise and pull back
      const sweep = ease(Math.min(p / 0.78, 1))
      const reveal = ease(Math.max((p - 0.78) / 0.22, 0))
      azimuth = lerp(0.18, Math.PI / 2 - 0.18, sweep)
      distance = lerp(lerp(3.1, 2.15, sweep), 3.9, reveal) * size
      polar = lerp(lerp(1.12, 1.0, sweep), 0.82, reveal)
    }

    this.controls.target.set(0, height * lookHeight, 0)
    // The room in focus, the land around it a little soft
    this.cinematic?.focus(this.controls.target, size * 0.9, 1.6)
    this.camera.position.setFromSphericalCoords(Math.min(distance, MAX_ZOOM_DISTANCE - 1), polar, azimuth).add(this.controls.target)
    this.camera.lookAt(this.controls.target)
    this.renderFrame(frameAt ?? performance.now())
    return this.renderer.domElement
  }

  select(id: string | null) {
    this.selectedId = id && this.entries.has(id) ? id : null
    this.selectionBox.visible = !!this.selectedId
  }

  /** Glide the camera to look at an object, moving in closer if far away */
  focusObject(id: string) {
    const entry = this.entries.get(id)
    if (!entry) return
    const center = boundsOf(entry.root, new THREE.Box3()).getCenter(new THREE.Vector3())
    const offset = this.camera.position.clone().sub(this.controls.target)
    offset.setLength(Math.min(offset.length(), 8))
    // Aim a bit below the object so it sits above the editor's bottom panels
    const target = center.clone().setY(Math.max(center.y - 1, 0))
    this.cameraGlide = { target, position: target.clone().add(offset) }
    this.markActive()
  }

  /** Zoom toward (factor < 1) or away from (factor > 1) the current focus point */
  zoomBy(factor: number) {
    const offset = this.camera.position.clone().sub(this.controls.target)
    offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, this.controls.minDistance, this.controls.maxDistance))
    this.camera.position.copy(this.controls.target).add(offset)
    this.controls.update()
  }

  /** Return the camera to the default angle */
  resetView() {
    this.cameraGlide = null
    this.camera.position.set(9.5, 7.5, 9.5)
    this.controls.target.set(0, 1, 0)
    this.controls.update()
  }

  /** Force a time of day (editor preview); null returns to the configured mode */
  setDaylightOverride(state: DaylightState | null) {
    this.daylightOverride = state
    this.markActive()
  }

  /**
   * Where a catalog item dropped at a screen point should land.
   * Floor items stack on top of furniture; wall items stick to the nearest wall.
   */
  getDropTarget(clientX: number, clientY: number, wallMounted: boolean): { position: [number, number, number]; wall?: WallSide } | null {
    return wallMounted ? this.wallTarget(clientX, clientY) : this.surfaceTarget(clientX, clientY)
  }

  /** Point on whichever wall is under the cursor; moving past a corner lands on the other wall */
  private wallTarget(clientX: number, clientY: number): { position: [number, number, number]; wall: WallSide } | null {
    if (!this.style) return null
    this.setPointer(clientX, clientY)
    const { width, depth, height } = this.style
    const hit = this.raycaster.intersectObjects(this.walls, false)[0]
    if (!hit) return null
    const wall = hit.object.userData.wall as WallSide
    const y = THREE.MathUtils.clamp(hit.point.y, 0.4, height - 0.3)
    return wall === 'back'
      ? { wall, position: [THREE.MathUtils.clamp(hit.point.x, -width / 2 + 0.4, width / 2 - 0.4), y, -depth / 2] }
      : { wall, position: [-width / 2, y, THREE.MathUtils.clamp(hit.point.z, -depth / 2 + 0.4, depth / 2 - 0.4)] }
  }

  /** Point on the floor or on top of furniture under the cursor */
  private surfaceTarget(clientX: number, clientY: number, exclude?: THREE.Object3D): { position: [number, number, number] } | null {
    if (!this.style) return null
    this.setPointer(clientX, clientY)
    const { width, depth } = this.style
    const targets: THREE.Object3D[] = this.objectsGroup.children.filter(c => c !== exclude)
    if (this.floor) targets.push(this.floor)
    const hits = this.raycaster.intersectObjects(targets, true)
    const hit = hits.find(h => (h.face?.normal.y ?? 0) > 0.5 || h.object === this.floor)
    if (!hit) return null
    const onFloor = hit.object === this.floor
    return {
      position: [
        THREE.MathUtils.clamp(hit.point.x, -width / 2 + 0.2, width / 2 - 0.2),
        onFloor ? 0 : Math.max(hit.point.y, 0),
        THREE.MathUtils.clamp(hit.point.z, -depth / 2 + 0.2, depth / 2 - 0.2),
      ],
    }
  }

  dispose() {
    this.disposed = true
    clearSceneryPreparer(this.prepareScenery)
    this.loadingMarkerGeometry.dispose()
    this.loadingMarkerMaterial.dispose()
    cancelAnimationFrame(this.frame)
    this.resizeObserver.disconnect()
    this.visibilityObserver.disconnect()
    const el = this.renderer.domElement
    el.removeEventListener('pointerdown', this.handlePointerDown)
    el.removeEventListener('pointerup', this.handlePointerUp)
    el.removeEventListener('pointermove', this.handlePointerMove)
    el.removeEventListener('pointerleave', this.handlePointerLeave)
    el.removeEventListener('pointercancel', this.handlePointerCancel)
    el.removeEventListener('pointerdown', this.handleEditPointerDown, { capture: true })
    this.controls.removeEventListener('change', this.clampTarget)
    this.controls.dispose()
    this.scene.traverse((obj) => {
      // Cached models are shared with the other rooms on the page (the
      // editor's, while the video records); freeing them would take them from
      // under those (WebGPU then drops every frame that draws them)
      if (obj.userData.shared) return
      const mesh = obj as THREE.Mesh
      // Sprites all share one built-in geometry (see clearGroup)
      if (!(obj as THREE.Sprite).isSprite) mesh.geometry?.dispose()
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined
      for (const m of Array.isArray(material) ? material : material ? [material] : []) {
        if (!m.userData.shared) this.disposeMaterial(m)
      }
    })
    this.envTarget?.dispose()
    this.pmrem.dispose()
    this.cinematic?.dispose()
    this.liveLook?.dispose()
    this.renderer.dispose()
    el.remove()
  }

  // ---------- Room shell & outdoor ----------

  private buildShell(style: RoomStyle) {
    this.clearGroup(this.shell)
    const shell = buildRoomShell(style)
    this.floor = shell.floor
    this.walls = shell.walls
    this.shell.add(shell.group)
  }

  private buildOutdoor(landId: LandId, style: RoomStyle) {
    this.clearGroup(this.outdoor)
    // Lighter scenery on devices that start at a reduced quality level: a
    // little on phones, more on low-memory devices and previews
    this.land = buildLand(landId, { style, groundY: -FLOOR_THICKNESS, detail: this.quality >= 2 ? 0.55 : this.quality === 1 ? 0.8 : 1 })
    // Shown once its materials are compiled, so switching land doesn't stall
    const land = this.land
    land.group.visible = false
    this.outdoor.add(land.group)
    this.rendererReady
      .then(() => compileOffscreen(this.renderer, land.group, this.camera, this.scene))
      .catch(() => {})
      .then(() => {
        perf('land compiled, shown')
        land.group.visible = true
        if (this.land === land && !this.landShown) {
          this.landShown = true
          this.options.onReady?.()
          this.loadLiveLook()
        }
        this.markActive()
        this.markShadows()
      })
    this.updateRoomFlowers()
    this.placeGuests()
  }

  private lastAttractorCheck = 0

  /** Tell the land where the cursor is on the ground or room floor, so butterflies can come over */
  private updateAttractor(clientX: number, clientY: number) {
    if (!this.land?.setAttractor) return
    const now = performance.now()
    if (now - this.lastAttractorCheck < 80) return
    this.lastAttractorCheck = now
    this.setPointer(clientX, clientY)
    const surfaces = [this.land.ground, this.floor, ...this.objectsGroup.children].filter((o): o is THREE.Object3D => !!o)
    const hit = this.raycaster.intersectObjects(surfaces, true)[0]
    this.land.setAttractor(hit ? hit.point : null)
  }

  /** Tops of flower decor in the room, where butterflies may also land */
  private updateRoomFlowers() {
    if (!this.land?.setRoomFlowers) return
    const box = new THREE.Box3()
    const spots: THREE.Vector3[] = []
    for (const entry of this.entries.values()) {
      if (!entry.item.attractsButterflies || entry.revealedAt === null) continue
      boundsOf(entry.root, box)
      const center = box.getCenter(new THREE.Vector3())
      spots.push(new THREE.Vector3(center.x, box.max.y - 0.04, center.z))
    }
    this.land.setRoomFlowers(spots)
  }

  // ---------- Objects ----------

  private syncObjects(objects: RoomObject[]) {
    const seen = new Set<string>()
    for (const data of objects) {
      const item = CATALOG_BY_TYPE[data.type]
      if (!item) continue
      seen.add(data.id)
      const product = item.productCard && data.productId ? this.products.get(data.productId) : undefined
      const several = this.productsFor(data, item).map(productSignature).join('~')
      const signature = `${data.type}|${data.color || ''}|${data.image || ''}|${data.text || ''}|${data.model || ''}|${data.productId || ''}|${productSignature(product)}|${several}|${data.avatar ? JSON.stringify(data.avatar) : ''}`
      const existing = this.entries.get(data.id)
      if (existing && existing.signature === signature) {
        existing.data = data
        if (!(this.drag?.active && this.drag.id === data.id)) this.applyTransform(existing)
        continue
      }
      if (existing) this.removeEntry(data.id)
      // Rebuilt objects (e.g. a colour change) swap in quietly; new ones get the loading marker and pop-in
      // One broken model shouldn't take the whole room down
      try {
        this.addEntry(data, item, signature, !existing)
      } catch (error) {
        console.error(`[room] couldn't build ${data.type}:`, error)
      }
    }
    for (const id of [...this.entries.keys()]) {
      if (!seen.has(id)) this.removeEntry(id)
    }
    if (this.selectedId && !this.entries.has(this.selectedId)) this.selectedId = null
    this.selectionBox.visible = !!this.selectedId
    this.updateRoomFlowers()
  }

  private addEntry(data: RoomObject, item: CatalogItem, signature: string, animate: boolean) {
    const root = new THREE.Group()
    const model = item.build(data.color || item.defaultColor, { text: data.text, avatar: data.avatar })
    // The owner's character stays on its spot in the editor, and waves now and then in a video
    if (item.greets) {
      model.userData.editing = this.options.editable
      model.userData.showOff = !!this.options.capture
    }
    root.add(model)
    root.userData.objectId = data.id

    const glowMaterials: THREE.MeshStandardMaterial[] = []
    const skyMaterials: THREE.MeshStandardMaterial[] = []
    const ticks: ObjectEntry['ticks'] = []
    model.traverse((obj) => {
      if (typeof obj.userData.tick === 'function') ticks.push(obj.userData.tick)
    })
    const collectMaterials = () => {
      model.traverse((obj) => {
        const material = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
        if (!material?.userData) return
        if (material.userData.glow && !glowMaterials.includes(material)) glowMaterials.push(material)
        if (material.userData.sky && !skyMaterials.includes(material)) skyMaterials.push(material)
      })
    }
    collectMaterials()
    if (item.photo && data.image) this.addPhoto(model, item.photo, data.image)
    if (item.customModel && isRoomModelUrl(data.model)) this.addCustomModel(model, item.customModel, data, ticks)
    const product = item.productCard && data.productId ? this.products.get(data.productId) : undefined
    if (item.productCard && product) this.addProductCard(model, item.productCard, product)
    const several = this.productsFor(data, item)
    if (item.productSlots) several.forEach((p, i) => this.addProductCard(model, item.productSlots![i]!, p, i))
    if (item.productScreen && several.length) this.addProductScreen(model, item.productScreen, several, ticks, data.text ? model.userData.headline : undefined)
    // Model-based items load asynchronously; pick up their glowing parts when ready
    ;(model.userData.ready as Promise<void> | undefined)?.then(collectMaterials).catch(() => {})

    const entry: ObjectEntry = { data, item, root, glowMaterials, skyMaterials, signature, revealedAt: null, ticks }
    this.entries.set(data.id, entry)
    this.assignLight(entry)
    this.objectsGroup.add(root)
    this.applyTransform(entry)
    this.revealWhenReady(entry, model, animate)
  }

  /**
   * Keep a new object hidden (with a pulsing marker) until its model has
   * loaded and its shaders are compiled in the background, then pop it in.
   * Compiling on first draw instead would stall the page.
   */
  private revealWhenReady(entry: ObjectEntry, model: THREE.Group, animate: boolean) {
    entry.root.visible = false
    const marker = new THREE.Mesh(this.loadingMarkerGeometry, this.loadingMarkerMaterial)
    marker.visible = animate
    this.loadingMarkers.set(entry.data.id, marker)
    this.scene.add(marker)
    const ready = (model.userData.ready as Promise<void> | undefined) ?? Promise.resolve()
    const current = () => !this.disposed && this.entries.get(entry.data.id) === entry
    ready
      .catch(() => {})
      .then(() => (current() ? compileOffscreen(this.renderer, entry.root, this.camera, this.scene) : undefined))
      .catch(() => {})
      .then(() => {
        this.removeLoadingMarker(entry.data.id, marker)
        if (!current()) return
        entry.root.visible = true
        entry.revealedAt = performance.now()
        entry.popping = animate
        this.updateRoomFlowers()
        this.markActive()
        this.markShadows()
      })
  }

  private removeLoadingMarker(id: string, marker: THREE.Mesh) {
    this.scene.remove(marker)
    if (this.loadingMarkers.get(id) === marker) this.loadingMarkers.delete(id)
    if (!this.loadingMarkers.size) perf('all objects loaded')
  }

  /** Give a lamp a light from the pool, if one is free */
  private assignLight(entry: ObjectEntry) {
    if (!entry.item.light || entry.light) return
    const used = new Set([...this.entries.values()].map(e => e.light))
    const light = this.lightPool.find(l => !used.has(l))
    if (!light) return
    light.color.set(entry.item.light.tinted ? (entry.data.color || entry.item.defaultColor) : entry.item.light.color)
    light.distance = entry.item.light.distance
    light.intensity = 0
    entry.light = light
  }

  /** Pooled lights live in the scene, so follow their lamp each frame; markers pulse while loading */
  private updateObjectEffects(now: number, time: number) {
    const offset = new THREE.Vector3()
    let moving = 0
    for (const entry of this.entries.values()) {
      if (entry.ticks.length && entry.revealedAt !== null) {
        for (const tick of entry.ticks) tick(time, this.lamps)
        // (a model turning without a shadow doesn't need the shadows redrawn)
        if (entry.ticks.some(tick => !(tick as { shadowless?: boolean }).shadowless)) moving++
      }
      if (entry.popping && entry.revealedAt !== null) {
        // Pop in: a quick overshoot from slightly smaller to full size
        const t = Math.min((now - entry.revealedAt) / 260, 1)
        const back = 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
        entry.root.scale.setScalar((entry.data.scale || 1) * (0.7 + 0.3 * back))
        if (t >= 1) entry.popping = false
      }
      if (entry.light && entry.item.light) {
        entry.root.updateWorldMatrix(true, false)
        entry.light.position.copy(entry.root.localToWorld(offset.set(...entry.item.light.offset)))
        if (entry.revealedAt === null) entry.light.intensity = 0
      }
      const marker = this.loadingMarkers.get(entry.data.id)
      if (marker) {
        entry.root.updateWorldMatrix(true, false)
        marker.position.setFromMatrixPosition(entry.root.matrixWorld)
        marker.position.y += entry.item.wallMounted ? 0 : 0.3
        marker.scale.setScalar(0.8 + 0.3 * Math.sin(now / 160))
      }
    }
    this.loadingMarkerMaterial.opacity = 0.45 + 0.25 * Math.sin(now / 160)
    this.movingObjects = moving
  }

  /** Show an uploaded photo in the item's photo area, cropped to fill it */
  private addPhoto(model: THREE.Group, slot: NonNullable<CatalogItem['photo']>, url: string) {
    model.traverse((obj) => {
      if (obj.userData.placeholder) obj.visible = false
    })
    const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 })
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(slot.width, slot.height), material)
    plane.position.set(...slot.center)
    plane.receiveShadow = true
    model.add(plane)
    new THREE.TextureLoader().load(url, (texture) => {
      if (this.disposed) return texture.dispose()
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = maxAnisotropy(this.renderer)
      const image = texture.image as { width: number; height: number }
      const imageAspect = image.width / image.height
      // Turn the frame sideways for photos whose orientation doesn't match it
      const turn = (imageAspect > 1) !== (slot.width > slot.height)
      const width = turn ? slot.height : slot.width
      const height = turn ? slot.width : slot.height
      if (turn) {
        model.rotation.z = Math.PI / 2
        plane.rotation.z = -Math.PI / 2
        plane.geometry.dispose()
        plane.geometry = new THREE.PlaneGeometry(width, height)
      }
      // Cover: crop the longer side so the photo isn't stretched
      const slotAspect = width / height
      if (imageAspect > slotAspect) {
        texture.repeat.set(slotAspect / imageAspect, 1)
        texture.offset.set((1 - texture.repeat.x) / 2, 0)
      } else {
        texture.repeat.set(1, imageAspect / slotAspect)
        texture.offset.set(0, (1 - texture.repeat.y) / 2)
      }
      material.map = texture
      material.needsUpdate = true
      this.markActive()
    }, undefined, () => {
      // Missing photo: fall back to the artwork
      plane.visible = false
      model.traverse((obj) => {
        if (obj.userData.placeholder) obj.visible = true
      })
    })
  }

  /**
   * The owner's own .glb on a pedestal, fitted to it and turning slowly. It
   * loads after the pedestal is up (a 10 MB model shouldn't hold the room
   * back) and is compiled off screen before it appears. Weak devices, small
   * previews and phones past PHONE_MODEL_LIMIT show its picture instead, on a
   * card that faces the camera.
   */
  private addCustomModel(model: THREE.Group, slot: NonNullable<CatalogItem['customModel']>, data: RoomObject, ticks: ObjectEntry['ticks']) {
    const url = data.model!
    const hidePlaceholder = (hide: boolean) => model.traverse((obj) => {
      if (obj.userData.placeholder) obj.visible = !hide
    })
    const coarse = window.matchMedia?.('(pointer: coarse)').matches
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
    const drawn = [...this.entries.values()].filter(e => e.item.customModel && e.data.model).length
    const weak = !!this.options.preview || memory < 4 || (coarse && drawn >= PHONE_MODEL_LIMIT)
    if (weak && isRoomModelThumb(data.modelThumb)) {
      hidePlaceholder(true)
      const material = new THREE.SpriteMaterial({ transparent: true, depthWrite: false })
      const card = new THREE.Sprite(material)
      card.scale.setScalar(slot.size)
      card.position.set(0, slot.top + slot.size / 2, 0)
      model.add(card)
      new THREE.TextureLoader().load(data.modelThumb, (texture) => {
        if (this.disposed) return texture.dispose()
        texture.colorSpace = THREE.SRGBColorSpace
        material.map = texture
        material.needsUpdate = true
        this.markActive()
      }, undefined, () => {
        card.visible = false
        hidePlaceholder(false)
      })
      return
    }

    const holder = new THREE.Group()
    holder.position.y = slot.top
    // The pedestal turns the model like a turntable, about a turn every 20 s
    const spin = Object.assign((time: number) => {
      holder.rotation.y = time * 0.3
    }, { shadowless: coarse })
    ticks.push(spin)
    model.add(holder)
    // The loader (with the meshopt decoder) only comes down for rooms that show a model
    import('./customModels')
      .then(async ({ loadRoomModel, fitModel, disposeModel }) => {
        const loaded = await loadRoomModel(url)
        // The pedestal was removed or rebuilt while the file came in
        if (this.disposed || !model.parent) return disposeModel(loaded)
        const dims = fitModel(loaded, slot.size)
        loaded.traverse((obj) => {
          const mesh = obj as THREE.Mesh
          if (!mesh.isMesh) return
          // Phones skip its shadow: a detailed model drawn twice a frame
          mesh.castShadow = !coarse
          mesh.receiveShadow = true
          // Pointing at it tests a box, not every one of its triangles
          mesh.raycast = () => {}
        })
        const hit = new THREE.Mesh(new THREE.BoxGeometry(dims.x, dims.y, dims.z), new THREE.MeshBasicMaterial({ visible: false }))
        hit.position.y = dims.y / 2
        holder.add(hit)
        await compileOffscreen(this.renderer, loaded, this.camera, this.scene).catch(() => {})
        if (this.disposed || !model.parent) return disposeModel(loaded)
        holder.add(loaded)
        hidePlaceholder(true)
        this.markActive()
        this.markShadows()
      })
      .catch((error) => {
        console.warn('[room] model failed to load', error)
      })
  }

  /** Draws the product's card (photo, name, price) onto a stand */
  private addProductCard(model: THREE.Group, slot: NonNullable<CatalogItem['productCard']>, product: ShopProduct, slotIndex?: number) {
    const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(slot.width, slot.height), material)
    plane.position.set(...slot.center)
    plane.visible = false
    plane.userData.productId = product.id
    model.add(plane)
    drawProductCard(product, this.shopAccent, this.soldOutLabel).then((canvas) => {
      if (this.disposed) return
      const texture = new THREE.CanvasTexture(canvas)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = maxAnisotropy(this.renderer)
      material.map = texture
      material.needsUpdate = true
      plane.visible = true
      model.traverse((obj) => {
        if (slotIndex === undefined ? obj.userData.placeholder : obj.userData.placeholderSlot === slotIndex) obj.visible = false
      })
      this.markActive()
    }).catch(() => {})
  }

  /** The products shown on a cabinet or promo screen: the ones picked for it, or the shop's first ones */
  private productsFor(data: RoomObject, item: CatalogItem): ShopProduct[] {
    const room = item.productSlots?.length ?? (item.productScreen ? 8 : 0)
    if (!room || !this.products.size) return []
    const picked = data.productIds?.map(id => this.products.get(id)).filter((p): p is ShopProduct => !!p) ?? []
    return (picked.length ? picked : [...this.products.values()]).slice(0, room)
  }

  /** A promo screen cycling slides of products (after the object's own headline, if it has one) */
  private addProductScreen(model: THREE.Group, slot: NonNullable<CatalogItem['productScreen']>, products: ShopProduct[], ticks: ObjectEntry['ticks'], headline?: THREE.Texture) {
    const material = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.85, roughness: 0.3 })
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(slot.width, slot.height), material)
    plane.position.set(...slot.center)
    plane.visible = false
    model.add(plane)
    Promise.all(products.map(p => drawProductSlide(p, this.shopAccent, { soldOut: this.soldOutLabel, shopNow: this.buyLabel }))).then((canvases) => {
      if (this.disposed) return
      const slides: { texture: THREE.Texture; productId?: string }[] = canvases.map((canvas, i) => {
        const texture = new THREE.CanvasTexture(canvas)
        texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = maxAnisotropy(this.renderer)
        return { texture, productId: products[i]!.id }
      })
      if (headline) slides.unshift({ texture: headline })
      plane.visible = true
      model.traverse((obj) => {
        if (obj.userData.placeholder) obj.visible = false
      })
      const SLIDE = 4
      ticks.push((time) => {
        const slide = slides[Math.floor(time / SLIDE) % slides.length]!
        if (material.map !== slide.texture) {
          material.map = slide.texture
          material.emissiveMap = slide.texture
          material.needsUpdate = true
        }
        plane.userData.productId = slide.productId
        // A quick zoom-in as each slide starts
        const p = (time % SLIDE) / SLIDE
        plane.scale.setScalar(p < 0.05 ? 0.96 + (p / 0.05) * 0.04 : 1)
      })
      this.markActive()
    }).catch(() => {})
  }

  private removeEntry(id: string) {
    const entry = this.entries.get(id)
    if (!entry) return
    this.objectsGroup.remove(entry.root)
    this.clearGroup(entry.root)
    this.entries.delete(id)
    const marker = this.loadingMarkers.get(id)
    if (marker) this.removeLoadingMarker(id, marker)
    if (entry.light) {
      // Return the light to the pool and hand it to a lamp that had none
      entry.light.intensity = 0
      const waiting = [...this.entries.values()].find(e => e.item.light && !e.light)
      if (waiting) this.assignLight(waiting)
    }
  }

  private applyTransform(entry: ObjectEntry) {
    const { data, root, item } = entry
    const [x, y, z] = data.position
    root.position.set(x, y, z)
    root.scale.setScalar(data.scale || 1)
    if (item.wallMounted && this.style) {
      const wall = data.wall || 'back'
      if (wall === 'back') {
        root.position.z = -this.style.depth / 2
        root.rotation.set(0, 0, 0)
      } else {
        root.position.x = -this.style.width / 2
        root.rotation.set(0, Math.PI / 2, 0)
      }
    } else {
      root.rotation.set(0, THREE.MathUtils.degToRad(data.rotation || 0), 0)
    }
  }

  /** Keep the camera's focus point inside the room while panning */
  private clampTarget = () => {
    if (!this.style) return
    const t = this.controls.target
    const { width, depth, height } = this.style
    const clamped = new THREE.Vector3(
      THREE.MathUtils.clamp(t.x, -width / 2 - 1, width / 2 + 1),
      THREE.MathUtils.clamp(t.y, 0, height + 0.5),
      THREE.MathUtils.clamp(t.z, -depth / 2 - 1, depth / 2 + 1),
    )
    const delta = clamped.sub(t)
    if (delta.lengthSq() === 0) return
    t.add(delta)
    this.camera.position.add(delta)
  }

  private moveDragged(clientX: number, clientY: number) {
    const entry = this.drag ? this.entries.get(this.drag.id) : undefined
    if (!entry || !this.drag || !this.style) return
    this.markActive()
    this.markShadows()
    if (entry.item.wallMounted) {
      const target = this.wallTarget(clientX, clientY)
      if (!target) return
      entry.root.position.set(...target.position)
      entry.root.rotation.set(0, target.wall === 'back' ? 0 : Math.PI / 2, 0)
      entry.root.userData.wall = target.wall
    } else {
      const target = this.surfaceTarget(clientX, clientY, entry.root)
      if (!target) return
      const { width, depth } = this.style
      const [x, y, z] = target.position
      entry.root.position.set(
        THREE.MathUtils.clamp(x + this.drag.offset.x, -width / 2 + 0.15, width / 2 - 0.15),
        y,
        THREE.MathUtils.clamp(z + this.drag.offset.z, -depth / 2 + 0.15, depth / 2 - 0.15),
      )
      for (const rider of this.drag.riders) rider.entry.root.position.copy(entry.root.position).add(rider.offset)
    }
  }

  /** Ids of the objects resting on top of an object, including ones stacked on those */
  ridersOf(id: string): string[] {
    const entry = this.entries.get(id)
    return entry ? this.findRiders(entry).map(r => r.data.id) : []
  }

  /**
   * Objects whose base sits on top of `entry`: above its own base, no higher
   * than its top, and inside its footprint. Followed recursively, so a candle
   * on a tray on a table counts too.
   */
  private findRiders(entry: ObjectEntry): ObjectEntry[] {
    if (entry.item.wallMounted) return []
    const riders: ObjectEntry[] = []
    const queue = [entry]
    const box = new THREE.Box3()
    while (queue.length) {
      const base = queue.shift()!
      boundsOf(base.root, box)
      for (const other of this.entries.values()) {
        if (other === entry || other.item.wallMounted || riders.includes(other)) continue
        const [x, y, z] = other.data.position
        if (y < base.data.position[1] + 0.05 || y > box.max.y + 0.05) continue
        if (x < box.min.x - 0.02 || x > box.max.x + 0.02 || z < box.min.z - 0.02 || z > box.max.z + 0.02) continue
        riders.push(other)
        queue.push(other)
      }
    }
    return riders
  }

  private commitDrag(id: string, riders: ObjectEntry[]) {
    const entry = this.entries.get(id)
    if (!entry) return
    const round = (n: number) => Math.round(n * 1000) / 1000
    const positionOf = (e: ObjectEntry): [number, number, number] => [round(e.root.position.x), round(e.root.position.y), round(e.root.position.z)]
    const patch: ObjectPatch = { position: positionOf(entry), rotation: entry.data.rotation }
    if (entry.item.wallMounted) patch.wall = (entry.root.userData.wall as WallSide | undefined) ?? entry.data.wall ?? 'back'
    this.options.onObjectChange?.([
      { id, patch },
      ...riders.map(r => ({ id: r.data.id, patch: { position: positionOf(r), rotation: r.data.rotation } })),
    ])
  }

  private cancelDrag() {
    if (!this.drag) return
    const entry = this.entries.get(this.drag.id)
    if (entry) this.applyTransform(entry)
    for (const rider of this.drag.riders) this.applyTransform(rider.entry)
    this.drag = null
    this.controls.enabled = true
  }

  // ---------- Pointer ----------

  private setPointer(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect()
    this.pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    this.raycaster.setFromCamera(this.pointer, this.camera)
  }

  private pickObject(clientX: number, clientY: number): string | null {
    this.setPointer(clientX, clientY)
    const hits = this.raycaster.intersectObjects(this.objectsGroup.children, true)
    const ownerOf = (o: THREE.Object3D | null) => {
      let product: string | undefined
      while (o && !o.userData.objectId) {
        product ??= o.userData.productId as string | undefined
        o = o.parent
      }
      return { id: (o?.userData.objectId as string | undefined) ?? null, product }
    }
    const first = ownerOf(hits[0]?.object ?? null)
    // A product card behind a cabinet's glass still counts
    this.pickedProduct = undefined
    for (const hit of hits) {
      const owner = ownerOf(hit.object)
      if (owner.id !== first.id) break
      if (owner.product) {
        this.pickedProduct = owner.product
        break
      }
    }
    return first.id
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDown = { x: e.clientX, y: e.clientY }
    this.cameraGlide = null
  }

  /**
   * Editor: an object moves only once it's selected. Pressing an unselected
   * object does nothing here (a click selects it on release, a drag orbits
   * the camera); pressing the selected one starts dragging it.
   */
  private handleEditPointerDown = (e: PointerEvent) => {
    // A second finger turns the gesture into pan/zoom
    if (this.drag) {
      this.cancelDrag()
      return
    }
    if (e.button !== 0) return
    const id = this.pickObject(e.clientX, e.clientY)
    if (!id || id !== this.selectedId) return
    const entry = this.entries.get(id)
    if (!entry) return
    this.controls.enabled = false

    const offset = new THREE.Vector3()
    if (!entry.item.wallMounted) {
      const grab = this.surfaceTarget(e.clientX, e.clientY, entry.root)
      if (grab) offset.set(entry.root.position.x - grab.position[0], 0, entry.root.position.z - grab.position[2])
    }
    entry.root.userData.wall = entry.data.wall
    const riders = this.findRiders(entry).map(r => ({ entry: r, offset: r.root.position.clone().sub(entry.root.position) }))
    this.drag = { id, startX: e.clientX, startY: e.clientY, active: false, offset, riders }
    this.renderer.domElement.setPointerCapture(e.pointerId)
  }

  private handlePointerUp = (e: PointerEvent) => {
    if (this.drag) {
      const { id, active, riders } = this.drag
      this.drag = null
      this.controls.enabled = true
      if (this.renderer.domElement.hasPointerCapture(e.pointerId)) this.renderer.domElement.releasePointerCapture(e.pointerId)
      this.renderer.domElement.style.cursor = 'grab'
      if (active) this.commitDrag(id, riders.map(r => r.entry))
      return
    }
    // Ignore drags (orbiting or panning)
    if (Math.hypot(e.clientX - this.pointerDown.x, e.clientY - this.pointerDown.y) > 5) return
    if (!this.options.editable) {
      const guestId = this.pickGuest(e.clientX, e.clientY)
      if (guestId) {
        this.options.onGuestActivate?.(guestId)
        return
      }
    }
    const id = this.pickObject(e.clientX, e.clientY)
    if (this.options.editable) {
      this.select(id)
      this.options.onSelect?.(id)
    } else if (id) {
      this.options.onActivate?.(id, this.pickedProduct && this.products.has(this.pickedProduct) ? this.pickedProduct : undefined)
    }
  }

  private handlePointerMove = (e: PointerEvent) => {
    this.updateAttractor(e.clientX, e.clientY)
    if (this.options.editable) {
      if (this.drag) {
        if (!this.drag.active && Math.hypot(e.clientX - this.drag.startX, e.clientY - this.drag.startY) > 4) {
          this.drag.active = true
        }
        if (this.drag.active) {
          this.renderer.domElement.style.cursor = 'grabbing'
          this.moveDragged(e.clientX, e.clientY)
        }
        return
      }
      if (e.buttons) return
      // Pointer: click to select; grab: the selected object can be dragged
      const hovered = this.pickObject(e.clientX, e.clientY)
      this.renderer.domElement.style.cursor = !hovered ? '' : hovered === this.selectedId ? 'grab' : 'pointer'
      return
    }
    const id = this.pickObject(e.clientX, e.clientY)
    const data = id ? this.entries.get(id)?.data : undefined
    const product = this.pickedProduct && this.products.has(this.pickedProduct) ? this.pickedProduct : undefined
    const clickable = !!(product || data?.link?.url || data?.image || (data?.productId && this.products.has(data.productId)) || (data && (CATALOG_BY_TYPE[data.type]?.opensBlog || CATALOG_BY_TYPE[data.type]?.music || CATALOG_BY_TYPE[data.type]?.greets)))
    const rect = this.renderer.domElement.getBoundingClientRect()
    const guestId = clickable ? null : this.pickGuest(e.clientX, e.clientY)
    if (guestId !== this.hoveredGuest || guestId) {
      this.hoveredGuest = guestId
      this.options.onGuestHover?.(guestId, e.clientX - rect.left, e.clientY - rect.top)
    }
    this.renderer.domElement.style.cursor = clickable || guestId ? 'pointer' : 'grab'
    const nextId = clickable ? id : null
    if (nextId !== this.hoveredId || nextId) {
      this.hoveredId = nextId
      this.options.onHover?.(nextId, e.clientX - rect.left, e.clientY - rect.top, product)
    }
  }

  private handlePointerCancel = () => {
    this.cancelDrag()
  }

  private handlePointerLeave = () => {
    this.land?.setAttractor?.(null)
    if (this.hoveredGuest) {
      this.hoveredGuest = null
      this.options.onGuestHover?.(null, 0, 0)
    }
    if (this.hoveredId) {
      this.hoveredId = null
      this.options.onHover?.(null, 0, 0)
    }
  }

  // ---------- Render loop ----------

  private resize() {
    const { clientWidth, clientHeight } = this.container
    if (!clientWidth || !clientHeight) return
    this.renderer.setSize(clientWidth, clientHeight, false)
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.camera.aspect = clientWidth / clientHeight
    // Pull back on narrow screens so the whole room fits
    this.baseFov = clientWidth / clientHeight < 0.8 ? 46 : clientWidth / clientHeight < 1.3 ? 38 : 32
    this.camera.fov = this.baseFov
    this.camera.updateProjectionMatrix()
    this.markActive()
  }

  /**
   * Opening shot progress 0..1: the camera starts so far away that the land is
   * a speck, then flies in along the default view direction (swinging around a
   * little) until it reaches the widest zoom, where it stops.
   */
  private placeIntroCamera(progress: number) {
    const ease = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2
    // Interpolate distance in log space so the approach feels like a steady flight
    const distance = Math.exp(THREE.MathUtils.lerp(Math.log(INTRO_DISTANCE), Math.log(MAX_ZOOM_DISTANCE), ease))
    const azimuth = Math.PI / 4 + 0.5 * (1 - ease)
    const polar = 1.0 - 0.25 * (1 - ease)
    this.controls.target.set(0, 1, 0)
    this.camera.position.setFromSphericalCoords(distance, polar, azimuth).add(this.controls.target)
    this.camera.lookAt(this.controls.target)
  }

  /** The first land is on screen (the intro waits for it) */
  private landShown = false

  private updateIntro(now: number) {
    if (!this.intro) return
    // Wait on the distant view until the land is there to fly into
    if (!this.landShown) {
      this.placeIntroCamera(0)
      return
    }
    // Hold on the distant view for a moment so the land's models can load
    this.intro.start ??= now + INTRO_HOLD
    const progress = THREE.MathUtils.clamp((now - this.intro.start) / INTRO_DURATION, 0, 1)
    this.placeIntroCamera(progress)
    if (progress >= 1) {
      this.intro = null
      this.controls.maxDistance = MAX_ZOOM_DISTANCE
      this.controls.enabled = true
    }
  }

  /** Something changed: render at full frame rate for a moment */
  private markActive = () => {
    this.activeUntil = performance.now() + 1500
    this.touchedAt = performance.now()
  }

  /** Something casting a shadow appeared, moved or changed: redraw the shadows for a moment */
  private markShadows() {
    this.shadowsUntil = performance.now() + 1500
  }

  /**
   * The shadow map is a second drawing of everything that casts a shadow,
   * from the sun. The scenery stands still, so it's redrawn only while
   * something changes (objects loading, popping in, dragged; the room or
   * land rebuilt; the sun moving with the time of day), every frame on lands
   * whose shadows always move (traffic), a few times a second with guestbook
   * gifts bobbing, and once a second anyway, in case a change was missed.
   */
  private updateShadows(now: number) {
    if (this.options.capture || !this.renderer.shadowMap.enabled) return
    const sunMoved = this.shadowSun.distanceToSquared(this.sun.position) > 1e-4
    const changing = now < this.shadowsUntil || sunMoved || !!this.drag?.active || this.loadingMarkers.size > 0 || !!this.land?.movingShadows
    // Guests and moving items: shadows follow every third frame
    const bobbing = (this.guests.size > 0 || this.movingObjects > 0) && ++this.shadowFrames % 3 === 0
    if (!changing && !bobbing && now - this.shadowedAt < 1000) return
    this.sun.shadow.needsUpdate = true
    this.shadowedAt = now
    this.shadowSun.copy(this.sun.position)
  }

  /**
   * The everyday look, where it can run: WebGL (not WebGPU), not a preview or
   * the recorder (it has its own), at a high enough quality level; ?look=0
   * turns it off to compare
   */
  private loadLiveLook() {
    if (this.liveLookStarted || this.options.capture || this.options.preview || gpuKit() || this.quality > LIVE_LOOK_MAX_QUALITY) return
    if (new URLSearchParams(window.location.search).get('look') === '0') return
    this.liveLookStarted = true
    // After the room is on screen and its furniture has had a moment to
    // load: its shaders compile on the main thread, which would hold up both
    const idle = () => new Promise<void>(resolve => ('requestIdleCallback' in window ? requestIdleCallback(() => resolve(), { timeout: 3000 }) : setTimeout(resolve, 1500)))
    this.rendererReady
      .then(() => new Promise(resolve => setTimeout(resolve, 1200)))
      .then(idle)
      .then(() => (this.disposed ? Promise.reject(new Error('disposed')) : import('./liveLook')))
      .then(m => m.createLiveLook(this.renderer, this.scene, this.camera))
      .then((look) => {
        if (this.disposed) look.dispose()
        else {
          this.liveLook = look
          look.setDaylight(this.shownDaylight ?? 1)
          this.markActive()
        }
      })
      .catch(error => !this.disposed && console.warn('[room] live look unavailable', error))
  }

  private applyQuality() {
    const level = QUALITY_LEVELS[this.quality]!
    // A recording is always full resolution (1080x1920 from a 540x960 box)
    this.renderer.setPixelRatio(this.options.capture ? 2 : Math.min(window.devicePixelRatio, level.pixelRatio))
    this.renderer.shadowMap.enabled = level.shadows
    if (this.sun.shadow.mapSize.x !== level.shadowSize) {
      this.sun.shadow.mapSize.set(level.shadowSize, level.shadowSize)
      this.sun.shadow.map?.dispose()
      this.sun.shadow.map = null
    }
    this.markShadows()
    this.resize()
  }

  /**
   * Watch how long frames actually take compared to the target. If the device
   * keeps falling behind, step down resolution and shadow quality.
   */
  private trackPerformance(interval: number, target: number) {
    // Skip the first seconds: models and shaders loading cause hitches that aren't representative
    if (this.options.capture || this.options.preview || performance.now() - this.startedAt < 5000) return
    const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]!
    this.frameRatios.push(interval / target)
    if (this.frameRatios.length >= 120) {
      const slow = median(this.frameRatios) > 1.5
      this.frameRatios = []
      if (slow && this.quality < QUALITY_LEVELS.length - 1) {
        this.quality++
        this.activeRatios = []
        this.applyQuality()
        return
      }
    }
    // Back up a step when frames at the full 60 fps keep arriving on time (a
    // hitch, another tab busy, may have stepped it down), but never again to a
    // level that proved too slow twice
    if (target > 20) return
    this.activeRatios.push(interval / target)
    if (this.activeRatios.length < 240) return
    const fast = median(this.activeRatios) < 1.1
    this.activeRatios = []
    const better = this.quality - 1
    if (!fast || better < this.startQuality || this.qualityFailed.has(better)) return
    this.qualityFailed.add(better)
    this.quality = better
    this.frameRatios = []
    this.applyQuality()
  }

  private animate = (now: number = performance.now()) => {
    if (this.disposed) return
    this.frame = requestAnimationFrame(this.animate)
    // A recording draws its own frames
    if (!this.onScreen || this.options.capture || this.paused) return
    // 60 fps while interacting, 30 fps for ambient motion, 24 once nobody has
    // touched it for a while (grass and petals still move smoothly enough), 15
    // for previews
    const active = now < this.activeUntil || !!this.cameraGlide || !!this.drag?.active || !!this.intro || this.loadingMarkers.size > 0
    const fps = this.options.preview ? 15 : active ? 60 : now - this.touchedAt > 30000 ? 24 : 30
    this.statsCap = fps
    const target = 1000 / fps
    const interval = now - this.lastRender
    if (interval < target - 2) return
    if (this.lastRender && interval < 250) this.trackPerformance(interval, target)
    this.lastRender = now
    this.renderFrame(now)
  }

  private renderFrame(now: number) {
    if (!this.canRender) return
    // Anything added without going through compileOffscreen (guests, the
    // room's shell) is made light too, once a second (a quick no-op walk)
    if (lightMaterialsOn() && now - this.lightenedAt > 1000) {
      this.lightenedAt = now
      lighten(this.scene)
    }
    if (!this.firstFrameLogged) {
      perf('first frame')
      this.firstFrameLogged = true
      // (after this frame is on screen)
      requestAnimationFrame(() => this.options.onFirstFrame?.())
      console.info(`[room] first frame (${this.backend()}) at ${Math.round(performance.now())} ms`)
    }
    this.timer.update(now)
    const dt = Math.min(this.timer.getDelta(), 0.1)
    const time = this.timer.getElapsed()
    if (this.room) {
      this.applyDaylight(this.daylightOverride ?? getDaylight(this.room.environment))
    }
    this.stars.material.uniforms.time!.value = time
    flameTime.value = time
    this.land?.update(time, dt, this.shownDaylight ?? 1, this.lamps)
    const entry = this.selectedId ? this.entries.get(this.selectedId) : undefined
    if (entry) boundsOf(entry.root, this.selectionBox.box)
    if (this.cameraGlide) {
      this.controls.target.lerp(this.cameraGlide.target, 0.12)
      this.camera.position.lerp(this.cameraGlide.position, 0.12)
      if (this.controls.target.distanceTo(this.cameraGlide.target) < 0.01) this.cameraGlide = null
    }
    if (this.intro) this.updateIntro(now)
    else if (!this.touring) this.controls.update()
    this.updateObjectEffects(now, time)
    this.updateGuests(now, time)
    this.keepSkyAroundCamera()
    this.updateShadows(now)
    if (this.cinematic) this.cinematic.render(dt)
    else if (this.liveLook && this.quality <= LIVE_LOOK_MAX_QUALITY) this.liveLook.render(dt)
    else this.renderer.render(this.scene, this.camera)
    this.reportStats(now)
  }

  private reportStats(now: number) {
    if (!this.options.onStats) return
    this.statsFrames++
    if (!this.statsSince) this.statsSince = now
    if (now - this.statsSince < 1000) return
    const { render } = this.renderer.info
    this.options.onStats({
      fps: Math.round((this.statsFrames * 1000) / (now - this.statsSince)),
      cap: this.statsCap,
      drawCalls: render.calls,
      triangles: render.triangles,
      renderer: this.backend(),
    })
    this.statsFrames = 0
    this.statsSince = now
  }

  /**
   * The sky dome and stars travel with the camera like a skybox, and fog and
   * the far plane stretch when the camera is far out (the intro's start).
   */
  private keepSkyAroundCamera() {
    this.skyDome.mesh.position.copy(this.camera.position)
    this.stars.points.position.copy(this.camera.position)
    const extra = Math.max(0, this.camera.position.distanceTo(this.controls.target) - MAX_ZOOM_DISTANCE)
    const fog = this.scene.fog as THREE.Fog | null
    if (fog) {
      fog.near = 30 + extra
      fog.far = 90 + extra
    }
    const far = 200 + extra
    if (this.camera.far !== far) {
      this.camera.far = far
      this.camera.updateProjectionMatrix()
    }
  }

  private applyDaylight({ daylight: target, isDay, arc }: DaylightState) {
    this.shownDaylight = this.shownDaylight === null
      ? target
      : this.shownDaylight + (target - this.shownDaylight) * 0.06
    const d = this.shownDaylight
    // Sky: night -> dusk -> day
    const sky = this.land?.sky
    if (sky) {
      if (d < 0.5) this.skyColor.copy(sky.night).lerp(sky.dusk, d * 2)
      else this.skyColor.copy(sky.dusk).lerp(sky.day, (d - 0.5) * 2)
    }
    this.scene.background = this.skyColor
    this.skyDome.setColor(this.skyColor)
    if (!this.scene.fog) this.scene.fog = new THREE.Fog(this.skyColor, 30, 90)
    ;(this.scene.fog as THREE.Fog).color.copy(this.skyColor)

    // Sun or moon travels an arc behind the room, rising on the right
    const angle = Math.PI * (0.08 + 0.84 * arc)
    const arcPos = new THREE.Vector3(Math.cos(angle) * 22 - 14, Math.sin(angle) * 16 + 2, -Math.cos(angle) * 22 - 14)
    // The directional light comes in from the open side so the room is lit
    this.sun.position.set(Math.cos(angle) * 8 + 10, Math.max(Math.sin(angle) * 16, 3) + 5, 12)
    this.sun.color.copy(isDay ? SUN_COLOR : MOON_COLOR)

    const atmosphere = this.land?.atmosphere
    if (atmosphere) {
      // Physical sky: sun height follows daylight so dusk turns orange naturally
      const sunDir = this.sun.position.clone().normalize()
      const skyDir = new THREE.Vector3(sunDir.x, THREE.MathUtils.lerp(-0.15, sunDir.y, d), sunDir.z).normalize()
      {
        const u = this.envSky.material.uniforms
        u.turbidity!.value = atmosphere.turbidity
        u.rayleigh!.value = atmosphere.rayleigh
        u.mieCoefficient!.value = atmosphere.mie
        u.mieDirectionalG!.value = 0.8
        u.sunPosition!.value.copy(skyDir)
      }
      // Lambert materials (phones) take no image-based light: no sky
      // environment to render, its share goes to the hemisphere light below
      if (!lightMaterialsOn()) this.updateEnvironment(`${Math.round(skyDir.y * 40)}|${Math.round(skyDir.x * 8)}|${atmosphere.turbidity}`)
      // The physical sky is very bright (HDR), so its light is scaled down
      // A land's light scaling touches the daylight only, so nights stay as
      // bright on every land
      const light = this.land?.light
      // Night floors (moonlit, not black) easing to the day's level
      this.scene.environmentIntensity = THREE.MathUtils.lerp(0.18, 0.4 * (light?.sky ?? 1), d)
      // Image-based light does the fill; keep flat ambient low so colours stay rich
      this.hemi.intensity = THREE.MathUtils.lerp(0.24, 0.42 * (light?.sky ?? 1), d)
        // (the sky's light is the daylight's: a night sky lights next to nothing)
        + (lightMaterialsOn() ? this.scene.environmentIntensity * skyFill() * d : 0)
      this.ambient.intensity = 0.07 + 0.01 * d
      // Midday sun a little softer than physical: white walls kept their detail
      this.sun.intensity = isDay ? (0.6 + 2.7 * d) * (light?.sun ?? 1) : 0.55 * (1 - d) + 0.1
      this.sunDisc.visible = false
    } else {
      if (this.scene.environment) {
        this.scene.environment = null
        this.envKey = ''
      }
      this.hemi.intensity = 0.24 + 0.81 * d
      this.ambient.intensity = 0.1 + 0.16 * d
      this.sun.intensity = isDay ? 0.4 + 2.2 * d : 0.38 * (1 - d) + 0.08
      this.sunDisc.visible = isDay
    }
    this.hemi.color.copy(this.skyColor).lerp(new THREE.Color('#ffffff'), 0.5)
    this.renderer.toneMappingExposure = (atmosphere ? 0.75 + 0.1 * d : 1 + 0.1 * d) * (this.land?.light?.exposure ?? 1)
      // Phones' Lambert light came out a shade dim next to the desktop's look
      * (this.renderer.toneMapping === THREE.CustomToneMapping ? 1 + PHONE_LIFT * d : 1)
    this.liveLook?.setDaylight(d)
    this.moonDisc.visible = !isDay
    ;(isDay ? this.sunDisc : this.moonDisc).position.copy(arcPos)

    this.stars.material.uniforms.opacity!.value = this.land?.starsAlways ? 1 : Math.max(0, 1 - d * 1.6)

    // Lamps fade in as it gets dark
    const lamps = THREE.MathUtils.smoothstep(0.6 - d, 0, 0.45)
    this.lamps = lamps
    for (const entry of this.entries.values()) {
      if (entry.light && entry.item.light && entry.revealedAt !== null) {
        const flicker = entry.item.light.flicker ? flameFlicker(flameTime.value, entry.root.position.x * 7 + entry.root.position.z * 3) : 1
        entry.light.intensity = entry.item.light.intensity * lamps * (entry.data.scale || 1) * flicker
      }
      for (const m of entry.glowMaterials) {
        m.emissiveIntensity = (m.userData.baseGlow as number) + ((m.userData.nightGlow as number | undefined) ?? 2.4) * lamps
      }
      for (const m of entry.skyMaterials) {
        m.color.copy(this.skyColor)
        m.emissive.copy(this.skyColor)
        m.emissiveIntensity = 0.25 + 0.55 * d
      }
    }
  }

  /** Re-render the sky into the environment map when the sun has moved */
  private updateEnvironment(key: string) {
    if (key === this.envKey) return
    this.envKey = key
    if (gpuKit()) {
      // WebGPU: render into the same target every time. A new environment
      // texture makes every node material rebuild its pipeline, which froze
      // the page for seconds while day turned to night
      const pmrem = this.pmrem as unknown as { fromScene: (scene: THREE.Scene, sigma: number, near: number, far: number, options: { renderTarget?: THREE.WebGLRenderTarget }) => THREE.WebGLRenderTarget }
      this.envTarget = pmrem.fromScene(this.envScene, 0.04, 0.1, 100, { renderTarget: this.envTarget })
      if (this.scene.environment !== this.envTarget.texture) this.scene.environment = this.envTarget.texture
      return
    }
    const target = this.pmrem.fromScene(this.envScene, 0.04)
    this.envTarget?.dispose()
    this.envTarget = target
    this.scene.environment = target.texture
  }

  // ---------- Cleanup helpers ----------

  /**
   * Removes everything in a group and frees what only it used. Anything still
   * drawn elsewhere in the scene is kept: WebGL quietly re-uploads a freed
   * buffer, but WebGPU refuses to draw with it and drops the whole frame.
   * Sprites all share one built-in geometry, which is never freed.
   */
  private clearGroup(group: THREE.Object3D) {
    const geometries = new Set<THREE.BufferGeometry>()
    const materials = new Set<THREE.Material>()
    for (const child of [...group.children]) {
      child.traverse((obj) => {
        // Model geometry/materials are cached and shared between lands
        if (obj.userData.shared) return
        const mesh = obj as THREE.Mesh
        if (mesh.geometry && !(obj as THREE.Sprite).isSprite) geometries.add(mesh.geometry)
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined
        for (const m of Array.isArray(material) ? material : material ? [material] : []) materials.add(m)
      })
      group.remove(child)
    }
    if (!geometries.size && !materials.size) return
    // What the rest of the scene still draws with
    const inUse = new Set<object>()
    for (const root of [this.scene, this.envScene]) {
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (mesh.geometry) inUse.add(mesh.geometry)
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined
        for (const m of Array.isArray(material) ? material : material ? [material] : []) {
          inUse.add(m)
          const map = (m as THREE.MeshStandardMaterial).map
          if (map) inUse.add(map)
        }
      })
    }
    for (const geometry of geometries) if (!inUse.has(geometry)) geometry.dispose()
    for (const material of materials) if (!inUse.has(material)) this.disposeMaterial(material, inUse)
  }

  private disposeMaterial(material: THREE.Material, inUse?: Set<object>) {
    const map = (material as THREE.MeshStandardMaterial).map
    if (map && !inUse?.has(map)) map.dispose()
    material.dispose()
  }
}


/** Gradient sky dome: deeper blue overhead, light at the horizon, rich below it */
/** An object's world bounds, without its loose parts (steam, particles: userData.ignoreBounds) */
function boundsOf(root: THREE.Object3D, box: THREE.Box3) {
  box.makeEmpty()
  root.updateWorldMatrix(true, true)
  root.traverse((obj) => {
    for (let o: THREE.Object3D | null = obj; o && o !== root.parent; o = o.parent) if (o.userData.ignoreBounds) return
    if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) box.expandByObject(obj, false)
  })
  if (box.isEmpty()) box.setFromObject(root)
  return box
}

function createSkyDome() {
  const uniforms = {
    zenith: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    below: { value: new THREE.Color() },
  }
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 zenith;
      uniform vec3 horizon;
      uniform vec3 below;
      varying vec3 vDir;
      void main() {
        float y = vDir.y;
        vec3 color = y > 0.0
          ? mix(horizon, zenith, smoothstep(0.0, 0.55, y))
          : mix(horizon, below, smoothstep(0.0, 0.5, -y));
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), material)
  mesh.renderOrder = -1
  const white = new THREE.Color('#ffffff')
  // A night horizon glows deep blue, not grey: white haze mixed into a near
  // black sky turned the whole night background flat grey
  const nightHorizon = new THREE.Color('#1c2350')
  return {
    mesh,
    setColor(base: THREE.Color) {
      uniforms.zenith.value.copy(base).offsetHSL(0, 0.08, -0.14)
      const bright = THREE.MathUtils.smoothstep(base.r * 0.2126 + base.g * 0.7152 + base.b * 0.0722, 0.01, 0.2)
      uniforms.horizon.value.copy(base).lerp(white, 0.35 * bright).lerp(nightHorizon, 0.55 * (1 - bright))
      uniforms.below.value.copy(base).offsetHSL(0, 0.12, -0.04)
    },
  }
}
