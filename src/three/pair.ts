// Two of them side by side at their real scale: sizes, places and the camera, without anything of
// the scene. A metre is the same for both. The world is not at that scale: it was made for somebody
// of two or three metres, so the pair is brought to a size that it can hold.

/** What has to be known of somebody to stand it beside another, in the metres of its own figure */
export interface Body {
  /** What the Pokedex says that it measures */
  metres: number
  /** That number is its length, from end to end, and not its height */
  long: boolean
  height: number
  /** The longest of its sides */
  longest: number
  /** How far it goes from its middle, turned as it will be: to each side and to the camera */
  left: number
  right: number
  near: number
  /** How far forward the ends of both sides are */
  leftZ: number
  rightZ: number
  /** Its height with whatever goes over its head */
  top: number
}

/** The free part of the screen, as tangents of the angle from its middle to its edges */
export interface Free {
  wide: number
  high: number
}

/** Height of the child that helps to understand sizes */
export const CHILD = 1.2
/** Share of its height that a child takes at each side */
const CHILD_HALF = 0.2
/** From here on, worlds start to be only fog. Whoever does not fit gets smaller, both of them. */
export const FARTHEST = 21
/**
 * How far from the middle of the world the small one may be, in halves of its own width. There the
 * ground is flat and has no grass, which would be as tall as trees for somebody tiny.
 */
const OUT = 0.9
/** Space between them, by the half of the small one and of the big one */
const GAP = { small: 0.5, big: 0.16 }

const { exp, log, max, min, abs, sin, asin } = Math
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (from: number, to: number, x: number) => {
  const t = min(1, max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** The side that its number of metres talks about */
export const sizeOf = ({
  long,
  height,
  longest,
}: Pick<Body, 'long' | 'height' | 'longest'>): number => (long ? longest : height)

/**
 * Units of the scene in a metre, for the biggest one. Bigger ones look bigger among the trees, but
 * much less than they are. The child always counts, or showing it would change everything.
 */
export function unitsPerMetre(biggest: number): number {
  const metres = max(CHILD, biggest)
  return min(11, 2.05 + 1.85 * log(metres)) / metres
}

export type Two<T> = readonly [T, T]

/** How much each figure has to grow. 0 for the one that did not come. */
export function realScales(pair: Two<Body | null>, free: Free): [number, number] {
  const units = unitsPerMetre(max(...pair.map((body) => body?.metres ?? 0)))
  const scales = (by: number) =>
    pair.map((body) => (body ? (body.metres * by) / sizeOf(body) : 0)) as [number, number]
  const whole = scales(units)
  const { distance } = farShot(lineUp(pair, whole, units), free, false)
  return distance > FARTHEST ? scales((units * FARTHEST) / distance) : whole
}

/** Where somebody stands, in the scene */
export interface Place {
  x: number
  /** How far it goes to each side */
  left: number
  right: number
  /** How far it comes towards the camera */
  near: number
  /** How far forward the ends of both sides are */
  leftZ: number
  rightZ: number
  /** Its height, with whatever it has over its head */
  top: number
}

export interface Line {
  /** From left to right, always in this order */
  places: [Place | null, Place | null]
  child: Place
  /** Which one is the small one */
  small: 0 | 1
}

/** Puts them side by side, with the small one where the ground is flat. */
export function lineUp(pair: Two<Body | null>, scales: Two<number>, units?: number): Line {
  const metre =
    units ?? max(...pair.map((body, i) => (body ? (sizeOf(body) * scales[i]) / body.metres : 0)))
  const taken = pair.map((body, i) => {
    if (!body) return null
    const { left, right, near, leftZ, rightZ, top } = body
    const by = scales[i]
    return {
      left: left * by,
      right: right * by,
      near: near * by,
      leftZ: leftZ * by,
      rightZ: rightZ * by,
      top: top * by,
    }
  })
  const [a, b] = taken
  const small = !a || (b && pair[1]!.metres < pair[0]!.metres) ? 1 : 0
  const halves = taken.map((one) => (one ? (one.left + one.right) / 2 : 0))
  const gap = a && b ? max(GAP.small * min(...halves), GAP.big * max(...halves)) : 0
  // The middle of both at 0, and then the small one towards it
  const total = 2 * halves[0] + gap + 2 * halves[1]
  const xs = [halves[0] - total / 2, total / 2 - halves[1]]
  const out = OUT * halves[small]
  const shift = min(out, max(-out, xs[small])) - xs[small]
  const middles = xs.map((x) => x + shift)
  const places = taken.map(
    (one, i) => one && { ...one, x: middles[i] + (one.left - one.right) / 2 },
  ) as Line['places']

  const tall = CHILD * metre
  const half = tall * CHILD_HALF
  const side = small === 0 ? -1 : 1
  const beside = middles[small] + side * (halves[small] * 1.2 + half * 1.25)
  const child = { x: beside, left: half, right: half, near: half, leftZ: 0, rightZ: 0, top: tall }
  return { places, child, small }
}

/** Where the camera looks at, and from where */
export interface View {
  x: number
  y: number
  distance: number
  /** Radians around what it looks at, and over the horizon */
  azimuth: number
  elevation: number
}

/** How much of the free space they fill */
const FILL = { far: 0.94, nearWide: 0.74, nearHigh: 0.7 }

/** Of the height that they leave free, how much goes over them */
const SKY = 0.85

/** Both whole, and the child when it is there */
export function farShot({ places, child }: Line, free: Free, withChild: boolean): View {
  const all = [...places, withChild ? child : null].filter((one) => one !== null)
  const left = min(...all.map((one) => one.x - one.left))
  const right = max(...all.map((one) => one.x + one.right))
  const top = max(...all.map((one) => one.top))
  const near = max(...all.map((one) => one.near))
  const wide = (right - left) / 2 / (free.wide * FILL.far)
  const high = top / 2 / (free.high * FILL.far)
  // What comes forward looks bigger than it is
  const distance = max(wide + near * 0.4, high + near * 0.35)
  // Whatever is left over their heads is sky, and not ground under their feet
  const y = top / 2 + max(0, free.high * FILL.far * distance - top / 2) * SKY
  // Whoever looks at a giant looks up
  const eye = 0.55 + top * 0.3
  return {
    x: (left + right) / 2,
    y,
    distance,
    azimuth: 0,
    elevation: asin(max(-0.5, min(0.5, (eye - y) / distance))),
  }
}

/**
 * Beside the small one, almost at its height, with the big one behind like a wall. `side` is where
 * the big one is: 1 at the right. `ratio` is how many times bigger.
 */
export function nearShot(
  place: Place & { base: number },
  free: Free,
  side: 1 | -1,
  withChild: boolean,
): View {
  const { x, left, right, top, base, near } = place
  const half = (left + right) / 2
  const high = top / 2 / (free.high * FILL.nearHigh)
  const wide = half / (free.wide * FILL.nearWide)
  const distance = max(high, wide) + near
  return {
    x: x + (right - left) / 2,
    y: base + top / 2 + max(0, free.high * FILL.nearHigh * distance - top / 2) * SKY * 0.6,
    distance,
    // The child stands on that side: the camera would be inside it
    azimuth: side * (withChild ? -0.25 : -1.12),
    elevation: -0.02,
  }
}

/** Of the way, at an even pace for the eye: every second the picture gets the same times smaller. */
export function between(a: View, b: View, t: number): View {
  if (t <= 0) return a
  if (t >= 1) return b
  const distance = exp(lerp(log(a.distance), log(b.distance), t))
  const gone = b.distance - a.distance
  // Moving the goal with the distance keeps the small one going one way on the screen
  const k = abs(gone) < 1e-6 ? t : (distance - a.distance) / gone
  const far = max(0, log(b.distance / a.distance))
  return {
    x: lerp(a.x, b.x, k),
    y: lerp(a.y, b.y, k),
    distance,
    azimuth: lerp(a.azimuth, b.azimuth, smooth(0.3, 1, t)),
    // It climbs on the way, as a crane, and comes down to look at both
    elevation: lerp(a.elevation, b.elevation, t) + sin(Math.PI * t) ** 2 * min(0.1, far * 0.03),
  }
}

/**
 * The same view with its eye over the ground, and over the grass once it is among it. `floor` is
 * the height of the water there.
 */
export function standOn(view: View, floor = 0): View {
  const { distance } = view
  const y = view.y - floor
  const clear = min(0.62, distance * (0.1 + 0.2 * smooth(0.25, 2, distance)))
  const lowest = asin(min(1, max(-1, (clear - y) / distance)))
  return view.elevation >= lowest ? view : { ...view, elevation: lowest }
}

/**
 * Where the drawing starts: as far as it can without cutting the ground at the lower edge. It
 * leaves out the grass that would cross in front of the lens, and gives the depth more steps.
 */
export function firstDepth(
  eye: number,
  distance: number,
  elevation: number,
  down: number,
  /** The ground is water, and a wave may rise in front of the lens */
  waves = false,
): number {
  if (waves) return max(0.0005, min(0.1, distance * 0.06))
  const angle = elevation + Math.atan(down)
  const ground = angle > 0.01 ? (max(eye, 0) * 0.7) / Math.tan(angle) : Infinity
  return max(0.0005, min(distance * 0.5, ground))
}

/** Seconds beside the small one before going back */
const HOLD = 1.5
/** Seconds of the way: some, and more for each time that the picture gets 2.7 times smaller */
const TAKES = { least: 2.6, each: 1.15 }
/** How fast it takes its speed, and how early it brakes */
const PULL = 2.4
const BRAKE = 1.7

/** The way of the camera from the small one (0) to both (1). It can turn back at any moment. */
export class Travel {
  at = 1
  goal: 0 | 1 = 1
  private speed = 0
  private top = 1
  private hold = 0

  /** `far`: there is a way to go, and it is this long, in logarithm of the distance */
  start(far: boolean, long: number): void {
    this.at = far ? 0 : 1
    this.goal = 1
    this.speed = 0
    this.hold = far ? HOLD : 0
    // The time that starting and braking take is over the one at full speed
    this.top = 1 / max(1, TAKES.least + TAKES.each * long - 1)
  }

  go(goal: 0 | 1): void {
    this.goal = goal
    this.hold = 0
  }

  tick(seconds: number, calm: boolean): void {
    if (calm) {
      this.at = this.goal
      this.speed = this.hold = 0
      return
    }
    if (this.hold > 0) {
      this.hold -= seconds
      return
    }
    const left = this.goal - this.at
    if (abs(left) < 0.0004) {
      this.at = this.goal
      this.speed = 0
      return
    }
    const wanted = Math.sign(left) * min(this.top, abs(left) * BRAKE + 0.004)
    this.speed += (wanted - this.speed) * (1 - exp(-PULL * seconds))
    const next = this.at + this.speed * seconds
    this.at = min(1, max(0, next))
    // Close to the goal it must not swing around it
    if ((this.goal - this.at) * left < 0) {
      this.at = this.goal
      this.speed = 0
    }
  }
}
