import type { Game } from './game'
import { scoreOf } from './game'

/** One lamp of the device for each round: how the game is going. */
export function Lamps({ game }: { game: Game }) {
  const { rounds, at } = game
  const { right } = scoreOf(game)
  return (
    <div className="quiz-lamps">
      <p className="sr-only">
        {`Ronda ${Math.min(at + 1, rounds.length)} de ${rounds.length}. Aciertos: ${right}.`}
      </p>
      {rounds.map(({ answer, chosen }, index) => (
        <i
          key={answer}
          data-look={
            chosen !== null
              ? chosen === answer
                ? 'right'
                : 'missed'
              : index === at
                ? 'now'
                : undefined
          }
        />
      ))}
    </div>
  )
}
