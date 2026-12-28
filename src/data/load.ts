import { patiently } from './patience'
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

function read<T>(name: string): Promise<T> {
  const stop = new AbortController()
  return patiently(
    (alive) => ask<T>(name, stop.signal, alive),
    () => stop.abort(),
  )
}

async function ask<T>(name: string, signal: AbortSignal, alive: () => void): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${name}`, { signal })
  // The site answers with its own page, and a 200, for a path that does not exist
  const isPage = response.headers.get('content-type')?.includes('text/html')
  if (response.status === 404 || (response.ok && isPage)) throw new MissingFile(`${name}: missing`)
  if (!response.ok) throw new Error(`${name}: ${response.status}`)
  return JSON.parse(await textOf(response, alive)) as T
}

/** Like `response.text()`, telling when each piece arrives */
async function textOf(response: Response, alive: () => void): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) return response.text()
  const decoder = new TextDecoder()
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return text + decoder.decode()
    alive()
    text += decoder.decode(value, { stream: true })
  }
}

const load = <T>(name: string) => once(name, () => read<T>(name))

export const loadIndex = () => load<DexEntry[]>('index.json')
export const loadDetail = (id: number) => load<DexDetail>(`p/${id}.json`)
/** How a Spanish voice has to read the names that are not read as written, by species */
export const loadSaid = () => load<Record<string, string>>('said.json')
export const loadMoves = () => load<MoveBook>('moves.json')
export const loadAbilities = () => load<AbilityBook>('abilities.json')

const book = (name: string) =>
  once(name, () =>
    read<ModelBook>(name).catch((error: unknown): ModelBook => {
      if (error instanceof MissingFile) return {}
      throw error
    }),
  )
/** The one that fails is left out this time, and asked for again the next */
const spare = (name: string) => book(name).catch((): ModelBook => ({}))

/**
 * One book for the four files: species, forms, the ones we have painted and those we have modelled.
 * They never repeat a number: species go up to 1025 and forms start at 10001, so its keys are not
 * only species. Whoever is not in it falls back to a picture.
 */
export async function loadModels(): Promise<ModelBook> {
  const [species, forms, painted, forged] = await Promise.all([
    book('models.json'),
    spare('form-models.json'),
    spare('painted-models.json'),
    spare('forged-models.json'),
  ])
  return { ...species, ...forms, ...painted, ...forged }
}
