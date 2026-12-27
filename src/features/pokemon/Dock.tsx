import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { DexEntry } from '../../data/types'
import { Icon } from '../../ui/Icon'
import { canPlayCries } from './cries'
import { cryOf } from './pictures'
import type { Mode } from './useStage'

interface DockProps {
  entry: DexEntry
  /** Id of the form on screen */
  form: number
  previous: DexEntry | undefined
  next: DexEntry | undefined
  mode: Mode
  onMode: (mode: Mode) => void
  shiny: boolean
  onShiny: (shiny: boolean) => void
  /** Something true about what is on screen that would not be noticed */
  note: string | null
}

export function Dock(props: DockProps) {
  const { entry, form, previous, next, mode, onMode, shiny, onShiny, note } = props
  return (
    <div className="dock">
      {note && <p className="dock-note">{note}</p>}
      <nav className="dock-turn" aria-label="Otros Pokémon">
        {previous && <Turn to={previous} direction="left" />}
        {next && <Turn to={next} direction="right" />}
      </nav>
      <div className="dock-mode" role="group" aria-label="Cómo verlo">
        <button type="button" aria-pressed={mode === 'hologram'} onClick={() => onMode('hologram')}>
          Holograma
        </button>
        <button type="button" aria-pressed={mode === 'world'} onClick={() => onMode('world')}>
          Su mundo
        </button>
      </div>
      <div className="dock-more">
        <button
          type="button"
          className="round"
          aria-pressed={shiny}
          aria-label="Shiny"
          title="Shiny"
          onClick={() => onShiny(!shiny)}
        >
          <Icon name="shiny" />
        </button>
        <Cry key={form} form={form} species={entry.id} />
        <Share key={`share ${form}`} name={entry.name} />
      </div>
    </div>
  )
}

function Turn({ to, direction }: { to: DexEntry; direction: 'left' | 'right' }) {
  const words = `${direction === 'left' ? 'Anterior' : 'Siguiente'}: ${to.name}`
  return (
    <Link
      className={`round is-${direction}`}
      // The way back from here is the list, and not every Pokemon seen on the way
      replace
      to={`/pokemon/${to.slug}`}
      state={{ stay: true }}
      aria-label={words}
      title={words}
    >
      <Icon name={direction} />
    </Link>
  )
}

function Cry({ form, species }: { form: number; species: number }) {
  const [able] = useState(canPlayCries)
  const [state, setState] = useState<'quiet' | 'playing' | 'failed'>('quiet')
  const audio = useRef<HTMLAudioElement | null>(null)
  useEffect(() => () => audio.current?.pause(), [])
  if (!able) return null

  const play = async () => {
    audio.current?.pause()
    setState('playing')
    // Some forms have no cry of their own: the games use the one of the species
    for (const id of new Set([form, species])) {
      const sound = new Audio(cryOf(id))
      sound.volume = 0.5
      sound.onended = () => setState('quiet')
      audio.current = sound
      try {
        await sound.play()
        return
      } catch {
        if (audio.current !== sound) return
      }
    }
    setState('failed')
  }
  return (
    <>
      <button
        type="button"
        className="round"
        data-playing={state === 'playing' || undefined}
        aria-label="Escuchar su grito"
        title="Escuchar su grito"
        onClick={() => void play()}
      >
        <Icon name="sound" />
      </button>
      <Toast text={state === 'failed' ? 'No se pudo cargar el grito' : ''} />
    </>
  )
}

/** Of the page on screen: its address goes with it, unless there is a better one */
export function Share({ name, to }: { name: string; to?: string }) {
  const [said, setSaid] = useState('')
  useEffect(() => {
    if (!said) return
    const timer = window.setTimeout(() => setSaid(''), 2600)
    return () => window.clearTimeout(timer)
  }, [said])

  const share = async () => {
    const url = to ? new URL(to, window.location.href).href : window.location.href
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: `${name} · Pokédex`, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setSaid('Enlace copiado')
    } catch (error) {
      // Closing the menu of the system is not a failure
      if (error instanceof DOMException && error.name === 'AbortError') return
      setSaid('No se pudo copiar: el enlace está en la barra de direcciones')
    }
  }
  return (
    <>
      <button
        type="button"
        className="round"
        aria-label="Compartir"
        title="Compartir"
        onClick={() => void share()}
      >
        <Icon name="share" />
      </button>
      <Toast text={said} />
    </>
  )
}

function Toast({ text }: { text: string }) {
  return (
    <span className="toast" role="status" data-on={text ? '' : undefined}>
      {text}
    </span>
  )
}
