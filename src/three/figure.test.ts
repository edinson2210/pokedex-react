import { describe, expect, it } from 'vitest'
import { sceneSize, sunk } from './figure'
import { isFireMask } from './models'

describe('sceneSize', () => {
  it('keeps the order between sizes, within the frame', () => {
    const sizes = [0.1, 0.7, 1.7, 6.5, 20].map((metres) => sceneSize(metres, 1, 1))
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b))
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(1.4)
    expect(Math.max(...sizes)).toBeLessThanOrEqual(3.3)
  })

  it('makes any giant at least twice as big as the biggest of the others', () => {
    for (const metres of [14, 28, 75]) {
      for (const wide of [0.4, 1, 1.8]) {
        const size = sceneSize(metres, wide, 1, true)
        expect(size).toBeGreaterThanOrEqual(6.6)
        expect(size).toBeLessThanOrEqual(9.5)
      }
    }
    expect(sceneSize(75, 1, 1, true)).toBeGreaterThan(sceneSize(14, 1, 1, true))
  })
})

describe('sunk', () => {
  it('leaves whoever is tall as deep as its world says', () => {
    for (const height of [1.8, 2.2, 3.3, 9]) expect(sunk(0.36, height)).toBe(0.36)
  })

  it('never covers more than a fifth of somebody flat', () => {
    // Wingull and Kyogre
    for (const height of [0.3, 0.72]) expect(sunk(0.36, height)).toBeCloseTo(height / 5)
  })

  it('takes the share of whoever has its own', () => {
    expect(sunk(0.36, 1.5, 0.04)).toBeCloseTo(0.06)
    expect(sunk(0.36, 1.5, 0)).toBe(0)
    expect(sunk(0.36, 1.5, 0.9)).toBe(0.36)
  })
})

describe('isFireMask', () => {
  const file = { url: 'https://cdn/6.glb', bytes: 1 }
  const of = (id: number, types: ('fire' | 'rock')[] = ['fire'], url = file.url) => ({
    id,
    types,
    model: { ...file, url },
  })

  it('finds the flames of the species', () => {
    expect(isFireMask('FireCoreA', of(78))).toBe(true)
    expect(isFireMask('Material_15', of(6))).toBe(true)
    expect(isFireMask('FlameSten', of(1, ['rock']))).toBe(true)
  })

  it('leaves their grey bodies and eyes alone', () => {
    expect(isFireMask('Eye', of(6))).toBe(false)
    expect(isFireMask('BodyA', of(6))).toBe(false)
    expect(isFireMask('Material_15', of(1, ['rock']))).toBe(false)
  })

  it('never touches a form nor a painted model', () => {
    expect(isFireMask('FireCoreA', of(10034))).toBe(false)
    expect(isFireMask('BodyBInc-4', of(10220, ['fire'], '/models/painted/10220.glb'))).toBe(false)
    expect(isFireMask('FireCoreA', of(850, ['fire'], '/models/painted/850.glb'))).toBe(false)
  })
})
