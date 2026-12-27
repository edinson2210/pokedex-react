import { describe, expect, it } from 'vitest'
import type { DexEntry } from '../../data/types'
import { TYPE_ORDER } from '../../lib/pokemonTypes'
import type { PokemonTypeName } from '../../lib/pokemonTypes'
import { factorOf } from '../../lib/typeChart'
import { gapsOf, hitsOf, suggest } from './balance'

const [entries] = Object.values(
  import.meta.glob<DexEntry[]>('../../../public/data/index.json', {
    eager: true,
    import: 'default',
  }),
)
const team = (...slugs: string[]) => slugs.map((slug) => entries.find((one) => one.slug === slug)!)
const types = (...all: PokemonTypeName[][]) => all.map((types) => ({ types }))

describe('what a team hits hard', () => {
  it('comes from its own types', () => {
    expect(hitsOf(types(['electric']))).toEqual(['water', 'flying'])
    expect(hitsOf(types(['electric'], ['normal'], ['electric']))).toEqual(['water', 'flying'])
    expect(hitsOf([])).toEqual([])
  })
})

describe('what hurts a team', () => {
  it('is what hurts several of them and nobody resists', () => {
    // Rock hurts the three, and none of them resists it
    const [worst] = gapsOf(types(['fire', 'flying'], ['bug'], ['ice']))
    expect(worst).toEqual({ type: 'rock', hurt: [0, 1, 2] })
  })

  it('leaves out what somebody resists, or takes nothing from', () => {
    const of = (...all: PokemonTypeName[][]) => gapsOf(types(...all)).map(({ type }) => type)
    expect(of(['water'], ['water'])).toEqual(['electric', 'grass'])
    expect(of(['water'], ['water'], ['ground'])).toEqual(['grass'])
    expect(of(['water'], ['water'], ['ground'], ['dragon'])).toEqual([])
    // Only one of them
    expect(of(['water'], ['normal'])).toEqual([])
    expect(of()).toEqual([])
  })

  it('puts first the one that hurts more of them, and then the one that hurts more', () => {
    const gaps = gapsOf(types(['water'], ['water', 'flying'], ['water', 'ground']))
    // Electric does nothing to the third
    expect(gaps.map(({ type }) => type)).toEqual(['grass'])
    const [first] = gapsOf(types(['grass', 'ice'], ['grass', 'steel'], ['bug']))
    expect(first.type).toBe('fire')
  })
})

describe('suggestions', () => {
  const water = team('squirtle', 'psyduck', 'magikarp')

  it('are up to three that resist the worst gap, and say why', () => {
    const [gap] = gapsOf(water)
    const found = suggest(entries, water)
    expect(found).toHaveLength(3)
    for (const { entry, why, type } of found) {
      expect(why).toBe('guards')
      expect(type).toBe(gap.type)
      expect(factorOf(gap.type, entry.types)).toBeLessThan(1)
    }
  })

  it('are varied: other types, nobody that is there, at most one legendary', () => {
    for (const slugs of [
      ['squirtle', 'psyduck', 'magikarp'],
      ['charizard', 'butterfree', 'articuno'],
      ['pikachu', 'raichu'],
      ['dratini', 'dragonair', 'dragonite', 'rayquaza', 'latias'],
      ['mew'],
    ]) {
      const members = team(...slugs)
      const found = suggest(entries, members).map(({ entry }) => entry)
      expect(new Set(found.map((one) => one.types[0])).size).toBe(found.length)
      expect(found.filter((one) => members.includes(one))).toEqual([])
      const stars = found.filter(({ rarity }) => rarity === 'legendary' || rarity === 'mythical')
      expect(stars.length).toBeLessThanOrEqual(1)
    }
  })

  it('stay the same for the same team, and are not always the same ones', () => {
    const names = (members: DexEntry[]) => suggest(entries, members).map(({ entry }) => entry.slug)
    expect(names(water)).toEqual(names(water))
    const other = team('wartortle', 'golduck', 'gyarados', 'goldeen')
    expect(names(other)).not.toEqual(names(water))
  })

  it('look for new types to hit when nothing hurts the team', () => {
    const members = team('pikachu')
    expect(gapsOf(members)).toEqual([])
    for (const { entry, why, type } of suggest(entries, members)) {
      expect(why).toBe('hits')
      expect(hitsOf(members)).not.toContain(type)
      expect(hitsOf([entry])).toContain(type)
    }
  })

  it('are none for nobody, nor when nothing is missing', () => {
    expect(suggest(entries, [])).toEqual([])
    const all = TYPE_ORDER.map((type) => ({ slug: type, types: [type] }))
    expect(gapsOf(all)).toEqual([])
    expect(suggest(entries, all)).toEqual([])
  })
})
