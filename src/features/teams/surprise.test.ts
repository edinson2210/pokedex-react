import { describe, expect, it } from 'vitest'
import type { DexEntry } from '../../data/types'
import { findSpecies } from '../pokemon/slug'
import { isGiant } from '../pokemon/bodies'
import { surpriseTeam } from './surprise'

const [entries] = Object.values(
  import.meta.glob<DexEntry[]>('../../../public/data/index.json', {
    eager: true,
    import: 'default',
  }),
)
const luck = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const EMPTY = Array<null>(6).fill(null)

describe('a surprise team', () => {
  it('has six different ones of six different types, with one giant and few legendaries', () => {
    for (let seed = 1; seed < 80; seed++) {
      const slugs = surpriseTeam(entries, EMPTY, luck(seed)) as string[]
      const species = slugs.map((slug) => findSpecies(entries, slug)!.entry)
      expect(new Set(species).size).toBe(6)
      expect(new Set(species.map(({ types }) => types[0])).size).toBe(6)
      expect(slugs.filter(isGiant)).toHaveLength(1)
      const stars = species.filter(({ rarity }) => rarity === 'legendary' || rarity === 'mythical')
      expect(stars.length).toBeLessThanOrEqual(2)
    }
  })

  it('keeps those that were chosen, in their place', () => {
    const chosen = ['pikachu', null, null, 'charizard-gmax', null, null]
    for (let seed = 1; seed < 20; seed++) {
      const slugs = surpriseTeam(entries, chosen, luck(seed)) as string[]
      expect(slugs[0]).toBe('pikachu')
      expect(slugs[3]).toBe('charizard-gmax')
      expect(new Set(slugs).size).toBe(6)
      expect(slugs.filter(isGiant)).toHaveLength(1)
    }
  })

  it('is a new one when the team is full', () => {
    const first = surpriseTeam(entries, EMPTY, luck(4))
    const second = surpriseTeam(entries, first, luck(5))
    expect(second.filter((one) => first.includes(one))).toEqual([])
  })

  it('ends with any luck', () => {
    expect(new Set(surpriseTeam(entries, EMPTY, () => 0)).size).toBe(6)
    expect(new Set(surpriseTeam(entries, EMPTY, () => 0.999999)).size).toBe(6)
  })
})
