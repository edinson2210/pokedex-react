import type { DexEntry } from '../../data/types'
import { findSpecies } from '../pokemon/slug'
import { cleanName, PLACES, sixOf } from './teams'
import type { Members, Team } from './teams'

export const LIST = '/equipos'
export const NEW = 'nuevo'
export const teamAddress = (id: string) => `${LIST}/${id}`
/** From the page of a Pokemon: which team it joins is chosen there */
export const doorTo = (slug: string) => ({ pathname: LIST, search: `?sumar=${slug}` })

/** Letters of a link that are looked at. Six of the longest names take 200. */
const MOST = 600

/** The team goes in the link, because there is nowhere else to take it from */
export function sharedAddress({ name, members }: Pick<Team, 'name' | 'members'>): string {
  const who = members.filter((one) => one !== null).join('.')
  return `/equipo?son=${who}&${new URLSearchParams({ nombre: name })}`
}

export interface Shared {
  name: string
  members: Members
  /** How many were asked for and nobody knows */
  left: number
}

/** Whatever the link says, what can be understood of it. */
export function sharedTeam(entries: DexEntry[], search: URLSearchParams): Shared {
  const asked = (search.get('son') ?? '')
    .slice(0, MOST)
    .split(/[.,\s]+/)
    .filter(Boolean)
  const found = asked.flatMap((one) => {
    const species = /^[a-z0-9-]+$/i.test(one) ? findSpecies(entries, one) : null
    return species ? [species.form ?? species.entry.slug] : []
  })
  return {
    name: cleanName((search.get('nombre') ?? '').slice(0, MOST)) || 'Equipo compartido',
    members: sixOf(found.slice(0, PLACES)),
    left: asked.length - found.length,
  }
}
