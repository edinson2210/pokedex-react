import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { DexEntry } from '../../data/types'
import { Icon } from '../../ui/Icon'
import { Stand } from '../pokemon/Stand'
import { scoreOf } from './game'
import type { Game } from './game'
import { Lamps } from './Lamps'
import { finalWords, inARow } from './words'

interface SummaryProps {
  game: Game
  byId: ReadonlyMap<number, DexEntry>
  /** Best streak ever on this device */
  best: number
  onAgain: () => void
}

export function Summary({ game, byId, best, onAgain }: SummaryProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const { right, alone, missed } = scoreOf(game)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    heading.current?.focus({ preventScroll: true })
  }, [])

  return (
    <main id="contenido" className="quiz-summary">
      <section className="quiz-words">
        <h1 ref={heading} tabIndex={-1}>
          <b>{right}</b> de {game.rounds.length}
        </h1>
        <p className="quiz-verdict">{finalWords(right)}</p>
        <ul className="quiz-marks" role="list">
          {best > 0 && (
            <li>
              Tu mejor racha: <b>{inARow(best)}</b>
            </li>
          )}
          {alone > 0 && (
            <li>
              Sin pistas: <b>{alone}</b>
            </li>
          )}
        </ul>
      </section>

      <ol className="quiz-ten" role="list" aria-label="Los diez de esta partida">
        {game.rounds.map(({ answer }, index) => {
          const { id, slug, name, types } = byId.get(answer)!
          const gone = missed.includes(id)
          return (
            <li key={id} data-missed={gone || undefined} style={{ '--i': index } as CSSProperties}>
              <Link viewTransition to={`/pokemon/${slug}`} state={{ game: true }}>
                <Stand id={id} types={types} />
                <span className="quiz-name">{name}</span>
                {gone && <span className="quiz-missed">Se te escapó</span>}
              </Link>
            </li>
          )
        })}
      </ol>

      <div className="quiz-pad">
        <Lamps game={game} />
        <button type="button" className="quiz-next" onClick={onAgain}>
          Jugar otra vez
          <Icon name="right" />
        </button>
      </div>
    </main>
  )
}
