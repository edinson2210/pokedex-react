import { describe, expect, it } from 'vitest'
import {
  FARTHEST,
  between,
  farShot,
  firstDepth,
  lineUp,
  nearShot,
  realScales,
  sizeOf,
  standOn,
  Travel,
  unitsPerMetre,
} from './pair'
import type { Body, Free } from './pair'

const body = (metres: number, more: Partial<Body> = {}): Body => ({
  metres,
  long: false,
  height: 2,
  longest: 2,
  left: 0.8,
  right: 0.8,
  near: 0.6,
  leftZ: 0,
  rightZ: 0,
  top: 2,
  ...more,
})
const tall = (b: Body, scale: number) => sizeOf(b) * scale
/** Half of a wide window and of a phone, for the tangent of their lens */
const DESK: Free = { wide: 0.45, high: 0.22 }
const PHONE: Free = { wide: 0.17, high: 0.17 }

describe('the real scale', () => {
  const PAIRS = [
    ['Joltik and Eternamax', 0.1, 100],
    ['Joltik and Centiskorch', 0.1, 75],
    ['Pikachu and its gigamax', 0.4, 21],
    ['Snorlax and Munchlax', 2.1, 0.6],
    ['two equal ones', 1.7, 1.7],
  ] as const

  it.each(PAIRS)('keeps the ratio of %s, on any screen', (_, a, b) => {
    for (const free of [DESK, PHONE]) {
      const pair = [body(a), body(b, { height: 3, right: 2.5 })] as const
      const [first, second] = realScales(pair, free)
      expect(tall(pair[1], second) / tall(pair[0], first)).toBeCloseTo(b / a, 6)
    }
  })

  it('measures by the longest side whoever is measured by its length', () => {
    // Wailord: 2.4 times longer than high
    const whale = body(14.5, { long: true, height: 1, longest: 2.4 })
    expect(sizeOf(whale)).toBe(2.4)
    const [a, b] = realScales([whale, body(0.4)], DESK)
    expect((2.4 * a) / (2 * b)).toBeCloseTo(14.5 / 0.4, 6)
  })

  it('does not depend on the one that did not come', () => {
    const [none, alone] = realScales([null, body(1)], DESK)
    expect(none).toBe(0)
    expect(alone).toBeGreaterThan(0)
  })

  it('makes who is bigger look bigger in the world, too', () => {
    const shown = [0.1, 0.4, 1.7, 5, 14.5, 28, 100].map((m) => m * unitsPerMetre(m))
    expect(shown).toEqual([...shown].sort((a, b) => a - b))
    expect(Math.max(...shown)).toBeLessThanOrEqual(11)
  })

  it('counts with the child, so that showing it never changes the scale', () => {
    expect(unitsPerMetre(0.1)).toBe(unitsPerMetre(1.2))
  })
})

describe('lineUp', () => {
  const pair = [body(0.4), body(28, { left: 2, right: 3, near: 2 })] as const

  it('keeps the first at the left, without touching', () => {
    for (const [first, second] of [pair, [pair[1], pair[0]] as const]) {
      const scales = realScales([first, second], DESK)
      const { places } = lineUp([first, second], scales)
      const [a, b] = places
      expect(a!.x + a!.right).toBeLessThan(b!.x - b!.left)
    }
  })

  it('leaves the small one where the ground of every world is flat', () => {
    const { places } = lineUp(pair, realScales(pair, DESK))
    expect(Math.abs(places[0]!.x)).toBeLessThan(0.5)
  })

  it('leaves the child beside the small one, on the free side', () => {
    const scales = realScales(pair, DESK)
    const { places, child } = lineUp(pair, scales)
    expect(child.x + child.right).toBeLessThan(places[0]!.x - places[0]!.left)
    const back = lineUp([pair[1], pair[0]], [scales[1], scales[0]])
    expect(back.child.x - back.child.left).toBeGreaterThan(
      back.places[1]!.x + back.places[1]!.right,
    )
  })
})

describe('the camera', () => {
  const seen = (shot: ReturnType<typeof farShot>, x: number, y: number) => ({
    x: (x - shot.x) / shot.distance,
    y: (y - shot.y) / shot.distance,
  })

  it.each([
    ['a desk', DESK],
    ['a phone', PHONE],
  ])('sees both whole from afar, on %s, without leaving the world', (_, free) => {
    for (const [a, b] of [
      [0.1, 100],
      [0.4, 28],
      [2.1, 0.6],
      [0.1, 0.1],
    ]) {
      const pair = [body(a), body(b, { left: 2, right: 3, top: 2.6 })] as const
      const scales = realScales(pair, free)
      const line = lineUp(pair, scales)
      const shot = farShot(line, free, false)
      expect(shot.distance).toBeLessThanOrEqual(FARTHEST + 1e-6)
      for (const place of line.places) {
        const left = seen(shot, place!.x - place!.left, 0)
        const right = seen(shot, place!.x + place!.right, place!.top)
        expect(left.x).toBeGreaterThan(-free.wide)
        expect(right.x).toBeLessThan(free.wide)
        expect(left.y).toBeGreaterThan(-free.high)
        expect(right.y).toBeLessThan(free.high)
      }
    }
  })

  it('makes room for the child when it is there', () => {
    const pair = [body(0.4), body(0.3)] as const
    const line = lineUp(pair, realScales(pair, DESK))
    const shot = farShot(line, DESK, true)
    expect(seen(shot, line.child.x - line.child.left, 0).x).toBeGreaterThan(-DESK.wide)
    expect(seen(shot, 0, line.child.top).y).toBeLessThan(DESK.high)
  })

  it('goes from one to the other at an even pace for the eye', () => {
    const near = { x: 0, y: 0.01, distance: 0.05, azimuth: -1, elevation: 0 }
    const far = { x: 4, y: 5, distance: 20, azimuth: 0, elevation: 0.05 }
    expect(between(near, far, 0)).toEqual(near)
    expect(between(near, far, 1)).toEqual(far)
    const steps = [0, 0.25, 0.5, 0.75, 1].map((t) => between(near, far, t).distance)
    const growth = steps.slice(1).map((d, i) => d / steps[i])
    for (const g of growth) expect(g).toBeCloseTo(growth[0], 6)
  })

  it('never goes under the ground nor through the grass', () => {
    const near = nearShot(
      { x: 0, left: 0.005, right: 0.005, near: 0.005, leftZ: 0, rightZ: 0, top: 0.013, base: 0 },
      DESK,
      1,
      false,
    )
    const far = { x: 4, y: 5, distance: 20, azimuth: 0, elevation: -0.2 }
    for (let t = 0; t <= 1; t += 0.02) {
      const { y, distance } = between(near, far, t)
      const { elevation } = standOn(between(near, far, t))
      const eye = y + Math.sin(elevation) * distance
      expect(eye).toBeGreaterThan(0)
      if (distance > 2.5) expect(eye).toBeGreaterThan(0.5)
    }
  })
})

describe('firstDepth', () => {
  it('never cuts the ground nor whoever is looked at', () => {
    // The lower edge of the picture meets the ground at 1 / tan(0.3 + atan(0.4)) times the eye
    const ground = 0.62 / Math.tan(0.3 + Math.atan(0.4))
    expect(firstDepth(0.62, 20, 0.3, 0.4)).toBeLessThan(ground)
    expect(firstDepth(5, 20, 0, 0.4)).toBeLessThanOrEqual(10)
    expect(firstDepth(0.001, 0.05, -0.3, 0.2)).toBeLessThanOrEqual(0.025)
    expect(firstDepth(0, 0.05, 0.3, 0.2)).toBeGreaterThan(0)
  })
})

describe('Travel', () => {
  const run = (travel: Travel, seconds: number, each?: (at: number) => void) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      travel.tick(1 / 60, false)
      each?.(travel.at)
    }
  }

  it('waits beside the small one and then goes back by itself', () => {
    const travel = new Travel()
    travel.start(true, 6)
    run(travel, 0.8)
    expect(travel.at).toBe(0)
    run(travel, 12)
    expect(travel.at).toBe(1)
  })

  it('is slow, never jumps and never goes too far', () => {
    const travel = new Travel()
    travel.start(true, 6)
    let last = 0
    run(travel, 14, (at) => {
      expect(at).toBeGreaterThanOrEqual(last)
      expect(at - last).toBeLessThan(0.006)
      last = at
    })
    expect(last).toBe(1)
  })

  it('can turn back half way, and go again, without a jump', () => {
    const travel = new Travel()
    travel.start(true, 5)
    run(travel, 4)
    const half = travel.at
    expect(half).toBeGreaterThan(0.1)
    expect(half).toBeLessThan(0.95)
    travel.go(0)
    let last = half
    run(travel, 12, (at) => {
      expect(Math.abs(at - last)).toBeLessThan(0.006)
      last = at
    })
    expect(travel.at).toBe(0)
    travel.go(1)
    run(travel, 12)
    expect(travel.at).toBe(1)
  })

  it('has nowhere to go when both can be seen from the start', () => {
    const travel = new Travel()
    travel.start(false, 1)
    expect(travel.at).toBe(1)
  })

  it('cuts with reduced motion', () => {
    const travel = new Travel()
    travel.start(true, 6)
    travel.tick(1 / 60, true)
    expect(travel.at).toBe(1)
    travel.go(0)
    travel.tick(1 / 60, true)
    expect(travel.at).toBe(0)
  })

  it('takes longer the farther it goes, and never too long for a child', () => {
    const time = (ratio: number) => {
      const travel = new Travel()
      travel.start(true, Math.log(ratio))
      let t = 0
      while (travel.at < 1 && t < 30) {
        travel.tick(1 / 60, false)
        t += 1 / 60
      }
      return t
    }
    expect(time(5)).toBeLessThan(time(70))
    expect(time(70)).toBeGreaterThan(5)
    expect(time(1000)).toBeLessThan(14)
  })
})
