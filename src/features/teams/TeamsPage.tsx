import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { DexEntry } from '../../data/types'
import { DeviceHeader } from '../../ui/DeviceHeader'
import { usePageTitle } from '../../ui/hooks'
import { Icon } from '../../ui/Icon'
import { Notice } from '../../ui/Notice'
import { wayBack } from '../dex/place'
import { useDex } from '../dex/useDex'
import { findSpecies } from '../pokemon/slug'
import { NEW, teamAddress } from './address'
import { Face } from './Face'
import { Trouble, UndoBar } from './Said'
import type { Undo } from './Said'
import { freeName, sixOf } from './teams'
import type { Members, Team } from './teams'
import { isSomebody, useMembers } from './useMembers'
import { teams, useTeams } from './useTeams'
import { useMusic } from '../music/music'
import './teams.css'

/** The visitor is about to open one */
const preloadTeam = () => void import('./TeamPage').catch(() => {})

/** All the teams of this device. Coming from a Pokemon, it asks which one it joins. */
export function TeamsPage() {
  useMusic('home')
  const { entries, failed, retry } = useDex()
  const { teams: all, trouble, damaged } = useTeams()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const [undo, setUndo] = useState<Undo | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])
  useEffect(preloadTeam, [])

  const asked = search.get('sumar')
  const joins = asked && entries ? findSpecies(entries, asked) : null
  const joining = joins && (joins.form ?? joins.entry.slug)
  usePageTitle(joins ? `Sumar a ${joins.entry.name} · Pokédex` : 'Equipos · Pokédex')

  const go = (id: string, search = '') =>
    void navigate(teamAddress(id) + search, { viewTransition: true, replace: joining !== null })
  const start = () => {
    if (!joining) return go(NEW)
    go(teams.add(freeName(all.map(({ name }) => name)), [joining]))
  }
  const open = ({ id, members }: Team) => {
    if (!joining) return go(id)
    const free = members.indexOf(null)
    // Without a place, who leaves is chosen in front of them
    if (free < 0) return go(id, `?sumar=${joining}`)
    teams.change(id, { members: members.map((one, i) => (i === free ? joining : one)) })
    go(id)
  }

  return (
    <>
      <DeviceHeader
        title={<p className="device-title">Equipos</p>}
        note={
          all.length === 1
            ? 'Un equipo guardado'
            : all.length
              ? `${all.length} equipos guardados`
              : 'Todavía no hay ninguno'
        }
      >
        <Link
          className="control"
          viewTransition
          {...wayBack()}
          aria-label="Pokédex, volver a la lista"
        >
          <Icon name="left" />
          Pokédex
        </Link>
      </DeviceHeader>
      <main id="contenido" className="teams-main">
        <Trouble trouble={trouble} damaged={damaged} />
        {failed ? (
          <Notice title="No pudimos cargar los equipos">
            <p role="alert">Revisá tu conexión y probá otra vez.</p>
            <button type="button" className="control main" onClick={retry}>
              Reintentar
            </button>
          </Notice>
        ) : (
          <>
            <h1 ref={heading} tabIndex={-1}>
              {joins
                ? `¿A qué equipo sumamos a ${joins.entry.name}?`
                : all.length
                  ? '¿Qué equipo querés ver?'
                  : 'Armá tu primer equipo'}
            </h1>
            {!all.length && !joins && (
              <p className="teams-lead">
                Elegí seis Pokémon, ponele nombre y miralos juntos en 3D. Cada uno puede tener el
                suyo.
              </p>
            )}
            <ul className="teams" role="list">
              {all.map((team) => (
                <li key={team.id}>
                  <button type="button" className="teams-one" onClick={() => open(team)}>
                    <h2>{team.name}</h2>
                    {entries && <Faces entries={entries} members={team.members} />}
                  </button>
                  {!joining && (
                    <button
                      type="button"
                      className="teams-out"
                      aria-label={`Borrar ${team.name}`}
                      title="Borrar"
                      onClick={() => {
                        const back = teams.remove(team.id)
                        setUndo({ text: `Borraste ${team.name}.`, back })
                        // Its button is not there any more
                        heading.current?.focus({ preventScroll: true })
                      }}
                    >
                      <Icon name="trash" />
                    </button>
                  )}
                </li>
              ))}
              <li>
                <button type="button" className="teams-one is-new" onClick={start}>
                  <Icon name="plus" />
                  <h2>{joins ? 'Uno nuevo' : 'Armar un equipo'}</h2>
                </button>
              </li>
            </ul>
          </>
        )}
      </main>
      <UndoBar undo={undo} onDone={() => setUndo(null)} />
    </>
  )
}

function Faces({ entries, members }: { entries: DexEntry[]; members: Members }) {
  const known = useMembers(entries, members) ?? sixOf([]).map(() => null)
  const names = known.flatMap((one) => (isSomebody(one) ? [one.name] : []))
  return (
    <span className="teams-faces">
      <span className="sr-only">{names.join(', ') || 'Todavía sin nadie'}</span>
      {known.map((one, i) => (
        <span key={i} aria-hidden="true">
          {isSomebody(one) ? <Face key={one.id} id={one.id} /> : one && '?'}
        </span>
      ))}
    </span>
  )
}
