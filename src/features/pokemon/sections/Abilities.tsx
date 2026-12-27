import type { AbilityBook, DexDetail } from '../../../data/types'
import { Section } from '../Section'

interface AbilitiesProps {
  abilities: DexDetail['abilities']
  book: AbilityBook
}

export function Abilities({ abilities, book }: AbilitiesProps) {
  const known = abilities.filter(({ id }) => book[id])
  if (!known.length) return null
  return (
    <Section id="habilidades" title="Habilidades">
      <dl className="abilities">
        {known.map(({ id, hidden }) => (
          <div key={`${id} ${hidden}`}>
            <dt>
              {book[id].name}
              {hidden && <span>Oculta: muy pocos la tienen</span>}
            </dt>
            <dd>{book[id].text}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}
