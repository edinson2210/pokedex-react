import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import { loadAbilities, loadDetail, loadModels, loadMoves, loadSaid } from '../../data/load'
import type { DexEntry, DexForm, ModelBook } from '../../data/types'
import type { Subject } from '../../three/types'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import { useLetters } from '../../lib/letters'
import { dexNumber } from '../../lib/text'
import { DeviceHeader } from '../../ui/DeviceHeader'
import { usePageTitle } from '../../ui/hooks'
import { Icon } from '../../ui/Icon'
import { MissingPage } from '../../ui/MissingPage'
import { Notice } from '../../ui/Notice'
import { StripNav } from '../../ui/StripNav'
import { ArDoor } from '../ar/ArDoor'
import { doorTo } from '../compare/address'
import { doorTo as doorToTeams } from '../teams/address'
import { useMusic } from '../music/music'
import { voice } from '../quiz/voice'
import { keepSubject, wayBack } from '../dex/place'
import { useDex } from '../dex/useDex'
import { lookOf } from '../dex/looks'
import { register, useRegister } from '../register/useRegister'
import { hush, sound, spoken, tell, useAnnouncer, useSound, useTelling } from './announcer'
import { draughtOf, floats, isGiant, isLong, turned } from './bodies'
import { CornerLid } from './CornerLid'
import { Dock } from './Dock'
import { FormRail } from './FormRail'
import { News } from './News'
import { modelFor, picturesOf } from './pictures'
import { WIDE } from './placement'
import { Abilities } from './sections/Abilities'
import { Defences } from './sections/Defences'
import { Evolution } from './sections/Evolution'
import { Forms } from './sections/Forms'
import { Life } from './sections/Life'
import { Moves } from './sections/Moves'
import { Places } from './sections/Places'
import { Stats } from './sections/Stats'
import { Texts } from './sections/Texts'
import { findSpecies } from './slug'
import { Section } from './Section'
import { Stand } from './Stand'
import { TypeNames } from './TypeNames'
import { preload, useData } from './useData'
import { usePlacement, useStage } from './useStage'
import type { Mode } from './useStage'
import { introduction, viewOf } from './view'
import { kilos, metres } from './words'
import './pokemon.css'

/** Finds out which Pokemon the address asks for. */
export function PokemonPage() {
  const { slug = '' } = useParams()
  const [search] = useSearchParams()
  const { state } = useLocation()
  const { entries, failed, retry } = useDex()

  if (!entries) {
    return (
      <>
        <DeviceHeader
          title={
            <Link className="device-title" to="/">
              Pokédex
            </Link>
          }
        />
        <main id="contenido" className="pt-16">
          {failed ? (
            <Notice title="No pudimos cargar la Pokédex">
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
      </>
    )
  }
  const found = findSpecies(entries, slug)
  if (!found) return <MissingPage />
  const { entry, form } = found
  if (entry.slug !== slug) {
    const to = `/pokemon/${entry.slug}${form ? `?forma=${form}` : ''}`
    return <Navigate replace to={to} state={state} />
  }
  return <Pokemon entry={entry} entries={entries} asked={search.get('forma')} />
}

const RARITY = { legendary: 'legendario', mythical: 'mítico', baby: 'bebé' }
const NO_MODELS: ModelBook = {}
const detailKey = (id: number) => `detail ${id}`

interface PokemonProps {
  entry: DexEntry
  entries: DexEntry[]
  /** Name of a form, from the address */
  asked: string | null
}

/** One for all of them: going to the next only changes what it shows. */
function Pokemon({ entry, entries, asked }: PokemonProps) {
  const { id, name } = entry
  const { state, pathname, search: address } = useLocation()
  // It came from the dock of another one, not from the list
  const stay = (state as { stay?: boolean } | null)?.stay === true
  // Opened from the game, which waits where it was
  const game = (state as { game?: boolean } | null)?.game === true
  const navigate = useNavigate()
  const [, setSearch] = useSearchParams()
  const page = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [mode, setMode] = useState<Mode>('world')
  const [shinyOf, setShinyOf] = useState<number | null>(null)

  const { data: detail, failed, retry } = useData(detailKey(id), () => loadDetail(id))
  const abilityBook = useData('abilities', loadAbilities)
  const moveBook = useData('moves', loadMoves)
  const models = useData('model book', loadModels)
  const said = useData('said', loadSaid)

  const view = useMemo(() => viewOf(entry, detail, asked), [entry, detail, asked])
  const shiny = shinyOf === view.id
  // Only the first one comes flying from the list. Any other, whatever the way to it (its evolution,
  // a form, shiny, the dock), finds somebody on the projector, who has to leave first.
  // An address with a form waits for it: nobody goes to the projector only to leave
  const known = asked === null || detail !== null || failed
  const shows = known ? `${view.id} ${shiny}` : null
  const [landed, setLanded] = useState(shows)
  const [arriving, setArriving] = useState(true)
  if (landed === null && shows !== null) setLanded(shows)
  else if (arriving && shows !== null && shows !== landed) setArriving(false)
  const { phase, still, picture, missing } = useStage(
    {
      form: view.id,
      slug: view.form?.slug ?? null,
      types: view.types,
      height: view.height,
      shiny,
      arriving,
      known,
    },
    mode,
  )
  const open = phase === 'world'
  // In a house there is only place for a model: its picture would be a sheet of paper
  const inHouse = useMemo((): Subject | null => {
    const slug = view.form?.slug ?? entry.slug
    const model = turned(modelFor(models.data ?? NO_MODELS, view.id, shiny), slug)
    if (!model || !known) return null
    return {
      id: view.id,
      types: view.types,
      height: view.height,
      model,
      picture: picturesOf(view.id, shiny)[0],
      giant: isGiant(slug),
      floats: floats(slug),
      long: isLong(slug),
      draught: draughtOf(view.id),
    }
  }, [view, entry, models.data, shiny, known])
  usePlacement(page, detail !== null)

  // Seen to the end of its scan, whatever the way that led here
  const { latest, seen } = useRegister()
  useEffect(() => {
    if (open) register.add(id)
  }, [open, id])

  const full = !view.form
    ? name
    : view.form.name.includes(name)
      ? view.form.name
      : `${name}, ${view.form.name}`
  usePageTitle(`${full} · Pokédex`)

  const previous = entries[id - 2]
  const next = entries[id]
  useEffect(() => {
    keepSubject(id)
    for (const one of [next, previous]) {
      if (one) preload(detailKey(one.id), () => loadDetail(one.id))
    }
  }, [id, next, previous])

  // An address from the old site may name the usual form, which is the species itself
  useEffect(() => {
    if (detail && asked && !view.form) setSearch({}, { replace: true, preventScrollReset: true })
  }, [detail, asked, view.form, setSearch])

  // Another Pokemon starts at the top. Its links are in the page, so the focus goes to its name,
  // except for the ones of the dock, which stay and can be pressed again.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (!stay) heading.current?.focus({ preventScroll: true })
    // Only when the Pokemon changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    const turn = ({ key: pressed, target, altKey, ctrlKey, metaKey, shiftKey }: KeyboardEvent) => {
      const to = pressed === 'ArrowLeft' ? previous : pressed === 'ArrowRight' ? next : null
      if (!to || altKey || ctrlKey || metaKey || shiftKey) return
      if (target instanceof Element && target.closest('input, select, textarea, dialog')) return
      void navigate(`/pokemon/${to.slug}`, { replace: true, state: { stay: true } })
    }
    window.addEventListener('keydown', turn)
    return () => window.removeEventListener('keydown', turn)
  }, [navigate, previous, next])

  const [first, second = first] = view.types
  const light = {
    '--light': TYPE_THEME[first].light,
    '--rim': TYPE_THEME[second].light,
    '--letters': name.length,
  } as CSSProperties
  const choose = (form: DexForm | null) => {
    const search = form ? { forma: form.slug } : undefined
    setSearch(search, { replace: true, preventScrollReset: true, state })
  }
  const tone = open ? 'world' : 'hologram'
  const back = wayBack()

  const note = missing
    ? 'No hay imagen shiny de esta forma'
    : shiny && picture
      ? 'Su shiny no tiene modelo 3D: es una imagen'
      : view.form && picture
        ? 'Esta forma no tiene modelo 3D: es una imagen'
        : null
  const arrived = open || (mode === 'hologram' && phase === 'hologram')
  const where = open ? (still ? 'a color' : 'en su mundo') : 'en holograma'
  // What is told of the species is not of its forms
  const words = spoken(full, view.form ? undefined : detail?.genus, name, said.data?.[id])
  useAnnouncer({ form: view.id, species: id, words, arrived })
  useMusic(entry.gen)
  const audible = useSound()
  const telling = useTelling()
  const letters = useLetters()
  const status = note ?? (arrived ? `${full}${shiny ? ' shiny' : ''}, ${where}` : '')

  const sections = [
    { id: 'estadisticas', name: 'Estadísticas' },
    { id: 'defensas', name: 'Defensas' },
    { id: 'habilidades', name: 'Habilidades', none: !detail || !abilityBook.data },
    { id: 'evolucion', name: 'Evolución', none: !detail },
    { id: 'formas', name: 'Formas', none: !detail?.forms.length },
    { id: 'movimientos', name: 'Movimientos', none: !detail || !moveBook.data },
    { id: 'crianza', name: 'Crianza', none: !detail },
    { id: 'lugares', name: 'Lugares', none: !detail },
    { id: 'textos', name: 'Textos', none: !detail },
  ].filter((section) => !section.none)

  return (
    <div
      ref={page}
      className="poke"
      style={light}
      data-voice={tone}
      data-mode={mode}
      data-phase={phase}
      data-still={still || undefined}
      data-waiting={!letters || (!detail && !failed) || undefined}
    >
      <div className="poke-backdrop" aria-hidden="true" />
      {shows !== null && (
        <Projection key={shows} species={id} id={view.id} shiny={shiny} swap={!arriving} />
      )}
      {game ? (
        <CornerLid
          to="/quien-es"
          state={{ resume: true }}
          title="Al juego"
          label="Volver al juego"
        />
      ) : (
        <CornerLid {...back} title="Pokédex" label="Pokédex, volver a la lista" />
      )}

      <button
        type="button"
        className="round poke-sound"
        aria-pressed={audible}
        aria-label="Hablar al entrar"
        title={audible ? 'Que no hable al entrar' : 'Que hable al entrar'}
        onClick={() => sound.set(!audible)}
      >
        <Icon name={audible ? 'talk' : 'hush'} />
      </button>

      <main id="contenido">
        <section className="poke-hero" aria-label="Presentación">
          <div className="poke-info">
            <div className="poke-line">
              <p className="poke-number">N.º {dexNumber(id)}</p>
              <Link
                className="poke-compare"
                viewTransition
                to={doorTo(view.form?.slug ?? entry.slug)}
                state={{ from: { to: pathname + address, name: full } }}
              >
                <Icon name="compare" />
                Comparar
              </Link>
              <Link
                className="poke-compare is-team"
                viewTransition
                to={doorToTeams(view.form?.slug ?? entry.slug)}
                aria-label="Sumar a un equipo"
                title="Sumar a un equipo"
              >
                <Icon name="team" />
                <span>Sumar a un equipo</span>
              </Link>
            </div>
            <h1 ref={heading} tabIndex={-1}>
              <span key={id}>{name}</span>
            </h1>
            <p className="poke-genus">
              {detail?.genus ?? 'Pokémon'}
              {entry.rarity && `, ${RARITY[entry.rarity]}`}
              <button
                type="button"
                className="poke-tell"
                data-playing={telling || undefined}
                aria-label={telling ? 'Callar' : 'Escuchar quién es'}
                title={telling ? 'Callar' : 'Escuchar quién es'}
                onClick={() => {
                  if (telling) return hush()
                  voice.wake()
                  void tell(view.id, words)
                }}
              >
                <Icon name={telling ? 'stop' : 'play'} />
              </button>
            </p>
            {view.form && <p className="poke-form">{view.form.name}</p>}
            <div className="poke-kind">
              <TypeNames types={view.types} />
              {inHouse && (
                <ArDoor
                  key={`${view.id} ${shiny}`}
                  subject={inHouse}
                  name={view.form?.name.includes(name) ? view.form.name : name}
                  species={id}
                />
              )}
            </div>
            {detail && (
              <FormRail
                entry={entry}
                forms={detail.forms}
                book={models.data ?? NO_MODELS}
                selected={view.form}
                onSelect={choose}
                onMore={() => goTo('formas')}
              />
            )}
            <p className="poke-text">{detail && introduction(detail.texts)}</p>
            <dl className="poke-size">
              <div>
                <dt>Altura</dt>
                <dd>{metres(view.height)}</dd>
              </div>
              <div className={view.weight ? undefined : 'is-unknown'}>
                <dt>Peso</dt>
                <dd>{kilos(view.weight)}</dd>
              </div>
            </dl>
            <button
              type="button"
              className="poke-down"
              onClick={() => goTo(leads() ? 'descripcion' : 'estadisticas')}
            >
              Ver sus datos
              <Icon name="down" />
            </button>
          </div>
        </section>

        <p className="sr-only" role="status">
          {status}
        </p>
        <News
          text={
            open && latest === id
              ? `Nuevo registro: ${name}, ${seen.size} de ${entries.length}`
              : ''
          }
        />
        <Dock
          entry={entry}
          form={view.id}
          previous={previous}
          next={next}
          mode={mode}
          onMode={setMode}
          shiny={shiny}
          onShiny={(on) => setShinyOf(on ? view.id : null)}
          note={note}
        />

        <div className="poke-data">
          <SectionNav key={`${id} ${sections.length}`} sections={sections} />
          <div className="sheet">
            {detail && (
              <Section id="descripcion" title="Descripción" className="poke-lead">
                <p>{introduction(detail.texts)}</p>
              </Section>
            )}
            <Stats entries={entries} stats={view.stats} />
            <Defences types={view.types} abilities={view.abilities} book={abilityBook.data} />
            {abilityBook.data && <Abilities abilities={view.abilities} book={abilityBook.data} />}
            {abilityBook.failed && <Lost what="las habilidades" onRetry={abilityBook.retry} />}
            {failed && <Lost what="el resto de la ficha" onRetry={retry} />}
            {!detail && !failed && (
              <p className="data data-note" role="status">
                Cargando el resto de la ficha…
              </p>
            )}
          </div>
          {detail && (
            <>
              <div className="poke-window" />
              <div className="sheet">
                <Evolution current={entry} entries={entries} root={detail.evolution} />
                <Forms
                  entry={entry}
                  forms={detail.forms}
                  book={models.data}
                  selected={view.form}
                  onSelect={(form) => {
                    choose(form)
                    if (window.innerWidth < WIDE) toStage()
                  }}
                />
              </div>
              <div className="poke-window" />
              <div className="sheet">
                {moveBook.data && (
                  <Moves
                    key={id}
                    moves={detail.moves}
                    from={detail.movesFrom}
                    book={moveBook.data}
                    borrowed={view.form && name}
                  />
                )}
                {moveBook.failed && <Lost what="los movimientos" onRetry={moveBook.retry} />}
              </div>
              <div className="poke-window" />
              <div className="sheet">
                <Life detail={detail} />
                <Places key={`places ${id}`} name={name} places={detail.places} />
                <Texts key={`texts ${id}`} texts={detail.texts} />
              </div>
            </>
          )}
          <nav className="turns" aria-label="Seguir con otro">
            {previous && <BigTurn to={previous} words="Anterior" />}
            {next && <BigTurn to={next} words="Siguiente" />}
          </nav>
        </div>
      </main>
    </div>
  )
}

/** On phones the data covers the stage: whoever chooses a form there wants to see it. */
function toStage() {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' })
}

/** Where the first screen has no room for what it says, the data starts with it. */
const leads = () => !!document.getElementById('descripcion')?.offsetHeight

/** Scrolls to a section and leaves the focus on its title. */
function goTo(id: string) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const section = document.getElementById(id)
  section?.querySelector('h2')?.focus({ preventScroll: true })
  section?.scrollIntoView({ behavior: calm ? 'instant' : 'smooth', block: 'start' })
}

interface ProjectionProps {
  species: number
  /** Of the form, or of the species itself */
  id: number
  shiny: boolean
  swap: boolean
}

/**
 * The picture that arrives from the list, in its colours, and stands on the projector until the
 * model is ready. Then it turns into light and goes in: only the model is ever a hologram.
 * Without 3D it stays as the subject.
 *
 * One that is not registered arrives as the silhouette it was in the list: the hologram is what
 * finds out who it is.
 */
function Projection({ species, id, shiny, swap }: ProjectionProps) {
  const [failed, setFailed] = useState(0)
  const [veiled] = useState(() => lookOf(species, register.read()) === 'unknown')
  const source = picturesOf(id, shiny)[failed]
  return (
    <div className="projection" data-swap={swap || undefined} aria-hidden="true">
      <span className="stand-disc" />
      {source && (
        <span className="projection-body" data-veiled={veiled || undefined}>
          <img
            crossOrigin="anonymous"
            src={source}
            alt=""
            width={512}
            height={512}
            decoding="sync"
            draggable={false}
            onError={() => setFailed(failed + 1)}
          />
          {veiled && <span style={{ maskImage: `url("${source}")` }} />}
        </span>
      )}
      <span className="projection-line" />
    </div>
  )
}

function SectionNav({ sections }: { sections: { id: string; name: string }[] }) {
  const [current, setCurrent] = useState(0)
  const latest = useRef(sections)
  const names = sections.map((section) => section.name)

  useEffect(() => {
    // A line at a third of the screen: the section that crosses it is the one being read
    const observer = new IntersectionObserver(
      (entries) => {
        const at = entries.find((one) => one.isIntersecting)
        const index = latest.current.findIndex((section) => section.id === at?.target.id)
        if (index >= 0) setCurrent(index)
      },
      { rootMargin: '-33% 0px -66%' },
    )
    for (const { id } of latest.current) {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [])

  const go = useCallback((index: number) => goTo(latest.current[index].id), [])
  return (
    <div className="poke-strip">
      <StripNav label="Secciones de la ficha" places={names} current={current} onGo={go} />
    </div>
  )
}

function Lost({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <section className="data lost">
      <p role="alert">No pudimos cargar {what}. Revisá tu conexión.</p>
      <button type="button" className="control main" onClick={onRetry}>
        Reintentar
      </button>
    </section>
  )
}

function BigTurn({ to, words }: { to: DexEntry; words: 'Anterior' | 'Siguiente' }) {
  return (
    <Link replace to={`/pokemon/${to.slug}`} data-to={words}>
      <Stand key={to.id} id={to.id} types={to.types} />
      <span>
        <small>{words}</small> {to.name}
      </span>
    </Link>
  )
}
