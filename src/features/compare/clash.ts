// Who has the advantage, only by the types: what the attacks of the types of each one do to the
// other. Attacks of other types, levels and numbers are another story, and the page says so.
import type { PokemonTypeName } from '../../lib/pokemonTypes'
import { factorOf } from '../../lib/typeChart'

export interface Fighter {
  name: string
  types: PokemonTypeName[]
}
export interface Attack {
  type: PokemonTypeName
  /** Times the usual damage: 4, 2, 1, 0.5, 0.25 or 0 */
  factor: number
}

export interface Clash {
  /** One sentence, without its full stop */
  verdict: string
  /** What each of its types does to the other */
  first: Attack[]
  second: Attack[]
  /** 0 or 1, or null when nobody has it */
  winner: 0 | 1 | null
}

const attacksOf = (from: Fighter, to: Fighter): Attack[] =>
  from.types.map((type) => ({ type, factor: factorOf(type, to.types) }))
const best = (attacks: Attack[]) => Math.max(...attacks.map(({ factor }) => factor))

export function clash(a: Fighter, b: Fighter): Clash {
  const first = attacksOf(a, b)
  const second = attacksOf(b, a)
  const [mine, yours] = [best(first), best(second)]
  if (mine === yours) {
    const verdict =
      mine === 0
        ? 'Ninguno le hace nada al otro'
        : mine === 1
          ? 'Ninguno tiene ventaja'
          : `Ninguno tiene ventaja: los dos se hacen ${mine > 1 ? damageWords(mine) : 'menos daño'}`
    return { verdict, first, second, winner: null }
  }
  const [top, low] = [Math.max(mine, yours), Math.min(mine, yours)]
  const much = low === 0 || top / low >= 4
  const winner = mine > yours ? 0 : 1
  const { name } = [a, b][winner]
  return { verdict: `${name} tiene ${much ? 'mucha ' : ''}ventaja`, first, second, winner }
}

const DAMAGE: Record<number, string> = {
  4: 'cuatro veces más daño',
  2: 'el doble de daño',
  1: 'el daño normal',
  0.5: 'la mitad del daño',
  0.25: 'un cuarto del daño',
  0: 'nada de daño',
}
export const damageWords = (factor: number) => DAMAGE[factor]
