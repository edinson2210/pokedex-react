// What a team is good and bad at, only by its types. Attacks of other types, levels and numbers are
// another story, and the page says so.
import type { DexEntry } from '../../data/types'
import { TYPE_ORDER } from '../../lib/pokemonTypes'
import type { PokemonTypeName } from '../../lib/pokemonTypes'
import { factorOf } from '../../lib/typeChart'
import { rnd } from '../../lib/chance'

interface Member {
  types: PokemonTypeName[]
}

/** The types that somebody of the team hits for more than the usual damage with its own ones */
export const hitsOf = (team: Member[]): PokemonTypeName[] =>
  TYPE_ORDER.filter((type) =>
    team.some(({ types }) => types.some((own) => factorOf(own, [type]) > 1)),
  )

export interface Gap {
  /** Of the attacks */
  type: PokemonTypeName
  /** Places in the team of those that it hurts */
  hurt: number[]
}

/** From this many on, it is a problem of the team and not of one of them */
const SEVERAL = 2

/** The attacks that hurt several of them and that nobody resists. The worst one first. */
export function gapsOf(team: Member[]): Gap[] {
  return TYPE_ORDER.flatMap((type) => {
    const factors = team.map(({ types }) => factorOf(type, types))
    if (factors.some((factor) => factor < 1)) return []
    const hurt = factors.flatMap((factor, i) => (factor > 1 ? [i] : []))
    const pain = factors.reduce((sum, factor) => sum + factor, 0)
    return hurt.length >= SEVERAL ? [{ type, hurt, pain }] : []
  })
    .sort((a, b) => b.hurt.length - a.hurt.length || b.pain - a.pain)
    .map(({ type, hurt }) => ({ type, hurt }))
}

export interface Suggestion {
  entry: DexEntry
  /** guards: it resists what hurts the team. hits: it hurts a type that nobody hurts yet. */
  why: 'guards' | 'hits'
  type: PokemonTypeName
}

const MOST = 3
const isStar = ({ rarity }: DexEntry) => rarity === 'legendary' || rarity === 'mythical'

/**
 * Up to three who cover the worst gap or, without gaps, who hit something new. Of different types,
 * at most one of them legendary, and always the same ones for the same team.
 */
export function suggest(entries: DexEntry[], team: (Member & { slug: string })[]): Suggestion[] {
  if (!team.length) return []
  const gaps = gapsOf(team)
  const [worst] = gaps
  const hits = hitsOf(team)
  const missing = TYPE_ORDER.filter((type) => !hits.includes(type))
  const seed = team.reduce(
    (sum, { slug }) => [...slug].reduce((s, c) => s + c.charCodeAt(0), sum),
    0,
  )

  const ranked = entries
    .flatMap((entry) => {
      const { id, types, slug, rarity } = entry
      if (rarity === 'baby' || team.some((one) => one.slug === slug)) return []
      const own = hitsOf([entry])
      const news = missing.filter((type) => own.includes(type))
      const type = worst?.type ?? news[Math.floor(rnd(id, seed + 1) * news.length)]
      if (!type) return []
      const factor = worst ? factorOf(worst.type, types) : 1
      if (worst && factor >= 1) return []
      // What it adds to the rest of the team, and luck between those that add the same
      const guards = gaps.filter((gap) => factorOf(gap.type, types) < 1).length
      const worse = gaps.filter((gap) => factorOf(gap.type, types) > 1).length
      const score =
        (factor === 0 ? 1.2 : 0) +
        guards * 1.2 -
        worse * 1.5 +
        news.length * 0.25 +
        rnd(id, seed) * 2
      return [{ entry, type, score }]
    })
    .sort((a, b) => b.score - a.score)

  const found: Suggestion[] = []
  for (const { entry, type } of ranked) {
    if (found.length === MOST) break
    if (found.some((one) => one.entry.types[0] === entry.types[0])) continue
    if (isStar(entry) && found.some((one) => isStar(one.entry))) continue
    found.push({ entry, type, why: worst ? 'guards' : 'hits' })
  }
  return found
}
