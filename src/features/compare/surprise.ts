import type { DexEntry } from '../../data/types'

/** Gigamax that children know, or that are a sight. The index of species does not bring forms. */
export const GIANTS = [
  'charizard-gmax',
  'centiskorch-gmax',
  'eternatus-eternamax',
  'snorlax-gmax',
  'gengar-gmax',
  'meowth-gmax',
  'pikachu-gmax',
  'eevee-gmax',
  'lapras-gmax',
  'machamp-gmax',
  'butterfree-gmax',
  'inteleon-gmax',
  'coalossal-gmax',
  'duraludon-gmax',
  'venusaur-gmax',
  'blastoise-gmax',
  'cinderace-gmax',
  'rillaboom-gmax',
]

/** Metres */
const TINY = 0.4
const HUGE = 4
/** Somebody tiny that weighs like a car, and somebody big as light as a balloon */
const HEAVY = { least: 40, tall: 1.2 }
const LIGHT = { most: 12, tall: 1.5 }

type Luck = () => number
type Pair = [string, string]

/**
 * Two who are funny together, by the names of their addresses: mostly somebody tiny with a giant,
 * sometimes somebody with its own gigamax, or a small one that weighs more than a big one. Never the
 * last pair, in any order.
 */
export function surprise(entries: DexEntry[], last: Pair, luck: Luck): Pair {
  const pick = <T>(from: readonly T[]) => from[Math.floor(luck() * from.length)]
  const slugs = (wanted: (entry: DexEntry) => boolean) =>
    entries.filter(wanted).map(({ slug }) => slug)
  const tiny = slugs(({ height }) => height <= TINY)
  const ideas: (() => Pair)[] = [
    () => [pick(tiny), pick(GIANTS)],
    () => [pick(tiny), pick(slugs(({ height }) => height >= HUGE))],
    () => [pick(tiny), pick(GIANTS)],
    () => {
      const giant = pick(GIANTS)
      return [giant.slice(0, giant.lastIndexOf('-')), giant]
    },
    () => [
      pick(slugs(({ height, weight }) => height <= HEAVY.tall && weight >= HEAVY.least)),
      pick(slugs(({ height, weight }) => height >= LIGHT.tall && weight <= LIGHT.most)),
    ],
    () => [pick(tiny), pick(slugs(({ height }) => height >= HUGE))],
  ]
  const same = ([a, b]: Pair) =>
    a === b || (last.includes(a) && last.includes(b) && last[0] !== last[1])
  for (let i = 0; i < 8; i++) {
    const pair = pick(ideas)()
    if (!same(pair)) return pair
  }
  // Luck insists: the next giant of the row
  const giant = GIANTS[(GIANTS.indexOf(last[1]) + 1) % GIANTS.length]
  return [tiny.find((slug) => !last.includes(slug)) ?? tiny[0], giant]
}
