import type { CSSProperties } from 'react'
import type { DexEntry } from '../../../data/types'
import { distribution, share, standing } from '../ranks'
import { Section } from '../Section'
import { STAT_NAMES } from '../words'

const STEP = 10
/** The few that go over it stay at the end */
const TOP = 200

interface Column {
  values: number[]
  ridge: string
}
let known: { entries: DexEntry[]; stats: Column[]; totals: number[] } | null = null

const sum = (stats: number[]) => stats.reduce((total, stat) => total + stat, 0)

const beats = (percentage: number) =>
  percentage ? `supera al ${percentage} %` : 'supera a muy pocos'

/** The same for every page, so it is worked out once */
function columnsOf(entries: DexEntry[]) {
  if (known?.entries !== entries) {
    const stats = STAT_NAMES.map((_, index) => {
      const values = entries.map((entry) => entry.stats[index])
      return { values, ridge: ridgeOf(distribution(values, STEP, TOP)) }
    })
    known = { entries, stats, totals: entries.map((entry) => sum(entry.stats)) }
  }
  return known
}

/** Outline of how many Pokemon have each value, in a box of 200 by 40 */
function ridgeOf(counts: number[]): string {
  const top = Math.max(...counts)
  const points = counts.map((count, index) => [(index + 0.5) * STEP, 40 - (count / top) * 38])
  const [first, ...rest] = [[0, 40], ...points, [TOP, 40]]
  let path = `M${first.join(' ')}`
  rest.forEach(([x, y], index) => {
    const [px, py] = index ? rest[index - 1] : first
    const middle = (px + x) / 2
    path += `C${middle} ${py.toFixed(1)} ${middle} ${y.toFixed(1)} ${x} ${y.toFixed(1)}`
  })
  return `${path}Z`
}

export function Stats({ entries, stats }: { entries: DexEntry[]; stats: DexEntry['stats'] }) {
  const { stats: columns, totals } = columnsOf(entries)
  const total = sum(stats)
  return (
    <Section id="estadisticas" title="Estadísticas">
      <p className="total">
        <strong>{total}</strong>
        <span>puntos en total. {standing(total, totals)}</span>
      </p>
      <ul className="stats" role="list">
        {STAT_NAMES.map((name, index) => {
          const value = stats[index]
          const { values, ridge } = columns[index]
          return (
            <li
              key={name}
              style={{ '--at': `${Math.min(100, (value / TOP) * 100)}%` } as CSSProperties}
            >
              <span className="stat-name">{name}</span>
              <b>{value}</b>
              <span className="stat-ridge" aria-hidden="true">
                <svg viewBox="0 0 200 40" preserveAspectRatio="none">
                  <path d={ridge} />
                </svg>
                <svg viewBox="0 0 200 40" preserveAspectRatio="none">
                  <path d={ridge} />
                </svg>
                <i />
              </span>
              <span className="stat-share">{beats(share(value, values))}</span>
            </li>
          )
        })}
      </ul>
      <p className="data-note">
        Cada silueta junta a los {entries.length} Pokémon: cuanto más alta, más son los que tienen
        ese valor. Lo iluminado es lo que este deja atrás.
      </p>
    </Section>
  )
}
