import type { DexEntry } from '../../data/types'

type Named = Pick<DexEntry, 'id' | 'slug'>

/**
 * The species an address asks for: by name, by number, or by the name PokeAPI gives to one of its
 * forms ("deoxys-normal"), which is what the addresses of the previous site had. `form` is then
 * that name, and the caller has to see if it is a form with its own data.
 */
export function findSpecies<T extends Named>(
  entries: T[],
  address: string,
): { entry: T; form: string | null } | null {
  const wanted = address.trim().toLowerCase()
  if (/^\d+$/.test(wanted)) {
    const entry = entries.find(({ id }) => id === Number(wanted))
    return entry ? { entry, form: null } : null
  }
  let best: T | null = null
  for (const entry of entries) {
    if (entry.slug === wanted) return { entry, form: null }
    if (wanted.startsWith(`${entry.slug}-`) && entry.slug.length > (best?.slug.length ?? 0)) {
      best = entry
    }
  }
  return best && { entry: best, form: wanted }
}
