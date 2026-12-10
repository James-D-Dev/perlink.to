import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { dracoLoader } from './draco'
import { createRoomRenderer, loadGpuKit } from './gpu'

// The owner's own .glb models (server/api/upload/room-model), shown on a
// pedestal in the room. They come from anywhere (Blender, ZBrush, a scan), so
// each one is fitted to the pedestal by its bounding box, stripped of the
// lights and cameras it may carry, and, on phones too weak to draw it, swapped
// for the picture the editor took of it when it was uploaded.

let loader: GLTFLoader | null = null
function gltfLoader() {
  if (!loader) loader = new GLTFLoader().setDRACOLoader(dracoLoader()).setMeshoptDecoder(MeshoptDecoder)
  return loader
}

/** Lights and cameras inside a model would light (and cost) the whole room */
function clean(scene: THREE.Object3D) {
  const drop: THREE.Object3D[] = []
  scene.traverse((obj) => {
    if ((obj as THREE.Light).isLight || (obj as THREE.Camera).isCamera) drop.push(obj)
  })
  for (const obj of drop) obj.removeFromParent()
  return scene
}

export async function loadRoomModel(url: string): Promise<THREE.Object3D> {
  const gltf = await gltfLoader().loadAsync(url)
  return clean(gltf.scene)
}

export async function parseRoomModel(bytes: ArrayBuffer): Promise<THREE.Object3D> {
  const gltf = await gltfLoader().parseAsync(bytes, '')
  return clean(gltf.scene)
}

/**
 * Scale the model so its largest side is `size` (metres), centre it over the
 * origin and stand it on y = 0. Models come in any unit: a sculpt in
 * centimetres is a hundred times too big, a scan in millimetres a thousand.
 */
export function fitModel(model: THREE.Object3D, size: number) {
  const box = new THREE.Box3().setFromObject(model)
  if (box.isEmpty()) return new THREE.Vector3()
  const dims = box.getSize(new THREE.Vector3())
  const scale = size / Math.max(dims.x, dims.y, dims.z, 1e-6)
  const center = box.getCenter(new THREE.Vector3())
  model.scale.multiplyScalar(scale)
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale)
  return dims.multiplyScalar(scale)
}

export function countTriangles(model: THREE.Object3D) {
  let n = 0
  model.traverse((obj) => {
    const geometry = (obj as THREE.Mesh).isMesh ? (obj as THREE.Mesh).geometry : null
    if (!geometry) return
    n += (geometry.index ? geometry.index.count : geometry.attributes.position?.count ?? 0) / 3
  })
  return Math.round(n)
}

export function disposeModel(model: THREE.Object3D) {
  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.geometry?.dispose()
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      for (const value of Object.values(material)) if ((value as THREE.Texture)?.isTexture) (value as THREE.Texture).dispose()
      material.dispose()
    }
  })
}

const THUMB_SIZE = 256

/**
 * Read a picked .glb in the browser before it's uploaded: it must load (a
 * file three.js can't read would only fail later, in the room), and its
 * picture is drawn for weak phones, from a 3/4 view on a clear background.
 */
export async function inspectModelFile(file: File): Promise<{ thumb: Blob | null; triangles: number }> {
  const model = await parseRoomModel(await file.arrayBuffer())
  const triangles = countTriangles(model)
  if (!triangles) {
    disposeModel(model)
    throw new Error('empty')
  }
  let thumb: Blob | null = null
  try {
    await loadGpuKit()
    const created = createRoomRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    const renderer = created.renderer
    try {
      await created.ready
      renderer.setPixelRatio(1)
      renderer.setSize(THUMB_SIZE, THUMB_SIZE, false)
      renderer.setClearColor(0x000000, 0)
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.outputColorSpace = THREE.SRGBColorSpace
      const scene = new THREE.Scene()
      scene.add(new THREE.HemisphereLight('#ffffff', '#b8a99a', 1.6))
      const key = new THREE.DirectionalLight('#ffffff', 2.2)
      key.position.set(3, 5, 4)
      scene.add(key)
      fitModel(model, 1)
      scene.add(model)
      const box = new THREE.Box3().setFromObject(model)
      const center = box.getCenter(new THREE.Vector3())
      const radius = box.getBoundingSphere(new THREE.Sphere()).radius || 1
      const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100)
      const distance = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.02
      camera.position.copy(center).addScaledVector(new THREE.Vector3(0.6, 0.35, 1).normalize(), distance)
      camera.lookAt(center)
      renderer.render(scene, camera)
      thumb = await new Promise<Blob | null>(resolve => renderer.domElement.toBlob(resolve, 'image/webp', 0.88))
      // Safari draws WebP as PNG; the server takes either
    } finally {
      renderer.dispose()
      renderer.forceContextLoss()
    }
  } catch (error) {
    console.warn('[room] model picture failed', error)
  }
  disposeModel(model)
  return { thumb, triangles }
}
