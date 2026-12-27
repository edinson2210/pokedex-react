import { describe, expect, it } from 'vitest'
import { crownOf } from './clouds'

/** Points of a solid of revolution, from the radius it has at each height (0 to 1) */
function body(height: number, radius: (at: number) => number, x = 0): number[] {
  const points: number[] = []
  for (let i = 0; i <= 40; i++) {
    for (let a = 0; a < 24; a++) {
      const r = radius(i / 40)
      const angle = (a / 24) * Math.PI * 2
      points.push(x + Math.cos(angle) * r, (i / 40) * height, Math.sin(angle) * r)
    }
  }
  return points
}

describe('crownOf', () => {
  it('goes over the top of any shape', () => {
    for (const radius of [0.05, 1.5, 4]) {
      const crown = crownOf(body(7, () => radius))
      expect(crown.y).toBeGreaterThan(7)
      expect(crown.y).toBeLessThan(8)
    }
  })

  it('is as wide as the top, not as the feet', () => {
    const cake = crownOf(body(8, (at) => 3 - at * 2.7))
    const block = crownOf(body(8, () => 3))
    expect(cake.radius).toBeLessThan(block.radius * 0.9)
  })

  it('is neither a pin over a tower nor a hoop around open wings', () => {
    for (const [height, radius] of [
      [8, 0.05],
      [2, 4],
      [5, 5],
    ]) {
      const size = Math.max(height, radius)
      const crown = crownOf(body(height, () => radius))
      expect(crown.radius).toBeGreaterThanOrEqual(size * 0.2)
      expect(crown.radius).toBeLessThanOrEqual(size * 0.35)
    }
  })

  it('follows a head that is not over the middle', () => {
    const crown = crownOf(body(6, (at) => (at < 0.5 ? 2 : 0.6), 1.5))
    expect(crown.x).toBeCloseTo(1.5, 1)
    expect(crown.z).toBeCloseTo(0, 1)
  })
})
