// Repairs the pictures of eyes: the only part of a model that everybody looks at.
import sharp from 'sharp'
import { Color, SRGBColorSpace, Triangle, Vector2, Vector3 } from 'three'
import { partNamed, removeParts } from './edit.mjs'

/** The irises are painted with more points than their eyes, so those get as many */
const WIDTH = 1024
const HIGHEST = 4

/** How far from white, from 0 to 1, is still the white of an eye: its shadows are light grey */
const SHADOW = 0.27

const fraction = (n) => n - Math.floor(n)
const smooth = (low, high, n) => {
  const t = Math.min(1, Math.max(0, (n - low) / (high - low)))
  return t * t * (3 - 2 * t)
}

/** { data, width, height } with four channels */
async function readPicture(texture, scale = 1) {
  const picture = sharp(Buffer.from(texture.getImage())).ensureAlpha()
  const [width, height] = texture.getSize().map((side) => side * scale)
  const data = await picture
    .resize(width, height, { kernel: 'cubic', fit: 'fill' })
    .raw()
    .toBuffer()
  return { data, width, height }
}

const writePicture = ({ data, width, height }) =>
  sharp(data, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer()

const scaleOf = (texture) =>
  Math.min(HIGHEST, Math.max(1, Math.floor(WIDTH / Math.max(...texture.getSize()))))

/** Every triangle as three corners, each with its place in space and in its picture */
function cornersOf(primitive) {
  const [at, uv] = ['POSITION', 'TEXCOORD_0'].map((name) => primitive.getAttribute(name))
  const index = primitive.getIndices()
  const corners = Array.from({ length: (index ?? at).getCount() }, (_, n) => {
    const point = index ? index.getScalar(n) : n
    return { place: at.getElement(point, []), uv: uv.getElement(point, []) }
  })
  return Array.from({ length: corners.length / 3 }, (_, n) => corners.slice(n * 3, n * 3 + 3))
}

/**
 * Where in the picture of a layer is what covers a point of space. The layer is a little in front
 * of the eye and its triangles are others, so it is the place of its nearest point.
 */
function finderOf(layer) {
  const triangles = cornersOf(layer).map((corners) => ({
    shape: new Triangle(...corners.map(({ place }) => new Vector3(...place))),
    uvs: corners.map(({ uv }) => new Vector2(...uv)),
  }))
  const [near, uv] = [new Vector3(), new Vector2()]
  return (point) => {
    let [best, least] = [null, Infinity]
    for (const triangle of triangles) {
      const away = triangle.shape.closestPointToPoint(point, near).distanceToSquared(point)
      if (away < least) [best, least] = [triangle, away]
    }
    best.shape.closestPointToPoint(point, near)
    return best.shape.getInterpolation(near, ...best.uvs, uv)
  }
}

/** Calls `visit` with every point of a picture inside a triangle, and how near it is of each corner */
function fill([a, b, c], { width, height }, visit) {
  const [ax, ay, bx, by, cx, cy] = [a, b, c].flatMap(([u, v]) => [u * width, v * height])
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
  if (Math.abs(area) < 1e-9) return
  const range = (...sides) => [Math.floor(Math.min(...sides)), Math.ceil(Math.max(...sides))]
  const [[left, right], [top, bottom]] = [range(ax, bx, cx), range(ay, by, cy)]
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const [px, py] = [x + 0.5, y + 0.5]
      const nearB = ((px - ax) * (cy - ay) - (py - ay) * (cx - ax)) / area
      const nearC = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area
      const nearA = 1 - nearB - nearC
      if (Math.min(nearA, nearB, nearC) < -0.02) continue
      const wrap = (n, side) => ((n % side) + side) % side
      visit(wrap(y, height) * width + wrap(x, width), [nearA, nearB, nearC])
    }
  }
}

/** Colour of a picture at u and v, with its colours already multiplied by its opacity */
function sample({ data, width, height }, u, v) {
  const [x, y] = [fraction(u) * width - 0.5, fraction(v) * height - 0.5]
  const [left, top] = [Math.floor(x), Math.floor(y)]
  const sum = [0, 0, 0, 0]
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]) {
    const share = (dx ? x - left : 1 - x + left) * (dy ? y - top : 1 - y + top)
    const at = (((top + dy + height) % height) * width + ((left + dx + width) % width)) * 4
    const opacity = (data[at + 3] / 255) * share
    for (let one = 0; one < 3; one++) sum[one] += data[at + one] * opacity
    sum[3] += opacity
  }
  return sum
}

/**
 * How white each point of an eye is, from 0 to 1. A white patch grows only until the middle of the
 * line around it, so that pale skin on the other side stays out. And a patch that arrives to the
 * border of the part is skin, not an eye.
 * inside: which points are used by the part.
 */
function whiteOf({ data, width, height }, { white = [255, 255, 255], shadow = SHADOW }, inside) {
  const total = width * height
  const distance = Float32Array.from(
    { length: total },
    (_, n) =>
      [0, 1, 2].reduce((sum, one) => sum + Math.abs(data[n * 4 + one] - white[one]), 0) / 765,
  )
  const around = (n) =>
    [n - 1, n + 1, n - width, n + width].filter((one) => one >= 0 && one < total)
  const atBorder = (n) => {
    const column = n % width
    return column === 0 || column === width - 1 || n < width || n >= total - width
  }
  const patches = new Uint8Array(total)
  const seen = new Uint8Array(total)
  let edge = []
  for (let start = 0; start < total; start++) {
    if (seen[start] || !inside[start] || distance[start] > shadow) continue
    const patch = [start]
    seen[start] = 1
    let skin = false
    for (let at = 0; at < patch.length; at++) {
      if (atBorder(patch[at])) skin = true
      for (const n of around(patch[at])) {
        if (!inside[n]) skin = true
        else if (!seen[n] && distance[n] <= shadow) {
          seen[n] = 1
          patch.push(n)
        }
      }
    }
    if (skin) continue
    for (const n of patch) patches[n] = 1
    edge = edge.concat(patch)
  }
  while (edge.length) {
    const next = []
    for (const from of edge)
      for (const n of around(from))
        if (!patches[n] && distance[n] < 0.7 && distance[n] > distance[from] + 0.002) {
          patches[n] = 1
          next.push(n)
        }
    edge = next
  }
  return (n) => (patches[n] ? 1 - smooth(shadow, 0.66, distance[n]) : 0)
}

/**
 * The games show an iris only over the white of its eye. The files lost that, and there it covers
 * the eyelids too. So it is painted on the picture of the eye, and its own layer goes away.
 * clip: name of the part with the eye. white: its colour, when it is not white. shadow: less than
 * SHADOW when the skin is almost as white as the eye.
 */
export async function clipIris(document, { part, clip, ...look }) {
  const [iris, eye] = [partNamed(document, part), partNamed(document, clip)]
  const [layer, below] = [iris, eye].map((one) => one.getMaterial().getBaseColorTexture())
  const scale = scaleOf(below)
  const picture = await readPicture(below, scale)
  const drawing = await readPicture(layer)
  const tint = iris.getMaterial().getBaseColorFactor()
  const placeOn = finderOf(iris)
  const point = new Vector3()
  const inside = new Uint8Array(picture.width * picture.height)
  for (const corners of cornersOf(eye)) {
    const place = corners.map(({ uv }) => uv)
    fill(place, picture, (n) => (inside[n] = 1))
  }
  const whiteness = whiteOf(picture, look, inside)
  const painted = Buffer.from(picture.data)
  let changed = 0
  for (const corners of cornersOf(eye)) {
    fill(
      corners.map(({ uv }) => uv),
      picture,
      (n, shares) => {
        const share = whiteness(n)
        if (share === 0) return
        point.fromArray(
          [0, 1, 2].map((axis) =>
            shares.reduce((sum, one, corner) => sum + one * corners[corner].place[axis], 0),
          ),
        )
        const place = placeOn(point)
        if (!place) return
        const colour = sample(drawing, place.x, place.y)
        const opacity = colour[3] * share
        if (opacity > 0.5) changed++
        for (let one = 0; one < 3; one++) {
          const old = picture.data[n * 4 + one]
          painted[n * 4 + one] = Math.round(old * (1 - opacity) + colour[one] * tint[one] * share)
        }
      },
    )
  }
  if (changed === 0) throw new Error(`${clip} has no white under ${part}`)
  below.setImage(await writePicture({ ...picture, data: painted })).setMimeType('image/png')
  removeParts(document, [part])
}

/**
 * Draws on the pictures of some parts. Some files lost the ones of their eyes.
 * parts: { name: what goes inside an SVG }, where a whole picture goes from 0 to 100 on both axes.
 * With { under } the holes of the old picture get that colour before drawing.
 * With { alone: true, draw } the old picture is not used, and nothing is seen where nothing is drawn.
 */
export async function paint(document, parts) {
  for (const [part, how] of Object.entries(parts)) {
    const { draw = '', alone, under } = typeof how === 'string' ? { draw: how } : how
    const primitive = partNamed(document, part)
    let material = primitive.getMaterial()
    let texture = material.getBaseColorTexture()
    let picture = { data: Buffer.alloc(512 * 512 * 4), width: 512, height: 512 }
    if (texture && !alone) picture = await readPicture(texture, scaleOf(texture))
    else {
      // Other parts can have the same material, and no eyes
      material = material.clone().setBaseColorFactor([1, 1, 1, 1])
      texture = document.createTexture(part)
      primitive.setMaterial(material.setBaseColorTexture(texture))
    }
    if (alone) material.setAlphaMode('MASK').setAlphaCutoff(0.5)
    const { width, height } = picture
    const input = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 100 100" preserveAspectRatio="none">${draw}</svg>`,
    )
    let image = sharp(await writePicture(picture))
    if (under) image = sharp(await image.flatten({ background: under }).png().toBuffer())
    image = await image.composite([{ input }]).png().toBuffer()
    texture.setImage(image).setMimeType('image/png')
  }
}

const bytesOf = (colour) => {
  const { r, g, b } = new Color(colour).getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace)
  return [r, g, b].map((one) => one * 255)
}
const lightOf = (colour) => Math.max(1, Math.max(...colour))

/**
 * Changes some colours of the picture of a part, for files that have the ones of another version.
 * pairs: [[old, new], ...]. Every point follows the pair it is nearest to, and keeps its own light and
 * shade, so the colours that have to stay are given too, as [same, same].
 */
export async function swapColours(document, parts) {
  const done = new Set()
  for (const [part, pairs] of Object.entries(parts)) {
    const texture = partNamed(document, part).getMaterial().getBaseColorTexture()
    if (!texture) throw new Error(`${part} has no picture`)
    // Parts share their picture
    if (done.has(texture)) continue
    done.add(texture)
    const known = pairs.map((pair) => pair.map(bytesOf))
    const picture = await readPicture(texture)
    const { data } = picture
    for (let n = 0; n < data.length; n += 4) {
      const old = [data[n], data[n + 1], data[n + 2]]
      const shares = known.map(([from]) => {
        const away = from.reduce((sum, one, at) => sum + (one - old[at]) ** 2, 0)
        return 1 / (away + 20) ** 3
      })
      const all = shares.reduce((sum, one) => sum + one, 0)
      const by = [0, 0, 0]
      known.forEach(([from, to], pair) => {
        const shade = Math.min(1.3, lightOf(old) / lightOf(from))
        to.forEach((one, at) => (by[at] += ((one - from[at]) * shade * shares[pair]) / all))
      })
      by.forEach(
        (one, at) => (data[n + at] = Math.min(255, Math.max(0, Math.round(old[at] + one)))),
      )
    }
    texture.setImage(await writePicture(picture)).setMimeType('image/png')
  }
}
