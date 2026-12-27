import { describe, expect, it } from 'vitest'
import { realScale, startScale } from './arSize'
import { farEnough, isFloor, lightOf, onFloor, standAt, Touches, Visit } from './visit'

const pose = (up: number, y: number) => {
  const matrix = new Float32Array(16)
  matrix[5] = up
  matrix[13] = y
  return matrix
}
const DOWN = { origin: { x: 0, y: 1.4, z: 0 }, way: { x: 0, y: -1, z: -1 } }

describe('the floor', () => {
  it('is flat and under the phone', () => {
    expect(isFloor(pose(1, 0), 1.4)).toBe(true)
    // A wall, a ceiling, and a shelf in front of the eyes
    expect(isFloor(pose(0.1, 0), 1.4)).toBe(false)
    expect(isFloor(pose(1, 2.4), 1.4)).toBe(false)
    expect(isFloor(pose(-1, 0), 1.4)).toBe(false)
    expect(isFloor(pose(1, 1.3), 1.4)).toBe(false)
  })

  it('is touched where the finger points, and never over the horizon', () => {
    expect(onFloor(DOWN, 0)).toEqual({ x: 0, y: 0, z: -1.4 })
    expect(onFloor({ ...DOWN, way: { x: 0, y: 0.2, z: -1 } }, 0)).toBeNull()
    expect(onFloor({ ...DOWN, way: { x: 0, y: -0.001, z: -1 } }, 0)).toBeNull()
  })
})

describe('where it stands', () => {
  it('is where it was touched when it is of the size of a room', () => {
    const size = { height: 1.7, wide: 1.9, deep: 1 }
    expect(farEnough(size)).toBe(0)
    const spot = { x: 0.5, y: 0, z: -1 }
    expect(standAt(spot, { x: 0, y: 1.4, z: 0 }, 0)).toEqual(spot)
  })

  it('is so far that a giant can be seen, on the same side', () => {
    const away = farEnough({ height: 28, wide: 24, deep: 10 })
    // Its top less than 50 degrees up, and nobody inside it
    expect(Math.atan2(28 - 1.4, away)).toBeLessThan((50 * Math.PI) / 180)
    expect(away).toBeGreaterThan(5)
    const at = standAt({ x: 1, y: -1, z: -1 }, { x: 0, y: 0.4, z: 0 }, away)
    expect(Math.hypot(at.x, at.z)).toBeCloseTo(away)
    expect(at.x).toBeCloseTo(-at.z)
    expect(at.y).toBe(-1)
  })

  it('goes away little by little as it grows', () => {
    let last = 0
    for (let s = 0.1; s < 30; s += 0.05) {
      const away = farEnough({ height: s, wide: s, deep: s / 2 })
      expect(away).toBeGreaterThanOrEqual(last)
      expect(away - last).toBeLessThan(0.3)
      last = away
    }
  })
})

describe('Touches', () => {
  it('knows a tap from a finger that stays or moves', () => {
    const touches = new Touches()
    touches.down('a', 0, 0, 0)
    expect(touches.up('a', 200)).toBe(true)
    touches.down('a', 0, 0, 0)
    expect(touches.up('a', 900)).toBe(false)
    touches.down('a', 0, 0, 0)
    touches.move('a', 0.3, 0)
    expect(touches.up('a', 200)).toBe(false)
  })

  it('turns with one finger, once it has really moved', () => {
    const touches = new Touches()
    touches.down('a', 0, 0, 0)
    expect(touches.move('a', 0.02, 0)).toEqual({ turn: 0, grow: 1 })
    expect(touches.move('a', 0.2, 0).turn).toBeGreaterThan(0.2)
    expect(touches.move('a', 0.1, 0).turn).toBeLessThan(0)
  })

  it('changes the size with two, and none of them is a tap nor turns it', () => {
    const touches = new Touches()
    touches.down('a', -0.1, 0, 0)
    touches.down('b', 0.1, 0, 20)
    expect(touches.move('b', 0.3, 0)).toEqual({ turn: 0, grow: 2 })
    expect(touches.up('b', 100)).toBe(false)
    expect(touches.move('a', 0.5, 0)).toEqual({ turn: 0, grow: 1 })
    expect(touches.up('a', 120)).toBe(false)
    // And the next one starts again
    touches.down('c', 0, 0, 200)
    expect(touches.up('c', 260)).toBe(true)
  })
})

describe('lightOf', () => {
  it('follows the light of the room without ever leaving it black or burnt', () => {
    const dark = lightOf({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 })
    expect(dark.intensity).toBeGreaterThan(0.5)
    // It never comes from under the floor
    expect(dark.from.y).toBeGreaterThan(0.4)
    const sun = lightOf({ x: 90, y: 80, z: 60 }, { x: 1, y: 1, z: 0 })
    expect(sun.intensity).toBeLessThan(4)
    expect(sun.color[0]).toBe(1)
    expect(sun.color[2]).toBeLessThan(1)
  })
})

describe('Visit', () => {
  const PIKACHU = { metres: 0.4, height: 1.5, wide: 1.2, deep: 1, long: false }
  const GIANT = { metres: 28, height: 8, wide: 7, deep: 3, long: false }
  const EYE = { x: 0, y: 1.4, z: 0 }
  const FLOOR = { x: 0, y: 0, z: -1.2 }
  const run = (visit: Visit, seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) visit.tick(1 / 60, false)
  }
  const placed = (body = PIKACHU) => {
    const visit = new Visit(body)
    visit.see(FLOOR)
    visit.tap(DOWN, EYE)
    return visit
  }

  it('looks for the floor, aims, arrives and stays', () => {
    const visit = new Visit(PIKACHU)
    expect(visit.phase).toBe('searching')
    expect(visit.tap(DOWN, EYE)).toBe(false)
    visit.see(FLOOR)
    expect(visit.phase).toBe('aiming')
    visit.see(null)
    expect(visit.phase).toBe('searching')
    visit.see(FLOOR)
    expect(visit.tap(DOWN, EYE)).toBe(true)
    expect(visit.phase).toBe('arriving')
    expect(visit.place).toEqual(FLOOR)
    expect(visit.presence).toBe(0)
    run(visit, 0.6)
    expect(visit.presence).toBe(1)
    expect(visit.colour).toBeLessThan(1)
    run(visit, 2)
    expect(visit.phase).toBe('there')
    expect(visit.colour).toBe(1)
  })

  it('says that the floor takes long only when it does', () => {
    const visit = new Visit(PIKACHU)
    run(visit, 5)
    expect(visit.slow).toBe(false)
    run(visit, 6)
    expect(visit.slow).toBe(true)
  })

  it('is at its real size and looks at whoever placed it', () => {
    const visit = placed()
    expect(visit.scale).toBe(realScale(PIKACHU))
    expect(visit.ratio).toBeCloseTo(1)
    expect(visit.yaw).toBeCloseTo(0)
    const side = new Visit(PIKACHU)
    side.see({ x: -2, y: 0, z: 0 })
    side.tap(DOWN, EYE)
    expect(side.yaw).toBeCloseTo(Math.PI / 2)
  })

  it('goes where it is touched again, without another scan', () => {
    const visit = placed()
    run(visit, 3)
    visit.tap({ ...DOWN, way: { x: 1, y: -1, z: -1 } }, EYE)
    expect(visit.phase).toBe('there')
    run(visit, 2)
    expect(visit.place.x).toBeCloseTo(1.4)
    expect(visit.place.z).toBeCloseTo(-1.4)
    // A touch at the sky says nothing
    visit.tap({ ...DOWN, way: { x: 0, y: 1, z: -1 } }, EYE)
    run(visit, 1)
    expect(visit.place.x).toBeCloseTo(1.4)
  })

  it('starts a giant as a miniature, takes it far to see it whole, and back', () => {
    const visit = placed(GIANT)
    run(visit, 3)
    expect(visit.scale).toBe(startScale(GIANT))
    expect(visit.place).toEqual(FLOOR)
    visit.resize('real', EYE)
    run(visit, 4)
    expect(visit.ratio).toBeCloseTo(1)
    expect(-visit.place.z).toBeGreaterThan(24)
    visit.resize('miniature', EYE)
    run(visit, 4)
    expect(visit.place.z).toBeCloseTo(FLOOR.z)
    expect(visit.scale).toBeCloseTo(startScale(GIANT))
  })

  it('stays at its real size when two fingers end near it', () => {
    const visit = placed()
    run(visit, 3)
    visit.touch({ turn: 0.5, grow: 1.02 }, EYE)
    expect(visit.yaw).toBeCloseTo(0.5)
    visit.settle()
    expect(visit.ratio).toBeCloseTo(1)
    visit.touch({ turn: 0, grow: 2 }, EYE)
    visit.settle()
    expect(visit.ratio).toBeCloseTo(2, 0)
  })

  it('does not move by itself with reduced motion', () => {
    const visit = placed(GIANT)
    visit.tick(1 / 60, true)
    expect(visit.phase).toBe('there')
    visit.resize('real', EYE)
    visit.tick(1 / 60, true)
    expect(visit.ratio).toBeCloseTo(1)
  })
})
