// A Pokemon that visits a house: how its floor is found, where it stands, what the fingers do and
// the steps of its arrival. Nothing of WebXR nor of the scene, so that all of it can be tested.
import { isHuge, longestSide, pinched, realScale, settled, startScale } from './arSize'
import type { Proportions } from './arSize'

export interface Point {
  x: number
  y: number
  z: number
}
/** Where a finger points */
export interface Ray {
  origin: Point
  way: Point
}

const { min, max, hypot, atan2, abs, exp, log, PI } = Math
const clamp = (value: number, least: number, most: number) => min(most, max(least, value))
const damp = (from: number, to: number, pull: number, seconds: number) =>
  from + (to - from) * (1 - exp(-pull * seconds))

/** Metres under the phone from which something flat is a floor, or a table */
const UNDER = 0.3
/** `matrix`: the pose of what the camera sees. Its second axis comes out of the surface. */
export const isFloor = (matrix: ArrayLike<number>, eye: number): boolean =>
  matrix[5] > 0.9 && matrix[13] < eye - UNDER

/** Farther than this, a finger is on the horizon */
const FARTHEST = 40
/** Where a ray meets the floor, or null when it goes to the walls or to the sky */
export function onFloor({ origin, way }: Ray, floor: number): Point | null {
  if (way.y >= 0) return null
  const far = (floor - origin.y) / way.y
  const [x, z] = [way.x * far, way.z * far]
  if (far <= 0 || hypot(x, z) > FARTHEST) return null
  return { x: origin.x + x, y: floor, z: origin.z + z }
}

/** Longest side, in metres, up to which it stands where it is told, and from which it goes away */
const CLOSE = { still: 2, gone: 4 }
/** Distance to somebody for each metre of it: all of it is seen without looking at the sky */
const BACK = 0.9
/** The nearest that its middle may be to be seen, by its size in metres */
export function farEnough(size: { height: number; wide: number; deep: number }): number {
  const longest = longestSide(size)
  const away = clamp((longest - CLOSE.still) / (CLOSE.gone - CLOSE.still), 0, 1)
  return away * (longest * BACK + size.deep / 2)
}

/** The same spot, or the first one behind it that is so far from whoever looks */
export function standAt(spot: Point, viewer: Point, away: number): Point {
  const [x, z] = [spot.x - viewer.x, spot.z - viewer.z]
  const far = hypot(x, z)
  if (far >= away) return { ...spot }
  const way = far < 0.01 ? { x: 0, z: -1 } : { x: x / far, z: z / far }
  return { x: viewer.x + way.x * away, y: spot.y, z: viewer.z + way.z * away }
}

/** What fingers do since the last time */
export interface Touch {
  /** Radians */
  turn: number
  /** Times */
  grow: number
}
const NOTHING: Touch = { turn: 0, grow: 1 }
/** Halves of the height of the screen that a finger may move in a tap */
const STILL = 0.05
/** Milliseconds of the longest tap */
const TAP = 450
/** Radians for each half of the screen */
const TURN = 2.2

/** Fingers on the screen, in halves of its height from its middle */
export class Touches {
  private readonly at = new Map<unknown, { x: number; y: number }>()
  private start = { x: 0, y: 0, time: 0 }
  /** It is not a tap any more */
  private moved = false
  /** There were two: the one that is left does nothing */
  private several = false

  down(id: unknown, x: number, y: number, time: number): void {
    if (this.at.size === 0) {
      this.start = { x, y, time }
      this.moved = this.several = false
    } else this.several = true
    this.at.set(id, { x, y })
  }

  move(id: unknown, x: number, y: number): Touch {
    const last = this.at.get(id)
    if (!last) return NOTHING
    const apart = this.spread()
    const from = last.x
    Object.assign(last, { x, y })
    if (this.at.size === 2) return { turn: 0, grow: apart > 0.02 ? this.spread() / apart : 1 }
    if (this.several) return NOTHING
    if (!this.moved) {
      if (hypot(x - this.start.x, y - this.start.y) < STILL) return NOTHING
      this.moved = true
      return { turn: (x - this.start.x) * TURN, grow: 1 }
    }
    return { turn: (x - from) * TURN, grow: 1 }
  }

  /** True when it was a tap */
  up(id: unknown, time: number): boolean {
    if (!this.at.delete(id)) return false
    return !this.moved && !this.several && time - this.start.time < TAP
  }

  get fingers(): number {
    return this.at.size
  }

  private spread(): number {
    const [a, b] = [...this.at.values()]
    return a && b ? hypot(a.x - b.x, a.y - b.y) : 0
  }
}

/** The main light of a room, from what the phone guesses of it: numbers, never a picture */
export function lightOf(strength: Point, way: Point) {
  const most = max(strength.x, strength.y, strength.z)
  const tint = most > 0.001 ? most : 1
  const color: [number, number, number] =
    most > 0.001 ? [strength.x / tint, strength.y / tint, strength.z / tint] : [1, 1, 1]
  // From too low, its shadow would run away through the house
  const y = max(way.y, 0.55)
  const long = hypot(way.x, y, way.z)
  return {
    color,
    intensity: clamp(most, 1, 3),
    from: { x: way.x / long, y: y / long, z: way.z / long },
  }
}

/** searching: there is no floor yet. aiming: it can be placed. arriving: its scan. */
export type VisitPhase = 'searching' | 'aiming' | 'arriving' | 'there'

export interface Visitor extends Proportions {
  deep: number
}

/** Seconds to be drawn as a hologram, and to get its colours */
const DRAWN_IN = 0.5
const SOLID_IN = 1.4
/** Seconds without a floor after which it needs help */
const SLOW = 10
/** How fast it goes to where it is told */
const GLIDE = 6
const GROW = 3

const around = (angle: number) => atan2(Math.sin(angle), Math.cos(angle))

export class Visit {
  phase: VisitPhase = 'searching'
  /** Where the reticle is */
  aim: Point | null = null
  /** Metres of each unit of its figure, right now */
  scale: number
  /** Turn from its front, in radians */
  yaw = 0
  /** Of its hologram, and of its colours: 0 to 1 */
  presence = 0
  colour = 0
  readonly huge: boolean
  private readonly body: Visitor
  private readonly real: number
  private wanted: number
  private yawTo = 0
  private spot: Point = { x: 0, y: 0, z: 0 }
  private spotTo: Point = this.spot
  /** Where the phone was in the last order: walking around it must not push it */
  private viewer: Point = this.spot
  private waited = 0

  constructor(body: Visitor) {
    this.body = body
    this.real = realScale(body)
    this.huge = isHuge(body)
    this.scale = this.wanted = startScale(body)
  }

  get slow(): boolean {
    return this.phase === 'searching' && this.waited > SLOW
  }

  /** Of its real size */
  get ratio(): number {
    return this.scale / this.real
  }

  /** Where it will be: what is said must not run through all the numbers */
  get ratioTo(): number {
    return this.wanted / this.real
  }

  get place(): Point {
    const { height, wide, deep } = this.body
    const by = this.scale
    const away = farEnough({ height: height * by, wide: wide * by, deep: deep * by })
    return standAt(this.spot, this.viewer, away)
  }

  /** The floor in the middle of the screen, or null when it is not there */
  see(floor: Point | null): void {
    if (this.phase !== 'searching' && this.phase !== 'aiming') return
    this.aim = floor
    this.phase = floor ? 'aiming' : 'searching'
  }

  /** True when it arrives with it */
  tap(ray: Ray, viewer: Point): boolean {
    if (this.phase === 'searching') return false
    if (this.phase === 'aiming') {
      this.spot = this.spotTo = { ...this.aim! }
      this.viewer = { ...viewer }
      this.yaw = this.yawTo = this.facing()
      this.phase = 'arriving'
      return true
    }
    const spot = onFloor(ray, this.spotTo.y)
    if (!spot) return false
    this.spotTo = spot
    this.viewer = { ...viewer }
    this.yawTo = this.facing()
    return false
  }

  touch({ turn, grow }: Touch, viewer: Point): void {
    if (this.phase !== 'arriving' && this.phase !== 'there') return
    this.yaw += turn
    this.yawTo += turn
    if (grow === 1) return
    this.viewer = { ...viewer }
    this.scale = this.wanted = pinched(this.body, this.scale, grow)
  }

  /** The fingers are gone */
  settle(): void {
    this.scale = this.wanted = settled(this.body, this.wanted)
  }

  resize(to: 'real' | 'miniature', viewer: Point): void {
    this.viewer = { ...viewer }
    this.wanted = to === 'real' ? this.real : startScale(this.body)
  }

  tick(seconds: number, calm: boolean): void {
    if (this.phase === 'searching') this.waited += seconds
    if (this.phase === 'searching' || this.phase === 'aiming') return
    const pull = calm ? Infinity : 1
    this.presence = min(1, this.presence + (seconds / DRAWN_IN) * pull)
    if (this.presence === 1) this.colour = min(1, this.colour + (seconds / SOLID_IN) * pull)
    if (this.colour === 1) this.phase = 'there'

    const { spot, spotTo } = this
    const near = hypot(spot.x - spotTo.x, spot.z - spotTo.z) < 0.001
    this.spot =
      calm || near
        ? spotTo
        : {
            x: damp(spot.x, spotTo.x, GLIDE, seconds),
            y: spotTo.y,
            z: damp(spot.z, spotTo.z, GLIDE, seconds),
          }
    const turn = around(this.yawTo - this.yaw)
    if (calm || abs(turn) < 0.001) this.yaw = this.yawTo
    else this.yaw += turn * (1 - exp(-GLIDE * seconds))
    // Each second the same times bigger, or a giant would be there in a blink
    if (calm || abs(log(this.wanted / this.scale)) < 0.001) this.scale = this.wanted
    else this.scale = exp(damp(log(this.scale), log(this.wanted), GROW, seconds))
  }

  private facing(): number {
    const { x, z } = this.spotTo
    const yaw = atan2(this.viewer.x - x, this.viewer.z - z)
    return abs(yaw) > PI ? 0 : yaw
  }
}
