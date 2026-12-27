// What our own copies change in a model, always over a document of glTF Transform.
import { Color, Matrix4, Quaternion, Vector3 } from 'three'
import { trianglesOf } from './glb.mjs'

const primitivesOf = (document) =>
  document
    .getRoot()
    .listNodes()
    .flatMap((node) =>
      (node.getMesh()?.listPrimitives() ?? []).map((primitive, at) => ({
        node,
        primitive,
        name: `${node.getName()}#${at}`,
      })),
    )

/** The primitive with a name such as "Body#2" */
export function partNamed(document, part) {
  const found = primitivesOf(document).find(({ name }) => name === part)
  if (!found) throw new Error(`It has no part ${part}`)
  return found.primitive
}

function drop(document, found) {
  for (const { node, primitive } of found) {
    // Meshes can be shared, so it is taken out of a copy
    const mesh = node.getMesh().clone()
    node.setMesh(mesh.removePrimitive(primitive))
  }
}

/** parts: names of nodes, "name#1" for one of their materials, or "start*" for all that start so */
export function removeParts(document, parts) {
  for (const part of parts) {
    const start = part.endsWith('*') ? part.slice(0, -1) : null
    const found = primitivesOf(document).filter(({ node, name }) =>
      start === null ? node.getName() === part || name === part : name.startsWith(start),
    )
    if (found.length === 0) throw new Error(`It has no part ${part}`)
    // From the last one, so that the numbers of the others stay valid
    drop(document, found.reverse())
  }
}

/** Parts painted with no opacity at all: nobody sees them, but they count for its size */
export const invisibleParts = (document) =>
  primitivesOf(document).filter(({ primitive }) => {
    const material = primitive.getMaterial()
    return material && material.getAlphaMode() !== 'OPAQUE' && material.getAlpha() < 0.02
  })

/**
 * Coarser copies that a game shows from afar, and that some files draw over the good one: same
 * material, same place, and clearly fewer triangles.
 */
export function coarseParts(document) {
  const parts = primitivesOf(document).map((part) => {
    const at = part.primitive.getAttribute('POSITION')
    return {
      ...part,
      low: at.getMin([]),
      high: at.getMax([]),
      triangles: trianglesOf(part.primitive),
    }
  })
  const named = ({ name }) => /_lod[1-9]/.test(name)
  // Some files only have a coarse one
  const some = parts.some((part) => !named(part))
  return parts.filter((part) => (some && named(part)) || parts.some((fine) => isFiner(fine, part)))
}

function isFiner(fine, part) {
  if (fine.primitive.getMaterial() !== part.primitive.getMaterial()) return false
  if (fine.primitive === part.primitive || part.triangles > fine.triangles * 0.62) return false
  const size = Math.hypot(...[0, 1, 2].map((axis) => fine.high[axis] - fine.low[axis]))
  return [0, 1, 2].every(
    (axis) =>
      Math.abs(fine.low[axis] - part.low[axis]) < size * 0.04 &&
      Math.abs(fine.high[axis] - part.high[axis]) < size * 0.04,
  )
}

/** Removes what no viewer should see. Tells how many parts it was. */
export function clean(document) {
  const found = [...new Set([...invisibleParts(document), ...coarseParts(document)])]
  const names = new Set(found.map(({ name }) => name))
  drop(
    document,
    primitivesOf(document)
      .filter(({ name }) => names.has(name))
      .reverse(),
  )
  return names.size
}

/** Bodies saved as transparent, because their textures keep something else in the opacity */
export function makeOpaque(document, materials) {
  for (const material of document.getRoot().listMaterials()) {
    if (materials === true || materials.includes(material.getName()))
      material.setAlphaMode('OPAQUE').setAlpha(1)
  }
}

/**
 * Makes an iris bigger, or moves it over the eye, when it is painted on a layer of its own.
 * from: where its middle is in the picture, to: where on the eye it goes, both as u and v.
 */
export function resizeIris(document, { part, from, to = from, size = 1 }) {
  const primitive = partNamed(document, part)
  const old = primitive.getAttribute('TEXCOORD_0')
  const values = Float32Array.from({ length: old.getCount() * 2 }, (_, n) => {
    const axis = n % 2
    return from[axis] + (old.getElement(Math.floor(n / 2), [])[axis] - to[axis]) / size
  })
  primitive.setAttribute(
    'TEXCOORD_0',
    document.createAccessor().setBuffer(old.getBuffer()).setType('VEC2').setArray(values),
  )
}

/**
 * Takes a layer a little away from what it covers. So close, the compression puts both in the same
 * place and they fight to be seen. parts: { name: share of its own size }
 */
export function liftParts(document, parts) {
  for (const [part, share] of Object.entries(parts)) {
    const primitive = partNamed(document, part)
    const [at, normal] = ['POSITION', 'NORMAL'].map((name) => primitive.getAttribute(name))
    const [low, high] = [at.getMin([]), at.getMax([])]
    const by = share * Math.max(...high.map((one, axis) => one - low[axis]))
    const lifted = at.clone()
    for (let n = 0; n < at.getCount(); n++) {
      const out = normal.getElement(n, [])
      const place = at.getElement(n, []).map((one, axis) => one + out[axis] * by)
      lifted.setElement(n, place)
    }
    primitive.setAttribute('POSITION', lifted)
  }
}

/** parts: { name: '#rrggbb' }, for those that lost their colour. It multiplies their picture. */
export function colourParts(document, parts) {
  for (const [part, colour] of Object.entries(parts)) {
    const primitive = partNamed(document, part)
    // Others can share the material
    const material = primitive.getMaterial().clone()
    material.setBaseColorFactor([...new Color(colour).toArray(), material.getAlpha()])
    primitive.setMaterial(material)
  }
}

/** parts: { name: power }, for colours of the points that are too grey: white stays, dark is darker */
export function contrastParts(document, parts) {
  for (const [part, power] of Object.entries(parts)) {
    const primitive = partNamed(document, part)
    const colours = primitive.getAttribute('COLOR_0').clone()
    for (let n = 0; n < colours.getCount(); n++)
      colours.setElement(
        n,
        colours.getElement(n, []).map((one, at) => (at < 3 ? one ** power : one)),
      )
    primitive.setAttribute('COLOR_0', colours)
  }
}

/** Some files bring data for the effects of a game where the colours of the points should be */
export function dropColours(document) {
  for (const { primitive } of primitivesOf(document)) primitive.setAttribute('COLOR_0', null)
}

/**
 * Rounds the faces made of flat triangles: every point looks where all the triangles around its place
 * do, also those of other parts, so that no line is seen between them.
 */
export function smooth(document) {
  const parts = primitivesOf(document).map(({ node, primitive }) => {
    const place = new Matrix4().fromArray(node.getWorldMatrix())
    const at = primitive.getAttribute('POSITION')
    const points = Array.from({ length: at.getCount() }, (_, n) =>
      new Vector3(...at.getElement(n, [])).applyMatrix4(place),
    )
    return { primitive, points, back: place.invert(), corners: cornersOf(primitive) }
  })
  const size = Math.max(
    ...parts.map(({ points }) => points.reduce((most, one) => Math.max(most, one.length()), 0)),
  )
  const keyOf = (point) =>
    point
      .toArray()
      .map((one) => Math.round((one / size) * 1e4))
      .join()
  const sums = new Map()
  const [side, other] = [new Vector3(), new Vector3()]
  for (const { points, corners } of parts)
    for (let n = 0; n < corners.length; n += 3) {
      const [a, b, c] = corners.slice(n, n + 3).map((corner) => points[corner])
      const face = side.subVectors(b, a).cross(other.subVectors(c, a))
      for (const point of [a, b, c]) {
        const key = keyOf(point)
        sums.set(key, (sums.get(key) ?? new Vector3()).add(face))
      }
    }
  for (const { primitive, points, back } of parts) {
    const normals = points.flatMap((point) =>
      (sums.get(keyOf(point)) ?? new Vector3(0, 1, 0)).clone().transformDirection(back).toArray(),
    )
    primitive.setAttribute(
      'NORMAL',
      document
        .createAccessor()
        .setBuffer(document.getRoot().listBuffers()[0])
        .setType('VEC3')
        .setArray(new Float32Array(normals)),
    )
  }
}

/**
 * Throws away what is outside of a range of the still model, such as { y: [0, null] } to drop all
 * that is under the floor. A triangle stays if any of its corners is inside.
 */
export function cut(document, range) {
  const point = new Vector3()
  const inside = (corner) =>
    ['x', 'y', 'z'].every((axis) => {
      const [low, high] = range[axis] ?? []
      return point.copy(corner)[axis] >= (low ?? -Infinity) && point[axis] <= (high ?? Infinity)
    })
  for (const { node, primitive } of primitivesOf(document)) {
    const place = new Matrix4().fromArray(node.getWorldMatrix())
    const at = primitive.getAttribute('POSITION')
    const index = primitive.getIndices()
    const corners = Array.from({ length: trianglesOf(primitive) * 3 }, (_, n) =>
      index ? index.getScalar(n) : n,
    )
    const good = new Set()
    for (let n = 0; n < at.getCount(); n++)
      if (inside(new Vector3(...at.getElement(n, [])).applyMatrix4(place))) good.add(n)
    const kept = corners.filter((_, n) => {
      const first = n - (n % 3)
      return [0, 1, 2].some((corner) => good.has(corners[first + corner]))
    })
    if (kept.length < corners.length) setTriangles(document, primitive, kept)
  }
  removeEmpty(document)
}

/**
 * Lays on the floor a tail that hangs straight under the feet, in files without bones: what is under
 * a height of the still model turns backwards along an arc, and goes on flat. wide: how far from the
 * middle it can be, to leave the legs alone.
 */
export function bend(document, { under, radius, z = 0, wide = Infinity }) {
  const arc = (radius * Math.PI) / 2
  const point = new Vector3()
  let bent = 0
  for (const { node, primitive } of primitivesOf(document)) {
    const place = new Matrix4().fromArray(node.getWorldMatrix())
    const back = place.clone().invert()
    const [at, normal] = ['POSITION', 'NORMAL'].map((name) => primitive.getAttribute(name)?.clone())
    for (let n = 0; n < at.getCount(); n++) {
      point.fromArray(at.getElement(n, [])).applyMatrix4(place)
      const depth = under - point.y
      if (depth <= 0 || Math.max(Math.abs(point.x), Math.abs(point.z - z)) > wide) continue
      bent++
      const angle = Math.min(1, depth / arc) * (Math.PI / 2)
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)]
      const front = point.z - z
      point.y = under - radius * sin - front * sin
      point.z = z - radius * (1 - cos) + front * cos - Math.max(0, depth - arc)
      at.setElement(n, point.applyMatrix4(back).toArray())
      if (!normal) continue
      point.fromArray(normal.getElement(n, [])).transformDirection(place)
      point.set(point.x, point.y * cos - point.z * sin, point.y * sin + point.z * cos)
      normal.setElement(n, point.transformDirection(back).toArray())
    }
    primitive.setAttribute('POSITION', at).setAttribute('NORMAL', normal ?? null)
  }
  if (bent === 0) throw new Error(`It has nothing under ${under}`)
}

/** The points of the triangles, one after the other */
const cornersOf = (primitive) => {
  const index = primitive.getIndices()
  return Array.from({ length: trianglesOf(primitive) * 3 }, (_, n) =>
    index ? index.getScalar(n) : n,
  )
}

/**
 * Splits triangles until no side is longer than `step`: a straight tail has almost no points, and
 * could not be bent. depths: how far along the tail is each point, or null for what is not of it, that
 * is left alone. Both triangles of a side split it at the same point, so no crack opens. Gives the
 * depths with those of the new points.
 */
export function refine(document, primitive, depths, step) {
  const names = primitive.listSemantics()
  const accessors = names.map((name) => primitive.getAttribute(name))
  const points = accessors.map((one) =>
    Array.from({ length: one.getCount() }, (_, n) => one.getElement(n, [])),
  )
  const all = [...depths]
  const middles = new Map()
  const middle = (a, b) => {
    const key = a < b ? `${a} ${b}` : `${b} ${a}`
    if (!middles.has(key)) {
      middles.set(key, all.length)
      all.push((all[a] + all[b]) / 2)
      points.forEach((list, at) => {
        // The numbers of two bones have no middle
        const mixed = names[at].startsWith('JOINTS')
        list.push(list[a].map((one, axis) => (mixed ? one : (one + list[b][axis]) / 2)))
      })
    }
    return middles.get(key)
  }
  const long = ([a, b]) => (all[a] === null || all[b] === null ? 0 : Math.abs(all[a] - all[b]))
  const corners = cornersOf(primitive)
  const [left, done] = [[], []]
  for (let n = 0; n < corners.length; n += 3) left.push(corners.slice(n, n + 3))
  while (left.length) {
    const [a, b, c] = left.pop()
    const sides = [
      [a, b, c],
      [b, c, a],
      [c, a, b],
    ]
    const [one, other, third] = sides.reduce((most, side) =>
      long(side) > long(most) ? side : most,
    )
    if (long([one, other]) <= step) {
      done.push(a, b, c)
      continue
    }
    const half = middle(one, other)
    left.push([one, half, third], [half, other, third])
  }
  if (middles.size === 0) return all
  names.forEach((name, n) => {
    const flat = points[n].flat()
    const isJoint = name.startsWith('JOINTS')
    const array = isJoint ? new Uint16Array(flat) : new Float32Array(flat)
    primitive.setAttribute(name, accessors[n].clone().setNormalized(false).setArray(array))
  })
  setTriangles(document, primitive, done)
  return all
}

/**
 * Lifts a straight tail along an arc, in files without bones: what is behind a point of the still
 * model goes up by `up` degrees, on a circle of `radius`, and straight on after it. The point is
 * [y, z], the middle of the tail where it starts. tilt: how many degrees the tail falls in the file.
 * wide: how far from the middle it can be, to leave the wings alone.
 */
export function curl(document, { from: [y, z], radius, up, tilt = 0, wide = Infinity }) {
  const top = (up * Math.PI) / 180
  const arc = radius * top
  const level = new Matrix4().makeRotationX((tilt * Math.PI) / 180)
  const start = new Matrix4().makeTranslation(0, y, z).multiply(level)
  const [point, moved] = [new Vector3(), new Set()]
  for (const { node, primitive } of primitivesOf(document)) {
    if (moved.has(primitive)) continue
    moved.add(primitive)
    // Seen from the start of the tail, that goes along -z
    const place = start.clone().invert().multiply(new Matrix4().fromArray(node.getWorldMatrix()))
    const back = place.clone().invert()
    const spots = primitive.getAttribute('POSITION')
    const depths = Array.from({ length: spots.getCount() }, (_, n) =>
      Math.max(0, -point.fromArray(spots.getElement(n, [])).applyMatrix4(place).z),
    )
    refine(document, primitive, depths, radius / 3)
    const [at, normal] = ['POSITION', 'NORMAL'].map((name) => primitive.getAttribute(name)?.clone())
    for (let n = 0; n < at.getCount(); n++) {
      point.fromArray(at.getElement(n, [])).applyMatrix4(place)
      const depth = -point.z
      if (depth <= 0 || Math.abs(point.x) > wide) continue
      const angle = Math.min(1, depth / arc) * top
      const rest = Math.max(0, depth - arc)
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)]
      const high = point.y
      point.y = radius * (1 - cos) + rest * sin + high * cos
      point.z = -radius * sin - rest * cos + high * sin
      at.setElement(n, point.applyMatrix4(back).toArray())
      if (!normal) continue
      point.fromArray(normal.getElement(n, [])).transformDirection(place)
      point.set(point.x, point.y * cos - point.z * sin, point.y * sin + point.z * cos)
      normal.setElement(n, point.transformDirection(back).toArray())
    }
    primitive.setAttribute('POSITION', at).setAttribute('NORMAL', normal ?? null)
  }
}

/** Six times the volume inside of a part: under zero when its triangles look inwards */
function volumeOf(primitive, corners) {
  const at = primitive.getAttribute('POSITION')
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
  let volume = 0
  for (let n = 0; n < corners.length; n += 3) {
    ;[a, b, c].forEach((one, corner) => one.fromArray(at.getElement(corners[n + corner], [])))
    volume += a.dot(b.cross(c))
  }
  return volume
}

/**
 * Turns a shell of plasma around a body into the line that surrounds it in the pictures: only its
 * inner side is drawn, so what is in front of the body is not. parts: { name: '#rrggbb' }
 */
export function outlineParts(document, parts) {
  for (const [part, colour] of Object.entries(parts)) {
    const primitive = partNamed(document, part)
    const corners = cornersOf(primitive)
    if (volumeOf(primitive, corners) > 0)
      setTriangles(
        document,
        primitive,
        corners.map((_, n) => corners[n + 2 - 2 * (n % 3)]),
      )
    // The stage makes new normals, that look where its triangles do
    primitive.setAttribute('NORMAL', null).setAttribute('COLOR_0', null)
    primitive.setMaterial(
      document
        .createMaterial(part)
        .setBaseColorFactor([...new Color(colour).toArray(), 1])
        .setDoubleSided(false),
    )
  }
}

/** parts: { name: '#rrggbb' }, the light that a part gives of its own */
export function glowParts(document, parts) {
  for (const [part, colour] of Object.entries(parts)) {
    const primitive = partNamed(document, part)
    const material = primitive.getMaterial().clone().setEmissiveTexture(null)
    primitive.setMaterial(material.setEmissiveFactor(new Color(colour).toArray()))
  }
}

/** parts: { name: opacity }, for veils and crystals that were saved as solid */
export function fadeParts(document, parts) {
  for (const [part, opacity] of Object.entries(parts)) {
    const primitive = partNamed(document, part)
    primitive.setMaterial(primitive.getMaterial().clone().setAlphaMode('BLEND').setAlpha(opacity))
  }
}

/** Throws away the loose pieces that fit whole inside a box, [[x, y, z], [x, y, z]] of the still model */
export function dropPieces(document, [low, high]) {
  let dropped = 0
  for (const { node, primitive } of primitivesOf(document)) {
    const place = new Matrix4().fromArray(node.getWorldMatrix())
    const at = primitive.getAttribute('POSITION')
    const points = Array.from({ length: at.getCount() }, (_, n) =>
      new Vector3(...at.getElement(n, [])).applyMatrix4(place).toArray(),
    )
    const inside = points.map((point) =>
      point.every((n, axis) => n >= low[axis] && n <= high[axis]),
    )
    const pieces = piecesOf(primitive, points)
    const outside = new Set(pieces.filter((_, n) => !inside[n]))
    const index = Array.from(primitive.getIndices().getArray())
    const kept = index.filter((n) => outside.has(pieces[n]))
    if (kept.length === index.length) continue
    dropped++
    setTriangles(document, primitive, kept)
  }
  if (dropped === 0) throw new Error('It has no loose piece there')
  removeEmpty(document)
}

/** The number of the piece each point belongs to. Points in the same place are the same one. */
function piecesOf(primitive, points) {
  const parent = points.map((_, n) => n)
  const find = (n) => {
    while (parent[n] !== n) n = parent[n] = parent[parent[n]]
    return n
  }
  const join = (a, b) => (parent[find(a)] = find(b))
  const size = Math.max(...points.flat().map(Math.abs))
  const places = new Map()
  points.forEach((point, n) => {
    const place = point.map((one) => Math.round((one / size) * 1e5)).join()
    if (places.has(place)) join(n, places.get(place))
    else places.set(place, n)
  })
  const index = primitive.getIndices().getArray()
  for (let n = 0; n < index.length; n += 3) {
    join(index[n], index[n + 1])
    join(index[n], index[n + 2])
  }
  return parent.map((_, n) => find(n))
}

const setTriangles = (document, primitive, corners) =>
  primitive.setIndices(
    document
      .createAccessor()
      .setBuffer(document.getRoot().listBuffers()[0])
      .setType('SCALAR')
      .setArray(new Uint32Array(corners)),
  )

const removeEmpty = (document) =>
  drop(
    document,
    primitivesOf(document)
      .filter(({ primitive }) => trianglesOf(primitive) === 0)
      .reverse(),
  )

/** Value of an animated property at a time, as glTF defines it */
export function valueAt(times, values, size, kind, time) {
  if (kind === 'CUBICSPLINE') throw new Error('Curved animations are not supported')
  const read = (at) => Array.from(values.slice(at * size, (at + 1) * size))
  const next = times.findIndex((one) => one > time)
  if (next === 0) return read(0)
  if (next < 0) return read(times.length - 1)
  const [a, b] = [read(next - 1), read(next)]
  if (kind === 'STEP') return a
  const t = (time - times[next - 1]) / (times[next] - times[next - 1])
  return mix(a, b, t)
}

/** Only turns have four numbers */
const mix = (a, b, t) =>
  a.length === 4
    ? new Quaternion(...a).slerp(new Quaternion(...b), t).toArray()
    : a.map((n, at) => n + (b[at] - n) * t)

const readSampler = (sampler) => {
  const times = sampler.getInput().getArray()
  const values = sampler.getOutput()
  const flat = Float32Array.from({ length: values.getCount() * values.getElementSize() })
  const size = values.getElementSize()
  for (let at = 0; at < values.getCount(); at++) flat.set(values.getElement(at, []), at * size)
  return {
    times,
    flat,
    size,
    at: (time) => valueAt(times, flat, size, sampler.getInterpolation(), time),
  }
}

/** Shiny files repeat the clips of the normal ones, sometimes with another prefix */
const action = (name) =>
  name
    .split('|')
    .findLast((part) => !/^Base La/.test(part))
    ?.replace(/^pm\d{4}_\d\d_\d\d_/, '')

export function findClip(document, name) {
  const clips = document.getRoot().listAnimations()
  const same = clips.find((one) => one.getName() === name)
  const clip = same ?? clips.find((one) => action(one.getName()) === action(name))
  if (!clip) throw new Error(`It has no clip ${name}`)
  return clip
}

/** Leaves the model standing as it is at a moment of a clip */
export function freeze(document, { clip, at }) {
  for (const channel of findClip(document, clip).listChannels()) {
    const [node, path] = [channel.getTargetNode(), channel.getTargetPath()]
    const value = readSampler(channel.getSampler()).at(at)
    if (path === 'translation') node?.setTranslation(value)
    if (path === 'rotation') node?.setRotation(value)
    if (path === 'scale') node?.setScale(value)
  }
}

const RATE = 30
/** Seconds in which a piece of a clip goes back to its first pose, so that it has no jump */
const RETURN = 0.4

/** Times of the samples of a piece, the last one exactly at its end */
export const sampleTimes = ([from, to]) =>
  Array.from({ length: Math.round((to - from) * RATE) + 1 }, (_, at) =>
    Math.min(from + at / RATE, to),
  )

/** Keeps one clip, or a piece of it that loops, with the name `as`. Without one, none is kept. */
export function keepClip(document, name, piece, as = name) {
  const clip = name && findClip(document, name).setName(as)
  for (const animation of document.getRoot().listAnimations()) {
    if (animation === clip) continue
    // Its samplers would stay, and with them all their numbers
    for (const part of [...animation.listChannels(), ...animation.listSamplers()]) part.dispose()
    animation.dispose()
  }
  if (!clip || !piece) return
  const buffer = document.getRoot().listBuffers()[0]
  const times = sampleTimes(piece)
  const [from, to] = piece
  const input = document
    .createAccessor()
    .setBuffer(buffer)
    .setArray(Float32Array.from(times, (time) => time - from))
  for (const sampler of clip.listSamplers()) {
    const { size, at } = readSampler(sampler)
    const first = at(from)
    const values = times.flatMap((time) => {
      const back = Math.max(0, 1 - (to - time) / RETURN)
      return mix(at(time), first, back * back * (3 - 2 * back))
    })
    const output = document
      .createAccessor()
      .setBuffer(buffer)
      .setType({ 1: 'SCALAR', 3: 'VEC3', 4: 'VEC4' }[size])
      .setArray(Float32Array.from(values))
    sampler.setInput(input).setOutput(output).setInterpolation('LINEAR')
  }
}
