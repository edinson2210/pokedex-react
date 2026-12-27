import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { loadModels } from '../../data/load'
import type { Phase, Subject, TeamMate } from '../../three/types'
import type { Contender } from '../compare/contender'
import { NO_WORLD, subjectWith } from '../compare/usePair'
import { picturesOf } from '../pokemon/pictures'
import { stageHost } from '../pokemon/stageHost'

/** For the empty projector */
const NOBODY: Subject = { id: 0, types: ['normal'], height: 1, model: null, picture: '' }

interface Staged {
  phase: Phase
  /** There is no 3D: the page draws them by itself */
  flat: boolean
  /** They stay on the projector */
  stuck: boolean
}

/** Keeps the stage showing the team, in the world of its first one. Null while it is not known. */
export function usePhoto(team: readonly (Contender | null)[] | null): Staged {
  const state = useSyncExternalStore(stageHost.subscribe, stageHost.read)
  const name = team ? `team ${team.map((one) => one?.id ?? '-').join(' ')}` : ''
  const nobody = team !== null && !team.some(Boolean)
  const [waited, setWaited] = useState('')
  const latest = useRef(team)

  useEffect(() => {
    stageHost.enter()
    return stageHost.leave
  }, [])
  useEffect(() => {
    latest.current = team
  })

  useEffect(() => {
    const wanted = latest.current
    if (!wanted) return
    let gone = false
    void loadModels()
      .catch(() => ({}))
      .then((book) => {
        if (gone) return
        const mates = wanted.map(
          (one): TeamMate | null =>
            one && { ...subjectWith(book, one), spare: picturesOf(one.id)[1] },
        )
        const first = mates.find((one) => one !== null)
        // Nobody opens no world
        const stopAt = first ? 'world' : 'hologram'
        stageHost.show(name, first ?? NOBODY, { stopAt, team: mates })
      })
    return () => {
      gone = true
    }
  }, [name])

  // Whoever joins or leaves does not close the world
  const phase = state.shown?.startsWith('team ') ? state.phase : 'loading'
  useEffect(() => {
    if (phase !== 'hologram' || nobody) return
    const timer = window.setTimeout(() => setWaited(name), NO_WORLD)
    return () => window.clearTimeout(timer)
  }, [phase, name, nobody])

  return {
    phase,
    flat: state.status === 'unavailable' || phase === 'error',
    stuck: phase === 'hologram' && waited === name,
  }
}
