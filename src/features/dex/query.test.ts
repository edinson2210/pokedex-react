import { describe, expect, it } from 'vitest'
import { activeFilters, EMPTY_QUERY, isFiltered, parseQuery, toggleType, writeQuery } from './query'
import type { DexQuery } from './query'

const query = (part: Partial<DexQuery>): DexQuery => ({ ...EMPTY_QUERY, ...part })

describe('address', () => {
  it('writes nothing for the plain list', () => {
    expect(writeQuery(EMPTY_QUERY)).toBe('')
    expect(parseQuery('')).toEqual(EMPTY_QUERY)
  })

  it('comes back the same after a round trip', () => {
    const full = query({
      text: 'flabébé & #6',
      types: ['electric', 'psychic'],
      gens: [2, 5],
      rarities: ['mythical', 'baby'],
      sort: 'speed',
      descending: false,
    })
    expect(parseQuery(writeQuery(full))).toEqual(full)
    expect(writeQuery(full)).toContain('tipo=electrico,psiquico')
  })

  it('omits the direction when it is the usual one for that order', () => {
    expect(writeQuery(query({ sort: 'attack', descending: true }))).toBe('?orden=ataque')
    expect(parseQuery('?orden=ataque').descending).toBe(true)
    expect(writeQuery(query({ descending: true }))).toBe('?sentido=desc')
  })

  it('ignores what it does not understand, repeats and more than two types', () => {
    expect(
      parseQuery('?tipo=fuego,nada,fuego,agua,hielo&gen=0,3,3,99,x&rareza=raro&orden=z'),
    ).toEqual(query({ types: ['fire', 'water'], gens: [3] }))
  })
})

describe('filters', () => {
  it('knows when the list is the whole one, whatever its order', () => {
    expect(isFiltered(EMPTY_QUERY)).toBe(false)
    expect(isFiltered(query({ sort: 'height', text: ' # ' }))).toBe(false)
    expect(isFiltered(query({ text: 'a' }))).toBe(true)
    expect(isFiltered(query({ gens: [1] }))).toBe(true)
  })

  it('keeps the last two types chosen and removes one chosen again', () => {
    expect(toggleType(['fire'], 'water')).toEqual(['fire', 'water'])
    expect(toggleType(['fire', 'water'], 'ice')).toEqual(['water', 'ice'])
    expect(toggleType(['fire', 'water'], 'fire')).toEqual(['water'])
  })

  it('names each active filter and gives the query without it', () => {
    const all = query({ text: 'cha', types: ['fire'], gens: [1], rarities: ['legendary'] })
    const list = activeFilters(all)
    expect(list.map((f) => f.label)).toEqual(['“cha”', 'Fuego', 'Kanto', 'Legendarios'])
    expect(list[1].without).toEqual({ ...all, types: [] })
  })
})
