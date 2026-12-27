import { describe, expect, it } from 'vitest'
import type { DexEntry } from '../../data/types'
import { searchDex } from './search'

const index = import.meta.glob<DexEntry[]>('../../../public/data/index.json', {
  import: 'default',
  eager: true,
})
const entries = Object.values(index)[0]
const find = (text: string) => searchDex(entries, text).map(({ slug }) => slug)

describe('searchDex', () => {
  it('gives all of them, in order, without words', () => {
    expect(searchDex(entries, '  ')).toHaveLength(entries.length)
  })
  it('finds by name and by number', () => {
    expect(find('pikachu')).toEqual(['pikachu'])
    expect(find('N.º 0025')).toEqual(['pikachu'])
    expect(find('zzz')).toEqual([])
  })
  it('puts first the ones that start with it', () => {
    expect(find('mew').slice(0, 2)).toEqual(['mew', 'mewtwo'])
    expect(find('char')[0]).toBe('charmander')
  })
  it('understands who asks for a form, which is chosen later', () => {
    for (const text of [
      'charizard gigamax',
      'Mega Charizard',
      'mega-charizard',
      'charizard gmax',
    ]) {
      expect(find(text), text).toEqual(['charizard'])
    }
    expect(find('rapidash de galar')).toEqual(['rapidash'])
    // Not a form: the start of a name
    expect(find('mega')).toContain('meganium')
  })
})
