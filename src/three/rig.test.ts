import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { placeSubject } from '../features/pokemon/placement'
import { Rig, standUnder } from './rig'
import type { Shot } from './rig'

const EYES = 1.2
const angle = (y: number, away: number) => (Math.atan2(y - EYES, away) * 180) / Math.PI

describe('standUnder', () => {
  it('sees a giant whole, from its feet to its clouds', () => {
    for (const [y, z] of [
      [8, 0],
      [6, 3.5],
      [3, 1],
      [9, -2],
    ]) {
      for (const fov of [42, 54]) {
        const { away, tilt } = standUnder({ top: { y, z }, eye: EYES }, fov, 7, 24)
        const middle = (tilt * 180) / Math.PI
        expect(angle(y, away - z) - middle).toBeLessThan(fov / 2)
        expect(middle - angle(0, away - 1.5)).toBeLessThan(fov / 2)
      }
    }
  })

  it('looks up, and never comes nearer than its width allows', () => {
    const { away, tilt } = standUnder({ top: { y: 6, z: 0 }, eye: EYES }, 42, 15, 24)
    expect(away).toBe(15)
    expect(tilt).toBeGreaterThan(0)
  })
})

describe('the camera in a low window', () => {
  const canvas = { style: {}, addEventListener() {}, removeEventListener() {} }
  const shot: Shot = {
    y: 1.65,
    distance: 6.4,
    elevation: 0.055,
    azimuth: 0,
    wide: 3.3,
    high: 3.3,
    rise: 0,
    top: { y: 0, z: 0 },
    eye: 0,
    lens: 0,
  }
  /** Pixels of a point of the scene */
  const seen = (shot: Shot, width: number, height: number, points: [number, number, number][]) => {
    const rig = new Rig(canvas as unknown as HTMLCanvasElement)
    rig.frame(placeSubject(width, height, 0, 0, height))
    rig.update(shot, width, height, 0, true)
    return points.map((point) => {
      const { x, y } = new Vector3(...point).project(rig.camera)
      return { x: ((x + 1) / 2) * width, y: ((1 - y) / 2) * height }
    })
  }
  const LOWS = [
    [890, 412],
    [740, 360],
    [546, 334],
  ] as const

  it.each(LOWS)('sees the tallest and the widest whole, on %i x %i', (width, height) => {
    const [top, feet] = seen(shot, width, height, [
      [0, 3.3, 0],
      [0, 0, 0],
    ])
    expect(top.y).toBeGreaterThan(4)
    expect(feet.y).toBeLessThan(height - 58)
    const wide = { ...shot, wide: 4.1, high: 2, y: 1 }
    const [left, right] = seen(wide, width, height, [
      [-2.05, 1, 0],
      [2.05, 1, 0],
    ])
    expect(left.x).toBeGreaterThan(width * 0.4)
    expect(right.x).toBeLessThan(width - 60)
  })

  it.each(LOWS)('sees a giant with its clouds over it, on %i x %i', (width, height) => {
    const crown = { y: 8.4, radius: 2.2 }
    const top = { y: crown.y + crown.radius * 0.1, z: crown.radius * 0.6 }
    const giant = { ...shot, distance: 7, wide: 5, high: 8, rise: 1, top, eye: 1.2, lens: 10 }
    const [clouds, feet] = seen(giant, width, height, [
      [0, crown.y + crown.radius * 0.4, 0],
      [0, 0, 1.5],
    ])
    expect(clouds.y).toBeGreaterThan(0)
    expect(feet.y).toBeLessThan(height - 58)
  })
})
