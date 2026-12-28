import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useNavigationType } from 'react-router-dom'
import { loadModels } from '../../data/load'
import type { DexEntry, ModelBook } from '../../data/types'
import { regionName } from '../../lib/regions'
import { usePageTitle } from '../../ui/hooks'
import { Icon } from '../../ui/Icon'
import { Notice } from '../../ui/Notice'
import { useDex } from '../dex/useDex'
import { wayBack } from '../dex/place'
import { useMusic } from '../music/music'
import { CornerLid } from '../pokemon/CornerLid'
import { canPlayCries } from '../pokemon/cries'
import { useData } from '../pokemon/useData'
import { register } from '../register/useRegister'
import { ALL, askClue, choose, goOn, isOver, makeGame, makePool } from './game'
import type { Clue, Game } from './game'
import { createMemory } from './memory'
import { RegionSheet } from './RegionSheet'
import { Round } from './Round'
import { saveGame, savedGame } from './saved'
import { Summary } from './Summary'
import { voice } from './voice'
import '../pokemon/pokemon.css'
import './quiz.css'

const memory = createMemory(() => window.localStorage)

/** Without the book of models the game goes on with pictures */
const loadBook = () => loadModels().catch((): ModelBook => ({}))

export function QuizPage() {
  usePageTitle('¿Quién es ese Pokémon? · Pokédex')
  useMusic('game')
  const { entries, failed, retry } = useDex()
  const { data: models } = useData('models', loadBook)

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  if (entries && models) return <Quiz entries={entries} models={models} />
  return (
    <div className="quiz">
      <CornerLid {...wayBack()} title="Pokédex" label="Pokédex, volver a la lista" />
      <main id="contenido" className="quiz-notice">
        {failed ? (
          <Notice title="No pudimos cargar el juego">
            <p role="alert">Revisá tu conexión y probá otra vez.</p>
            <button type="button" className="control main" onClick={retry}>
              Reintentar
            </button>
          </Notice>
        ) : (
          <p className="sr-only" role="status">
            Cargando
          </p>
        )}
      </main>
    </div>
  )
}

/** Fades between the game and its summary, where the browser can */
function fade(update: () => void) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (calm || typeof document.startViewTransition !== 'function') update()
  else document.startViewTransition(() => flushSync(update))
}

function Quiz({ entries, models }: { entries: DexEntry[]; models: ModelBook }) {
  const { region, sound, streak, best } = useSyncExternalStore(memory.subscribe, memory.read)
  const { state } = useLocation()
  const way = useNavigationType()
  const [audible] = useState(canPlayCries)
  const [choosing, setChoosing] = useState(false)
  const byId = useMemo(() => new Map(entries.map((entry) => [entry.id, entry])), [entries])

  const start = (from: number) => makeGame(makePool(entries, models, from), from, Math.random)
  const [game, setGame] = useState<Game>(() => {
    const saved = savedGame(new Set(byId.keys()))
    // Whoever comes in through the door after a whole game wants another one
    const again = way === 'PUSH' && !(state as { resume?: boolean } | null)?.resume
    return saved && !(again && isOver(saved)) ? saved : start(region)
  })
  useEffect(() => saveGame(game), [game])

  const over = isOver(game)
  const restart = (from: number) => {
    voice.hush()
    const next = start(from)
    if (over) fade(() => setGame(next))
    else setGame(next)
  }
  const answer = (id: number) => {
    const next = choose(game, id)
    if (next === game) return
    const right = id === game.rounds[game.at].answer
    memory.count(right)
    if (right) register.add(id)
    setGame(next)
  }
  const advance = () => {
    voice.hush()
    const next = goOn(game)
    if (isOver(next)) fade(() => setGame(next))
    else setGame(next)
  }

  const place = region === ALL ? 'Todas las regiones' : regionName(region)
  return (
    <div className="quiz" data-over={over || undefined}>
      <CornerLid {...wayBack()} title="Pokédex" label="Pokédex, volver a la lista" />
      <div className="quiz-tools">
        <button
          type="button"
          className="control"
          aria-haspopup="dialog"
          aria-label={`${place}: cambiar de región`}
          onClick={() => setChoosing(true)}
        >
          <span className="quiz-place">{place}</span>
          {region === ALL && <span className="quiz-place is-short">Todas</span>}
          <Icon name="down" />
        </button>
        {audible && (
          <button
            type="button"
            className="control"
            aria-pressed={sound}
            aria-label="Sonido"
            title={sound ? 'Silenciar' : 'Activar el sonido'}
            onClick={() => {
              if (sound) voice.hush()
              memory.setSound(!sound)
            }}
          >
            <Icon name={sound ? 'sound' : 'muted'} />
          </button>
        )}
      </div>
      {over ? (
        <Summary game={game} byId={byId} best={best} onAgain={() => restart(region)} />
      ) : (
        <Round
          game={game}
          byId={byId}
          sound={audible && sound}
          streak={streak}
          total={entries.length}
          onClue={(clue: Clue) => setGame(askClue(game, clue))}
          onChoose={answer}
          onNext={advance}
        />
      )}
      {choosing && (
        <RegionSheet
          region={region}
          playing={!over && (game.at > 0 || game.rounds[0].chosen !== null)}
          onClose={() => setChoosing(false)}
          onChoose={(next) => {
            memory.setRegion(next)
            setChoosing(false)
            restart(next)
          }}
        />
      )}
    </div>
  )
}
