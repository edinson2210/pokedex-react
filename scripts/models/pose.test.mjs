import { Document } from '@gltf-transform/core'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import {
  armTurn,
  findArms,
  fitBones,
  lowerArms,
  lowerLimbs,
  moveNamed,
  plainName,
  restBones,
  tieChains,
  turnNamed,
} from './pose.mjs'

/** A body with its arms spread, as most files come */
function spread(suffix = '') {
  const document = new Document()
  const body = document.createNode('Spine')
  document.createScene().addChild(body)
  for (const [side, x] of [
    ['L', 1],
    ['R', -1],
  ]) {
    const [upper, fore, hand] = ['Arm', 'ForeArm', 'Hand'].map((bone) =>
      document.createNode(`${side}${bone}${suffix}`).setTranslation([x, 0, 0]),
    )
    body.addChild(upper.addChild(fore.addChild(hand)))
  }
  return document
}

const place = (document, name) =>
  document
    .getRoot()
    .listNodes()
    .find((node) => node.getName() === name)
    .getWorldTranslation()

const expectPlace = (document, name, expected) =>
  place(document, name).forEach((n, axis) => expect(n, name).toBeCloseTo(expected[axis], 5))

describe('names of the bones', () => {
  it('forgets the numbers that the converters add', () => {
    expect(['LArm', '057 LArm', 'LArm_12', 'LArm_012', 'trLArm'].map(plainName)).toEqual(
      Array(5).fill('larm'),
    )
    expect(plainName('ValveBiped.Bip01_L_Upperarm_7')).toBe('l_upperarm')
    expect(plainName('left_arm_01')).toBe('left_arm_01')
    expect(plainName('left_arm_01_34')).toBe('left_arm_01')
  })

  it('finds both arms, or none', () => {
    const names = ['left_arm_01_3', 'left_arm_02_4', 'left_hand_5']
    const right = names.map((name) => name.replace('left', 'right'))
    expect(findArms([...names, ...right])).toEqual([
      { upper: 'left_arm_01_3', fore: 'left_arm_02_4', hand: 'left_hand_5' },
      { upper: 'right_arm_01_3', fore: 'right_arm_02_4', hand: 'right_hand_5' },
    ])
    expect(findArms(names)).toBeNull()
    expect(findArms(['Bone_1', 'LWing', 'RWing'])).toBeNull()
  })
})

it('turns an arm down on its own side', () => {
  for (const side of [1, -1]) {
    const arm = new Vector3(side, 0.2, 0.3).applyQuaternion(
      armTurn([0, 0, 0], [side, 0.2, 0.3], 60),
    )
    expect(MathUtils.radToDeg(Math.asin(-arm.y / arm.length()))).toBeCloseTo(60, 4)
    expect(Math.sign(arm.x)).toBe(side)
  }
})

describe('poses', () => {
  it('lowers both arms from the shoulders, without stretching them', () => {
    const document = spread('_01')
    lowerArms(document, { down: 60 })
    expectPlace(document, 'LArm_01', [1, 0, 0])
    expectPlace(document, 'LHand_01', [2, -Math.sqrt(3), 0])
    expectPlace(document, 'RHand_01', [-2, -Math.sqrt(3), 0])
  })

  it('refuses a model without arms', () => {
    const document = new Document()
    document.createScene().addChild(document.createNode('Head'))
    expect(() => lowerArms(document, { down: 60 })).toThrow('no arms')
  })

  it('turns and moves a bone with all that hangs from it, along the axes of the world', () => {
    const document = spread()
    turnNamed(document, { LForeArm: [0, 0, -90] })
    expectPlace(document, 'LHand', [2, -1, 0])
    moveNamed(document, { LForeArm: [0, 0.5, 0] })
    expectPlace(document, 'LHand', [2, -0.5, 0])
    expectPlace(document, 'RHand', [-3, 0, 0])
    expect(() => turnNamed(document, { Tail: [0, 0, 1] })).toThrow('no bone Tail')
  })
})

/** A straight limb along x with points only at its ends, tied to the first and the last bone */
function limb(names, length) {
  const document = new Document()
  document.createBuffer()
  const accessor = (type, array) => document.createAccessor().setType(type).setArray(array)
  const bones = names.map((name, n) => document.createNode(name).setTranslation([n ? 1 : 0, 0, 0]))
  bones.reduce((parent, bone) => (parent.addChild(bone), bone))
  const last = names.length - 1
  const primitive = document
    .createPrimitive()
    .setAttribute(
      'POSITION',
      accessor('VEC3', new Float32Array([0, 0, 0, 0, 0.1, 0, length, 0, 0])),
    )
    .setAttribute(
      'JOINTS_0',
      accessor('VEC4', new Uint16Array([0, 0, 0, 0, 0, 0, 0, 0, last, 0, 0, 0])),
    )
    .setAttribute(
      'WEIGHTS_0',
      accessor('VEC4', new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0])),
    )
    .setIndices(accessor('SCALAR', new Uint16Array([0, 1, 2])))
  const inverse = names.flatMap((_, n) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -n, 0, 0, 1])
  const skin = document
    .createSkin()
    .setInverseBindMatrices(accessor('MAT4', new Float32Array(inverse)))
  for (const bone of bones) skin.addJoint(bone)
  const mesh = document.createMesh().addPrimitive(primitive)
  document
    .createScene()
    .addChild(bones[0])
    .addChild(document.createNode('Limb').setMesh(mesh).setSkin(skin))
  return { document, primitive, skin }
}

describe('skeletons that came wrong', () => {
  it('gives a long limb points for each of its bones', () => {
    const names = ['A', 'B', 'C', 'D']
    const { document, primitive } = limb(names, 3)
    tieChains(document, [{ part: 'Limb#0', bones: names }])
    const [joints, weights] = ['JOINTS_0', 'WEIGHTS_0'].map((name) => primitive.getAttribute(name))
    const used = new Set()
    for (let n = 0; n < joints.getCount(); n++) {
      const shares = weights.getElement(n, [])
      expect(shares.reduce((sum, one) => sum + one, 0)).toBeCloseTo(1, 5)
      joints.getElement(n, []).forEach((joint, slot) => shares[slot] > 0.4 && used.add(joint))
    }
    expect([...used].sort()).toEqual([0, 1, 2, 3])
    expect(() => tieChains(document, [{ part: 'Limb#0', bones: ['Z'] }])).toThrow('no bone Z')
  })

  it('puts back the bones that lost their place', () => {
    const { document } = limb(['A', 'B', 'C'], 2)
    moveNamed(document, { B: [0, 3, 0] })
    restBones(document)
    expectPlace(document, 'B', [1, 0, 0])
    expectPlace(document, 'C', [2, 0, 0])
  })

  it('makes a skeleton as big as its skin, that stays where it was', () => {
    const { document, skin } = limb(['A', 'B'], 1)
    const seen = () => {
      const world = new Matrix4().fromArray(skin.listJoints()[1].getWorldMatrix())
      const inverse = skin.getInverseBindMatrices().getElement(1, [])
      return new Vector3(1, 2, 3).applyMatrix4(world.multiply(new Matrix4().fromArray(inverse)))
    }
    const before = seen()
    fitBones(document, 0.5)
    expectPlace(document, 'B', [0.5, 0, 0])
    expect(seen().distanceTo(before)).toBeCloseTo(0, 5)
  })
})

it('lowers the arms of a file without bones, and leaves its body alone', () => {
  const document = new Document()
  document.createBuffer()
  const points = [0.5, 0, 0, 3, 0, 0, -3, 0, 0, 3, 5, 0]
  const primitive = document
    .createPrimitive()
    .setAttribute(
      'POSITION',
      document.createAccessor().setType('VEC3').setArray(new Float32Array(points)),
    )
  const mesh = document.createMesh().addPrimitive(primitive)
  document.createScene().addChild(document.createNode('Body').setMesh(mesh))
  lowerLimbs(document, { from: 1, at: 0, y: [-1, 1], soft: 0.5, down: 90 })
  const at = primitive.getAttribute('POSITION')
  const expected = [
    [0.5, 0, 0],
    [1, -2, 0],
    [-1, -2, 0],
    [3, 5, 0],
  ]
  expected.forEach((place, n) =>
    at.getElement(n, []).forEach((one, axis) => expect(one).toBeCloseTo(place[axis], 5)),
  )
  expect(() => lowerLimbs(document, { from: 9, at: 0, soft: 1, down: 9 })).toThrow('farther than 9')
})
