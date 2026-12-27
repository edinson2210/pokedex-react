import type { DexDetail, MoveBook } from '../../data/types'
import { TYPE_ORDER } from '../../lib/pokemonTypes'
import type { PokemonTypeName } from '../../lib/pokemonTypes'

type Learned = DexDetail['moves']
export type Way = Learned[number]['how']
export type MoveSort = 'level' | 'power' | 'name'

export interface MoveOptions {
  how: Way
  type: PokemonTypeName | null
  /** 'level' only means something for the moves learned by level: the others go by name */
  sort: MoveSort
}

export type MoveRow = MoveBook[number] & { id: number; level?: number }

const WAYS: Way[] = ['level', 'machine', 'egg', 'tutor']
const byName = new Intl.Collator('es')

export function waysIn(moves: Learned): { how: Way; count: number }[] {
  return WAYS.map((how) => ({
    how,
    count: moves.filter((move) => move.how === how).length,
  })).filter((way) => way.count > 0)
}

export function typesIn(moves: Learned, book: MoveBook, how: Way): PokemonTypeName[] {
  const found = new Set(moves.filter((move) => move.how === how).map(({ id }) => book[id]?.type))
  return TYPE_ORDER.filter((type) => found.has(type))
}

export function selectMoves(moves: Learned, book: MoveBook, options: MoveOptions): MoveRow[] {
  const { how, type, sort } = options
  return moves
    .filter((move) => move.how === how && book[move.id])
    .map(({ id, level }) => ({ ...book[id], id, level }))
    .filter((row) => !type || row.type === type)
    .sort(
      (a, b) =>
        (sort === 'power' && (b.power ?? -1) - (a.power ?? -1)) ||
        (sort === 'level' && (a.level ?? 0) - (b.level ?? 0)) ||
        byName.compare(a.name, b.name),
    )
}
