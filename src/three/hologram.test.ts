import { describe, expect, it } from 'vitest'
import { REFLECTED, reflected } from './hologram'

describe('reflected', () => {
  it('leaves everything that is not very bright as it was', () => {
    for (const light of [0, 0.1, 0.4, REFLECTED.from]) expect(reflected(light)).toBe(light)
  })

  // From 1 on, the bloom takes it for a lamp
  it('never becomes light, however much falls on it', () => {
    for (const light of [0.9, 1, 1.5, 4, 40]) {
      expect(reflected(light)).toBeLessThan(1)
      expect(reflected(light)).toBeGreaterThan(REFLECTED.from)
    }
  })

  it('keeps the order, so that the folds of something white can be seen', () => {
    const lights = [0.6, 0.8, 1, 1.2, 1.5, 1.8].map(reflected)
    for (let i = 1; i < lights.length; i++) expect(lights[i] - lights[i - 1]).toBeGreaterThan(0.01)
  })
})
