import { describe, expect, it } from 'vitest'
import index from '../../../public/data/index.json?raw'
import type { DexEntry } from '../../data/types'
import { EMPTY_QUERY } from './query'
import type { DexQuery } from './query'
import { relaxations, selectDex } from './select'

const dex = JSON.parse(index) as DexEntry[]
const names = (part: Partial<DexQuery>) =>
  selectDex(dex, { ...EMPTY_QUERY, ...part }).map((entry) => entry.name)

describe('search', () => {
  it.each(['6', '006', '0006', '#6', '# 006', 'N.º 0006'])('finds number 6 with %j', (text) => {
    expect(names({ text })).toEqual(['Charizard'])
  })

  it.each(['0', '1026', 'xyz'])('finds nothing with %j', (text) => {
    expect(names({ text })).toEqual([])
  })

  it('ignores accents, case, spaces and punctuation, both ways', () => {
    expect(names({ text: 'flabebe' })).toEqual(['Flabébé'])
    expect(names({ text: ' FLABÉBÉ ' })).toEqual(['Flabébé'])
    expect(names({ text: 'mr mime' })).toEqual(['Mr. Mime'])
    expect(names({ text: "farfetch'd" })).toEqual(['Farfetch’d'])
    expect(names({ text: 'codigo cero' })).toEqual(['Código Cero'])
    expect(names({ text: 'porygon2' })).toEqual(['Porygon2'])
    expect(names({ text: 'nidoran♀' })).toEqual(['Nidoran♀'])
  })

  it('finds part of a name, and Pokemon known by their English name', () => {
    expect(names({ text: 'saur' })).toEqual(['Bulbasaur', 'Ivysaur', 'Venusaur'])
    expect(names({ text: 'type null' })).toEqual(['Código Cero'])
  })

  it('never cuts the results (S8)', () => {
    expect(names({ text: 'a' }).length).toBeGreaterThan(60)
    expect(names({})).toHaveLength(1025)
  })

  it('finds Deoxys and Wormadam under the address of their species (S8)', () => {
    const slugs = ['deoxys', 'wormadam'].map(
      (text) => selectDex(dex, { ...EMPTY_QUERY, text })[0].slug,
    )
    expect(slugs).toEqual(['deoxys', 'wormadam'])
  })
})

describe('filters', () => {
  it('asks for both types at once and keeps the primary one first (S8)', () => {
    const found = selectDex(dex, { ...EMPTY_QUERY, types: ['flying', 'fire'], gens: [1] })
    expect(found.map((entry) => entry.name)).toEqual(['Charizard', 'Moltres'])
    expect(found[0].types).toEqual(['fire', 'flying'])
  })

  it('adds up generations and rarities, and crosses them with the rest', () => {
    expect(names({ gens: [1, 2] })).toHaveLength(251)
    expect(names({ rarities: ['mythical'], gens: [1, 2] })).toEqual(['Mew', 'Celebi'])
    expect(names({ rarities: ['mythical', 'legendary'], gens: [1] })).toHaveLength(5)
    expect(names({ text: 'mew', types: ['psychic'], rarities: ['mythical'] })).toEqual(['Mew'])
  })
})

describe('order', () => {
  it('sorts by number, name, stat, total, height and weight', () => {
    expect(names({ descending: true })[0]).toBe('Pecharunt')
    expect(names({ sort: 'name' }).slice(0, 2)).toEqual(['Abomasnow', 'Abra'])
    expect(names({ sort: 'speed', descending: true })[0]).toBe('Regieleki')
    expect(names({ sort: 'total', descending: true })[0]).toBe('Arceus')
    expect(names({ sort: 'height', descending: true })[0]).toBe('Eternatus')
    expect(names({ sort: 'weight' })[0]).toBe('Gastly')
  })

  it('breaks ties by number in both directions and leaves the data alone', () => {
    const gen1 = { gens: [1], types: ['fire' as const], sort: 'speed' as const }
    const ids = (descending: boolean) =>
      selectDex(dex, { ...EMPTY_QUERY, ...gen1, descending })
        .filter((entry) => entry.stats[5] === 65)
        .map((entry) => entry.id)
    expect(ids(true)).toEqual([4, 37, 136])
    expect(ids(false)).toEqual([4, 37, 136])
    expect(dex[0].id).toBe(1)
  })
})

describe('way out of an empty list', () => {
  it('counts what each filter hides, most useful first', () => {
    const query = { ...EMPTY_QUERY, types: ['fire' as const], gens: [1], text: 'pika' }
    expect(relaxations(dex, query)).toEqual([
      expect.objectContaining({ label: '“pika”', count: 12 }),
      expect.objectContaining({ label: 'Fuego', count: 1 }),
    ])
  })
})
