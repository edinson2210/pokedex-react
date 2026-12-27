// The teams of the visitors, kept in the browser. Each change is written over what is stored at
// that moment and only touches its own team, so that two tabs never lose the teams of each other.

const KEY = 'pokedex-teams'
/** What could not be read, as it was, before writing over it */
const RESCUE = 'pokedex-teams-rescue'
const VERSION = 1
export const PLACES = 6
export const NAME_MOST = 24
/** No name of PokeAPI is so long */
const SLUG_MOST = 60

/** Names of PokeAPI, of a species or of a form. Null for an empty place. */
export type Members = readonly (string | null)[]

export const NOBODY: Members = Array<null>(PLACES).fill(null)

export interface Team {
  id: string
  name: string
  /** Always six */
  members: Members
}

export interface Saved {
  teams: Team[]
  /**
   * unsaved: the storage is full or blocked, and they only last this visit. newer: another version
   * of the app wrote them, and nothing is written over. lost: what there was could not be read.
   */
  trouble: 'unsaved' | 'newer' | 'lost' | null
  /** Records that are kept as they are, because they could not be understood */
  damaged: number
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

/** Only text, of one line and of a length that fits. Without the marks that turn text around. */
export function cleanName(name: string): string {
  const plain = name
    .replace(/\s+/g, ' ')
    .replace(/[\p{Cc}\ufffd\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, '')
    .trim()
  return [...plain].slice(0, NAME_MOST).join('').trim()
}

export function freeName(taken: string[], start = 'Mi equipo'): string {
  if (!taken.includes(start)) return start
  let count = 2
  while (taken.includes(`${start} ${count}`)) count++
  return `${start} ${count}`
}

export const sixOf = (members: readonly unknown[]): Members =>
  Array.from({ length: PLACES }, (_, i) => {
    const one = members[i]
    return typeof one === 'string' && one !== '' && one.length <= SLUG_MOST ? one : null
  })

function teamOf(record: unknown): Team | null {
  if (typeof record !== 'object' || record === null) return null
  const { id, name, members } = record as Record<string, unknown>
  if (typeof id !== 'string' || !/^[\w-]{1,40}$/.test(id) || !Array.isArray(members)) return null
  const said = typeof name === 'string' ? cleanName(name) : ''
  return { id, name: said || 'Equipo', members: sixOf(members) }
}

interface Read {
  teams: Team[]
  /** As they were found */
  damaged: unknown[]
  state: 'well' | 'newer' | 'lost'
}

function parse(text: string | null): Read {
  if (text === null) return { teams: [], damaged: [], state: 'well' }
  try {
    const { v, teams: records } = JSON.parse(text) as { v?: unknown; teams?: unknown }
    if (typeof v === 'number' && v > VERSION) return { teams: [], damaged: [], state: 'newer' }
    if (!Array.isArray(records)) return { teams: [], damaged: [], state: 'lost' }
    const teams: Team[] = []
    const damaged: unknown[] = []
    for (const record of records) {
      const team = teamOf(record)
      if (team && !teams.some(({ id }) => id === team.id)) teams.push(team)
      else damaged.push(record)
    }
    return { teams, damaged, state: 'well' }
  } catch {
    return { teams: [], damaged: [], state: 'lost' }
  }
}

/** Something done to one team, that can be done again over what another tab wrote */
type Change = (teams: Team[]) => Team[]

/** The storage comes from a function because only naming it can throw, when it is blocked. */
export function createTeams(storage: () => Storage) {
  const load = (): Read | null => {
    try {
      return parse(storage().getItem(KEY))
    } catch {
      return null
    }
  }
  /** Done here and not written yet */
  let waiting: Change[] = []
  let lost = false
  let state = view(load())
  const listeners = new Set<() => void>()

  function view(read: Read | null): Saved {
    lost ||= read?.state === 'lost'
    const trouble =
      read?.state === 'newer' ? 'newer' : waiting.length ? 'unsaved' : lost ? 'lost' : null
    const teams = waiting.reduce((all, change) => change(all), read?.teams ?? [])
    return { teams, trouble, damaged: read?.damaged.length ?? 0 }
  }

  function write(read: Read | null): boolean {
    if (!read || read.state === 'newer') return false
    try {
      const place = storage()
      if (read.state === 'lost') place.setItem(RESCUE, place.getItem(KEY) ?? '')
      const teams = [...waiting.reduce((all, change) => change(all), read.teams), ...read.damaged]
      place.setItem(KEY, JSON.stringify({ v: VERSION, teams }))
      return true
    } catch {
      return false
    }
  }

  function apply(change: Change) {
    waiting.push(change)
    if (write(load())) waiting = []
    update()
  }

  function update() {
    state = view(load())
    for (const listener of listeners) listener()
  }

  const put =
    (team: Team, index = Infinity): Change =>
    (teams) =>
      teams.some(({ id }) => id === team.id)
        ? teams.map((one) => (one.id === team.id ? team : one))
        : [...teams.slice(0, index), team, ...teams.slice(index)]

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    read: () => state,

    /** Gives the name of its address */
    add(name: string, members: Members): string {
      const id = Array.from({ length: 6 }, () => Math.floor(Math.random() * 36).toString(36)).join(
        '',
      )
      const team = { id, name: cleanName(name) || 'Equipo', members: sixOf(members) }
      apply(put(team))
      return id
    },

    change(id: string, { name, members }: { name?: string; members?: Members }) {
      const team = state.teams.find((one) => one.id === id)
      if (!team) return
      const next = {
        id,
        name: name === undefined ? team.name : cleanName(name) || team.name,
        members: members ? sixOf(members) : team.members,
      }
      // One that another tab has just deleted comes back: somebody is working on it
      apply(put(next))
    },

    /** Gives what brings it back */
    remove(id: string): () => void {
      const index = state.teams.findIndex((one) => one.id === id)
      const team = state.teams[index]
      if (!team) return () => {}
      apply((teams) => teams.filter((one) => one.id !== id))
      return () => apply(put(team, index))
    },

    /** Another tab changed the storage */
    sync() {
      const next = view(load())
      if (JSON.stringify(next) !== JSON.stringify(state)) update()
    },
  }
}
