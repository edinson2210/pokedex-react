import { TYPE_THEME } from '../../lib/pokemonTypes'
import type { PokemonTypeName } from '../../lib/pokemonTypes'

/** Names of types: filled with their light, or only written with it. */
export function TypeNames({ types, plain }: { types: PokemonTypeName[]; plain?: boolean }) {
  return (
    <ul className={plain ? 'types is-plain' : 'types'} role="list">
      {types.map((type) => (
        <li key={type} style={{ '--light': TYPE_THEME[type].light } as React.CSSProperties}>
          {TYPE_THEME[type].label}
        </li>
      ))}
    </ul>
  )
}
