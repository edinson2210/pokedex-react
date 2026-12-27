import { useId } from 'react'
import { Icon } from '../../ui/Icon'
import { SORT_KEYS, SORTS } from './query'
import type { DexQuery, SortKey } from './query'

interface SortControlProps {
  query: DexQuery
  onChange: (query: DexQuery) => void
}

export function SortControl({ query, onChange }: SortControlProps) {
  const id = useId()
  const { sort, descending } = query
  const direction =
    sort === 'name'
      ? descending
        ? 'De la Z a la A'
        : 'De la A a la Z'
      : descending
        ? 'De mayor a menor'
        : 'De menor a mayor'

  return (
    <div className="dex-sort">
      <label htmlFor={id}>Ordenar por</label>
      <select
        id={id}
        className="control"
        value={sort}
        onChange={(event) => {
          const next = event.target.value as SortKey
          onChange({ ...query, sort: next, descending: SORTS[next].descending })
        }}
      >
        {SORT_KEYS.map((option) => (
          <option key={option} value={option}>
            {SORTS[option].label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="control"
        aria-label={`${direction}. Invertir el orden`}
        title={direction}
        onClick={() => onChange({ ...query, descending: !descending })}
      >
        <Icon name={descending ? 'down' : 'up'} />
      </button>
    </div>
  )
}
