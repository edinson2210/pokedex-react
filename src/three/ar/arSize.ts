// How big somebody is on the floor of a house, without anything of the scene. The rule is that of
// the comparator: the number of the Pokedex is the height, or the length of whoever has one.
import { sizeOf } from '../pair'

/** What has to be known of a body. All but `metres` in the units of its own figure. */
export interface Proportions {
  /** What the Pokedex says that it measures */
  metres: number
  /** That number is its length, from end to end */
  long: boolean
  height: number
  wide: number
}

/** Metres that still fit in a room, high and from side to side */
const ROOM = { high: 2.5, wide: 3.5 }
/** Longest side of whoever does not fit, in metres */
export const MINIATURE = 1.2
/** How many times smaller and bigger two fingers can make it */
const LESS = 0.3
const MORE = 4
/** So near its real size, it is its real size */
const NEAR = 0.05

export const longestSide = ({ height, wide }: Pick<Proportions, 'height' | 'wide'>) =>
  Math.max(height, wide)

/** Metres of each unit of the figure */
export const realScale = (body: Proportions): number =>
  Math.max(0.05, body.metres) / sizeOf({ ...body, longest: longestSide(body) })

const miniScale = (body: Proportions) => MINIATURE / longestSide(body)

export const isHuge = (body: Proportions): boolean =>
  body.metres > ROOM.high || longestSide(body) * realScale(body) > ROOM.wide

export const startScale = (body: Proportions): number =>
  isHuge(body) ? miniScale(body) : realScale(body)

export function limitsOf(body: Proportions): { least: number; most: number } {
  const real = realScale(body)
  return { least: startScale(body) * LESS, most: isHuge(body) ? real : real * MORE }
}

export function pinched(body: Proportions, scale: number, by: number): number {
  const { least, most } = limitsOf(body)
  return Math.min(most, Math.max(least, scale * by))
}

/** Two fingers never stop exactly there */
export const settled = (body: Proportions, scale: number): number => {
  const real = realScale(body)
  return Math.abs(scale / real - 1) < NEAR ? real : scale
}
