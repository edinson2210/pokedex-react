import { useState } from 'react'
import type { CSSProperties } from 'react'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import type { PokemonTypeName } from '../../lib/pokemonTypes'
import { picturesOf } from './pictures'

interface StandProps {
  id: number
  types: PokemonTypeName[]
  className?: string
}

/** A picture over the disc of light that the list uses, in the colours of its types. */
export function Stand({ id, types, className = '' }: StandProps) {
  const [failed, setFailed] = useState(0)
  const [first, second = first] = types
  const source = picturesOf(id)[failed]
  const light = {
    '--light': TYPE_THEME[first].light,
    '--rim': TYPE_THEME[second].light,
  } as CSSProperties
  return (
    <span className={`stand ${className}`} style={light}>
      <span className="stand-disc" />
      {source ? (
        <img
          crossOrigin="anonymous"
          key={source}
          src={source}
          alt=""
          width={512}
          height={512}
          loading="lazy"
          decoding="async"
          onError={() => setFailed((count) => count + 1)}
        />
      ) : (
        <span className="stand-lost">Sin imagen</span>
      )}
    </span>
  )
}
