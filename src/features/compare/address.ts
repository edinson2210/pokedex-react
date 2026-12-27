import type { DexEntry, DexForm } from '../../data/types'
import { findSpecies } from '../pokemon/slug'

/** One of the two. `form` is the name of its form, or null for the usual one. */
export interface Asked {
  entry: DexEntry
  form: string | null
}

const PATH = '/comparar'
/** The most famous one, and the giant that everybody knows */
const FIRST = 'pikachu'
const GIANT = 'charizard-gmax'

/**
 * Who the address asks for. `missing` tells which ones it did not name, or named wrong: somebody
 * sensible takes their place, because an address is never an error here.
 */
export function askedPair(
  entries: DexEntry[],
  search: URLSearchParams,
): { sides: [Asked, Asked]; missing: ('a' | 'b')[] } {
  const a = findSpecies(entries, search.get('a') ?? '')
  const b = findSpecies(entries, search.get('b') ?? '')
  const partner = (other: Asked | null): Asked => {
    const isFirst = other?.entry.slug === FIRST && other.form === null
    return findSpecies(entries, isFirst ? GIANT : FIRST)!
  }
  const first = a ?? partner(b)
  return {
    sides: [first, b ?? partner(first)],
    missing: [...(a ? [] : ['a' as const]), ...(b ? [] : ['b' as const])],
  }
}

/** By the names of PokeAPI, of the species or of the form */
export const addressOf = (a: string, b: string) => `${PATH}?a=${a}&b=${b}`

/** From the page of a Pokemon, which goes first. The other is chosen here. */
export const doorTo = (slug: string) => ({ pathname: PATH, search: `?a=${slug}` })

/** "Charizard Gigamax", "Rapidash de Galar": whole, wherever the form is named without its species */
export function fullName(
  species: Pick<DexEntry, 'name'>,
  form: Pick<DexForm, 'name'> | null,
): string {
  if (!form) return species.name
  if (form.name.includes(species.name)) return form.name
  return `${species.name} ${form.name.replace(/^Forma (?=de )/, '')}`
}
