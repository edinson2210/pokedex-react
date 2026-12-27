// Changes how a model stands by turning the bones of its skeleton. Its skin follows them on its own.
import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'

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
