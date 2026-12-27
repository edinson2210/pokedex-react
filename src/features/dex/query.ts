// What the list shows, and its form in the address: ?q=&tipo=&gen=&rareza=&orden=&sentido=
import type { Rarity } from '../../data/types'
import { TYPE_ORDER, TYPE_THEME } from '../../lib/pokemonTypes'
import type { PokemonTypeName } from '../../lib/pokemonTypes'
import { REGIONS, regionName } from '../../lib/regions'
import { fold } from '../../lib/text'

export type RarityName = NonNullable<Rarity>

export const SORTS = {
  id: { label: 'Número', slug: 'numero', descending: false },
  name: { label: 'Nombre', slug: 'nombre', descending: false },
  total: { label: 'Total', slug: 'total', descending: true },
  hp: { label: 'PS', slug: 'ps', descending: true },
  attack: { label: 'Ataque', slug: 'ataque', descending: true },
  defence: { label: 'Defensa', slug: 'defensa', descending: true },
  specialAttack: { label: 'At. esp.', slug: 'ataque-especial', descending: true },
  specialDefence: { label: 'Def. esp.', slug: 'defensa-especial', descending: true },
  speed: { label: 'Velocidad', slug: 'velocidad', descending: true },
  height: { label: 'Altura', slug: 'altura', descending: true },
  weight: { label: 'Peso', slug: 'peso', descending: true },
} as const

export type SortKey = keyof typeof SORTS
export const SORT_KEYS = Object.keys(SORTS) as SortKey[]

export const RARITIES: Record<RarityName, { label: string; slug: string }> = {
  legendary: { label: 'Legendarios', slug: 'legendario' },
  mythical: { label: 'Míticos', slug: 'mitico' },
  baby: { label: 'Bebés', slug: 'bebe' },
}
export const RARITY_NAMES = Object.keys(RARITIES) as RarityName[]

export interface DexQuery {
  text: string
  /** Up to two; a Pokemon must have all of them */
  types: PokemonTypeName[]
  /** Any of them */
  gens: number[]
  /** Any of them */
  rarities: RarityName[]
  sort: SortKey
  descending: boolean
}

export const EMPTY_QUERY: DexQuery = {
  text: '',
  types: [],
  gens: [],
  rarities: [],
  sort: 'id',
  descending: false,
}

const typeSlug = (type: PokemonTypeName) => fold(TYPE_THEME[type].label)

export function parseQuery(search: string): DexQuery {
  const params = new URLSearchParams(search)
  const list = (name: string) => [...new Set((params.get(name) ?? '').split(','))]
  const sort = SORT_KEYS.find((key) => SORTS[key].slug === params.get('orden')) ?? 'id'
  const direction = params.get('sentido')
  return {
    text: params.get('q') ?? '',
    types: list('tipo')
      .flatMap((slug) => TYPE_ORDER.find((type) => typeSlug(type) === slug) ?? [])
      .slice(0, 2),
    gens: list('gen')
      .map(Number)
      .filter((gen) => Number.isInteger(gen) && gen >= 1 && gen <= REGIONS.length),
    rarities: list('rareza').flatMap(
      (slug) => RARITY_NAMES.find((name) => RARITIES[name].slug === slug) ?? [],
    ),
    sort,
    descending:
      direction === 'asc' || direction === 'desc' ? direction === 'desc' : SORTS[sort].descending,
  }
}

/** The address for a query, '' for the plain list. Commas stay readable. */
export function writeQuery(query: DexQuery): string {
  const params: [string, string][] = [
    ['q', encodeURIComponent(query.text)],
    ['tipo', query.types.map(typeSlug).join(',')],
    ['gen', query.gens.join(',')],
    ['rareza', query.rarities.map((name) => RARITIES[name].slug).join(',')],
    ['orden', query.sort === 'id' ? '' : SORTS[query.sort].slug],
    [
      'sentido',
      query.descending === SORTS[query.sort].descending ? '' : query.descending ? 'desc' : 'asc',
    ],
  ]
  const written = params.filter(([, value]) => value).map((pair) => pair.join('='))
  return written.length ? `?${written.join('&')}` : ''
}

export interface ActiveFilter {
  id: string
  label: string
  without: DexQuery
}

/** One entry for each thing that narrows the list. */
export function activeFilters(query: DexQuery): ActiveFilter[] {
  const drop = <T>(list: T[], item: T) => list.filter((other) => other !== item)
  const found: ActiveFilter[] = []
  if (fold(query.text)) {
    found.push({ id: 'q', label: `“${query.text.trim()}”`, without: { ...query, text: '' } })
  }
  for (const type of query.types) {
    const without = { ...query, types: drop(query.types, type) }
    found.push({ id: type, label: TYPE_THEME[type].label, without })
  }
  for (const gen of query.gens) {
    const without = { ...query, gens: drop(query.gens, gen) }
    found.push({ id: `gen${gen}`, label: regionName(gen), without })
  }
  for (const rarity of query.rarities) {
    const without = { ...query, rarities: drop(query.rarities, rarity) }
    found.push({ id: rarity, label: RARITIES[rarity].label, without })
  }
  return found
}

export const isFiltered = (query: DexQuery) => activeFilters(query).length > 0

export const toggle = <T>(list: T[], item: T) =>
  list.includes(item) ? list.filter((other) => other !== item) : [...list, item]

/** No Pokemon has three types, so a third one takes the place of the oldest. */
export const toggleType = (types: PokemonTypeName[], type: PokemonTypeName) =>
  toggle(types, type).slice(-2)
