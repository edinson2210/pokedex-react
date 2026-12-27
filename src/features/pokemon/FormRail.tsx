import { useState } from 'react'
import type { DexEntry, DexForm, ModelBook } from '../../data/types'
import { kindOf } from './bodies'
import { shortList } from './forms'
import { iconOf, picturesOf } from './pictures'

interface FormRailProps {
  entry: DexEntry
  forms: DexForm[]
  book: ModelBook
  selected: DexForm | null
  onSelect: (form: DexForm | null) => void
  /** To the section with all of them */
  onMore: () => void
}

/** The forms at hand on the first screen, with the tiny pictures of the games: a kilobyte each. */
export function FormRail({ entry, forms, book, selected, onSelect, onMore }: FormRailProps) {
  if (!forms.length) return null
  const { shown, more } = shortList(forms, book, selected)
  return (
    <div className="rail" role="group" aria-label="Formas">
      {[null, ...shown].map((form) => {
        const { id, name } = form ?? entry
        return (
          <button
            key={id}
            type="button"
            aria-pressed={form === selected}
            aria-label={book[id] ? `${name}, en 3D` : name}
            title={name}
            data-kind={(form && kindOf(form.slug)) ?? undefined}
            onClick={() => onSelect(form)}
          >
            <Tiny id={id} />
          </button>
        )
      })}
      {more > 0 && (
        <button
          type="button"
          className="rail-more"
          aria-label={`Ver las ${forms.length + 1} formas`}
          title="Ver todas las formas"
          onClick={onMore}
        >
          +{more}
        </button>
      )}
    </div>
  )
}

function Tiny({ id }: { id: number }) {
  const [failed, setFailed] = useState(0)
  const source = [iconOf(id), ...picturesOf(id)][failed]
  if (!source) return <span aria-hidden="true">?</span>
  return (
    <img
      crossOrigin="anonymous"
      src={source}
      alt=""
      width={96}
      height={96}
      decoding="async"
      draggable={false}
      onError={() => setFailed(failed + 1)}
    />
  )
}
