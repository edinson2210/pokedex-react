import { Document } from '@gltf-transform/core'
import { MathUtils, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { armTurn, findArms, lowerArms, moveNamed, plainName, turnNamed } from './pose.mjs'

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
