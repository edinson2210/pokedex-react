import type { CSSProperties } from 'react'
import { TYPE_ORDER, TYPE_THEME } from '../../lib/pokemonTypes'
import { REGIONS } from '../../lib/regions'
import { RARITIES, RARITY_NAMES, toggle, toggleType } from './query'
import type { DexQuery } from './query'
import { SortControl } from './SortControl'

interface QueryProps {
  query: DexQuery
  onChange: (query: DexQuery) => void
}

export function FilterPanel({ query, onChange }: QueryProps) {
  return (
    <div className="dex-filters">
      <fieldset className="dex-filter-types">
        <legend>Tipo, uno o dos a la vez</legend>
        <div>
          {TYPE_ORDER.map((type) => (
            <button
              key={type}
              type="button"
              className="control dex-type"
              style={{ '--light': TYPE_THEME[type].light } as CSSProperties}
              aria-pressed={query.types.includes(type)}
              onClick={() => onChange({ ...query, types: toggleType(query.types, type) })}
            >
              {TYPE_THEME[type].label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="dex-filter-regions">
        <legend>Región</legend>
        <div>
          {REGIONS.map((name, index) => (
            <button
              key={name}
              type="button"
              className="control"
              aria-pressed={query.gens.includes(index + 1)}
              onClick={() => onChange({ ...query, gens: toggle(query.gens, index + 1) })}
            >
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Especiales</legend>
        <div>
          {RARITY_NAMES.map((rarity) => (
            <button
              key={rarity}
              type="button"
              className="control"
              aria-pressed={query.rarities.includes(rarity)}
              onClick={() => onChange({ ...query, rarities: toggle(query.rarities, rarity) })}
            >
              {RARITIES[rarity].label}
            </button>
          ))}
        </div>
      </fieldset>
      <SortControl query={query} onChange={onChange} />
    </div>
  )
}
