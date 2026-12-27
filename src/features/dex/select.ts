import type { DexEntry } from '../../data/types'
import { fold } from '../../lib/text'
import { activeFilters, SORTS } from './query'
import type { ActiveFilter, DexQuery, SortKey } from './query'

const STATS: SortKey[] = ['hp', 'attack', 'defence', 'specialAttack', 'specialDefence', 'speed']
const byName = new Intl.Collator('es')
const decimal = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 })

const total = (entry: DexEntry) => entry.stats.reduce((sum, stat) => sum + stat, 0)

function measure(entry: DexEntry, sort: SortKey): number {
  if (sort === 'total') return total(entry)
  if (sort === 'height' || sort === 'weight') return entry[sort]
  const stat = STATS.indexOf(sort)
  return stat < 0 ? entry.id : entry.stats[stat]
}

/** The value the list is sorted by, to show it. Null when the entry already shows it. */
export function sortedValue(entry: DexEntry, sort: SortKey): string | null {
  if (sort === 'id' || sort === 'name') return null
  const value = decimal.format(measure(entry, sort))
  if (sort === 'height') return `${value} m`
  if (sort === 'weight') return `${value} kg`
  return `${SORTS[sort].label} ${value}`
}

/** The number a search asks for, such as "6", "#6" or "N.º 0006". Null when it asks for a name. */
export function numberIn(text: string): number | null {
  const number = /^\s*(?:#|n\.?\s*º)?\s*(\d+)\s*$/i.exec(text)
  return number && Number(number[1])
}

function matcher(text: string): (entry: DexEntry) => boolean {
  const number = numberIn(text)
  if (number !== null) return (entry) => entry.id === number
  const wanted = fold(text)
  return (entry) => fold(entry.name).includes(wanted) || fold(entry.slug).includes(wanted)
}

/** Every entry that fits, in order. Never a partial list. */
export function selectDex(entries: DexEntry[], query: DexQuery): DexEntry[] {
  const { types, gens, rarities, sort, descending } = query
  const matches = matcher(query.text)
  const found = entries.filter(
    (entry) =>
      types.every((type) => entry.types.includes(type)) &&
      (!gens.length || gens.includes(entry.gen)) &&
      (!rarities.length || (entry.rarity !== null && rarities.includes(entry.rarity))) &&
      matches(entry),
  )
  const sign = descending ? -1 : 1
  return found.sort((a, b) => {
    const order =
      sort === 'name' ? byName.compare(a.name, b.name) : measure(a, sort) - measure(b, sort)
    return order * sign || a.id - b.id
  })
}

/** For an empty list: the filters that bring results back when removed, best first. */
export function relaxations(
  entries: DexEntry[],
  query: DexQuery,
): (ActiveFilter & { count: number })[] {
  return activeFilters(query)
    .map((filter) => ({ ...filter, count: selectDex(entries, filter.without).length }))
    .filter((filter) => filter.count > 0)
    .sort((a, b) => b.count - a.count)
}
