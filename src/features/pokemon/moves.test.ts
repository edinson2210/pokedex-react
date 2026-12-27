import { describe, expect, it } from 'vitest'
import type { DexDetail, MoveBook } from '../../data/types'
import { selectMoves, typesIn, waysIn } from './moves'

const move = (name: string, type: 'fire' | 'normal' | 'dragon', power: number | null) => ({
  name,
  type,
  power,
  kind: 'physical' as const,
  accuracy: 100,
  pp: 10,
  text: '',
})
const book: MoveBook = {
  1: move('Ascuas', 'fire', 40),
  2: move('Gruñido', 'normal', null),
  3: move('Envite Ígneo', 'fire', 120),
  4: move('Garra Dragón', 'dragon', 80),
  5: move('Ánimo', 'normal', null),
}
const learned: DexDetail['moves'] = [
  { id: 4, how: 'level', level: 0 },
  { id: 3, how: 'level', level: 62 },
  { id: 1, how: 'level', level: 4 },
  { id: 2, how: 'level', level: 1 },
  { id: 3, how: 'machine' },
  { id: 5, how: 'machine' },
  { id: 1, how: 'machine' },
  { id: 99, how: 'machine' },
]
const names = (options: Parameters<typeof selectMoves>[2]) =>
  selectMoves(learned, book, options).map((row) => row.name)

describe('moves', () => {
  it('lists the ways that exist, with how many', () => {
    expect(waysIn(learned)).toEqual([
      { how: 'level', count: 4 },
      { how: 'machine', count: 4 },
    ])
  })
  it('lists the types of one way, in the usual order', () => {
    expect(typesIn(learned, book, 'level')).toEqual(['normal', 'fire', 'dragon'])
    expect(typesIn(learned, book, 'machine')).toEqual(['normal', 'fire'])
  })
  it('sorts by level, with the ones learned on evolving first', () => {
    expect(names({ how: 'level', type: null, sort: 'level' })).toEqual([
      'Garra Dragón',
      'Gruñido',
      'Ascuas',
      'Envite Ígneo',
    ])
  })
  it('sorts by power, strongest first and without power last', () => {
    expect(names({ how: 'level', type: null, sort: 'power' })).toEqual([
      'Envite Ígneo',
      'Garra Dragón',
      'Ascuas',
      'Gruñido',
    ])
  })
  it('sorts by name as in Spanish, and skips what the book does not know', () => {
    expect(names({ how: 'machine', type: null, sort: 'name' })).toEqual([
      'Ánimo',
      'Ascuas',
      'Envite Ígneo',
    ])
  })
  it('filters by type', () => {
    expect(names({ how: 'level', type: 'fire', sort: 'level' })).toEqual(['Ascuas', 'Envite Ígneo'])
  })
})
