import {
  AnimationMixer,
  Box3,
  BufferAttribute,
  Group,
  LoadingManager,
  Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Texture,
  Vector3,
} from 'three'
import type { BufferGeometry, Object3D } from 'three'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { patiently } from '../data/patience'
import type { ModelEntry } from '../data/types'
import { createClouds, crownOf } from './clouds'
import { isMesh, sceneSize } from './figure'
import type { Figure } from './figure'
import { addHologram, hologramUniforms } from './hologram'
import type { Quality, Subject } from './types'

/** Three quarters view: how the subject stands when its file faces the camera */
export const POSE = 0.35
/** From here on, the numbers of PokeAPI are of forms */
const LAST_SPECIES = 10_000
const isPainted = ({ model }: Pick<Subject, 'model'>) =>
  model?.url.startsWith('/models/painted/') === true
const PAINT = 0.8

export interface ModelLoader {
  load(subject: Subject, entry: ModelEntry): Promise<Figure>
  dispose(): void
}

export function createModelLoader(quality: Quality = 'high'): ModelLoader {
  const draco = new DRACOLoader().setDecoderPath('/draco/')
  return {
    async load(subject, entry) {
      // Its own manager: stopping one must not stop the others, and without stopping it the next
      // try would join the request that is stuck
      const manager = new LoadingManager()
      const loader = new GLTFLoader(manager).setDRACOLoader(draco)
      const file = await patiently(
        (alive) => loader.loadAsync(versioned(entry), alive),
        () => manager.abort(),
      )
      const body = file.scene
      const mixer = new AnimationMixer(body)
      const clip = file.animations.find((a) => a.name === entry.clip)
      if (clip) {
        mixer.clipAction(clip).play()
        // The box is measured in the pose it will have, not in the T pose of the file
        mixer.update(Math.min(0.4, clip.duration / 2))
      }

      const hologram = hologramUniforms()
      const materials = convertMaterials(body, subject, hologram)
      body.updateMatrixWorld(true)
      const box = new Box3().setFromObject(body, true)
      if (box.isEmpty()) throw new Error(`${entry.url} has nothing to show`)
      const size = box.getSize(new Vector3())
      const middle = box.getCenter(new Vector3())
      const wide = Math.max(size.x, size.z)
      const longest = sceneSize(subject.height, wide, size.y, subject.giant)
      const scale = longest / Math.max(wide, size.y)
      body.position.sub(new Vector3(middle.x, box.min.y, middle.z))
      const scaled = new Group()
      scaled.scale.setScalar(scale)
      scaled.add(body)
      const root = new Group()
      root.add(scaled)
      const crown = subject.giant ? crownOf(pointsOf(root, body)) : undefined
      const clouds = crown && createClouds(quality, crown)
      if (clouds) root.add(clouds.mesh)
      return {
        root,
        height: size.y * scale,
        wide: wide * scale,
        x: size.x * scale,
        z: size.z * scale,
        turn: POSE + (entry.turn ?? 0),
        hologram,
        materials,
        mixer: clip && mixer,
        clouds,
        crown,
      }
    },
    dispose() {
      draco.dispose()
    },
  }
}

/**
 * Our own copies keep their address when they are corrected, and browsers keep them for weeks: the
 * size makes a corrected one a different file. Those of the CDN are pinned to a commit.
 */
const versioned = ({ url, bytes }: ModelEntry) =>
  url.startsWith('/') && bytes ? `${url}?v=${bytes}` : url

/** Places of its vertices in the scene, in its pose. Some are enough to know its shape. */
export function pointsOf(root: Object3D, body: Object3D, some = 3000): number[] {
  root.updateMatrixWorld(true)
  const points: number[] = []
  const at = new Vector3()
  body.traverse((o) => {
    if (!isMesh(o)) return
    const { count } = o.geometry.attributes.position
    const step = Math.max(1, Math.floor(count / some))
    for (let i = 0; i < count; i += step) {
      points.push(...o.getVertexPosition(i, at).applyMatrix4(o.matrixWorld).toArray())
    }
  })
  return points
}

/** Every material becomes a standard one, so that all the subjects take the light of their world */
function convertMaterials(
  body: Group,
  subject: Subject,
  hologram: Figure['hologram'],
): MeshStandardMaterial[] {
  const done = new Map<Material, MeshStandardMaterial>()
  const grey = new Map<Material, boolean>()
  body.traverse((o) => {
    if (!isMesh(o)) return
    for (const m of [o.material].flat()) grey.set(m, isGrey(mapOf(m)))
  })
  // A model that is grey all over is just grey, such as Magnemite
  const colourful = [...grey].some(([m, is]) => !is && mapOf(m) !== null)

  const convert = (source: Material): MeshStandardMaterial => {
    const known = done.get(source)
    if (known) return known
    const m = source instanceof MeshStandardMaterial ? source : standard(source)
    m.roughness = Math.max(m.roughness, 0.55)
    m.metalness = Math.min(m.metalness, 0.2)
    m.flatShading = false
    m.userData.transparent = m.transparent
    // Painted with the white of the pictures, which no light of a world leaves with its folds
    if (isPainted(subject)) m.color.multiplyScalar(PAINT)
    const fire = colourful && grey.get(source) === true && isFireMask(source.name, subject)
    addHologram(m, hologram, fire ? 'fire' : 'plain')
    done.set(source, m)
    if (m !== source) source.dispose()
    return m
  }
  body.traverse((o) => {
    if (!isMesh(o)) return
    o.castShadow = o.receiveShadow = true
    // The bounds of a skinned mesh are those of its T pose
    o.frustumCulled = false
    if (!o.geometry.hasAttribute('normal')) smoothNormals(o.geometry)
    o.material = Array.isArray(o.material) ? o.material.map(convert) : convert(o.material)
  })
  return [...done.values()]
}

const mapOf = (m: Material): Texture | null =>
  'map' in m && m.map instanceof Texture ? m.map : null

/** Unlit files, mostly. Everything that gives them colour or shape has to survive. */
function standard(source: Material): MeshStandardMaterial {
  const m = new MeshStandardMaterial({
    name: source.name,
    side: source.side,
    alphaTest: source.alphaTest,
    transparent: source.transparent,
    opacity: source.opacity,
    depthWrite: source.depthWrite,
    vertexColors: source.vertexColors,
  })
  if (source instanceof MeshBasicMaterial) {
    m.color.copy(source.color)
    m.map = source.map
    m.alphaMap = source.alphaMap
    m.aoMap = source.aoMap
  }
  return m
}

/**
 * The flames of the games have no colour in their texture: it holds a black and white mask that a
 * special shader coloured and moved. The files only kept the mask (FireCoreA, FireStenA and many
 * unnamed ones), so any viewer shows grey flames. Grey eyes, glass and bodies are left alone.
 *
 * Only in the species: their files were looked at one by one with this rule. The forms were made
 * grey or coloured on purpose, and what we have painted never lost its colours.
 */
export function isFireMask(
  name: string,
  subject: Pick<Subject, 'id' | 'types' | 'model'>,
): boolean {
  const { id, types } = subject
  if (id > LAST_SPECIES || isPainted(subject)) return false
  if (/eye|iris|glass|shade|body|mouth/i.test(name)) return false
  return /fire|flame/i.test(name) || types.includes('fire')
}

/** True when a texture has no colour at all, only black, white and greys */
function isGrey(map: Texture | null): boolean {
  if (map === null) return false
  const side = 48
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return false
  context.drawImage(map.image as CanvasImageSource, 0, 0, side, side)
  const { data } = context.getImageData(0, 0, side, side)
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
    if (Math.max(r, g, b) - Math.min(r, g, b) > 8) return false
  }
  return true
}

/** Like computeVertexNormals, without a visible line where the texture is cut */
function smoothNormals(geometry: BufferGeometry): void {
  const at = geometry.attributes.position
  const index = geometry.index
  const corners = index ? index.count : at.count
  const sums = new Map<string, Vector3>()
  const keys: string[] = []
  for (let i = 0; i < at.count; i++) {
    const key = [at.getX(i), at.getY(i), at.getZ(i)].map((n) => n.toFixed(5)).join()
    keys.push(key)
    if (!sums.has(key)) sums.set(key, new Vector3())
  }
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
  for (let i = 0; i + 2 < corners; i += 3) {
    const face = [i, i + 1, i + 2].map((n) => (index ? index.getX(n) : n))
    a.fromBufferAttribute(at, face[0])
    b.fromBufferAttribute(at, face[1]).sub(a)
    c.fromBufferAttribute(at, face[2]).sub(a)
    b.cross(c)
    for (const n of face) sums.get(keys[n])?.add(b)
  }
  const normals = new Float32Array(at.count * 3)
  keys.forEach((key, i) =>
    sums
      .get(key)
      ?.clone()
      .normalize()
      .toArray(normals, i * 3),
  )
  geometry.setAttribute('normal', new BufferAttribute(normals, 3))
}
