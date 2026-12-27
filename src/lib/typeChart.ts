import { TYPE_ORDER, TYPE_THEME } from './pokemonTypes'
import type { PokemonTypeName } from './pokemonTypes'

interface Against {
  double: PokemonTypeName[]
  half: PokemonTypeName[]
  none?: PokemonTypeName[]
}

/** What each type takes from attacks, since the sixth generation. */
const CHART: Record<PokemonTypeName, Against> = {
  normal: { double: ['fighting'], half: [], none: ['ghost'] },
  fire: {
    double: ['water', 'ground', 'rock'],
    half: ['fire', 'grass', 'ice', 'bug', 'steel', 'fairy'],
  },
  water: { double: ['electric', 'grass'], half: ['fire', 'water', 'ice', 'steel'] },
  electric: { double: ['ground'], half: ['electric', 'flying', 'steel'] },
  grass: {
    double: ['fire', 'ice', 'poison', 'flying', 'bug'],
    half: ['water', 'electric', 'grass', 'ground'],
  },
  ice: { double: ['fire', 'fighting', 'rock', 'steel'], half: ['ice'] },
  fighting: { double: ['flying', 'psychic', 'fairy'], half: ['bug', 'rock', 'dark'] },
  poison: { double: ['ground', 'psychic'], half: ['grass', 'fighting', 'poison', 'bug', 'fairy'] },
  ground: { double: ['water', 'grass', 'ice'], half: ['poison', 'rock'], none: ['electric'] },
  flying: {
    double: ['electric', 'ice', 'rock'],
    half: ['grass', 'fighting', 'bug'],
    none: ['ground'],
  },
  psychic: { double: ['bug', 'ghost', 'dark'], half: ['fighting', 'psychic'] },
  bug: { double: ['fire', 'flying', 'rock'], half: ['grass', 'fighting', 'ground'] },
  rock: {
    double: ['water', 'grass', 'fighting', 'ground', 'steel'],
    half: ['normal', 'fire', 'poison', 'flying'],
  },
  ghost: { double: ['ghost', 'dark'], half: ['poison', 'bug'], none: ['normal', 'fighting'] },
  dragon: { double: ['ice', 'dragon', 'fairy'], half: ['fire', 'water', 'electric', 'grass'] },
  dark: { double: ['fighting', 'bug', 'fairy'], half: ['ghost', 'dark'], none: ['psychic'] },
  steel: {
    double: ['fire', 'fighting', 'ground'],
    half: [
      'normal',
      'grass',
      'ice',
      'flying',
      'psychic',
      'bug',
      'rock',
      'dragon',
      'steel',
      'fairy',
    ],
    none: ['poison'],
  },
  fairy: { double: ['poison', 'steel'], half: ['fighting', 'bug', 'dark'], none: ['dragon'] },
}

export interface DefenceGroup {
  factor: number
  types: PokemonTypeName[]
}

/** Times the usual damage that an attack of a type does to somebody of those types: 0 to 4 */
export const factorOf = (attack: PokemonTypeName, types: PokemonTypeName[]) =>
  types.reduce((factor, type) => {
    const { double, half, none } = CHART[type]
    if (none?.includes(attack)) return 0
    return factor * (double.includes(attack) ? 2 : half.includes(attack) ? 0.5 : 1)
  }, 1)

/** Attacking types by the damage they do, worst first. Those that do the normal one are left out. */
export function defences(types: PokemonTypeName[]): DefenceGroup[] {
  return [4, 2, 0.5, 0.25, 0]
    .map((factor) => ({
      factor,
      types: TYPE_ORDER.filter((attack) => factorOf(attack, types) === factor),
    }))
    .filter((group) => group.types.length > 0)
}

const names = (types: PokemonTypeName[]) => types.map((type) => TYPE_THEME[type].label).join(' y ')

/** By ability id: the types it takes nothing from, and those it takes half from. */
const NOTHING: Record<number, PokemonTypeName> = {
  10: 'electric',
  11: 'water',
  18: 'fire',
  26: 'ground',
  31: 'electric',
  78: 'electric',
  87: 'water',
  114: 'water',
  157: 'grass',
  273: 'fire',
  297: 'ground',
}
const HALF: Record<number, PokemonTypeName[]> = {
  47: ['fire', 'ice'],
  85: ['fire'],
  199: ['fire'],
  272: ['ghost'],
}
const SOFTENS = [111, 116, 232]
const WONDER_GUARD = 25

/** How an ability changes those defences, ready to follow its name. Null when it does not. */
export function abilityEffects(ability: number, types: PokemonTypeName[]): string | null {
  const none = NOTHING[ability]
  if (none) {
    return factorOf(none, types) ? `los ataques de tipo ${names([none])} no le hacen nada` : null
  }
  const half = HALF[ability]?.filter((type) => factorOf(type, types) > 0)
  if (half?.length) return `recibe la mitad de los ataques de tipo ${names(half)}`
  if (SOFTENS.includes(ability)) return 'sus debilidades le hacen un cuarto menos de daño'
  if (ability === WONDER_GUARD) return 'solo le hacen daño los ataques a los que es débil'
  return null
}
