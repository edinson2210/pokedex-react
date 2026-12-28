import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { loadDetail, loadModels } from '../../data/load'
import type { DexDetail, DexEntry, ModelBook } from '../../data/types'
import type { Sight } from '../../three/types'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import { usePageTitle } from '../../ui/hooks'
import { Icon } from '../../ui/Icon'
import { Notice } from '../../ui/Notice'
import { wayBack } from '../dex/place'
import { useDex } from '../dex/useDex'
import { useMusic } from '../music/music'
import { CornerLid } from '../pokemon/CornerLid'
import { Share } from '../pokemon/Dock'
import { News } from '../pokemon/News'
import { picturesOf } from '../pokemon/pictures'
import { stageHost } from '../pokemon/stageHost'
import { useData } from '../pokemon/useData'
import { register, useRegister } from '../register/useRegister'
import { addressOf, askedPair } from './address'
import type { Asked } from './address'
import { contenderOf } from './contender'
import type { Contender } from './contender'
import { Facts } from './Facts'
import { Flat } from './Flat'
import { Marks } from './Marks'
import type { Watch } from './Marks'
import { Picker } from './Picker'
import { surprise } from './surprise'
import { useFrame, usePair } from './usePair'
import type { Pair } from './usePair'
import { introduce, length, sizeWords } from './words'
import '../dex/dex.css'
import '../pokemon/pokemon.css'
import './compare.css'

const loadBook = () => loadModels().catch((): ModelBook => ({}))
const NO_MODELS: ModelBook = {}

/** What the page that led here leaves, to go back to it */
export interface CameFrom {
  from?: { to: string; name: string }
}

export function ComparePage() {
  useMusic('home')
  const { entries, failed, retry } = useDex()
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  if (entries) return <Compare entries={entries} />
  return (
    <div className="cmp">
      <Lid />
      <main id="contenido" className="cmp-notice">
        {failed ? (
          <Notice title="No pudimos cargar el comparador">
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

/** Back to the page of the Pokemon that brought here, or to the list */
function Lid() {
  const { state } = useLocation()
  const from = (state as CameFrom | null)?.from
  return from ? (
    <CornerLid to={from.to} title="Su ficha" label={`Volver a la ficha de ${from.name}`} />
  ) : (
    <CornerLid {...wayBack()} title="Pokédex" label="Pokédex, volver a la lista" />
  )
}

const NO_DETAIL = Promise.resolve(null)

/** Null until it is known whether its form exists */
function useContender({ entry, form }: Asked): Contender | null {
  const { id } = entry
  const { data, failed } = useData<DexDetail | null>(form ? `detail ${id}` : 'none', () =>
    form ? loadDetail(id) : NO_DETAIL,
  )
  return useMemo(
    () => (!form || data || failed ? contenderOf({ entry, form }, form ? data : null) : null),
    [entry, form, data, failed],
  )
}

function Compare({ entries }: { entries: DexEntry[] }) {
  const [search] = useSearchParams()
  const { state, pathname, search: query } = useLocation()
  const navigate = useNavigate()
  const { sides, missing } = askedPair(entries, search)
  // Whoever comes from the page of somebody chooses the other one before anything is shown
  const [choosing, setChoosing] = useState<0 | 1 | null>(() =>
    missing.length === 1 && !search.get(missing[0]) ? (missing[0] === 'a' ? 0 : 1) : null,
  )
  const [asking, setAsking] = useState(choosing !== null)
  // Until the address has both
  const opening = asking && missing.length > 0
  const first = useContender(sides[0])
  const second = useContender(sides[1])
  const { data: book } = useData('model book', loadBook)
  const known = useMemo<Pair | null>(() => first && second && [first, second], [first, second])
  // While the forms of the next ones come, the last ones stay
  const [pair, setPair] = useState(known)
  if (known && known !== pair) setPair(known)

  const go = useCallback(
    (a: string, b: string) => {
      // One page for all the pairs: going back leaves it, whatever has been compared
      void navigate(addressOf(a, b), { replace: true, state, preventScrollReset: true })
    },
    [navigate, state],
  )
  // The one of the router: the browser has the new one a moment before
  const asked = pathname + query
  useEffect(() => {
    if (!known || opening) return
    const address = addressOf(known[0].slug, known[1].slug)
    if (address !== asked) go(known[0].slug, known[1].slug)
  }, [known, opening, asked, go])

  const choose = (slug: string) => {
    if (!pair || choosing === null) return
    setChoosing(null)
    go(choosing ? pair[0].slug : slug, choosing ? slug : pair[1].slug)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <div className="cmp">
      <Lid />
      {pair && (
        <Both
          pair={pair}
          held={opening}
          onSwap={() => go(pair[1].slug, pair[0].slug)}
          onSurprise={() => {
            const [a, b] = surprise(entries, [pair[0].slug, pair[1].slug], Math.random)
            go(a, b)
            window.scrollTo({ top: 0, behavior: 'instant' })
          }}
          onChange={setChoosing}
          total={entries.length}
        />
      )}
      {!pair && <main id="contenido" />}
      {pair && choosing !== null && (
        <Picker
          entries={entries}
          book={book ?? NO_MODELS}
          title={`¿Quién va al lado de ${pair[1 - choosing].name}?`}
          current={opening ? null : pair[choosing].slug}
          onChoose={choose}
          onClose={() => {
            setChoosing(null)
            setAsking(false)
          }}
        />
      )}
    </div>
  )
}

interface BothProps {
  pair: Pair
  /** The second one is being chosen: nobody is shown yet */
  held: boolean
  onSwap: () => void
  onSurprise: () => void
  onChange: (side: 0 | 1) => void
  total: number
}

/** The marks follow the stage, or the pictures that take its place */
const watchStage: Watch = (listener) => stageHost.onSight(listener)

function Both({ pair, held, onSwap, onSurprise, onChange, total }: BothProps) {
  const [a, b] = pair
  const name = `${a.slug} ${b.slug}`
  const view = useRef<HTMLDivElement>(null)
  const { phase, flat, stuck } = usePair(held ? null : pair)
  useFrame(view)

  const [child, setChild] = useState(false)
  useEffect(() => stageHost.child(child), [child])
  // Leaving the page leaves the child too
  useEffect(() => () => stageHost.child(false), [])

  /** Where the visitor has sent the camera, for this pair. Until then, it goes by itself. */
  const [sent, setSent] = useState<{ name: string; near: boolean }>({ name: '', near: false })
  const send = (to: boolean) => {
    setSent({ name, near: to })
    stageHost.look(to ? 'small' : 'both')
  }
  const [close, setClose] = useState(false)
  const [far, setFar] = useState(false)
  const near = sent.name === name ? sent.near : close

  const [listeners] = useState(() => new Set<(sight: Sight) => void>())
  const watchFlat = useCallback<Watch>(
    (listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    [listeners],
  )

  const open = !held && (flat || phase === 'world')
  const settled = open || stuck
  const small = b.height < a.height ? b : a
  const { verdict } = sizeWords(a, b)
  const title = a.slug === b.slug ? `Dos ${a.name}` : `${a.name} y ${b.name}`
  usePageTitle(`${title} · Pokédex`)

  // As in their pages: whoever is seen in its world is registered, and it is said aloud
  const { latest, seen } = useRegister()
  const [fresh, setFresh] = useState<{ name: string; names: string[] }>({ name: '', names: [] })
  const ids = `${a.entry.id} ${b.entry.id}`
  useEffect(() => {
    if (!open) return
    const known = register.read().seen
    const found = [...new Set(ids.split(' ').map(Number))].filter((id) => !known.has(id))
    if (!found.length) return
    const names = [a, b].filter(
      (one, i) => found.includes(one.entry.id) && (i === 0 || a.entry !== b.entry),
    )
    setFresh({ name, names: names.map(({ entry }) => entry.name) })
    for (const id of found) register.add(id)
    // Once for each pair
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ids])
  const isNew = open && latest !== null && fresh.name === name && fresh.names.length > 0
  const news = isNew
    ? `${fresh.names.length > 1 ? 'Nuevos registros' : 'Nuevo registro'}: ${fresh.names.join(' y ')}, ${seen.size} de ${total}`
    : ''

  const light = {
    '--a': TYPE_THEME[a.types[0]].light,
    '--b': otherLight(a, b),
    '--light': TYPE_THEME[a.types[0]].light,
  } as CSSProperties
  const words = held
    ? ' '
    : !settled
      ? 'Midiendo a los dos'
      : open && far && close
        ? introduce(small)
        : verdict

  return (
    <main id="contenido" style={light} data-flat={flat || undefined}>
      <h1 className="sr-only">Comparador: {title}</h1>
      <section className="cmp-hero" aria-label="Los dos juntos">
        <div className="cmp-tools">
          <button
            type="button"
            className="round"
            aria-pressed={child}
            aria-label="Mostrar un chico de 1,20 m al lado"
            title="Un chico de 1,20 m"
            onClick={() => setChild(!child)}
          >
            <Icon name="child" />
          </button>
          <Share key={name} name={title} />
        </div>
        <div ref={view} className="cmp-view">
          {flat && !held && (
            <Flat
              key={name}
              pair={pair}
              close={sent.name === name && sent.near}
              child={child}
              onSight={(sight) => {
                for (const listener of listeners) listener(sight)
              }}
            />
          )}
        </div>
        {!held && (
          <Marks
            key={name}
            pair={pair}
            watch={flat ? watchFlat : watchStage}
            view={view}
            onClose={setClose}
            onFar={setFar}
            onFind={() => send(true)}
          />
        )}
        <News text={news} />

        <div className="cmp-pad">
          <span className="cmp-lamps" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <p className="cmp-verdict" style={{ '--letters': words.length } as CSSProperties}>
            <span key={words}>{together(words)}</span>
          </p>
          <div className="cmp-slots">
            <Slot one={a} side={0} onChange={onChange} />
            <button
              type="button"
              className="cmp-swap"
              aria-label="Cambiarlos de lugar"
              title="Cambiarlos de lugar"
              onClick={onSwap}
            >
              <Icon name="swap" />
            </button>
            <Slot one={b} side={1} onChange={onChange} />
          </div>
          <div className="cmp-acts">
            {open && far && (
              <button type="button" className="cmp-key is-way" onClick={() => send(!near)}>
                <Icon name={near ? 'compare' : 'search'} />
                <span>{near ? 'Ver a los dos' : `Ir con ${small.entry.name}`}</span>
              </button>
            )}
            <button type="button" className="cmp-key is-main" onClick={onSurprise}>
              <Icon name="dice" />
              <span>Sorpresa</span>
            </button>
            <a className="cmp-key" href="#datos" onClick={toFacts}>
              <span>Más datos</span>
              <Icon name="down" />
            </a>
          </div>
        </div>
      </section>

      <p className="sr-only" role="status">
        {settled && !held
          ? `${verdict}. ${a.name}: ${length(a.height)}. ${b.name}: ${length(b.height)}.${
              stuck ? ' No llegó su mundo.' : ''
            }`
          : ''}
      </p>
      {stuck && (
        <p className="cmp-stuck">
          No llegó su mundo. En el proyector los dos se ven igual de grandes.
        </p>
      )}
      <Facts pair={pair} />
    </main>
  )
}

/** A line never ends in the middle of "3 veces y media" or "unas 36 veces" */
const together = (words: string) =>
  words
    .replace(/(unas )?([\d.]+) veces( y media)?/, (all) => all.replaceAll(' ', '\u00a0'))
    .replace(/(\d) (c?m)\b/g, '$1\u00a0$2')

/** Two of the same type would be the same colour */
function otherLight(a: Contender, b: Contender): string {
  const type = b.types.find((one) => one !== a.types[0])
  return type ? TYPE_THEME[type].light : '#ffffff'
}

function toFacts(event: { preventDefault: () => void }) {
  event.preventDefault()
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById('datos')?.scrollIntoView({ behavior: calm ? 'instant' : 'smooth' })
}

interface SlotProps {
  one: Contender
  side: 0 | 1
  onChange: (side: 0 | 1) => void
}

function Slot({ one, side, onChange }: SlotProps) {
  const [failed, setFailed] = useState({ id: 0, times: 0 })
  const times = failed.id === one.id ? failed.times : 0
  const source = picturesOf(one.id)[times]
  const longest = Math.max(...one.name.split(' ').map((word) => word.length))
  return (
    <button
      type="button"
      className="cmp-slot"
      style={{ '--letters': longest } as CSSProperties}
      data-side={side}
      data-wordy={one.name.length > 20 || undefined}
      aria-haspopup="dialog"
      aria-label={`${one.name}: cambiar por otro`}
      onClick={() => onChange(side)}
    >
      {source && (
        <img
          key={source}
          crossOrigin="anonymous"
          src={source}
          alt=""
          width={512}
          height={512}
          decoding="async"
          draggable={false}
          onError={() => setFailed({ id: one.id, times: times + 1 })}
        />
      )}
      <span>
        <b>{one.name}</b>
        <small>Cambiar</small>
      </span>
    </button>
  )
}
