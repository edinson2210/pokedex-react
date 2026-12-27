// Changes how a model stands by turning the bones of its skeleton. Its skin follows them on its own.
import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { partNamed, refine } from './edit.mjs'

const DOWN = new Vector3(0, -1, 0)

/**
 * The usual names of the bones of an arm in the files of the games, with the numbers that the
 * converters add: "LArm", "057 LArm", "left_arm_01_34", "ValveBiped.Bip01_L_Upperarm_12".
 * Not "Wing": those look better spread.
 */
const BONES = [
  { upper: '{S}Arm', fore: '{S}ForeArm', hand: '{S}Hand', sides: ['L', 'R'] },
  { upper: '{S}Arm1', fore: '{S}Arm2', hand: '{S}Hand', sides: ['L', 'R'] },
  { upper: '{S}_arm_01', fore: '{S}_arm_02', hand: '{S}_hand', sides: ['left', 'right'] },
  { upper: '{S}_UpperArm', fore: '{S}_ForeArm', hand: '{S}_Hand', sides: ['L', 'R'] },
]

/**
 * "057 LArm_12" and "ValveBiped.Bip01_LArm" are "larm". So is "trLArm": an extra bone between an arm
 * and its parent, that takes the arm with it.
 */
export const plainName = (name) =>
  name
    .replace(/^\d+ /, '')
    .replace(/^ValveBiped\.Bip\d+_/i, '')
    .replace(/^tr(?=left|right|[LR][A-Z])/, '')
    .replace(/_0?\d{1,3}$/, (end, at, all) => (/_(arm|leg)_0\d$/i.test(all) ? end : ''))
    .toLowerCase()

/** The bones of both arms, or null when the names say nothing */
export function findArms(names) {
  const find = (pattern, side) => {
    const bone = pattern.replace('{S}', side).toLowerCase()
    const found = names.filter((name) => plainName(name) === bone)
    return found.find((name) => !name.startsWith('tr')) ?? found[0] ?? null
  }
  for (const { upper, fore, hand, sides } of BONES) {
    const arms = sides.map((side) => ({
      upper: find(upper, side),
      fore: find(fore, side),
      hand: find(hand, side),
    }))
    if (arms.every((arm) => arm.upper && (arm.fore || arm.hand))) return arms
  }
  return null
}

/**
 * The turn that leaves an arm pointing `degrees` under the horizon without changing the side it
 * points at, except for `forward`: degrees that it opens to the front.
 */
export function armTurn(shoulder, hand, degrees, forward = 0) {
  const from = new Vector3(...hand).sub(new Vector3(...shoulder)).normalize()
  const flat = new Vector3(from.x, 0, from.z).normalize()
  const side = Math.sign(flat.x) || 1
  flat.applyAxisAngle(DOWN, MathUtils.degToRad(forward) * side)
  const angle = MathUtils.degToRad(degrees)
  const to = flat.multiplyScalar(Math.cos(angle)).addScaledVector(DOWN, Math.sin(angle))
  return new Quaternion().setFromUnitVectors(from, to)
}

const nodesOf = (document) => document.getRoot().listNodes()
const placeOf = (node) => new Vector3(...node.getWorldTranslation())
const worldOf = (node) => new Matrix4().fromArray(node.getWorldMatrix())

/** Turns a node, and all that hangs from it, around a point of the world */
function turnAround(node, turn, pivot) {
  const world = new Matrix4()
    .makeTranslation(pivot)
    .multiply(new Matrix4().makeRotationFromQuaternion(turn))
    .multiply(new Matrix4().makeTranslation(pivot.clone().negate()))
    .multiply(worldOf(node))
  setWorld(node, world)
}

function setWorld(node, world) {
  const parent = node.getParentNode()
  const local = parent ? worldOf(parent).invert().multiply(world) : world
  const [place, spin, size] = [new Vector3(), new Quaternion(), new Vector3()]
  local.decompose(place, spin, size)
  node.setTranslation(place.toArray()).setRotation(spin.toArray()).setScale(size.toArray())
}

/** Some files repeat a bone in each of their skins, or keep all of them loose, without parents */
function turnBones(document, matches, turn, pivot) {
  const chosen = nodesOf(document).filter((node) => matches(node.getName()))
  const inside = (node) => {
    const parent = node.getParentNode()
    return parent !== null && (chosen.includes(parent) || inside(parent))
  }
  for (const node of chosen.filter((one) => !inside(one))) turnAround(node, turn, pivot)
}

/**
 * Lowers both arms of a model that stands with them spread.
 * arms: { down, forward?, elbow?, left?, right? } in degrees: how far under the horizon the arms
 * point, how much they open to the front, and how much the elbows bend forwards. left and right are
 * the names of [upper arm, forearm, hand] when they are not the usual ones.
 */
export function lowerArms(document, { down, forward = 0, elbow = 0, left, right }) {
  const names = nodesOf(document).map((node) => node.getName())
  const own = left && [left, right].map(([upper, fore, hand]) => ({ upper, fore, hand }))
  const arms = own ?? findArms(names)
  if (!arms) throw new Error('It has no arms with a known name')
  for (const arm of arms) {
    const find = (name) => nodesOf(document).find((node) => name && node.getName() === name)
    const same = (name) => {
      const plain = own ? name : plainName(name)
      return (other) => (own ? other : plainName(other)) === plain
    }
    const [upper, fore, hand] = [find(arm.upper), find(arm.fore), find(arm.hand)]
    if (!upper || !(fore ?? hand)) throw new Error(`It has no bone ${arm.upper}`)
    const shoulder = placeOf(upper)
    const end = placeOf(hand ?? fore)
    const turn = armTurn(shoulder.toArray(), end.toArray(), down, forward)
    const limb = [arm.upper, arm.fore, arm.hand].filter(Boolean).map(same)
    turnBones(document, (name) => limb.some((is) => is(name)), turn, shoulder)
    if (!elbow || !fore || !hand) continue
    const bend = new Quaternion().setFromAxisAngle(new Vector3(-1, 0, 0), MathUtils.degToRad(elbow))
    const isLower = [arm.fore, arm.hand].map(same)
    turnBones(document, (name) => isLower.some((is) => is(name)), bend, placeOf(fore))
  }
}

const AXES = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]

/** [x, y, z] in degrees around the axes of the world, in that order */
const turnOf = (degrees) =>
  degrees.reduce(
    (turn, one, axis) =>
      turn.premultiply(new Quaternion().setFromAxisAngle(AXES[axis], MathUtils.degToRad(one))),
    new Quaternion(),
  )

/** bones: { name: [x, y, z] }, turned one after the other */
export function turnNamed(document, bones) {
  for (const [name, degrees] of Object.entries(bones)) {
    const node = nodesOf(document).find((one) => one.getName() === name)
    if (!node) throw new Error(`It has no bone ${name}`)
    turnBones(document, (other) => other === name, turnOf(degrees), placeOf(node))
  }
}

/** Turns the whole model, for files that lie down or look to another side than their twin */
export function turnWhole(document, degrees) {
  for (const scene of document.getRoot().listScenes())
    for (const node of scene.listChildren()) turnAround(node, turnOf(degrees), new Vector3())
}

/** places: { name: [x, y, z] }, bones or parts moved along the axes of the world */
export function moveNamed(document, places) {
  for (const [name, by] of Object.entries(places)) {
    const node = nodesOf(document).find((one) => one.getName() === name)
    if (!node) throw new Error(`It has no part ${name}`)
    setWorld(node, new Matrix4().makeTranslation(...by).multiply(worldOf(node)))
  }
}

/**
 * Lowers the arms of a file without bones: all that is farther from the middle than `from`, between
 * the heights of `y`, turns around the shoulder, that is at `from` and `at`. It bends along `soft`, so
 * that the shoulder has no fold. down: degrees, and forward: how much it opens to the front after.
 */
export function lowerLimbs(
  document,
  { from, at, y = [-Infinity, Infinity], soft, down, forward = 0 },
) {
  const point = new Vector3()
  let moved = 0
  for (const node of nodesOf(document)) {
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const place = worldOf(node)
      const back = place.clone().invert()
      const [spots, normals] = ['POSITION', 'NORMAL'].map((name) =>
        primitive.getAttribute(name)?.clone(),
      )
      for (let n = 0; n < spots.getCount(); n++) {
        point.fromArray(spots.getElement(n, [])).applyMatrix4(place)
        const beyond = Math.abs(point.x) - from
        if (beyond <= 0 || point.y < y[0] || point.y > y[1]) continue
        moved++
        const side = Math.sign(point.x)
        const share = MathUtils.smoothstep(beyond, 0, soft)
        const turn = new Quaternion()
          .setFromAxisAngle(AXES[1], MathUtils.degToRad(-forward * side * share))
          .multiply(
            new Quaternion().setFromAxisAngle(AXES[2], MathUtils.degToRad(-down * side * share)),
          )
        const shoulder = new Vector3(from * side, at, 0)
        point.sub(shoulder).applyQuaternion(turn).add(shoulder).applyMatrix4(back)
        spots.setElement(n, point.toArray())
        if (!normals) continue
        point.fromArray(normals.getElement(n, [])).transformDirection(place)
        normals.setElement(n, point.applyQuaternion(turn).transformDirection(back).toArray())
      }
      primitive.setAttribute('POSITION', spots).setAttribute('NORMAL', normals ?? null)
    }
  }
  if (moved === 0) throw new Error(`It has nothing farther than ${from}`)
}

/**
 * Puts every bone where the skin was made for it, in files that lost the place of some. The first bone
 * stays, and tells how the whole skeleton is turned.
 */
export function restBones(document) {
  for (const skin of document.getRoot().listSkins()) {
    const inverse = skin.getInverseBindMatrices()
    const boundOf = (at) => new Matrix4().fromArray(inverse.getElement(at, []))
    const bones = skin.listJoints().map((node, at) => ({ node, at, depth: depthOf(node) }))
    // Parents first, since their children move with them
    bones.sort((a, b) => a.depth - b.depth)
    const place = worldOf(bones[0].node).multiply(boundOf(bones[0].at))
    for (const { node, at } of bones) setWorld(node, place.clone().multiply(boundOf(at).invert()))
  }
}

/**
 * Makes the skeleton as big as its skin, in files where they have another scale: standing still nobody
 * sees it, but the skin breaks when a bone turns. share: how big is the skin, for a skeleton of 1.
 */
export function fitBones(document, share) {
  for (const skin of document.getRoot().listSkins()) {
    const old = skin.getInverseBindMatrices()
    const joints = skin.listJoints()
    const bones = joints.map((node, at) => ({
      node,
      depth: depthOf(node),
      skin: worldOf(node).multiply(new Matrix4().fromArray(old.getElement(at, []))),
      world: worldOf(node).setPosition(placeOf(node).multiplyScalar(share)),
    }))
    for (const { node, world } of bones.toSorted((a, b) => a.depth - b.depth)) setWorld(node, world)
    const inverse = old.clone()
    bones.forEach(({ skin: seen, world }, at) =>
      inverse.setElement(at, world.clone().invert().multiply(seen).toArray()),
    )
    skin.setInverseBindMatrices(inverse)
  }
}

const depthOf = (node) => {
  const parent = node.getParentNode()
  return parent ? 1 + depthOf(parent) : 0
}

/**
 * Ties a straight limb to all of its bones. The files lost the points in the middle of long limbs, so
 * they could not be bent: this adds them back. chains: [{ part, bones: [names, from the body on] }]
 */
export function tieChains(document, chains) {
  for (const { part, bones } of chains) {
    const primitive = partNamed(document, part)
    const node = nodesOf(document).find((one) =>
      one.getMesh()?.listPrimitives().includes(primitive),
    )
    const skin = node.getSkin()
    const joints = skin.listJoints()
    const chain = bones.map((name) => {
      const at = joints.findIndex((joint) => joint.getName() === name)
      if (at < 0) throw new Error(`Its skin has no bone ${name}`)
      return at
    })
    const inverse = skin.getInverseBindMatrices()
    const places = chain.map((at) =>
      new Vector3().setFromMatrixPosition(
        new Matrix4().fromArray(inverse.getElement(at, [])).invert(),
      ),
    )
    const read = (name) => primitive.getAttribute(name)
    const [spots, owners, shares] = ['POSITION', 'JOINTS_0', 'WEIGHTS_0'].map(read)
    const depths = Array.from({ length: spots.getCount() }, (_, n) => {
      const own = owners.getElement(n, [])
      const part = shares.getElement(n, [])
      const inside = part.reduce((sum, one, slot) => sum + (chain.includes(own[slot]) ? one : 0), 0)
      return inside > 0.5 ? alongChain(places, new Vector3(...spots.getElement(n, []))) : null
    })
    const all = refine(document, primitive, depths, 0.34)
    const [joint, weight] = ['JOINTS_0', 'WEIGHTS_0'].map((name) => read(name).clone())
    const [newJoints, newWeights] = [joint, weight].map((one) =>
      Float32Array.from(
        { length: one.getCount() * 4 },
        (_, n) => one.getElement(n >> 2, [])[n % 4],
      ),
    )
    all.forEach((depth, n) => {
      if (depth === null) return
      const first = Math.min(Math.floor(depth), chain.length - 1)
      const next = Math.min(first + 1, chain.length - 1)
      // Each bone turns what goes after it, softly around its place
      const share = MathUtils.smoothstep(depth - first, 0.5, 1) * 0.5
      const before = Math.max(first - 1, 0)
      const back = 0.5 - MathUtils.smoothstep(depth - first, 0, 0.5) * 0.5
      newJoints.set([chain[first], chain[next], chain[before], 0], n * 4)
      newWeights.set([1 - share - back, share, back, 0], n * 4)
    })
    primitive.setAttribute('JOINTS_0', joint.setArray(new Uint16Array(newJoints)))
    primitive.setAttribute('WEIGHTS_0', weight.setNormalized(false).setArray(newWeights))
  }
}

/** How many bones of a chain are before a point, with decimals */
function alongChain(places, point) {
  let [best, least] = [0, Infinity]
  const near = new Vector3()
  for (let n = 0; n + 1 < places.length; n++) {
    const way = places[n + 1].clone().sub(places[n])
    const length = way.lengthSq() || 1e-9
    const share = MathUtils.clamp(near.copy(point).sub(places[n]).dot(way) / length, 0, 1)
    const away = near.copy(places[n]).addScaledVector(way, share).distanceToSquared(point)
    if (away < least - 1e-9) [best, least] = [n + share, away]
  }
  return best
}
