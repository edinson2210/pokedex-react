import { useState } from 'react'
import type { DexDetail } from '../../../data/types'
import { Section } from '../Section'

const FIRST = 3

export function Places({ name, places }: { name: string; places: DexDetail['places'] }) {
  const [all, setAll] = useState(false)
  if (!places.length) {
    return (
      <Section id="lugares" title="Dónde encontrarlo">
        <p className="data-statement">No tenemos lugares cargados para {name}.</p>
        <p className="data-note">
          PokéAPI, de donde salen estos datos, no tiene ninguno. Puede que se consiga de otra
          manera, o que todavía falte cargarlo.
        </p>
      </Section>
    )
  }
  const shown = all ? places : places.slice(0, FIRST)
  return (
    <Section id="lugares" title="Dónde encontrarlo">
      <dl className="places">
        {shown.map(({ game, areas }) => (
          <div key={game}>
            <dt>{game}</dt>
            <dd>{areas.join(', ')}</dd>
          </div>
        ))}
      </dl>
      {places.length > FIRST && (
        <button type="button" className="control more" onClick={() => setAll(!all)}>
          {all ? 'Ver menos' : `Ver los otros ${places.length - FIRST} juegos`}
        </button>
      )}
    </Section>
  )
}
