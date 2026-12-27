import { describe, expect, it } from 'vitest'
import { standUnder } from './rig'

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
