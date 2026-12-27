// The photo of a team: who goes behind, how big each one is and where the camera stands, without
// anything of the scene. Sizes are softened, so that all of them are seen. Real ones are in pair.ts.
import { FARTHEST } from './pair'
import type { Free, View } from './pair'

/** What has to be known of somebody to give it a place, in the metres of its own figure */
export interface Build {
  /** What the Pokedex says that it measures */
  metres: number
  giant: boolean
  high: number
  /** The longest of its sides */
  wide: number
}

export interface Seat {
  /** From the one behind, 0 */
  row: number
  /** How many rows there are */
  rows: number
  /** From -1, at the left, to 1. In the middle, 0. */
  side: number
}

/** How far it goes from where it stands, turned and at its size in the photo */
export interface Reach {
  left: number
  right: number
  /** Towards the camera */
  near: number
  /** With what it has over its head */
  top: number
  high: number
}

export interface Spot extends Reach, Seat {
  x: number
  z: number
}

const { max, min, log, sin, cos } = Math

const SIZE = { least: 1.05, most: 2.15, giant: 2.75, metre: 1.55, grows: 0.3 }

/** Longest side in the photo. Giants stay giants, but they leave room for five more. */
export function softSize({ metres, giant, high, wide }: Build): number {
  const { least, most, metre, grows } = SIZE
  const known = log(max(0.05, metres || 1))
  const own = giant ? SIZE.giant : min(most, max(least, metre + grows * known))
  // As in figure.ts: wide ones get more, or their body looks tiny
  return own * min(giant ? 1.2 : 1.35, max(1, (wide / high) ** 0.6))
}

/** Free space narrower than this goes for pairs */
const UPRIGHT = 1.1
export const isUpright = ({ wide, high }: Free) => wide / high < UPRIGHT

/** How many there are in each row, from the one behind. */
export function rowsOf(count: number, upright: boolean): number[] {
  const most = upright ? 2 : 3
  if (count <= most) return count ? [count] : []
  const rows = Math.ceil(count / most)
  if (upright) return Array.from({ length: rows }, (_, row) => (row || count % 2 === 0 ? 2 : 1))
  // The small ones in front, in the gaps of those behind
  return [Math.ceil(count / 2), Math.floor(count / 2)]
}

/** How high it is there. Somebody long and flat hides nobody, and behind it would be hidden. */
const highOf = (one: Build) => (softSize(one) * one.high) / max(one.high, one.wide)

/** The high ones behind, and in each row the order of the team. Null for nobody. */
export function seatsOf(builds: readonly (Build | null)[], free: Free): (Seat | null)[] {
  const bySize = builds
    .flatMap((one, slot) => (one ? [{ slot, size: highOf(one) }] : []))
    .sort((a, b) => b.size - a.size || a.slot - b.slot)
  const rows = rowsOf(bySize.length, isUpright(free))
  const seats: (Seat | null)[] = builds.map(() => null)
  let from = 0
  rows.forEach((count, row) => {
    const slots = bySize.slice(from, from + count).map(({ slot }) => slot)
    from += count
    slots
      .sort((a, b) => a - b)
      .forEach((slot, i) => {
        const side = count > 1 ? (i / (count - 1)) * 2 - 1 : 0
        seats[slot] = { row, rows: rows.length, side }
      })
  })
  return seats
}

/** Metres between one row and the next. More of them when somebody would be hidden. */
const DEEP = [1.75, 2.2, 2.7, 3.2]
/** How much the ends of a row come forward */
const CURVE = 0.35
/** Wings and tails may go behind a neighbour: this share of each side is its own */
const OWN = 0.84
const GAP = 0.16
/** On an upright screen no row is much narrower than the widest one, or it would hide its middle */
const EVEN = 0.72

/** Puts them on the ground, around the middle of the world. */
export function standIn(
  seats: readonly (Seat | null)[],
  reaches: readonly (Reach | null)[],
  free: Free,
  deep = DEEP[0],
): (Spot | null)[] {
  const spots = seats.map((seat, slot) => {
    const reach = reaches[slot]
    return seat && reach ? { ...seat, ...reach, x: 0, z: 0 } : null
  })
  const all = spots.filter((one) => one !== null)
  const count = max(0, ...all.map(({ rows }) => rows))
  const rows = Array.from({ length: count }, (_, row) =>
    all.filter((one) => one.row === row).sort((a, b) => a.side - b.side),
  )
  const widthOf = (row: Spot[]) =>
    row.reduce((sum, { left, right }) => sum + (left + right) * OWN, GAP * (row.length - 1))
  const widest = max(0, ...rows.map(widthOf))
  const upright = isUpright(free)
  // Where there is width to spare, each one looks between the two in front
  const equal = !upright && count > 1 && rows.every((row) => row.length === rows[0].length)
  const aside = equal ? widest / rows[0].length / 4 : 0
  rows.forEach((row, index) => {
    const own = widthOf(row)
    const more = row.length > 1 ? max(0, widest * (upright ? EVEN : 1) - own) / (row.length - 1) : 0
    let x = -(own + more * (row.length - 1)) / 2 + (index % 2 ? aside : -aside)
    for (const one of row) {
      one.x = x + one.left * OWN
      one.z = (index - (count - 1) / 2) * deep + CURVE * one.side ** 2
      x += (one.left + one.right) * OWN + GAP + more
    }
  })
  return spots
}

/** How much of the free space they fill */
const FILL = 0.94
/** The camera goes up until nobody hides the face of another */
const LOOKS = { least: 0.16, most: 0.56, step: 0.04 }
/** How wide those in front are, as a share of their sides */
const BODY = 0.85

/** Where the face is, as a share of the height: up, or low when it goes on four legs or lies */
export const faceOf = ({ left, right, high }: Reach) =>
  min(0.8, max(0.42, 1.25 - 0.62 * ((left + right) / high)))

interface Seen {
  u: number
  v: number
}

function seen({ x, y, distance, elevation }: View, px: number, py: number, pz: number): Seen {
  const [s, c] = [sin(elevation), cos(elevation)]
  const away = max(0.1, distance - (py - y) * s - pz * c)
  return { u: (px - x) / away, v: ((py - y) * c - pz * s) / away }
}

function fit(spots: readonly Spot[], free: Free, elevation: number): View {
  const view: View = { x: 0, y: 1, distance: 9, azimuth: 0, elevation }
  if (!spots.length) return view
  // Each round looks at the middle of the last one, and goes as far as it needs
  for (let i = 0; i < 24; i++) {
    let [u0, u1, v0, v1] = [Infinity, -Infinity, Infinity, -Infinity]
    for (const { x, z, left, right, near, top } of spots) {
      for (const [px, py, pz] of [
        [x - left, 0, z + near * 0.5],
        [x + right, 0, z + near * 0.5],
        [x - left, top, z],
        [x + right, top, z],
      ]) {
        const { u, v } = seen(view, px, py, pz)
        u0 = min(u0, u)
        u1 = max(u1, u)
        v0 = min(v0, v)
        v1 = max(v1, v)
      }
    }
    view.x += ((u0 + u1) / 2) * view.distance
    view.y += ((v0 + v1) / 2 / cos(elevation)) * view.distance
    const needs = max((u1 - u0) / free.wide, (v1 - v0) / free.high) / 2 / FILL
    view.distance = min(FARTHEST, max(3, view.distance * needs))
  }
  return view
}

function hides(view: View, spots: readonly Spot[]): boolean {
  return spots.some((own) => {
    const face = seen(view, own.x, own.high * faceOf(own), own.z)
    return spots.some((other) => {
      if (other.row <= own.row) return false
      const low = seen(view, other.x - other.left * BODY, 0, other.z)
      const top = seen(view, other.x + other.right * BODY, other.top, other.z)
      return face.u > low.u && face.u < top.u && face.v < top.v
    })
  })
}

/** All of them whole, from as low and as near to each other as every face can be seen. */
export function takePhoto(
  seats: readonly (Seat | null)[],
  reaches: readonly (Reach | null)[],
  free: Free,
): { spots: (Spot | null)[]; view: View } {
  let photo: ReturnType<typeof takePhoto> | null = null
  for (const deep of DEEP) {
    const spots = standIn(seats, reaches, free, deep)
    const all = spots.filter((one) => one !== null)
    for (let at = LOOKS.least; at <= LOOKS.most; at += LOOKS.step) {
      const view = fit(all, free, at)
      photo = { spots, view }
      if (!hides(view, all)) return photo
    }
  }
  return photo!
}
