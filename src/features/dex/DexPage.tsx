import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { DexEntry } from '../../data/types'
import { REGIONS } from '../../lib/regions'
import { DeviceHeader } from '../../ui/DeviceHeader'
import { useMedia, usePageTitle } from '../../ui/hooks'
import { Icon } from '../../ui/Icon'
import { Notice } from '../../ui/Notice'
import { useMusic } from '../music/music'
import { register, useRegister } from '../register/useRegister'
import { DexGrid } from './DexGrid'
import { FilterPanel } from './FilterPanel'
import { FilterSheet } from './FilterSheet'
import { countSeen } from './looks'
import { keepAddress } from './place'
import { activeFilters, EMPTY_QUERY, isFiltered, parseQuery, writeQuery } from './query'
import type { DexQuery } from './query'
import { RegionNav } from './RegionNav'
import { SearchField } from './SearchField'
import { relaxations, selectDex } from './select'
import { SortControl } from './SortControl'
import { useDex } from './useDex'
import { useGridWindow } from './useGridWindow'
import './dex.css'

const title = <h1 className="device-title">Pokédex</h1>
const NOBODY: ReadonlySet<number> = new Set()
/** The page transition brings back the last one as it left: its colours come after */
const LANDED = 520
/** The visitor is about to open it */
const preloadGame = () => void import('../quiz/QuizPage').catch(() => {})
const preloadCompare = () => void import('../compare/ComparePage').catch(() => {})
const preloadTeams = () => void import('../teams/TeamsPage').catch(() => {})
const amount = (count: number) => `${count} Pokémon`

export function DexPage() {
  // Another entry of the history is another visit, with its own filters and place
  const { key: visit, state } = useLocation()
  const { entries, failed, retry } = useDex()
  usePageTitle('Pokédex')

  if (entries) {
    const place = (state as { place?: number } | null)?.place ?? 0
    return <Dex key={visit} entries={entries} visit={visit} place={place} />
  }
  return (
    <>
      {/* While it loads, an empty line keeps the title where it will be */}
      <DeviceHeader title={title} note={!failed && '\u00a0'} />
      <main id="contenido" className="dex-main">
        {failed ? (
          <Notice title="No pudimos cargar la Pokédex">
            <p role="alert">Revisá tu conexión y probá otra vez.</p>
            <button type="button" className="control main" onClick={retry}>
              Reintentar
            </button>
          </Notice>
        ) : (
          <div className="dex-loading" role="status" aria-label="Cargando la Pokédex">
            {Array.from({ length: 12 }, (_, index) => (
              <span key={index} className="dex-stand">
                <span className="dex-disc" />
                <span className="dex-ghost" />
              </span>
            ))}
          </div>
        )}
      </main>
    </>
  )
}

/**
 * What the list shows as registered. The ones registered since it was last seen join a moment after
 * it opens, so that the visitor sees them get their colours.
 */
function useSeen() {
  const { seen, all } = useRegister()
  const [held, setHeld] = useState(register.fresh)
  const calm = useMedia('(prefers-reduced-motion: reduce)')
  useEffect(() => {
    const land = () => {
      register.settle()
      setHeld(NOBODY)
    }
    const timer = window.setTimeout(land, calm ? 0 : LANDED)
    return () => window.clearTimeout(timer)
  }, [calm])
  const shown = useMemo(
    () => (held.size && !calm ? new Set([...seen].filter((id) => !held.has(id))) : seen),
    [seen, held, calm],
  )
  return { seen: shown, all, none: !seen.size }
}

function useDelayed<T>(value: T, delay: number, first = value): T {
  const [late, setLate] = useState(first)
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])
  return late
}

interface DexProps {
  entries: DexEntry[]
  visit: string
  place: number
}

function Dex({ entries, visit, place }: DexProps) {
  const [query, setQuery] = useState(() => parseQuery(window.location.search))
  const [filtersOpen, setFiltersOpen] = useState(false)
  const main = useRef<HTMLElement>(null)
  const wide = useMedia('(min-width: 900px)')

  const { seen, all, none } = useSeen()
  const registered = countSeen(entries, seen)

  const found = useMemo(() => selectDex(entries, query), [entries, query])
  const filters = activeFilters(query)
  // Regions only make sense over the whole list, in its own order
  const byRegion = !isFiltered(query) && query.sort === 'id' && !query.descending
  const counts = useMemo(
    () =>
      byRegion
        ? REGIONS.map((_, index) => found.filter((entry) => entry.gen === index + 1).length)
        : [found.length],
    [byRegion, found],
  )
  const grid = useGridWindow({ counts, headings: byRegion, visit, fallback: place })

  // Whoever only passes by a region does not change the music. A search keeps the last one.
  // Before it goes to its place the list is at the top, so nothing is said of the start either.
  const region = useDelayed(byRegion ? grid.section + 1 : null, 1500, null)
  useMusic(region)

  const change = (next: DexQuery) => {
    setQuery(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  /** For controls that go away when used: the focus stays in the results. */
  const changeAndLeave = (next: DexQuery) => {
    change(next)
    main.current?.focus({ preventScroll: true })
  }
  const clear = () =>
    changeAndLeave({ ...EMPTY_QUERY, sort: query.sort, descending: query.descending })

  // Written past the router: typing must not render the whole app nor make a new visit
  useEffect(() => {
    const address = `/${writeQuery(query)}`
    keepAddress(address)
    if (window.location.pathname + window.location.search === address) return
    try {
      window.history.replaceState(window.history.state, '', address)
    } catch {
      // Safari limits how often this can be done; the next change writes it
    }
  }, [query])

  // The code of the detail page arrives while the list is being looked at
  useEffect(() => {
    const timer = window.setTimeout(
      () => void import('../pokemon/PokemonPage').catch(() => {}),
      2500,
    )
    return () => window.clearTimeout(timer)
  }, [])

  const announcement = useDelayed(found.length ? amount(found.length) : 'Ningún resultado', 600)
  const count = filters.length

  return (
    <>
      <DeviceHeader
        title={title}
        note={
          <>
            <span className="dex-note-word">Registrados: </span>
            {registered} de {entries.length}
          </>
        }
        strip={
          <>
            {byRegion ? (
              <RegionNav current={grid.section} onGo={grid.goTo} />
            ) : (
              <div className="dex-active scrollbar-none">
                <strong>{amount(found.length)}</strong>
                {filters.map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    className="control"
                    aria-label={`Quitar ${filter.label}`}
                    onClick={() => changeAndLeave(filter.without)}
                  >
                    {filter.label}
                    <Icon name="close" />
                  </button>
                ))}
                {count > 1 && (
                  <button type="button" className="dex-clear" onClick={clear}>
                    Limpiar todo
                  </button>
                )}
              </div>
            )}
            {wide && <SortControl query={query} onChange={change} />}
          </>
        }
      >
        <div className="dex-doors">
          <Link
            className="control dex-game"
            to="/quien-es"
            viewTransition
            aria-label="Jugar a ¿Quién es ese Pokémon?"
            onPointerEnter={preloadGame}
          >
            <span className="dex-secret" aria-hidden="true" />
            <span className="dex-game-name">¿Quién es ese Pokémon?</span>
            <span className="dex-game-short">Jugar</span>
          </Link>
          <Link
            className="control dex-game is-duo"
            to="/comparar"
            viewTransition
            aria-label="Comparar dos Pokémon a escala real"
            title="Comparar dos"
            onPointerEnter={preloadCompare}
          >
            <span className="dex-duo" aria-hidden="true" />
            <span className="dex-game-name">Comparar</span>
          </Link>
          <Link
            className="control dex-game is-duo is-team"
            to="/equipos"
            viewTransition
            aria-label="Equipos: armar uno de seis"
            title="Equipos"
            onPointerEnter={preloadTeams}
          >
            <span className="dex-duo" aria-hidden="true">
              <i />
            </span>
            <span className="dex-game-name">Equipos</span>
          </Link>
        </div>
        <SearchField value={query.text} onChange={(text) => change({ ...query, text })} />
        <button
          type="button"
          className="control dex-toggle"
          aria-expanded={filtersOpen}
          aria-haspopup={wide ? undefined : 'dialog'}
          aria-controls={wide && filtersOpen ? 'filtros' : undefined}
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <Icon name="filters" />
          Filtros
          {count > 0 && <span className="dex-count">{count}</span>}
        </button>
      </DeviceHeader>

      {filtersOpen && wide && (
        <section
          id="filtros"
          className="dex-panel"
          aria-label="Filtros"
          onKeyDown={({ key: pressed }) => {
            if (pressed !== 'Escape') return
            setFiltersOpen(false)
            document.querySelector<HTMLElement>('.dex-toggle')?.focus()
          }}
        >
          <FilterPanel query={query} onChange={change} />
        </section>
      )}
      {filtersOpen && !wide && (
        <FilterSheet
          action={found.length ? `Ver ${amount(found.length)}` : 'Ningún resultado'}
          onClear={count ? () => change(EMPTY_QUERY) : null}
          onClose={() => setFiltersOpen(false)}
        >
          <FilterPanel query={query} onChange={change} />
        </FilterSheet>
      )}

      <main id="contenido" ref={main} className="dex-main" tabIndex={-1}>
        <p className="sr-only" role="status">
          {announcement}
        </p>
        <div className="dex-aside" data-headed={byRegion || undefined}>
          {none && <p>Entrá a un Pokémon para escanearlo y registrarlo.</p>}
          {registered < entries.length && found.length > 0 && (
            <button type="button" onClick={() => register.showAll(!all)}>
              {all ? 'Volver a las siluetas' : 'Ver todos a color'}
            </button>
          )}
        </div>
        <DexGrid
          frame={grid.frame}
          entries={found}
          query={query}
          seen={seen}
          all={all}
          headings={byRegion}
          layout={grid.layout}
          range={grid.range}
          wait={grid.fast}
        />
        {!found.length && (
          <NothingFound entries={entries} query={query} onChange={changeAndLeave} onClear={clear} />
        )}
      </main>
    </>
  )
}

interface NothingFoundProps {
  entries: DexEntry[]
  query: DexQuery
  onChange: (query: DexQuery) => void
  onClear: () => void
}

function NothingFound({ entries, query, onChange, onClear }: NothingFoundProps) {
  const ways = relaxations(entries, query)
  const filters = activeFilters(query)
  const onlyText = filters.length === 1 && query.text
  return (
    <Notice
      title={
        onlyText
          ? `Ningún Pokémon coincide con ${filters[0].label}`
          : 'Ninguno cumple todo a la vez'
      }
    >
      <p>
        {onlyText
          ? /^\D*\d+\s*$/.test(query.text)
            ? `Los números van del 1 al ${entries.length}.`
            : 'Fijate cómo está escrito, o buscalo por su número.'
          : ways.length
            ? 'Quitá uno de estos filtros y vas a tener resultados.'
            : `Buscaste ${filters.map((filter) => filter.label).join(', ')}. Hay que quitar más de uno.`}
      </p>
      <div className="notice-actions">
        {!onlyText &&
          ways.map((way) => (
            <button
              key={way.id}
              type="button"
              className="control"
              onClick={() => onChange(way.without)}
            >
              Quitar {way.label} ({way.count})
            </button>
          ))}
        <button type="button" className="control main" onClick={onClear}>
          {onlyText ? 'Borrar la búsqueda' : 'Quitar todos'}
        </button>
      </div>
    </Notice>
  )
}
