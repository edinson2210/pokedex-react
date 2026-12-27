import { describe, expect, it } from 'vitest'
import type { DexDetail, DexEntry } from '../../data/types'
import {
  DRAUGHTS,
  draughtOf,
  FLOATING,
  floats,
  isGiant,
  isLong,
  kindOf,
  LONG,
  TURNS,
  turned,
} from './bodies'

const details = import.meta.glob<DexDetail>('../../../public/data/p/*.json', {
  import: 'default',
  eager: true,
})
const index = import.meta.glob<DexEntry[]>('../../../public/data/index.json', {
  import: 'default',
  eager: true,
})
const slugs = Object.values(details).flatMap(({ forms }) => forms.map(({ slug }) => slug))

describe('bodies', () => {
  it('takes every gigamax for a giant, and nobody else', () => {
    const giants = slugs.filter(isGiant)
    expect(giants).toHaveLength(34)
    expect(giants).toContain('eternatus-eternamax')
    expect(giants).toContain('toxtricity-amped-gmax')
    expect(isGiant('charizard-mega-x')).toBe(false)
    expect(isGiant('charizard')).toBe(false)
  })

  it('knows a mega whatever its letter', () => {
    for (const slug of ['charizard-mega-x', 'garchomp-mega-z', 'gengar-mega', 'kyogre-primal']) {
      expect(kindOf(slug), slug).toBe('mega')
    }
    expect(kindOf('gengar-gmax')).toBe('gmax')
    for (const slug of ['meganium', 'raichu-alola', 'rotom-heat']) {
      expect(kindOf(slug), slug).toBeNull()
    }
  })

  it('makes only forms that exist float', () => {
    const known = new Set(slugs)
    expect([...FLOATING].filter((slug) => !known.has(slug))).toEqual([])
    expect(floats('rotom-heat')).toBe(true)
    expect(floats('butterfree-gmax')).toBe(true)
    expect(floats('chimecho-mega')).toBe(true)
    expect(floats('necrozma-ultra')).toBe(true)
    expect(floats('dragonite-mega')).toBe(false)
    expect(floats('charizard-gmax')).toBe(false)
    expect(floats('charizard')).toBe(false)
  })

  it('keeps the face of the dolphins out of the water, and leaves the rest to the rule', () => {
    const dex = Object.values(details)
    for (const id of [963, 964]) {
      expect(draughtOf(id)).toBeLessThan(0.1)
      expect(dex.some((one) => one.id === id)).toBe(true)
    }
    for (const id of [976, 961, 382, 321, 9]) expect(draughtOf(id)).toBeUndefined()
    for (const share of Object.values(DRAUGHTS)) {
      expect(share).toBeGreaterThanOrEqual(0)
      expect(share).toBeLessThan(0.2)
    }
  })

  it('measures from end to end whoever swims, crawls or flies stretched out', () => {
    const known = new Set([...slugs, ...Object.values(index)[0].map(({ slug }) => slug)])
    expect([...LONG].filter((slug) => !known.has(slug))).toEqual([])
    for (const slug of ['wailord', 'onix', 'rayquaza', 'kyogre', 'centiskorch-gmax', 'furret']) {
      expect(isLong(slug), slug).toBe(true)
    }
    // Reared up, standing, or with its wings open: its height is its height
    for (const slug of ['milotic', 'groudon', 'charizard-gmax', 'taillow', 'eternatus-eternamax']) {
      expect(isLong(slug), slug).toBe(false)
    }
  })

  it('turns whoever shows its back, unless its book already does', () => {
    const file = { url: 'giant.glb', bytes: 1 }
    expect(turned(file, 'inteleon-gmax')).toEqual({ ...file, turn: 2.4 })
    expect(turned({ ...file, turn: 1 }, 'inteleon-gmax')).toEqual({ ...file, turn: 1 })
    expect(turned(file, 'gengar-gmax')).toBe(file)
    expect(turned(file, null)).toBe(file)
    expect(turned(null, 'inteleon-gmax')).toBeNull()
    expect(Object.keys(TURNS).filter((slug) => !slugs.includes(slug))).toEqual([])
  })
})
