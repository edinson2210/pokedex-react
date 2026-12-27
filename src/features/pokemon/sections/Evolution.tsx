import { Link } from 'react-router-dom'
import type { DexEntry, EvolutionNode } from '../../../data/types'
import { Icon } from '../../../ui/Icon'
import { planEvolution } from '../evolution'
import type { EvolutionStep } from '../evolution'
import { Section } from '../Section'
import { Stand } from '../Stand'

interface EvolutionProps {
  current: DexEntry
  entries: DexEntry[]
  root: EvolutionNode
}

export function Evolution({ current, entries, root }: EvolutionProps) {
  const { trunk, branches } = planEvolution(root)
  if (trunk.length === 1 && !branches.length) {
    return (
      <Section id="evolucion" title="Evolución">
        <p className="data-statement">{current.name} no evoluciona, ni viene de otro Pokémon.</p>
      </Section>
    )
  }

  const step = ({ id, how }: EvolutionStep, index: number) => {
    const entry = entries[id - 1]
    return (
      <li key={id} className="step">
        {(index > 0 || how.length > 0) && <Icon name="right" />}
        <Link to={`/pokemon/${entry.slug}`} aria-current={id === current.id ? 'page' : undefined}>
          <Stand id={id} types={entry.types} />
          <span className="step-name">{entry.name}</span>
          {how.length > 0 && (
            <span className="step-how">
              {how.map((way, at) => (
                <span key={way}>
                  {at > 0 && 'o '}
                  {way}
                </span>
              ))}
            </span>
          )}
        </Link>
      </li>
    )
  }

  const last = entries[trunk[trunk.length - 1].id - 1]
  return (
    <Section id="evolucion" title="Evolución">
      <div
        className="evolution"
        data-stages={trunk.length}
        data-shape={!branches.length ? 'line' : branches.length > 3 ? 'many' : 'split'}
      >
        <ol className="steps trunk" role="list">
          {trunk.map(step)}
        </ol>
        {branches.length > 0 && (
          <>
            <p className="evolution-split">
              {last.name} puede tomar {branches.length} caminos
            </p>
            <ul className="paths" role="list">
              {branches.map((branch) => (
                <li key={branch[0].id}>
                  <ol className="steps" role="list">
                    {branch.map(step)}
                  </ol>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Section>
  )
}
