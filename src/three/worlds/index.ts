import type { PokemonTypeName } from '../../lib/pokemonTypes'
import type { CreateWorld } from '../types'

/** Each world is its own chunk, found by file name: adding `<type>.ts` is enough. */
const files = import.meta.glob<CreateWorld>(
  ['./*.ts', '!./kit.ts', '!./index.ts', '!./*.test.ts'],
  {
    import: 'default',
  },
)

/** What to use for the types that have no file yet */
const STAND_IN: Record<PokemonTypeName, 'fire' | 'water' | 'grass' | 'ghost'> = {
  normal: 'grass',
  fire: 'fire',
  water: 'water',
  electric: 'ghost',
  grass: 'grass',
  ice: 'water',
  fighting: 'fire',
  poison: 'ghost',
  ground: 'fire',
  flying: 'grass',
  psychic: 'ghost',
  bug: 'grass',
  rock: 'fire',
  ghost: 'ghost',
  dragon: 'fire',
  dark: 'ghost',
  steel: 'ghost',
  fairy: 'grass',
}

/** Name of the file used for a type. Two types can share it, so it is the key to cache by. */
export function worldFor(type: PokemonTypeName): string {
  return `./${type}.ts` in files ? type : STAND_IN[type]
}

export function loadWorld(name: string): Promise<CreateWorld> {
  const load = files[`./${name}.ts`]
  return load ? load() : Promise.reject(new Error(`There is no world called ${name}`))
}
