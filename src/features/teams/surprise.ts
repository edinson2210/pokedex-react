import type { DexEntry } from '../../data/types'
import { GIANTS } from '../compare/surprise'
import { isGiant } from '../pokemon/bodies'
import { findSpecies } from '../pokemon/slug'
import type { Members } from './teams'

/** Metres */
const TINY = 0.4
const STARS = 2
const isStar = ({ rarity }: DexEntry) => rarity === 'legendary' || rarity === 'mythical'

/**
 * Fills the empty places or, without any, makes another team: somebody tiny, a giant and four more,
 * each of another type and few of them legendary.
 */
export function surpriseTeam(entries: DexEntry[], members: Members, luck: () => number): Members {
  const full = !members.includes(null)
  const team: (string | null)[] = full ? members.map(() => null) : [...members]
  const speciesOf = (slug: string) => findSpecies(entries, slug)?.entry
  const known = (slugs: Members) =>
    slugs.flatMap((slug) => (slug === null ? [] : (speciesOf(slug) ?? [])))
  // Nobody of the last one comes to the new one
  const avoid = new Set(full ? known(members) : [])

  const pick = (from: { slug: string; entry: DexEntry }[]): string | null => {
    const there = known(team)
    const types = new Set(there.map((one) => one.types[0]))
    const stars = there.filter(isStar).length
    const fresh = from.filter(({ entry }) => !there.includes(entry) && !avoid.has(entry))
    const fits = fresh.filter(
      ({ entry }) => !types.has(entry.types[0]) && (stars < STARS || !isStar(entry)),
    )
    const some = fits.length ? fits : fresh
    return some.length ? some[Math.floor(luck() * some.length)].slug : null
  }
  const all = entries.map((entry) => ({ slug: entry.slug, entry }))
  const giants = GIANTS.flatMap((slug) => {
    const entry = speciesOf(slug)
    return entry ? [{ slug, entry }] : []
  })
  const ideas = [
    ...(team.some((one) => one !== null && isGiant(one)) ? [] : [giants]),
    all.filter(({ entry }) => entry.height <= TINY),
  ]
  const empty = team.flatMap((one, place) => (one === null ? [place] : []))
  // Whoever is chosen first does not always go first
  for (let i = empty.length - 1; i > 0; i--) {
    const j = Math.floor(luck() * (i + 1))
    ;[empty[i], empty[j]] = [empty[j], empty[i]]
  }
  for (const place of empty) team[place] = pick(ideas.shift() ?? all)
  return team
}
