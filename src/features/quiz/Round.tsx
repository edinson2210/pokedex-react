import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { DexEntry } from '../../data/types'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import { useMedia } from '../../ui/hooks'
import { Icon } from '../../ui/Icon'
import { News } from '../pokemon/News'
import { firstPicture, picturesOf } from '../pokemon/pictures'
import { TypeNames } from '../pokemon/TypeNames'
import { useRegister } from '../register/useRegister'
import { Flat } from './Flat'
import type { Clue, Game } from './game'
import { Lamps } from './Lamps'
import { useSecret, useView } from './useSecret'
import { voice } from './voice'
import { inARow, praise } from './words'

/** Milliseconds from the answer to the cry: when its colours are almost there */
const CRIES_AT = 850
/** Milliseconds until the scan of the stage reaches the top */
const SCANS_IN = 1050
/** A second tap of the same finger is not an order to go on */
const DOUBLE_TAP = 350
/** Longest that the names wait for the secret. A press on Siguiente must not choose one of them. */
const NAMES_WAIT = 1300
/** Milliseconds until a slow model lets its picture take its place */
const SLOW = 3500

const list = new Intl.ListFormat('es', { type: 'conjunction' })

interface RoundProps {
  game: Game
  byId: ReadonlyMap<number, DexEntry>
  sound: boolean
  /** Right answers in a row, with this one */
  streak: number
  /** Species in the Pokedex */
  total: number
  onClue: (clue: Clue) => void
  onChoose: (id: number) => void
  onNext: () => void
}

/** True once `delay` has passed with the same key */
function useAfter(key: string, delay: number): boolean {
  const [passed, setPassed] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => setPassed(key), delay)
    return () => window.clearTimeout(timer)
  }, [key, delay])
  return key !== '' && passed === key
}

/** One component for all the rounds: the stage goes from one secret to the next. */
export function Round(props: RoundProps) {
  const { game, byId, sound, streak, total, onClue, onChoose, onNext } = props
  const { rounds, at } = game
  const round = rounds[at]
  const entry = byId.get(round.answer)!
  const next = rounds[at + 1] && byId.get(rounds[at + 1].answer)
  const told = round.chosen !== null
  const right = round.chosen === round.answer

  const page = useRef<HTMLElement>(null)
  const view = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const forward = useRef<HTMLButtonElement>(null)
  const { visible, open, flat } = useSecret(entry, told, next)
  const turn = `${rounds[0].answer} ${at}`
  // While it is being scanned nothing moves but the light. Then its world opens and takes the room.
  const passed = useAfter(told ? turn : '', SCANS_IN)
  const scanned = told && (passed || open)
  useView(page, view, !told ? 'projector' : scanned ? entry.height : 'still')

  const waited = useAfter(turn, NAMES_WAIT)
  const slow = useAfter(turn, SLOW)
  const ready = visible || waited
  const calm = useMedia('(prefers-reduced-motion: reduce)')
  const { latest, seen } = useRegister()

  // Each round starts at its question, and each answer leads to the way on
  const before = useRef({ turn: '', told })
  useEffect(() => {
    if (before.current.turn !== turn) heading.current?.focus({ preventScroll: true })
    else if (told && !before.current.told) forward.current?.focus({ preventScroll: true })
    before.current = { turn, told }
  }, [turn, told])

  // The cries come while they are being looked at
  const coming = next?.id
  useEffect(() => {
    if (!sound) return
    voice.preload(round.answer)
    if (coming) voice.preload(coming)
  }, [sound, round.answer, coming])
  useEffect(() => voice.hush, [])
  // The summary shows its picture
  useEffect(() => {
    if (told) void firstPicture(picturesOf(round.answer))
  }, [told, round.answer])

  const answeredAt = useRef(-DOUBLE_TAP)
  const cry = useRef(0)
  useEffect(() => () => window.clearTimeout(cry.current), [turn])

  const pick = (id: number) => {
    if (told || !ready) return
    answeredAt.current = performance.now()
    voice.hush()
    if (sound) {
      voice.wake()
      const sing = () => void voice.play(round.answer).catch(() => {})
      cry.current = window.setTimeout(sing, calm ? 100 : CRIES_AT)
    }
    onChoose(id)
  }
  const goOn = () => {
    if (!told || performance.now() - answeredAt.current < DOUBLE_TAP) return
    window.clearTimeout(cry.current)
    onNext()
  }

  // The keyboard works from anywhere in the page
  const keys = useRef({ pick, goOn })
  useEffect(() => {
    keys.current = { pick, goOn }
  })
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const { key: pressed, target, altKey, ctrlKey, metaKey, repeat } = event
      if (altKey || ctrlKey || metaKey) return
      const element = target instanceof Element ? target : null
      if (element?.closest('dialog')) return
      if (pressed === 'Enter') {
        // Held down, it would answer and go on without anybody seeing anything
        if (repeat) event.preventDefault()
        else if (!element?.closest('a, button')) keys.current.goOn()
      } else if (/^[1-4]$/.test(pressed) && !repeat) {
        const id = round.options[Number(pressed) - 1]
        keys.current.pick(id)
      }
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [round.options])

  const [first, second = first] = entry.types
  const light = {
    '--letters': entry.name.length,
    // Until it is told, not even its light can say what it is
    ...(told && { '--light': TYPE_THEME[first].light, '--rim': TYPE_THEME[second].light }),
  } as CSSProperties
  const types = list.format(entry.types.map((type) => TYPE_THEME[type].label))
  const chosen = round.chosen === null ? undefined : byId.get(round.chosen)
  const verdict = right ? `${praise(at)} Es` : `No era ${chosen?.name}. Es`
  // After its colours, so as not to cover them
  const isNew = latest === entry.id && right && scanned

  return (
    <main
      id="contenido"
      ref={page}
      className="quiz-round"
      style={light}
      data-told={told ? (right ? 'right' : 'missed') : undefined}
      data-open={open || undefined}
      data-flat={flat || undefined}
    >
      <div className="quiz-backdrop" aria-hidden="true" />
      <div ref={view} className="quiz-view" />
      {flat || (slow && !visible) ? (
        <Flat key={entry.id} id={entry.id} told={told} />
      ) : (
        <div className="quiz-flat is-empty" aria-hidden="true">
          <span className="stand-disc" />
        </div>
      )}

      <section className="quiz-words" key={`${turn} ${told}`}>
        {told ? (
          <>
            <p className="quiz-verdict">{verdict}</p>
            <h1>{entry.name}</h1>
            <div className="quiz-facts">
              <TypeNames types={entry.types} />
              {right && streak > 1 && <p>{inARow(streak)}</p>}
              <Link viewTransition to={`/pokemon/${entry.slug}`} state={{ game: true }}>
                Ver su ficha
              </Link>
            </div>
          </>
        ) : (
          <h1 ref={heading} tabIndex={-1}>
            ¿Quién es ese Pokémon?
          </h1>
        )}
      </section>

      <div className="quiz-pad">
        <Lamps game={game} />
        <div className="quiz-keys" data-gone={scanned || undefined}>
          <div role="group" aria-label="¿Cuál es?" data-ready={ready || undefined}>
            {round.options.map((id, index) => (
              <button
                key={`${turn} ${id}`}
                type="button"
                className="quiz-key"
                disabled={told}
                data-look={
                  !told
                    ? undefined
                    : id === round.answer
                      ? 'right'
                      : id === round.chosen
                        ? 'missed'
                        : 'other'
                }
                style={{ '--letters': byId.get(id)!.name.length } as CSSProperties}
                onClick={() => pick(id)}
              >
                <kbd aria-hidden="true">{index + 1}</kbd>
                <span>{byId.get(id)!.name}</span>
                {told && id === round.answer && <Icon name="check" />}
              </button>
            ))}
          </div>
        </div>
        {told ? (
          <button ref={forward} type="button" className="quiz-next" onClick={goOn}>
            {next ? 'Siguiente' : 'Ver cómo te fue'}
            <Icon name="right" />
          </button>
        ) : (
          <div className="quiz-clues" role="group" aria-label="Pistas">
            {sound && <CryClue key={turn} id={entry.id} onUse={() => onClue('cry')} />}
            {round.type ? (
              <p className="quiz-type">
                {entry.types.map((type) => (
                  <span key={type} style={{ background: TYPE_THEME[type].light }}>
                    {TYPE_THEME[type].label}
                  </span>
                ))}
              </p>
            ) : (
              <button type="button" className="quiz-clue" onClick={() => ready && onClue('type')}>
                <Icon name="search" />
                Su tipo
              </button>
            )}
          </div>
        )}
      </div>

      <p className="sr-only" role="status">
        {told
          ? `${verdict} ${entry.name}, de tipo ${types}.`
          : round.type
            ? `Es de tipo ${types}.`
            : at === 0
              ? 'Hay una silueta en el proyector. También podés jugar sin verla, con las pistas.'
              : ''}
      </p>
      <News text={isNew ? `Nuevo registro: ${entry.name}, ${seen.size} de ${total}` : ''} />
    </main>
  )
}

/** Its cry, as many times as wanted */
function CryClue({ id, onUse }: { id: number; onUse: () => void }) {
  const [state, setState] = useState<'quiet' | 'playing' | 'failed'>('quiet')
  const last = useRef(0)

  const play = async () => {
    const mine = ++last.current
    voice.wake()
    onUse()
    setState('playing')
    try {
      await voice.play(id)
      if (mine === last.current) setState('quiet')
    } catch {
      if (mine === last.current) setState('failed')
    }
  }
  return (
    <button
      type="button"
      className="quiz-clue"
      data-playing={state === 'playing' || undefined}
      onClick={() => void play()}
    >
      <Icon name="sound" />
      {state === 'failed' ? 'No se oyó' : 'Su grito'}
      <span className="sr-only" role="status">
        {state === 'failed' ? 'No se pudo cargar el grito' : ''}
      </span>
    </button>
  )
}
