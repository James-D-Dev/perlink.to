import * as THREE from 'three'
import { animate, group, mat, mesh, sphere } from './modelKit'
import { avatarLook, type RoomAvatar } from '~/types/room'

// The page owner's character (P7): a small chibi of the owner standing,
// strolling or sitting in the room. Built from primitives like the rest of
// the catalog (about 30 small meshes, no files to load), with a look picked
// from a built-in set: hair style and colour, skin, shirt (the object's
// colour), an accessory. Visitors tap it and it waves (the room shows its
// greeting, RoomViewer); in a room video it waves now and then.
//
// The model's userData, read by the room (RoomScene):
// - greet(): wave once
// - head: the head, for the greeting bubble's place on screen
// - editing (set by the editor): stays on its spot instead of strolling
// - showOff (set by a recording scene): waves every few seconds

/** Seat height of the room's chair: a sitting character's hips rest there */
export const AVATAR_SEAT_HEIGHT = 0.47
/** How long a wave lasts, in seconds */
const WAVE = 2.4
/** Strolling: how far it goes either side of its spot, in meters */
const STROLL = 0.45

const HIP = 0.34
const HEAD_R = 0.24
const PANTS = '#3d4a6b'
const SHOES = '#3b2f2f'
const DARK = '#2a2230'

export function buildAvatar(shirtColor: string, look?: Partial<RoomAvatar>) {
  const a = avatarLook(look)
  const skin = mat(a.skin, { roughness: 0.65 })
  const shirt = mat(shirtColor, { roughness: 0.8 })
  const pants = mat(PANTS, { roughness: 0.85 })
  const hair = mat(a.hairColor, { roughness: 0.55 })
  const dark = mat(DARK, { roughness: 0.4 })
  const shoes = mat(SHOES, { roughness: 0.7 })

  const root = new THREE.Group()
  /** Everything that moves together: strolls, turns, hops */
  const body = new THREE.Group()
  root.add(body)
  const hips = new THREE.Group()
  body.add(hips)

  // Legs: a thigh from the hip, a shin from the knee (so it can sit)
  const leg = (side: number) => {
    const thigh = new THREE.Group()
    thigh.position.set(side * 0.075, 0, 0)
    thigh.add(mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.18, 10), pants, 0, -0.09, 0))
    const knee = new THREE.Group()
    knee.position.y = -0.17
    knee.add(mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.13, 10), pants, 0, -0.065, 0))
    const shoe = mesh(new THREE.SphereGeometry(0.07, 12, 8), shoes, 0, -0.135, 0.025)
    shoe.scale.set(0.95, 0.6, 1.35)
    knee.add(shoe)
    thigh.add(knee)
    hips.add(thigh)
    return { thigh, knee }
  }
  const legL = leg(1)
  const legR = leg(-1)

  // Shorts over the top of the legs, then the shirt
  hips.add(mesh(new THREE.CylinderGeometry(0.15, 0.155, 0.12, 16), pants, 0, -0.02, 0))
  const torso = mesh(new THREE.CapsuleGeometry(0.155, 0.13, 6, 16), shirt, 0, 0.2, 0)
  torso.scale.set(1, 1, 0.82)
  hips.add(torso)

  // Arms hang from the shoulders; a sleeve and a hand
  const arm = (side: number) => {
    const shoulder = new THREE.Group()
    shoulder.position.set(side * 0.18, 0.35, 0)
    shoulder.add(mesh(new THREE.CapsuleGeometry(0.05, 0.13, 4, 10), shirt, 0, -0.1, 0))
    shoulder.add(sphere(0.055, skin, 0, -0.22, 0, 12))
    hips.add(shoulder)
    return shoulder
  }
  const armL = arm(1)
  const armR = arm(-1)

  // The big chibi head
  const head = new THREE.Group()
  head.position.y = 0.66
  hips.add(head)
  head.add(sphere(HEAD_R, skin, 0, 0, 0, 24))
  const eyes: THREE.Mesh[] = []
  for (const side of [1, -1]) {
    const eye = sphere(0.032, dark, side * 0.085, -0.02, HEAD_R - 0.025, 12)
    eye.scale.set(1, 1.3, 0.55)
    eye.add(sphere(0.011, mat('#ffffff', { roughness: 0.3 }), 0.01, 0.014, 0.028, 8))
    eyes.push(eye)
    head.add(eye)
    const cheek = sphere(0.036, mat('#ff9aa2', { roughness: 0.9 }), side * 0.14, -0.075, HEAD_R - 0.06, 10)
    cheek.scale.set(1, 0.55, 0.35)
    head.add(cheek)
  }
  const mouth = mesh(new THREE.TorusGeometry(0.028, 0.007, 6, 12, Math.PI), dark, 0, -0.08, HEAD_R - 0.012)
  mouth.rotation.z = Math.PI
  head.add(mouth)
  addHair(head, a.hair, hair)
  addAccessory(head, a.accessory)

  // ---------- Moving ----------
  let pendingGreet = false
  let waveStart: number | null = null
  let last: number | null = null
  /** The stroll's own clock: it stands still while waving */
  let strollTime = 0
  let facing = 0
  const greet = () => {
    pendingGreet = true
  }

  animate(root, (time) => {
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, time - last))
    last = time
    if (pendingGreet) {
      waveStart = time
      pendingGreet = false
    }
    // A recording: a wave every six seconds, the first one a second in
    const showOff = !!root.userData.showOff
    const sinceWave = showOff ? ((time - 1) % 6 + 6) % 6 : waveStart === null ? Infinity : time - waveStart
    const waving = sinceWave < WAVE
    const sitting = a.pose === 'sit'
    const strolling = a.pose === 'walk' && !root.userData.editing

    // Stroll: out to one side, a pause facing the room, back past the spot to
    // the other side, a pause (11 s)
    let x = 0
    let stride = 0
    let towards = 0
    if (strolling) {
      if (!waving) strollTime += dt
      const t = strollTime % 11
      const walk = (from: number, to: number, p: number) => {
        x = from + (to - from) * (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2)
        stride = Math.sin(p * Math.PI) > 0.08 ? 1 : 0
        towards = to > from ? Math.PI / 2 : -Math.PI / 2
      }
      if (t < 1) x = 0
      else if (t < 3) walk(0, STROLL, (t - 1) / 2)
      else if (t < 4.5) x = STROLL
      else if (t < 8.5) walk(STROLL, -STROLL, (t - 4.5) / 4)
      else if (t < 9.5) x = -STROLL
      else walk(-STROLL, 0, (t - 9.5) / 1.5)
      if (waving) stride = 0
    }
    body.position.x = x
    // Turns to walk, and back to the room to rest or wave
    const target = stride ? towards : 0
    facing += (target - facing) * Math.min(1, dt * 7)
    if (!dt) facing = target
    body.rotation.y = facing

    // Breathing, a small hop when the wave starts
    const hop = waving && sinceWave < 0.45 ? Math.sin((sinceWave / 0.45) * Math.PI) * 0.05 : 0
    hips.position.y = (sitting ? AVATAR_SEAT_HEIGHT : HIP) + Math.sin(time * 2.2) * 0.005 + hop
    head.rotation.set(0, Math.sin(time * 0.45) * 0.18, Math.sin(time * 0.7) * 0.05 + (waving ? 0.12 : 0))
    // Blinks every few seconds
    const blink = time % 3.7 < 0.12 ? 0.15 : 1
    for (const eye of eyes) eye.scale.y = 1.3 * blink

    // Legs: walking swings them, sitting bends them over the seat's edge
    const step = Math.sin(time * 9) * 0.55 * stride
    if (sitting) {
      legL.thigh.rotation.x = -Math.PI / 2
      legR.thigh.rotation.x = -Math.PI / 2
      legL.knee.rotation.x = Math.PI / 2 + Math.sin(time * 2) * 0.15
      legR.knee.rotation.x = Math.PI / 2 - Math.sin(time * 2) * 0.15
    } else {
      legL.thigh.rotation.x = step
      legR.thigh.rotation.x = -step
      legL.knee.rotation.x = Math.max(0, -step) * 0.6
      legR.knee.rotation.x = Math.max(0, step) * 0.6
    }

    // Arms: resting on the lap when sitting, swinging when walking
    const rest = sitting ? -0.7 : Math.sin(time * 2.2) * 0.04
    armL.rotation.set(rest - step * 0.8, 0, 0.1)
    armR.rotation.set(rest + step * 0.8, 0, -0.1)
    if (waving) {
      // Up beside the head, waving side to side, easing in and out
      const lift = Math.min(1, sinceWave / 0.3, (WAVE - sinceWave) / 0.3)
      const ease = lift * lift * (3 - 2 * lift)
      armL.rotation.set(0, 0, 0.1 + ease * (2.45 + Math.sin(sinceWave * 11) * 0.32))
    }
  })

  root.userData.greet = greet
  root.userData.head = head
  return root
}

/** A dome over the top of the head, tilted back so the forehead shows */
function cap(r: number, material: THREE.Material, down = 0.55, tilt = -0.28) {
  const m = mesh(new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI * down), material)
  m.rotation.x = tilt
  return m
}

/** Hair round the back and sides, open at the face */
function curtain(material: THREE.Material, top: number, length: number, open = 0.62) {
  const geometry = new THREE.CylinderGeometry(HEAD_R * 1.07, HEAD_R * 1.15, length, 20, 1, true, Math.PI * (open / 2), Math.PI * (2 - open))
  const m = mesh(geometry, material, 0, top - length / 2, -0.01)
  ;(material as THREE.MeshStandardMaterial).side = THREE.DoubleSide
  return m
}

function addHair(head: THREE.Group, style: RoomAvatar['hair'], material: THREE.Material) {
  if (style === 'bald') return
  head.add(cap(HEAD_R * 1.07, material))
  // A fringe over the forehead
  const fringe = sphere(0.15, material, 0.02, 0.13, 0.13, 14)
  fringe.scale.set(1.35, 0.5, 0.75)
  fringe.rotation.z = -0.15
  head.add(fringe)
  if (style === 'bob') head.add(curtain(material, 0.05, 0.22))
  if (style === 'long') head.add(curtain(material, 0.05, 0.46, 0.7))
  if (style === 'bun') head.add(sphere(0.1, material, 0, 0.2, -0.14, 14))
  if (style === 'spiky') {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2
      const tip = mesh(new THREE.ConeGeometry(0.06, 0.16, 6), material)
      const dir = new THREE.Vector3(Math.sin(angle) * 0.75, 0.8, Math.cos(angle) * 0.6 - 0.25).normalize()
      tip.position.copy(dir).multiplyScalar(HEAD_R * 1.02)
      tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
      head.add(tip)
    }
  }
  if (style === 'curly') {
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 * 2.3
      const up = 0.25 + (i % 3) * 0.25
      const dir = new THREE.Vector3(Math.sin(angle) * Math.cos(up), Math.sin(up) + 0.15, Math.cos(angle) * Math.cos(up) - 0.3).normalize()
      head.add(sphere(0.075, material, dir.x * HEAD_R * 1.05, dir.y * HEAD_R * 1.05, dir.z * HEAD_R * 1.05, 10))
    }
  }
}

function addAccessory(head: THREE.Group, accessory: RoomAvatar['accessory']) {
  const R = HEAD_R
  if (accessory === 'glasses') {
    const frame = mat('#1f1b24', { roughness: 0.3, metalness: 0.4 })
    for (const side of [1, -1]) head.add(mesh(new THREE.TorusGeometry(0.052, 0.009, 6, 18), frame, side * 0.085, -0.02, R + 0.005))
    head.add(mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012), frame, 0, -0.01, R + 0.008))
  } else if (accessory === 'headphones') {
    const band = mat('#2f2f36', { roughness: 0.4 })
    const cups = mat('#ff6b6b', { roughness: 0.45 })
    head.add(mesh(new THREE.TorusGeometry(R * 1.13, 0.022, 8, 24, Math.PI), band, 0, 0.02, 0))
    for (const side of [1, -1]) {
      const cup = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16), cups, side * R * 1.08, 0.0, 0)
      cup.rotation.z = Math.PI / 2
      head.add(cup)
    }
  } else if (accessory === 'cap') {
    const red = mat('#e63946', { roughness: 0.7 })
    head.add(cap(R * 1.1, red, 0.5, -0.12))
    const brim = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.018, 18), red, 0, 0.07, R * 0.95)
    brim.scale.z = 0.9
    head.add(brim)
  } else if (accessory === 'beanie') {
    const knit = mat('#f4a261', { roughness: 0.95 })
    head.add(cap(R * 1.12, knit, 0.48, -0.15))
    const rim = mesh(new THREE.TorusGeometry(R * 1.08, 0.035, 8, 24), knit, 0, 0.03, -0.01)
    rim.rotation.x = Math.PI / 2 - 0.15
    head.add(rim)
    head.add(sphere(0.06, mat('#fff4e6', { roughness: 1 }), 0, R * 1.12 + 0.03, -0.04, 12))
  } else if (accessory === 'bow') {
    const pink = mat('#ff6fa5', { roughness: 0.5 })
    const bow = group()
    for (const side of [1, -1]) {
      const wing = mesh(new THREE.ConeGeometry(0.06, 0.11, 8), pink, side * 0.055, 0, 0)
      wing.rotation.z = side * Math.PI / 2
      bow.add(wing)
    }
    bow.add(sphere(0.03, pink, 0, 0, 0, 10))
    bow.position.set(0.12, 0.19, 0.06)
    bow.rotation.z = -0.4
    head.add(bow)
  } else if (accessory === 'flower') {
    const flower = group()
    const petal = mat('#ffffff', { roughness: 0.6 })
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2
      flower.add(sphere(0.035, petal, Math.cos(angle) * 0.04, Math.sin(angle) * 0.04, 0, 10))
    }
    flower.add(sphere(0.028, mat('#ffcc33', { roughness: 0.6 }), 0, 0, 0.012, 10))
    flower.position.set(-0.16, 0.14, 0.12)
    flower.rotation.y = -0.6
    head.add(flower)
  } else if (accessory === 'crown') {
    const gold = mat('#f2c94c', { roughness: 0.25, metalness: 0.8 })
    const crown = group(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 16, 1, true), gold))
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2
      crown.add(mesh(new THREE.ConeGeometry(0.025, 0.06, 6), gold, Math.sin(angle) * 0.1, 0.06, Math.cos(angle) * 0.1))
    }
    ;(gold as THREE.MeshStandardMaterial).side = THREE.DoubleSide
    crown.position.set(0, R + 0.02, -0.02)
    crown.rotation.x = -0.12
    head.add(crown)
  }
}
