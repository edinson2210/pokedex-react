// The species whose scan was seen to its end, kept in the browser of the visitor.

const KEY = 'pokedex-register'
const VERSION = 1
/** How long the last one stays announced */
const ANNOUNCED = 4500

export interface Registered {
  /** Species numbers, in order */
  seen: ReadonlySet<number>
  /** The visitor asked for the list in colour, whatever is registered */
  all: boolean
  /** Registered right now for the first time. Goes back to null by itself. */
  latest: number | null
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

const isSpecies = (id: unknown): id is number => Number.isInteger(id) && (id as number) > 0
const ordered = (ids: Iterable<number>) => new Set([...ids].sort((a, b) => a - b))

function parse(text: string | null): Omit<Registered, 'latest'> {
  try {
    const { seen, all } = JSON.parse(text ?? '') as { seen?: unknown; all?: unknown }
    return {
      seen: ordered(Array.isArray(seen) ? seen.filter(isSpecies) : []),
      all: all === true,
    }
  } catch {
    return { seen: new Set(), all: false }
  }
}

/** The storage comes from a function because only naming it can throw, when it is blocked. */
export function createRegister(storage: () => Storage) {
  const load = () => {
    try {
      return parse(storage().getItem(KEY))
    } catch {
      return null
    }
  }
  let state: Registered = { seen: new Set(), all: false, ...load(), latest: null }
  let fresh: ReadonlySet<number> = new Set()
  let timer: ReturnType<typeof setTimeout> | undefined
  const listeners = new Set<() => void>()

  const update = (next: Partial<Registered>) => {
    state = { ...state, ...next }
    for (const listener of listeners) listener()
  }
  const save = () => {
    try {
      const { seen, all } = state
      storage().setItem(KEY, JSON.stringify({ v: VERSION, seen: [...seen], all }))
    } catch {
      // It works for this visit
    }
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    read: () => state,

    add(id: number) {
      if (state.seen.has(id)) return
      fresh = new Set([...fresh, id])
      clearTimeout(timer)
      timer = setTimeout(() => update({ latest: null }), ANNOUNCED)
      // Another tab may have written after the last time this one looked
      update({ seen: ordered([...state.seen, ...(load()?.seen ?? []), id]), latest: id })
      save()
    },

    showAll(all: boolean) {
      if (all === state.all) return
      update({ all, seen: ordered([...state.seen, ...(load()?.seen ?? [])]) })
      save()
    },

    /** Another tab changed the storage */
    sync() {
      const stored = load()
      if (!stored) return
      const same =
        stored.seen.size === state.seen.size && [...stored.seen].every((id) => state.seen.has(id))
      if (!same || stored.all !== state.all) update(stored)
    },

    /** Registered in this tab since the list last showed its colours */
    fresh: () => fresh,
    settle() {
      fresh = new Set()
    },
  }
}
