// Remembers where the list was, for each entry of the browser history.

const STORE = 'pokedex-places'

function stored(): [string, number][] {
  try {
    return JSON.parse(sessionStorage.getItem(STORE) ?? '[]') as [string, number][]
  } catch {
    return []
  }
}

const places = new Map(stored())
const last = { to: '/', place: 0 }
let subject: number | null = null

export const placeOf = (visit: string) => places.get(visit)

export function keepPlace(visit: string, y: number) {
  places.set(visit, y)
  last.place = y
  try {
    sessionStorage.setItem(STORE, JSON.stringify([...places].slice(-50)))
  } catch {
    // Without storage only a reload loses the place
  }
}

export function keepAddress(address: string) {
  last.to = address
}

/** Props of a link that goes back to the list as it was. */
export const wayBack = () => ({ to: last.to, state: { place: last.place } })

/** The Pokemon opened last: the only picture that takes part in the page transition. */
export const lastSubject = () => subject
export function keepSubject(id: number) {
  subject = id
}
