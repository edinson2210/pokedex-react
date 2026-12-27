import { describe, expect, it } from 'vitest'
import { isHuge, limitsOf, longestSide, MINIATURE, pinched, realScale, startScale } from './arSize'

const body = (metres: number, height = 2, wide = 1, long = false) => ({
  metres,
  height,
  wide,
  long,
})

describe('real size', () => {
  it('is the height that the Pokedex says', () => {
    const pikachu = body(0.4, 1.5, 1.2)
    expect(1.5 * realScale(pikachu)).toBeCloseTo(0.4)
    expect(startScale(pikachu)).toBe(realScale(pikachu))
  })

  it('is the length of whoever is measured from end to end, as in the comparator', () => {
    const wailord = body(14.5, 1.2, 3.3, true)
    expect(3.3 * realScale(wailord)).toBeCloseTo(14.5)
  })
})

describe('the miniature', () => {
  it('is for whoever does not fit in a room', () => {
    expect(isHuge(body(1.7))).toBe(false)
    expect(isHuge(body(2.5))).toBe(false)
    expect(isHuge(body(2.6))).toBe(true)
    // Not so high, but with wings of 4 m
    expect(isHuge(body(2, 1, 2))).toBe(true)
  })

  it('has its longest side of a size that fits in a room', () => {
    for (const giant of [body(28), body(14.5, 1.2, 3.3, true), body(20, 1, 3)]) {
      expect(longestSide(giant) * startScale(giant)).toBeCloseTo(MINIATURE)
    }
  })
})

describe('two fingers', () => {
  const pikachu = body(0.4)
  const real = realScale(pikachu)
  it('change it between limits', () => {
    const { least, most } = limitsOf(pikachu)
    expect(pinched(pikachu, real, 1e6)).toBe(most)
    expect(pinched(pikachu, real, 1e-6)).toBe(least)
    expect(pinched(pikachu, real, 1.5)).toBeCloseTo(real * 1.5)
  })
  it('let a giant get from its miniature to its real size, and no more than that', () => {
    const giant = body(28)
    expect(limitsOf(giant).most).toBe(realScale(giant))
    expect(limitsOf(giant).least).toBeLessThan(startScale(giant))
  })
})
