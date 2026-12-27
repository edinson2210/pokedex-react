// Paints a colourless model: every texel of every part gets its colour from a recipe, by where it
// is on the body. Details are shapes, not a stretched picture, so they stay sharp on every side.
//
//   node scripts/paint/run.mjs 10202 <folder of the colourless files> <folder for the results>
//
// Places are in heights of the model: x to its left and 0 in the middle, y up from the ground,
// z to the front. See grid.html to measure them.
import { Matrix4, Vector3 } from 'three'
import { Document } from '@gltf-transform/core'
import { EXTTextureWebP } from '@gltf-transform/extensions'
import sharp from 'sharp'
import { compress, readGlb, writeGlb } from '../models/glb.mjs'

const linear = (hex) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16))
export const clamp = (t) => Math.min(1, Math.max(0, t))
/** 0 before a, 1 after b, soft in between. a may be over b. */
export const step = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const known = new Map()
const rgb = (color) => {
  if (Array.isArray(color)) return color
  if (!known.has(color)) known.set(color, linear(color))
  return known.get(color)
}
export const mix = (a, b, t) => {
  const [from, to] = [rgb(a), rgb(b)]
  return from.map((one, n) => one + (to[n] - one) * clamp(t))
}
const random = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}
/** Soft noise, 0 to 1 */
export function noise(x, y, z) {
  const at = [x, y, z].map(Math.floor)
  const [u, v, w] = [x, y, z].map((n, i) => {
    const t = n - at[i]
    return t * t * (3 - 2 * t)
  })
  const c = (i, j, k) => random(at[0] + i, at[1] + j, at[2] + k)
  const l = (a, b, t) => a + (b - a) * t
  const face = (k) => l(l(c(0, 0, k), c(1, 0, k), u), l(c(0, 1, k), c(1, 1, k), u), v)
  return l(face(0), face(1), w)
}
/** 1 inside of an ellipse, with a soft edge of `soft` */
export const oval = (x, y, cx, cy, rx, ry, soft = 0.002) => {
  const d = Math.hypot((x - cx) / rx, (y - cy) / ry)
  return 1 - step(1 - soft / Math.min(rx, ry), 1 + soft / Math.min(rx, ry), d)
}
/** 1 on a line of points, `wide` from its middle */
export const line = (x, y, points, wide, soft = 0.0015) => {
  let near = Infinity
  for (let n = 1; n < points.length; n++) {
    const [[ax, ay], [bx, by]] = [points[n - 1], points[n]]
    const t = clamp(
      ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2),
    )
    near = Math.min(near, Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t))
  }
  return 1 - step(wide - soft, wide + soft, near)
}

/** The parts as they stand, without skeleton: { node, material, at, normal, uv, index } */
function partsOf(document) {
  const parts = []
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh()
    if (!mesh) continue
    const skin = node.getSkin()
    const inverse = skin?.getInverseBindMatrices()
    const bones = skin
      ?.listJoints()
      .map((joint, n) =>
        new Matrix4()
          .fromArray(joint.getWorldMatrix())
          .multiply(new Matrix4().fromArray(inverse.getElement(n, []))),
      )
    const own = new Matrix4().fromArray(node.getWorldMatrix())
    for (const primitive of mesh.listPrimitives()) {
      const read = (name) => primitive.getAttribute(name)
      const [position, normals, uvs] = ['POSITION', 'NORMAL', 'TEXCOORD_0'].map(read)
      const [joints, weights] = ['JOINTS_0', 'WEIGHTS_0'].map(read)
      // The parts of a mesh share their points: each one keeps only its own
      const used = [...new Set(primitive.getIndices().getArray())]
      const place = new Map(used.map((old, n) => [old, n]))
      const at = []
      const normal = []
      for (const n of used) {
        const matrix = bones && joints ? new Matrix4().set(...Array(16).fill(0)) : own
        if (bones && joints) {
          const [j, w] = [joints.getElement(n, []), weights.getElement(n, [])]
          j.forEach((bone, k) => {
            if (w[k]) bones[bone].elements.forEach((e, i) => (matrix.elements[i] += e * w[k]))
          })
        }
        at.push(new Vector3(...position.getElement(n, [])).applyMatrix4(matrix))
        normal.push(new Vector3(...normals.getElement(n, [])).transformDirection(matrix))
      }
      parts.push({
        node: node.getName(),
        material: primitive.getMaterial().getName().split('-')[1],
        at,
        normal,
        uv: used.map((n) => uvs.getElement(n, [])),
        index: Array.from(primitive.getIndices().getArray(), (n) => place.get(n)),
      })
    }
  }
  return parts
}

/** Heights of the model instead of the units of the file */
function measure(parts) {
  const all = parts.flatMap(({ at }) => at)
  const low = new Vector3(Infinity, Infinity, Infinity)
  const high = low.clone().negate()
  for (const p of all) {
    low.min(p)
    high.max(p)
  }
  const tall = high.y - low.y
  const from = new Vector3((low.x + high.x) / 2, low.y, (low.z + high.z) / 2)
  for (const p of all) p.sub(from).divideScalar(tall)
}

/** Its texture, `size` pixels a side, with the colours stretched a little over the edges */
async function texture(part, recipe, size) {
  const low = [0, 1].map((n) => Math.min(...part.uv.map((uv) => uv[n])))
  const span = [0, 1].map((n) => Math.max(...part.uv.map((uv) => uv[n])) - low[n] || 1)
  const edge = 4 / size
  part.uv = part.uv.map((uv) =>
    uv.map((one, n) => edge + ((one - low[n]) / span[n]) * (1 - 2 * edge)),
  )
  const pixels = new Uint8Array(size * size * 3)
  const done = new Uint8Array(size * size)
  const put = (n, color) => {
    color.forEach((one, k) => (pixels[n * 3 + k] = Math.round(Math.min(255, Math.max(0, one)))))
    done[n] = 1
  }
  const { index, at, normal, uv } = part
  for (let i = 0; i < index.length; i += 3) {
    const t = [index[i], index[i + 1], index[i + 2]]
    const [a, b, c] = t.map((n) => uv[n].map((one) => one * size))
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if (Math.abs(area) < 1e-9) continue
    const box = (k, pick, round) => round(pick(a[k], b[k], c[k]))
    for (let y = box(1, Math.min, Math.floor); y <= box(1, Math.max, Math.ceil); y++) {
      for (let x = box(0, Math.min, Math.floor); x <= box(0, Math.max, Math.ceil); x++) {
        const [px, py] = [x + 0.5, y + 0.5]
        const v = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / area
        const w = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / area
        const u = 1 - v - w
        if (Math.min(u, v, w) < -0.02 || x < 0 || y < 0 || x >= size || y >= size) continue
        const blend = (list, axis) =>
          list[t[0]][axis] * u + list[t[1]][axis] * v + list[t[2]][axis] * w
        const p = { x: blend(at, 'x'), y: blend(at, 'y'), z: blend(at, 'z') }
        const n = { x: blend(normal, 'x'), y: blend(normal, 'y'), z: blend(normal, 'z') }
        put(y * size + x, rgb(recipe.paint(part, p, n)))
      }
    }
  }
  for (let round = 0; round < 10; round++) {
    const before = done.slice()
    for (let n = 0; n < before.length; n++) {
      if (before[n]) continue
      const from = [n - 1, n + 1, n - size, n + size].find((one) => before[one])
      if (from !== undefined) put(n, [...pixels.subarray(from * 3, from * 3 + 3)])
    }
  }
  return sharp(pixels, { raw: { width: size, height: size, channels: 3 } })
    .webp({ quality: 88 })
    .toBuffer()
}

export async function paint(recipe, file) {
  let parts = partsOf(await readGlb(file))
  measure(parts)
  parts = parts.filter((part) => !recipe.drop?.(part))
  const document = new Document()
  document.createExtension(EXTTextureWebP).setRequired(true)
  const buffer = document.createBuffer()
  const mesh = document.createMesh('body')
  const accessor = (type, array) =>
    document.createAccessor().setBuffer(buffer).setType(type).setArray(array)
  for (const [n, part] of parts.entries()) {
    // Painted where it was, moved afterwards: a recipe measures only one shape
    const image = await texture(part, recipe, recipe.size?.(part) ?? 512)
    if (recipe.move) for (const p of part.at) recipe.move(part, p)
    const name = `${part.material}-${n}`
    const material = document
      .createMaterial(name)
      .setRoughnessFactor(0.8)
      .setMetallicFactor(0)
      .setBaseColorTexture(document.createTexture(name).setMimeType('image/webp').setImage(image))
    const flat = (list) => new Float32Array(list.flatMap((p) => p.toArray()))
    mesh.addPrimitive(
      document
        .createPrimitive()
        .setMaterial(material)
        .setAttribute('POSITION', accessor('VEC3', flat(part.at)))
        .setAttribute('NORMAL', accessor('VEC3', flat(part.normal)))
        .setAttribute('TEXCOORD_0', accessor('VEC2', new Float32Array(part.uv.flat())))
        .setIndices(accessor('SCALAR', new Uint32Array(part.index))),
    )
  }
  document.createScene().addChild(document.createNode('body').setMesh(mesh))
  await compress(document, { quality: 88 })
  return writeGlb(document)
}
