import {
  Group,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
} from 'three'
import { createClouds, crownOf } from './clouds'
import type { Figure } from './figure'
import { sceneSize } from './figure'
import { addHologram, hologramUniforms } from './hologram'
import type { Quality, Subject } from './types'

const GRID = 96
/** How far the middle comes forward, as a fraction of the longest side */
const RELIEF = 0.13

/** A subject without a model: its picture, puffed up like a balloon so that it has some volume */
export async function loadPicture(subject: Subject, quality: Quality = 'high'): Promise<Figure> {
  const map = await new TextureLoader().setCrossOrigin('anonymous').loadAsync(subject.picture)
  map.colorSpace = SRGBColorSpace
  map.minFilter = LinearMipmapLinearFilter
  map.anisotropy = 4
  const alpha = readAlpha(map.image)
  const { x0, x1, y0, y1 } = bounds(alpha)
  const puff = inflate(alpha)

  const w = x1 - x0
  const h = y1 - y0
  const longest = sceneSize(subject.height, w, h, subject.giant)
  const unit = longest / Math.max(w, h)
  const geometry = new PlaneGeometry(1, 1, 72, 72)
  const at = geometry.attributes.position
  const uv = geometry.attributes.uv
  const drawn: number[] = []
  for (let i = 0; i < at.count; i++) {
    const u = x0 + uv.getX(i) * w
    const v = y0 + (1 - uv.getY(i)) * h
    const thick = sample(puff, u, v)
    at.setXYZ(i, (u - (x0 + x1) / 2) * unit, (y1 - v) * unit, thick * RELIEF * longest)
    if (thick > 0.05) drawn.push(at.getX(i), at.getY(i), 0)
    uv.setXY(i, u, 1 - v)
  }
  geometry.computeVertexNormals()

  const hologram = hologramUniforms()
  const material = new MeshStandardMaterial({
    map,
    // The picture has its own light painted: it glows by itself and takes a little of the world's
    color: '#7a7a7a',
    emissive: '#ffffff',
    emissiveMap: map,
    emissiveIntensity: 0.6,
    roughness: 1,
    alphaTest: 0.4,
    transparent: true,
  })
  material.userData.transparent = true
  addHologram(material, hologram, 'picture')
  const mesh = new Mesh(geometry, material)
  mesh.castShadow = true
  mesh.frustumCulled = false
  const root = new Group()
  root.add(mesh)
  const crown = subject.giant ? crownOf(drawn) : undefined
  const clouds = crown && createClouds(quality, crown)
  if (clouds) root.add(clouds.mesh)
  return {
    root,
    height: h * unit,
    wide: w * unit,
    x: w * unit,
    z: RELIEF * longest,
    turn: null,
    hologram,
    materials: [material],
    clouds,
    crown,
  }
}

function readAlpha(image: CanvasImageSource): Float32Array {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = GRID
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('This browser has no 2D canvas')
  context.drawImage(image, 0, 0, GRID, GRID)
  const { data } = context.getImageData(0, 0, GRID, GRID)
  return Float32Array.from({ length: GRID * GRID }, (_, i) => data[i * 4 + 3] / 255)
}

/** Edges of the drawing in fractions of the picture, without its transparent margin */
function bounds(alpha: Float32Array) {
  let [x0, x1, y0, y1] = [GRID, 0, GRID, 0]
  alpha.forEach((a, i) => {
    if (a < 0.4) return
    const x = i % GRID
    const y = Math.floor(i / GRID)
    x0 = Math.min(x0, x)
    x1 = Math.max(x1, x + 1)
    y0 = Math.min(y0, y)
    y1 = Math.max(y1, y + 1)
  })
  if (x1 <= x0) throw new Error('The picture is empty')
  return { x0: x0 / GRID, x1: x1 / GRID, y0: y0 / GRID, y1: y1 / GRID }
}

/** Rounded height, 0 at the outline and 1 where it is thickest */
function inflate(alpha: Float32Array): Float32Array {
  // Distance to the outline, by rounds of "one more than the nearest neighbour"
  const far = alpha.map((a) => (a > 0.4 ? GRID : 0))
  const near = (i: number, step: number, cost: number) => {
    const other = far[i + step] ?? 0
    if (other + cost < far[i]) far[i] = other + cost
  }
  for (let i = 0; i < far.length; i++) {
    near(i, -1, 1)
    near(i, -GRID, 1)
    near(i, -GRID - 1, 1.41)
    near(i, -GRID + 1, 1.41)
  }
  for (let i = far.length - 1; i >= 0; i--) {
    near(i, 1, 1)
    near(i, GRID, 1)
    near(i, GRID + 1, 1.41)
    near(i, GRID - 1, 1.41)
  }
  const top = Math.max(...far)
  let height = far.map((d) => Math.sqrt(1 - (1 - Math.min(1, d / top)) ** 2))
  for (let round = 0; round < 5; round++) {
    const from = height
    height = from.map((_, i) => {
      let sum = 0
      for (const dy of [-GRID, 0, GRID]) {
        for (const dx of [-1, 0, 1]) sum += from[i + dy + dx] ?? 0
      }
      return sum / 9
    })
  }
  return height
}

function sample(grid: Float32Array, u: number, v: number): number {
  const x = Math.min(GRID - 1.001, Math.max(0, u * GRID - 0.5))
  const y = Math.min(GRID - 1.001, Math.max(0, v * GRID - 0.5))
  const i = Math.floor(y) * GRID + Math.floor(x)
  const fx = x % 1
  const fy = y % 1
  const top = grid[i] * (1 - fx) + grid[i + 1] * fx
  const bottom = grid[i + GRID] * (1 - fx) + grid[i + GRID + 1] * fx
  return top * (1 - fy) + bottom * fy
}
