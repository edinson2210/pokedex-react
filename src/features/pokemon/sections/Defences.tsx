import type { AbilityBook, DexDetail } from '../../../data/types'
import type { PokemonTypeName } from '../../../lib/pokemonTypes'
import { abilityEffects, defences } from '../../../lib/typeChart'
import { Section } from '../Section'
import { TypeNames } from '../TypeNames'

const FACTORS: Record<number, { sign: string; words: string }> = {
  4: { sign: '×4', words: 'Le hacen cuatro veces más daño' },
  2: { sign: '×2', words: 'Le hacen el doble de daño' },
  0.5: { sign: '½', words: 'Le hacen la mitad' },
  0.25: { sign: '¼', words: 'Le hacen un cuarto' },
  0: { sign: '0', words: 'No le hacen nada' },
}

interface DefencesProps {
  types: PokemonTypeName[]
  abilities: DexDetail['abilities']
  book: AbilityBook | null
}

export function Defences({ types, abilities, book }: DefencesProps) {
  const notes = abilities.flatMap(({ id }) => {
    const effect = abilityEffects(id, types)
    const name = book?.[id]?.name
    return effect && name ? { name, effect } : []
  })
  const always = abilities.length === 1
  return (
    <Section id="defensas" title="Defensas" lead="Lo que le hace cada tipo de ataque.">
      <dl className="defences">
        {defences(types).map(({ factor, types: attacks }) => (
          <div key={factor} data-weak={factor > 1 || undefined}>
            <dt>
              <b aria-hidden="true">{FACTORS[factor].sign}</b>
              <span>{FACTORS[factor].words}</span>
            </dt>
            <dd>
              <TypeNames types={attacks} plain={factor < 1} />
            </dd>
          </div>
        ))}
      </dl>
      {notes.map(({ name, effect }) => (
        <p key={name} className="data-note">
          {always ? `Pero tiene ${name}` : `Si su habilidad es ${name}`}: {effect}.
        </p>
      ))}
    </Section>
  )
}
