import { patiently } from '../../data/patience'
import type { ModelBook } from '../../data/types'
import type { Subject } from '../../three/types'

const ICONS = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'
const SPRITES = `${ICONS}/other`

/** Best first. The id can be of a species or of a form. */
export const picturesOf = (id: number, shiny = false): [string, string] => {
  const file = `${shiny ? 'shiny/' : ''}${id}.png`
  return [`${SPRITES}/home/${file}`, `${SPRITES}/official-artwork/${file}`]
}

/** The one of the games, 96 pixels wide and hardly a kilobyte */
export const iconOf = (id: number) => `${ICONS}/${id}.png`

/** Ours, in a format that every phone can play: the ones of PokeAPI are not for iPhones before 18.4 */
export const cryOf = (id: number) => `/cries/${id}.mp3`
/** Made by scripts/voice, one for each species and each form */
export const voiceOf = (id: number) => `/voices/${id}.mp3`

const reaches = (url: string) => {
  const image = new Image()
  const answer = new Promise<boolean>((resolve) => {
    // The stage reads its pixels, and has to find the same copy in the cache
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(true)
    image.onerror = () => resolve(false)
    image.src = url
  })
  // One that never answers is one that cannot be loaded
  return patiently(
    () => answer,
    () => (image.src = ''),
  ).catch(() => false)
}

/** The first one that can be loaded, or null */
export async function firstPicture(urls: string[]): Promise<string | null> {
  for (const url of urls) if (await reaches(url)) return url
  return null
}

/** The model of a species or of a form, if it has one as asked. */
export function modelFor(book: ModelBook, id: number, shiny: boolean): Subject['model'] {
  const model = book[id]
  if (!model) return null
  if (!shiny) return model
  return model.shiny ? { ...model, ...model.shiny } : null
}
