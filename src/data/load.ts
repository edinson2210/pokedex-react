import type { AbilityBook, DexDetail, DexEntry, ModelBook, MoveBook } from './types'

class MissingFile extends Error {}

const pending = new Map<string, Promise<unknown>>()

/** Shares one request for each file. A failed one is forgotten, so that asking again retries. */
function once<T>(name: string, load: () => Promise<T>): Promise<T> {
  const known = pending.get(name)
  if (known) return known as Promise<T>
  const request = load().catch((error: unknown) => {
    pending.delete(name)
    throw error
  })
  pending.set(name, request)
  return request
}

async function read<T>(name: string): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${name}`)
  // The site answers with its own page, and a 200, for a path that does not exist
  const isPage = response.headers.get('content-type')?.includes('text/html')
  if (response.status === 404 || (response.ok && isPage)) throw new MissingFile(`${name}: missing`)
  if (!response.ok) throw new Error(`${name}: ${response.status}`)
  return (await response.json()) as T
}

const load = <T>(name: string) => once(name, () => read<T>(name))

export const loadIndex = () => load<DexEntry[]>('index.json')
export const loadDetail = (id: number) => load<DexDetail>(`p/${id}.json`)
export const loadMoves = () => load<MoveBook>('moves.json')
export const loadAbilities = () => load<AbilityBook>('abilities.json')

/** Without its file there are no models, and every Pokemon falls back to its picture. */
export const loadModels = () =>
  once('models.json', () =>
    read<ModelBook>('models.json').catch((error: unknown) => {
      if (error instanceof MissingFile) return {}
      throw error
    }),
  )
