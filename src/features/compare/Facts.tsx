import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import { Icon } from '../../ui/Icon'
import { kilos, STAT_NAMES } from '../pokemon/words'
import { clash, damageWords } from './clash'
import type { Attack } from './clash'
import type { Contender } from './contender'
import type { Pair } from './usePair'
import { length, sizeWords, statWords, thingAsHeavy, thingAsTall, weightWords } from './words'

/** A bar as long as its half is at least this good */
const STRONG = 120

const pageOf = ({ entry, form }: Contender) =>
  `/pokemon/${entry.slug}${form ? `?forma=${form.slug}` : ''}`
const total = (stats: number[]) => stats.reduce((sum, stat) => sum + stat, 0)

/** Everything that can be compared with numbers, one against the other. */
export function Facts({ pair }: { pair: Pair }) {
  const [a, b] = pair
  const size = sizeWords(a, b)
  const fight = clash(a, b)
  const top = Math.max(STRONG, ...a.stats, ...b.stats)
  const things = (find: (one: Contender) => string | null, verb: string) => {
    const [first, second] = pair.map(find)
    const same = a.slug === b.slug
    const said = [
      first && `${a.name} ${verb} más o menos como ${first}.`,
      !same && second && `${b.name} ${verb} más o menos como ${second}.`,
    ].filter(Boolean)
    return said.join(' ')
  }
  const tall = things(thingAsTall, 'mide')
  const heavy = things(({ weight }) => thingAsHeavy(weight), 'pesa')

  return (
    <div className="cmp-facts" id="datos">
      <div className="cmp-names" aria-hidden="true">
        <span>{a.name}</span>
        <span>{b.name}</span>
      </div>

      <Fact title={a.long && b.long ? 'Largo' : a.long || b.long ? 'Tamaño' : 'Altura'}>
        <Versus
          pair={pair}
          value={({ height, long }) => (
            <>
              {length(height)}
              {(a.long || b.long) && <small>{long ? 'de largo' : 'de alto'}</small>}
            </>
          )}
          best={Math.sign(a.height - b.height)}
        />
        {size.pile && <p className="cmp-say">{size.pile}</p>}
        {tall && <p>{tall}</p>}
        {size.note && <p className="cmp-small">{size.note}</p>}
      </Fact>

      <Fact title="Peso">
        <Versus
          pair={pair}
          value={({ weight }) =>
            weight ? kilos(weight) : <span className="cmp-unknown">{kilos(weight)}</span>
          }
          best={a.weight && b.weight ? Math.sign(a.weight - b.weight) : 0}
        />
        <p className="cmp-say">{weightWords(a, b)}</p>
        {heavy && <p>{heavy}</p>}
      </Fact>

      <Fact title="¿Quién gana en cada cosa?">
        <p className="cmp-say">{statWords(a.name, a.stats, b.name, b.stats)}</p>
        <table className="cmp-stats">
          <caption className="sr-only">Las seis estadísticas de cada uno</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">{a.name}</th>
              <th scope="col">Estadística</th>
              <th scope="col">{b.name}</th>
            </tr>
          </thead>
          <tbody>
            {STAT_NAMES.map((name, i) => (
              <tr key={name}>
                <Bar value={a.stats[i]} top={top} wins={a.stats[i] > b.stats[i]} />
                <th scope="row">{i ? name : 'PS (vida)'}</th>
                <Bar value={b.stats[i]} top={top} wins={b.stats[i] > a.stats[i]} />
              </tr>
            ))}
            <tr className="cmp-total">
              <td>
                <b>{total(a.stats)}</b>
              </td>
              <th scope="row">Todo sumado</th>
              <td>
                <b>{total(b.stats)}</b>
              </td>
            </tr>
          </tbody>
        </table>
      </Fact>

      <Fact title="¿Y si se pelean?">
        <p className="cmp-say">{fight.verdict}.</p>
        <div className="cmp-clash">
          <Attacks from={a} to={b} attacks={fight.first} wins={fight.winner === 0} />
          <Attacks from={b} to={a} attacks={fight.second} wins={fight.winner === 1} />
        </div>
        <p className="cmp-small">
          Esto mira solo los tipos. En una pelea de verdad también cuentan el nivel, las
          estadísticas y los ataques que sabe cada uno, que pueden ser de otros tipos.
        </p>
      </Fact>

      <nav className="cmp-pages" aria-label="Seguir">
        <button type="button" className="control main" onClick={toTop}>
          Verlos otra vez
          <Icon name="up" />
        </button>
        {pair.map(
          (one, side) =>
            (side === 0 || one.slug !== a.slug) && (
              <Link key={side} className="control" viewTransition to={pageOf(one)}>
                Ver la ficha de {one.name}
              </Link>
            ),
        )}
      </nav>
    </div>
  )
}

function toTop() {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' })
}

function Fact({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cmp-fact">
      <h2>{title}</h2>
      {children}
    </section>
  )
}

interface VersusProps {
  pair: Pair
  value: (one: Contender) => ReactNode
  /** 1: the first one has more. -1: the second. 0: nobody, or nobody knows. */
  best: number
}

function Versus({ pair, value, best }: VersusProps) {
  return (
    <dl className="cmp-versus">
      {pair.map((one, side) => (
        <div key={side} data-side={side} data-best={best === (side ? -1 : 1) || undefined}>
          <dt className="sr-only">{one.name}</dt>
          <dd>{value(one)}</dd>
        </div>
      ))}
    </dl>
  )
}

function Bar({ value, top, wins }: { value: number; top: number; wins: boolean }) {
  return (
    <td data-wins={wins || undefined}>
      <b>
        {value}
        {wins && <span className="sr-only">, gana</span>}
      </b>
      <i style={{ '--at': value / top } as CSSProperties} />
    </td>
  )
}

interface AttacksProps {
  from: Contender
  to: Contender
  attacks: Attack[]
  wins: boolean
}

function Attacks({ from, to, attacks, wins }: AttacksProps) {
  return (
    <div data-wins={wins || undefined}>
      <h3>
        {from.name} contra {to.name}
      </h3>
      <ul role="list">
        {attacks.map(({ type, factor }) => (
          <li key={type}>
            <span style={{ background: TYPE_THEME[type].light }}>{TYPE_THEME[type].label}</span>
            Hace {damageWords(factor)}
          </li>
        ))}
      </ul>
    </div>
  )
}
