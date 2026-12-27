// The file that the viewer of an iPhone opens. It knows nothing of our shaders, our bones nor our
// compressed models, so what goes in it is a plain copy: vertices where they are seen, in metres,
// with standard materials and pictures that anybody can read. A hologram, clouds and movement stay.
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from 'three'
import type { Matrix3, Texture } from 'three'
import { USDZExporter } from 'three/addons/exporters/USDZExporter.js'
import { disposeFigure, isMesh } from '../figure'
import type { Figure } from '../figure'
import { createModelLoader, POSE } from '../models'
import type { Subject } from '../types'
import type { Proportions } from './arSize'

/** Longest side of a picture, in pixels: iPhones refuse files that need too much memory */
const TOP_PICTURE = 1024
/** How far inside goes the back of what is seen from both sides, by the size of the body */
const INSIDE = 0.0008
export const USDZ = 'model/vnd.usdz+zip'

export interface ArFile {
  body: Proportions
  /** The file with its body `scale` times as big as its figure, which makes it real metres */
  make(scale: number): Promise<Blob>
  dispose(): void
}

export async function prepareFile(subject: Subject): Promise<ArFile> {
  if (!subject.model) throw new Error(`${subject.id} has no model`)
  const loader = createModelLoader('low')
  try {
    const figure = await loader.load(subject, subject.model)
    const { height, wide } = figure
    return {
      body: { metres: subject.height, long: subject.long === true, height, wide },
      make: (scale) => exportFigure(figure, scale),
      dispose: () => disposeFigure(figure),
    }
  } finally {
    loader.dispose()
  }
}

async function exportFigure(figure: Figure, scale: number): Promise<Blob> {
  const { root, turn } = figure
  root.position.set(0, 0, 0)
  // Its face towards whoever opens it
  root.rotation.y = (turn ?? POSE) - POSE
  root.scale.setScalar(scale)
  root.updateMatrixWorld(true)
  const reader = createReader()
  const copy = new Group()
  try {
    copy.add(...plainCopy(figure, reader))
    const file = await new USDZExporter().parseAsync(copy, {
      maxTextureSize: TOP_PICTURE,
      quickLookCompatible: true,
    })
    return new Blob([file as unknown as BlobPart], { type: USDZ })
  } finally {
    reader.dispose()
    copy.traverse((o) => {
      if (!isMesh(o)) return
      o.geometry.dispose()
      const { map, emissiveMap, normalMap } = o.material as MeshStandardMaterial
      for (const texture of [map, emissiveMap, normalMap]) texture?.dispose()
    })
  }
}

function plainCopy({ root }: Figure, reader: Reader): Mesh[] {
  const materials = new Map<MeshStandardMaterial, MeshStandardMaterial>()
  const plain = (source: MeshStandardMaterial) => {
    const known = materials.get(source)
    if (known) return known
    const made = plainMaterial(source, reader)
    materials.set(source, made)
    return made
  }
  const meshes: Mesh[] = []
  // Its body is the first child: the clouds of a giant are a shader
  root.children[0].traverse((o) => {
    if (!isMesh(o) || !o.visible) return
    const source = [o.material].flat()[0] as MeshStandardMaterial
    const geometry = bake(o)
    const material = plain(source)
    if (!source.map && source.vertexColors && geometry.hasAttribute('color')) {
      const painted = paletteOf(geometry)
      if (painted) {
        material.map = painted
        material.color.set(1, 1, 1)
      }
    }
    geometry.deleteAttribute('color')
    if (geometry.hasAttribute('uv') || !material.map) meshes.push(new Mesh(geometry, material))
    else meshes.push(new Mesh(geometry, new MeshStandardMaterial({ color: material.color })))
  })
  return meshes
}

/** The mesh as it is seen right now, in the metres of the world, without bones nor shapes */
export function bake(mesh: Mesh): BufferGeometry {
  const { geometry, matrixWorld } = mesh
  const source = [mesh.material].flat()[0] as MeshStandardMaterial
  const both = source.side === DoubleSide
  const { count } = geometry.attributes.position
  const total = both ? count * 2 : count
  const places = new Float32Array(total * 3)
  const normals = new Float32Array(total * 3)
  const at = new Vector3()
  const out = new Vector3()
  const size = new Vector3()
  for (let i = 0; i < count; i++) {
    mesh
      .getVertexPosition(i, at)
      .applyMatrix4(matrixWorld)
      .toArray(places, i * 3)
    size.max(out.set(Math.abs(at.x), Math.abs(at.y), Math.abs(at.z)))
    mesh.getVertexAttribute('normal', i, out)
    out.transformDirection(matrixWorld).toArray(normals, i * 3)
  }
  const { index } = geometry
  const corners = index ? index.count : count
  const faces = new Uint32Array(both ? corners * 2 : corners)
  // A mirror turns every face around
  const mirrored = matrixWorld.determinant() < 0
  for (let i = 0; i + 2 < corners; i += 3) {
    const [a, b, c] = [i, i + 1, i + 2].map((n) => (index ? index.getX(n) : n))
    faces.set(mirrored ? [a, c, b] : [a, b, c], i)
    if (!both) continue
    const back = mirrored ? [a, b, c] : [a, c, b]
    faces.set(
      back.map((n) => n + count),
      corners + i,
    )
  }
  if (both) {
    // Viewers draw one side of each face. The other one is a copy that looks back, a little inside,
    // so that neither covers the other in those that draw both.
    const inside = Math.max(size.x, size.y, size.z) * INSIDE
    for (let i = 0; i < count * 3; i++) {
      places[count * 3 + i] = places[i] - normals[i] * inside
      normals[count * 3 + i] = -normals[i]
    }
  }
  const baked = new BufferGeometry()
  baked.setIndex(new BufferAttribute(faces, 1))
  baked.setAttribute('position', new BufferAttribute(places, 3))
  baked.setAttribute('normal', new BufferAttribute(normals, 3))

  const { map } = source
  const uv = geometry.getAttribute(map?.channel ? `uv${map.channel}` : 'uv')
  if (uv) {
    // The viewer moves pictures in its own way: better if there is nothing to move
    map?.updateMatrix()
    baked.setAttribute('uv', new BufferAttribute(placesOf(uv, total, map?.matrix), 2))
  }
  const color = geometry.getAttribute('color')
  if (color) {
    const colors = new Float32Array(total * 3)
    for (let i = 0; i < total; i++) {
      const n = i % count
      colors.set([color.getX(n), color.getY(n), color.getZ(n)], i * 3)
    }
    baked.setAttribute('color', new BufferAttribute(colors, 3))
  }
  return baked
}

function placesOf(
  uv: ReturnType<BufferGeometry['getAttribute']>,
  total: number,
  matrix?: Matrix3,
): Float32Array {
  const places = new Float32Array(total * 2)
  const at = new Vector2()
  for (let i = 0; i < total; i++) {
    at.set(uv.getX(i % uv.count), uv.getY(i % uv.count))
    if (matrix) at.applyMatrix3(matrix)
    at.toArray(places, i * 2)
  }
  return places
}

function plainMaterial(source: MeshStandardMaterial, reader: Reader): MeshStandardMaterial {
  const { map, emissiveMap, normalMap } = source
  const transparent = source.userData.transparent === true
  const clear = transparent || source.alphaTest > 0
  const material = new MeshStandardMaterial({
    name: source.name,
    color: source.color,
    roughness: source.roughness,
    metalness: source.metalness,
    emissive: source.emissive,
    emissiveIntensity: source.emissiveIntensity,
    opacity: source.opacity,
    transparent,
    alphaTest: source.alphaTest,
  })
  if (map && source.userData.surface === 'fire') {
    // The same picture for what it reflects and for what it gives off
    material.map = reader.read(map, clear, fireColour)
    material.color.setScalar(0.2)
    material.emissiveMap = material.map
    material.emissive.setScalar(0.95)
    material.emissiveIntensity = 1
    return material
  }
  if (map) material.map = reader.read(map, clear)
  if (emissiveMap && !source.emissive.equals(BLACK)) {
    material.emissiveMap = reader.read(emissiveMap, false)
  }
  if (normalMap) {
    material.normalMap = reader.read(normalMap, false)
    material.normalScale.copy(source.normalScale)
  }
  return material
}
const BLACK = new Color(0, 0, 0)

/** Few colours of its vertices, as a picture of one row. Null when all of them are white. */
function paletteOf(geometry: BufferGeometry): Texture | null {
  const color = geometry.attributes.color
  const names = new Map<string, number>()
  const places = new Float32Array(color.count * 2)
  const one = new Color()
  for (let i = 0; i < color.count; i++) {
    const name = one.setRGB(color.getX(i), color.getY(i), color.getZ(i)).getHexString()
    if (!names.has(name)) names.set(name, names.size)
    places[i * 2] = names.get(name)!
  }
  if (names.size === 1 && names.has('ffffff')) return null
  const canvas = document.createElement('canvas')
  canvas.width = names.size
  canvas.height = 1
  const context = canvas.getContext('2d')!
  for (const [name, i] of names) {
    context.fillStyle = `#${name}`
    context.fillRect(i, 0, 1, 1)
  }
  for (let i = 0; i < color.count; i++) {
    places.set([(places[i * 2] + 0.5) / names.size, 0.5], i * 2)
  }
  geometry.setAttribute('uv', new BufferAttribute(places, 2))
  return pictureOf(canvas, true)
}

function pictureOf(canvas: HTMLCanvasElement, clear: boolean, like?: Texture): Texture {
  const texture = new CanvasTexture(canvas)
  texture.flipY = false
  texture.colorSpace = like ? like.colorSpace : SRGBColorSpace
  if (like) Object.assign(texture, { wrapS: like.wrapS, wrapT: like.wrapT })
  // A photo is several times smaller, but it cannot be seen through
  texture.userData.mimeType = clear ? 'image/png' : 'image/jpeg'
  return texture
}

const linear = (n: number) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)
const srgb = (n: number) => (n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055)
const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** FIRE of hologram.ts, still: the colour of a grey of the mask. All of them from 0 to 1. */
export function fireColour(grey: number): [number, number, number] {
  const heat = Math.min(1, smooth(0.05, 0.95, linear(grey)) * 0.75 + 0.15)
  const [low, high] = [smooth(0, 0.5, heat), smooth(0.5, 1, heat)]
  const channel = (cold: number, warm: number, hot: number) => {
    const upper = warm + (hot - warm) * high
    return srgb(Math.min(1, cold + (upper - cold) * low))
  }
  return [channel(0.72, 0.95, 1.2), channel(0.07, 0.26, 0.72), channel(0.004, 0.01, 0.16)]
}

type Reader = ReturnType<typeof createReader>

/**
 * Pictures as they are, dot by dot. Drawing them in a canvas would leave black whatever they say
 * that is transparent, and many bodies keep something else in that channel.
 */
function createReader() {
  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl) throw new Error('The pictures cannot be read here')
  const done = new Map<string, Texture>()
  return {
    read(
      source: Texture,
      clear: boolean,
      paint?: (grey: number) => [number, number, number],
    ): Texture {
      const name = `${source.source.uuid} ${source.colorSpace} ${clear} ${paint !== undefined}`
      const known = done.get(name)
      if (known) return known
      const image = source.image as ImageBitmap | HTMLImageElement
      const { width, height } = image
      const pixels = new Uint8ClampedArray(width * height * 4)
      const texture = gl.createTexture()
      const frame = gl.createFramebuffer()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(pixels.buffer))
      gl.deleteFramebuffer(frame)
      gl.deleteTexture(texture)
      for (let i = 0; i < pixels.length; i += 4) {
        if (!clear) pixels[i + 3] = 255
        if (paint)
          pixels.set(
            paint(pixels[i] / 255).map((n) => n * 255),
            i,
          )
      }
      const canvas = document.createElement('canvas')
      Object.assign(canvas, { width, height })
      canvas.getContext('2d')!.putImageData(new ImageData(pixels, width, height), 0, 0)
      const made = pictureOf(canvas, clear, source)
      done.set(name, made)
      return made
    },
    dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}
