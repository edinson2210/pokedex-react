// What the device remembers between games: how it is played and the best streak.
import { ALL, isRegion } from './game'

const KEY = 'pokedex-quiz'
const VERSION = 1

export interface Remembered {
  /** Number of a region, or ALL */
  region: number
  sound: boolean
  /** Right answers in a row, across games */
  streak: number
  best: number
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

const START: Remembered = { region: ALL, sound: true, streak: 0, best: 0 }
const count = (value: unknown) => (Number.isInteger(value) && Number(value) > 0 ? Number(value) : 0)

function parse(text: string | null): Remembered {
  const { v, region, sound, streak, best } = JSON.parse(text ?? '') as Record<string, unknown>
  if (v !== VERSION) return START
  return {
    region: isRegion(region) ? region : START.region,
    sound: typeof sound === 'boolean' ? sound : START.sound,
    streak: count(streak),
    best: Math.max(count(best), count(streak)),
  }
}

/** The storage comes from a function because only naming it can throw, when it is blocked. */
export function createMemory(storage: () => Storage) {
  let state = START
  try {
    state = parse(storage().getItem(KEY))
  } catch {
    // Blocked, broken or not there yet
  }
  const listeners = new Set<() => void>()

  const update = (next: Partial<Remembered>) => {
    state = { ...state, ...next }
    try {
      storage().setItem(KEY, JSON.stringify({ v: VERSION, ...state }))
    } catch {
      // It works for this visit
    }
    for (const listener of listeners) listener()
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    read: () => state,
    setRegion: (region: number) => update({ region }),
    setSound: (sound: boolean) => update({ sound }),
    /** An answer was given */
    count(right: boolean) {
      const streak = right ? state.streak + 1 : 0
      update({ streak, best: Math.max(state.best, streak) })
    },
  }
}
