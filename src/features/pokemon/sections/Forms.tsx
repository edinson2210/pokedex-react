import type { DexEntry, DexForm, ModelBook } from '../../../data/types'
import { formsLead } from '../forms'
import { Section } from '../Section'
import { Stand } from '../Stand'
import { TypeNames } from '../TypeNames'
import { STAT_NAMES } from '../words'

interface FormsProps {
  entry: DexEntry
  forms: DexForm[]
  /** Null until it is known who has a model */
  book: ModelBook | null
  selected: DexForm | null
  onSelect: (form: DexForm | null) => void
}

/** "Ataque +46, Defensa +33" */
function changes(base: DexEntry['stats'], stats: DexEntry['stats']): string {
  const words = stats.flatMap((value, index) => {
    const change = value - base[index]
    return change ? `${STAT_NAMES[index]} ${change > 0 ? '+' : '−'}${Math.abs(change)}` : []
  })
  return words.join(', ') || 'Las mismas estadísticas'
}

export function Forms({ entry, forms, book, selected, onSelect }: FormsProps) {
  if (!forms.length) return null
  const options = [null, ...forms]
  return (
    <Section id="formas" title="Formas" lead={formsLead(forms, entry, book)}>
      <ul className="forms" role="list">
        {options.map((form) => {
          const { id, types, stats } = form ?? entry
          return (
            <li key={id}>
              <button type="button" aria-pressed={form === selected} onClick={() => onSelect(form)}>
                <Stand id={id} types={types} />
                {form === selected ? (
                  <span className="forms-tag is-shown">En escena</span>
                ) : (
                  book?.[id] && <span className="forms-tag">3D</span>
                )}
                <span className="step-name">{form?.name ?? entry.name}</span>
                <TypeNames types={types} plain />
                <span className="step-how">
                  {form ? changes(entry.stats, stats) : 'La forma habitual'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
