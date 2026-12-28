import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { loadModels } from '../../data/load'
import type { DexEntry, ModelBook } from '../../data/types'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import { usePageTitle } from '../../ui/hooks'
import { Icon } from '../../ui/Icon'
import { Notice } from '../../ui/Notice'
import type { Contender } from '../compare/contender'
import { Picker } from '../compare/Picker'
import { useFrame } from '../compare/usePair'
import { useDex } from '../dex/useDex'
import { useMusic } from '../music/music'
import { CornerLid } from '../pokemon/CornerLid'
import { Share } from '../pokemon/Dock'
import { News } from '../pokemon/News'
import { findSpecies } from '../pokemon/slug'
import { useData } from '../pokemon/useData'
import { register, useRegister } from '../register/useRegister'
import { LIST, NEW, sharedAddress, sharedTeam, teamAddress } from './address'
import { Face } from './Face'
import { Mate } from './Mate'
import { Photo } from './Photo'
import { Trouble, UndoBar } from './Said'
import type { Undo } from './Said'
import { surpriseTeam } from './surprise'
import { TeamFacts } from './TeamFacts'
import { cleanName, freeName, NAME_MOST, NOBODY } from './teams'
import type { Members, Team } from './teams'
import { isSomebody, useMembers } from './useMembers'
import type { Known } from './useMembers'
import { usePhoto } from './usePhoto'
import { teams, useTeams } from './useTeams'
import '../dex/dex.css'
import '../pokemon/pokemon.css'
import '../compare/compare.css'
import './teams.css'

const loadBook = () => loadModels().catch((): ModelBook => ({}))
const NO_MODELS: ModelBook = {}

/** One of the saved teams, a new one, or the one that a link brings. */
export function TeamPage() {
  useMusic('home')
  const { id } = useParams()
  const { entries, failed, retry } = useDex()
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  if (entries) return id ? <OwnTeam entries={entries} id={id} /> : <SharedTeam entries={entries} />
  return (
    <Alone>
      {failed ? (
        <Notice title="No pudimos cargar el equipo">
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
    </Alone>
  )
}

const TheLid = () => <CornerLid to={LIST} title="Equipos" label="Equipos, volver a la lista" />

function Alone({ children }: { children: ReactNode }) {
  return (
    <div className="cmp team">
      <TheLid />
      <main id="contenido" className="cmp-notice">
        {children}
      </main>
    </div>
  )
}

type Change = Partial<Pick<Team, 'name' | 'members'>>

function OwnTeam({ entries, id }: { entries: DexEntry[]; id: string }) {
  const { teams: all, trouble, damaged } = useTeams()
  const navigate = useNavigate()
  const team = all.find((one) => one.id === id)
  if (!team && id !== NEW) {
    return (
      <Alone>
        <Notice title="Ese equipo no está acá">
          <p>Se borró, o se guardó en otro aparato. Para mandarlo de uno a otro, compartilo.</p>
          <Link className="control main" to={LIST}>
            Ver mis equipos
          </Link>
        </Notice>
      </Alone>
    )
  }
  // One that has nothing yet is not saved: it would fill the list
  const shown = team ?? { name: freeName(all.map(({ name }) => name)), members: NOBODY }
  const change = (next: Change) => {
    if (team) return teams.change(id, next)
    const made = teams.add(next.name ?? shown.name, next.members ?? shown.members)
    void navigate(teamAddress(made), { replace: true, preventScrollReset: true })
  }
  return (
    <Editor
      entries={entries}
      {...shown}
      onChange={change}
      said={<Trouble trouble={trouble} damaged={damaged} />}
    />
  )
}

function SharedTeam({ entries }: { entries: DexEntry[] }) {
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const { name, members, left } = useMemo(() => sharedTeam(entries, search), [entries, search])
  if (!members.some(Boolean)) {
    return (
      <Alone>
        <Notice title="Este enlace no trae ningún Pokémon">
          <p>Puede que se haya cortado al copiarlo. Pedilo otra vez, o armá uno vos.</p>
          <Link className="control main" to={teamAddress(NEW)}>
            Armar un equipo
          </Link>
        </Notice>
      </Alone>
    )
  }
  return (
    <Editor
      entries={entries}
      name={name}
      members={members}
      onKeep={() => {
        const taken = teams.read().teams.map((one) => one.name)
        void navigate(teamAddress(teams.add(freeName(taken, name), members)), { replace: true })
      }}
      said={
        left > 0 && (
          <p className="team-trouble" role="alert">
            {left === 1
              ? 'Hay uno del enlace que no conocemos.'
              : `Hay ${left} del enlace que no conocemos.`}
          </p>
        )
      }
    />
  )
}

interface EditorProps {
  entries: DexEntry[]
  name: string
  members: Members
  /** Absent when the team is not of the visitor */
  onChange?: (next: Change) => void
  /** Makes it of the visitor */
  onKeep?: () => void
  said: ReactNode
}

const swapped = (members: Members, a: number, b: number): Members =>
  members.map((one, i) => (i === a ? members[b] : i === b ? members[a] : one))

/** Same component for all of them: a new one gets its address without closing its world. */
function Editor({ entries, name, members, onChange, onKeep, said }: EditorProps) {
  const [search, setSearch] = useSearchParams()
  const { state } = useLocation()
  const { data: book } = useData('model book', loadBook)
  const known = useMembers(entries, members)
  const team = useMemo(() => known?.map((one) => (isSomebody(one) ? one : null)) ?? null, [known])
  const staged = usePhoto(team)
  const view = useRef<HTMLDivElement>(null)
  useFrame(view)
  const open = staged.flat || staged.phase === 'world'

  const [choosing, setChoosing] = useState<number | null>(null)
  const [looking, setLooking] = useState<number | null>(null)
  const [undo, setUndo] = useState<Undo | null>(null)
  usePageTitle(`${name} · Pokédex`)

  // Somebody from its page, or from the suggestions, for a team that has no place left
  const asked = onChange ? search.get('sumar') : null
  const joins = useMemo(() => (asked ? findSpecies(entries, asked) : null), [entries, asked])
  const joining = joins && (joins.form ?? joins.entry.slug)
  const askFor = (slug: string | null) =>
    setSearch(slug ? { sumar: slug } : {}, { replace: true, preventScrollReset: true, state })

  const count = members.filter(Boolean).length
  const put = (next: Members, text?: string) => {
    const before = members
    onChange?.({ members: next })
    setUndo(text ? { text, back: () => onChange?.({ members: before }) } : null)
  }
  const setAt = (place: number, slug: string | null, text?: string) =>
    put(
      members.map((one, i) => (i === place ? slug : one)),
      text,
    )

  const nameAt = (place: number) => {
    const one = known?.[place]
    return isSomebody(one ?? null) ? (one as Contender).name : 'Uno'
  }
  const press = (place: number) => {
    if (!onChange || !known) return
    if (joining) {
      setAt(place, joining, members[place] ? `Salió ${nameAt(place)}.` : undefined)
      askFor(null)
    } else if (members[place]) setLooking(place)
    else setChoosing(place)
  }
  const add = (slug: string) => {
    const free = members.indexOf(null)
    if (free < 0) askFor(slug)
    else setAt(free, slug)
    toTop()
  }
  const surprise = () => {
    const next = surpriseTeam(entries, members, Math.random)
    put(next, count === members.length ? 'Cambió todo el equipo.' : undefined)
    toTop()
  }

  // As in their pages: whoever is seen in the world is registered, and it is said aloud
  const [here, setHere] = useState('')
  const { latest, seen } = useRegister()
  const [news, setNews] = useState('')
  useEffect(() => {
    if (!here || !team) return
    const before = register.read().seen
    const found = new Map(
      here.split(' ').flatMap((place) => {
        const one = team[Number(place)]
        return one && !before.has(one.entry.id) ? [[one.entry.id, one.entry.name] as const] : []
      }),
    )
    if (!found.size) return
    for (const id of found.keys()) register.add(id)
    const names = [...found.values()]
    setNews(names.length > 2 ? `${names.length} nuevos registros` : names.join(' y '))
  }, [here, team])
  const isNew = open && latest !== null && news !== ''
  const told = isNew
    ? `${/^\d/.test(news) ? news : `Nuevo registro: ${news}`}, ${seen.size} de ${entries.length}`
    : ''

  const first = team?.find((one) => one !== null)
  const light = {
    '--light': TYPE_THEME[first?.types[0] ?? 'ice'].light,
    '--a': TYPE_THEME[first?.types[0] ?? 'ice'].light,
  } as CSSProperties
  const people = team?.filter((one) => one !== null) ?? []
  const picked = looking === null ? null : (known?.[looking] ?? null)

  return (
    <div className="cmp team" style={light}>
      <TheLid />
      <main id="contenido">
        <h1 className="sr-only">Equipo: {name}</h1>
        <section className="cmp-hero" aria-label="El equipo">
          {count > 0 && (
            <div className="cmp-tools">
              <Share key={name} name={name} to={sharedAddress({ name, members })} />
            </div>
          )}
          <div ref={view} className="cmp-view">
            {count === 0 ? (
              <div className="team-none">
                <h2>¿Quiénes van a estar en tu equipo?</h2>
                <p>Elegí hasta seis. Se paran todos juntos en 3D para la foto.</p>
              </div>
            ) : (
              team && <Photo team={team} flat={staged.flat} onHere={setHere} onPress={press} />
            )}
          </div>
          <News text={told} />
          <div className="team-said">
            {said}
            {staged.stuck && <p className="team-trouble">No llegó su mundo.</p>}
          </div>

          <div className="cmp-pad">
            <span className="cmp-lamps" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            {onChange ? (
              <Name name={name} onChange={(next) => onChange({ name: next })} />
            ) : (
              <p className="team-name">{name}</p>
            )}
            <ol className="team-slots" role="list" data-joining={joining ? '' : undefined}>
              {(known ?? members.map(() => null)).map((one, place) => (
                <Slot
                  key={place}
                  one={one}
                  place={place}
                  still={!onChange}
                  joining={joining ? joins.entry.name : null}
                  onPress={() => press(place)}
                />
              ))}
            </ol>
            {joining ? (
              <div className="cmp-acts team-ask">
                <p role="status">
                  {count === members.length
                    ? `Tocá a quién cambiás por ${joins.entry.name}`
                    : `Tocá dónde va ${joins.entry.name}`}
                </p>
                <button type="button" className="cmp-key" onClick={() => askFor(null)}>
                  Mejor no
                </button>
              </div>
            ) : (
              <div className="cmp-acts">
                {onKeep && (
                  <button type="button" className="cmp-key is-main" onClick={onKeep}>
                    <Icon name="plus" />
                    <span>Guardarlo como mío</span>
                  </button>
                )}
                {onChange && count === 0 && (
                  <button type="button" className="cmp-key" onClick={() => press(0)}>
                    <Icon name="plus" />
                    <span>Elegir el primero</span>
                  </button>
                )}
                {onChange && (
                  <button
                    type="button"
                    className="cmp-key is-main"
                    onClick={surprise}
                    aria-label={
                      count > 0 && count < members.length
                        ? 'Completarlo por sorpresa'
                        : 'Equipo sorpresa'
                    }
                  >
                    <Icon name="dice" />
                    <span>{count > 0 && count < members.length ? 'Completar' : 'Sorpresa'}</span>
                  </button>
                )}
                {count > 0 && (
                  <a className="cmp-key" href="#datos" onClick={toFacts}>
                    <span>Fuerte y débil</span>
                    <Icon name="down" />
                  </a>
                )}
              </div>
            )}
          </div>
          <UndoBar undo={undo} onDone={() => setUndo(null)} />
        </section>

        {people.length > 0 && (
          <div className="cmp-facts" id="datos">
            <TeamFacts
              entries={entries}
              team={people}
              onAdd={onChange && add}
              full={count === members.length}
            />
            <nav className="cmp-pages" aria-label="Seguir">
              <button type="button" className="control main" onClick={toTop}>
                Ver la foto otra vez
                <Icon name="up" />
              </button>
              <Link className="control" viewTransition to={LIST}>
                Mis equipos
              </Link>
            </nav>
          </div>
        )}
      </main>

      {choosing !== null && (
        <Picker
          entries={entries}
          book={book ?? NO_MODELS}
          title={`¿Quién va en el lugar ${choosing + 1}?`}
          current={members[choosing]}
          onChoose={(slug) => {
            const before = members[choosing]
            setAt(
              choosing,
              slug,
              before && before !== slug ? `Salió ${nameAt(choosing)}.` : undefined,
            )
            setChoosing(null)
          }}
          onClose={() => setChoosing(null)}
        />
      )}
      {picked && looking !== null && (
        <Mate
          one={picked}
          place={looking}
          onMove={(step) => {
            put(swapped(members, looking, looking + step))
            setLooking(looking + step)
          }}
          onChange={() => {
            setChoosing(looking)
            setLooking(null)
          }}
          onRemove={() => {
            setAt(looking, null, `Salió ${nameAt(looking)}.`)
            setLooking(null)
          }}
          onClose={() => setLooking(null)}
        />
      )}
    </div>
  )
}

/** Saved as it is written. What is being written stays as it is, spaces included. */
function Name({ name, onChange }: { name: string; onChange: (name: string) => void }) {
  const [text, setText] = useState<string | null>(null)
  const field = useRef<HTMLInputElement>(null)
  return (
    <form
      className="team-name"
      style={{ '--letters': [...(text ?? name)].length } as CSSProperties}
      onSubmit={(event) => {
        event.preventDefault()
        field.current?.blur()
      }}
    >
      <input
        ref={field}
        aria-label="Nombre del equipo"
        value={text ?? name}
        maxLength={NAME_MOST}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="done"
        onFocus={(event) => event.currentTarget.select()}
        onChange={({ target: { value } }) => {
          setText(value)
          if (cleanName(value) && cleanName(value) !== name) onChange(value)
        }}
        onBlur={() => setText(null)}
      />
    </form>
  )
}

interface SlotProps {
  one: Known
  place: number
  /** The team is not of the visitor */
  still: boolean
  /** Who is waiting for a place */
  joining: string | null
  onPress: () => void
}

function Slot({ one, place, still, joining, onPress }: SlotProps) {
  const name = one === 'unknown' ? 'Alguien que no conocemos' : (one?.name ?? null)
  const light = isSomebody(one) ? TYPE_THEME[one.types[0]].light : 'transparent'
  const words = joining
    ? `Lugar ${place + 1}: poner a ${joining}${name ? ` y sacar a ${name}` : ''}`
    : name
      ? `Lugar ${place + 1}: ${name}`
      : `Lugar ${place + 1}: elegir`
  const face = isSomebody(one) ? (
    <Face key={one.id} id={one.id} />
  ) : one ? (
    <span aria-hidden="true">?</span>
  ) : (
    <Icon name="plus" />
  )
  return (
    <li style={{ '--light': light } as CSSProperties} data-empty={one ? undefined : ''}>
      {still ? (
        <span className="team-slot" role="img" aria-label={name ?? 'Lugar vacío'}>
          {one && face}
        </span>
      ) : (
        <button
          type="button"
          className="team-slot"
          aria-haspopup={joining ? undefined : 'dialog'}
          aria-label={words}
          title={name ?? undefined}
          onClick={onPress}
        >
          {face}
        </button>
      )}
    </li>
  )
}

const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function toTop() {
  void window.scrollTo({ top: 0, behavior: isCalm() ? 'instant' : 'smooth' })
}

function toFacts(event: { preventDefault: () => void }) {
  event.preventDefault()
  document.getElementById('datos')?.scrollIntoView({ behavior: isCalm() ? 'instant' : 'smooth' })
}
