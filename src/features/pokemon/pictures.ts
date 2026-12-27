import type { ModelBook } from '../../data/types'
import type { Subject } from '../../three/types'

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other'
const CRIES = 'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest'

/** Best first. The id can be of a species or of a form. */
export const picturesOf = (id: number, shiny = false): [string, string] => {
  const file = `${shiny ? 'shiny/' : ''}${id}.png`
  return [`${SPRITES}/home/${file}`, `${SPRITES}/official-artwork/${file}`]
}

export const cryOf = (id: number) => `${CRIES}/${id}.ogg`

const reaches = (url: string) =>
  new Promise<boolean>((resolve) => {
    const image = new Image()
    // The stage reads its pixels, and has to find the same copy in the cache
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(true)
    image.onerror = () => resolve(false)
    image.src = url
  })

/** The first one that can be loaded, or null */
export async function firstPicture(urls: string[]): Promise<string | null> {
  for (const url of urls) if (await reaches(url)) return url
  return null
}

/** The model of a species, if it has one as asked. Forms never do. */
export function modelFor(book: ModelBook, id: number, shiny: boolean): Subject['model'] {
  const model = book[id]
  if (!model) return null
  if (!shiny) return model
  return model.shiny ? { ...model, ...model.shiny } : null
}
