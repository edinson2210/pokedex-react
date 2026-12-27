import { MathUtils, Vector3 } from 'three'
import type { Scene } from 'three'
import { createChild } from './child'
import { setTransparent, sunk } from './figure'
import type { Figure } from './figure'
import { pointsOf, POSE } from './models'
import { between, farShot, lineUp, nearShot, realScales, Travel } from './pair'
import type { Body, Line, Place, Two, View } from './pair'
import { PROJECTOR_LIFT } from './projector'
import type { Rig } from './rig'
import type { Track } from './sequence'
import type { Box, Sight, Subject, World } from './types'
import { closeness, disposeTree, time } from './worlds/kit'

export interface Pair {
  subjects: Two<Subject>
  /** Null for the one that could not be loaded */
  figures: Two<Figure | null>
}

/** On the projector they are as big as each other: it finds out who they are, not how tall */
const PROJECTED = { high: 1.8, wide: 1.6 }
const PROJECTOR: View = { x: 0, y: 1.02, distance: 0, azimuth: 0.061, elevation: 0.103 }
/** Half of the whole projector */
const WHOLE = { wide: 2, high: 1.78 }
/** Turn of whoever is long from nose to tail: its side, with its face still in sight */
const PROFILE = 1.05
/** From this many times farther there is a way to go. Less would be a small step. */
const FAR = 2
/** Share of its height that somebody without feet hangs over the ground */
const HANGS = 0.1
/** The usual camera is this far. Closer, the dust of the air has to be smaller. */
const USUAL = 6.4
/** Height in the scene from which the lights of a world have to make room */
const LIGHTS = 3.6

const { lerp, damp, clamp } = MathUtils
const ease = (t: number) => t * t * (3 - 2 * t)
const grow = (from: number, to: number, t: number) => from * (to / from) ** t
const mixed = (a: View, b: View, t: number): View => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  distance: lerp(a.distance, b.distance, t),
  azimuth: lerp(a.azimuth, b.azimuth, t),
  elevation: lerp(a.elevation, b.elevation, t),
})

export interface Moment {
  pair: Pair
  world: World | null
  track: Track
  width: number
  height: number
  delta: number
  calm: boolean
}

/** Two of them at once: where they stand, how big they are, and the way of the camera. */
export class PairShow {
  readonly travel = new Travel()
  readonly sight: Sight = {
    boxes: [null, null],
    child: null,
    small: 0,
    far: false,
    at: 1,
    real: false,
  }
  /** Where a world opens from: the feet of the small one */
  readonly feet = new Vector3()
  /** What the shadows have to cover */
  readonly focus = { x: 0, y: 0, radius: 5, distance: 6 }
  /** How many times wider the lights of the world have to be */
  spread = 1
  childWanted = false
  private readonly rig: Rig
  private child: ReturnType<typeof createChild> | null = null
  private childThere = 0
  private started = false
  private measured: { pair: Pair; bodies: Two<Measured | null> } | null = null

  constructor(rig: Rig) {
    this.rig = rig
  }

  /** Another pair is coming */
  reset(): void {
    this.started = false
    this.measured = null
    this.childThere = 0
    this.travel.at = this.travel.goal = 1
    Object.assign(this.sight, { boxes: [null, null], child: null, far: false, at: 1, real: false })
    closeness.value = 1
  }

  update({ pair, world, track, width, height, delta, calm }: Moment): void {
    const { rig, travel, sight } = this
    const { subjects, figures } = pair
    const free = rig.open(width, height, delta, calm)
    const open = world ? ease(track.open) : 0
    if (this.measured?.pair !== pair) {
      const bodies = figures.map((one, i) => one && bodyOf(one, subjects[i], i))
      this.measured = { pair, bodies: bodies as [Measured | null, Measured | null] }
    }
    const { bodies } = this.measured
    const real = realScales(bodies, free)
    const goal = lineUp(bodies, real)
    const tallest = Math.max(...goal.places.map((place) => place?.top ?? 0))
    this.spread = clamp(tallest / LIGHTS, 1, 3)

    if (calm) this.childThere = Number(this.childWanted)
    else this.childThere = damp(this.childThere, Number(this.childWanted), 5, delta)
    const childThere = this.childThere < 0.004 ? 0 : this.childThere > 0.996 ? 1 : this.childThere

    const scales = bodies.map((body, i) => (body ? grow(projected(body), real[i], open) : 0)) as [
      number,
      number,
    ]
    const line = lineUp(bodies, scales)
    // In the middle of the projector, and then the small one goes to the middle of the world
    const aside = ((extent(line, 1) + extent(line, -1)) / 2) * (1 - open)
    for (const place of line.places) if (place) place.x -= aside
    const bases = line.places.map(
      (place, i) =>
        place && this.baseOf(place, subjects[i], figures[i]!, scales[i], world, open, i),
    )

    const shots = (from: Line) => {
      const { small } = from
      const own = from.places[small]
      const other = from.places[1 - small]
      const far = (child: boolean) => farShot(from, free, child)
      const near = (child: boolean) =>
        nearShot({ ...own!, base: bases[small]! }, free, small === 0 ? 1 : -1, child)
      return {
        far: mixed(far(false), far(true), childThere),
        near: own && other ? mixed(near(false), near(true), childThere) : null,
      }
    }
    const last = shots(goal)
    const ratio = last.near ? last.far.distance / last.near.distance : 1
    sight.far = ratio > FAR
    if (!this.started) {
      this.started = true
      travel.start(sight.far, Math.log(ratio))
      // Without movement there is no way: it starts where it would end
      if (calm) travel.at = 1
    }
    if (open === 1) travel.tick(delta, calm)

    const now = shots(line)
    let view = now.near && sight.far ? between(now.near, now.far, ease(travel.at)) : now.far
    if (open < 1) {
      const fit = Math.max(WHOLE.wide / free.wide, WHOLE.high / free.high)
      view = between({ ...PROJECTOR, distance: fit }, view, open)
    }
    // Somebody tiny goes up and down with the waves, and the camera with it
    // over the highest one between them, or it would hide who is looked at
    const { surface } = world ?? {}
    const waves = [0, 0.25, 0.5, 0.75, 1].map((part) => {
      const away = part * view.distance
      return surface?.(view.x + Math.sin(view.azimuth) * away, Math.cos(view.azimuth) * away) ?? 0
    })
    const floor = surface ? Math.max(...waves) * open * Math.exp(-view.distance / 2) : null
    rig.stand(view, width, height, floor)
    closeness.value = Math.min(1, view.distance / USUAL)
    this.focus.x = view.x
    this.focus.y = 0
    this.focus.distance = view.distance
    this.focus.radius = view.distance * Math.max(free.wide, free.high) * 1.35

    figures.forEach((figure, i) => {
      if (figure)
        this.pose(figure, subjects[i], line.places[i]!, bases[i]!, scales[i], i, pair, {
          track,
          open,
          delta,
          calm,
        })
    })
    this.poseChild(line, open, childThere)
    this.feet.set(line.places[line.small]?.x ?? 0, bases[line.small] ?? 0, 0)

    sight.small = line.small
    sight.at = travel.at
    sight.real = open === 1
    sight.boxes = line.places.map(
      (place, i) =>
        place && this.boxOf(place, bases[i]!, figures[i]!.height * scales[i], width, height),
    ) as [Box | null, Box | null]
    sight.child =
      open === 1 && childThere > 0.5
        ? this.boxOf(line.child, 0, line.child.top, width, height)
        : null
  }

  /** Puts them in a scene. The child is only of the worlds, which have a scale. */
  enter(scene: Scene, { figures }: Pair, isWorld: boolean): void {
    for (const figure of figures) {
      if (figure && figure.root.parent !== scene) scene.add(figure.root)
    }
    if (this.child && isWorld && this.child.parent !== scene) scene.add(this.child)
  }

  leave({ figures }: Pair): void {
    for (const figure of figures) {
      figure?.root.removeFromParent()
      // Alone it stands in the middle
      figure?.root.position.set(0, 0, 0)
    }
    this.child?.removeFromParent()
  }

  dispose(): void {
    this.child?.removeFromParent()
    if (this.child) disposeTree(this.child)
    this.child = null
  }

  /** Height of its feet */
  private baseOf(
    { x }: Place,
    { floats, draught }: Subject,
    figure: Figure,
    scale: number,
    world: World | null,
    open: number,
    index: number,
  ): number {
    if (!world) return PROJECTOR_LIFT
    const tall = figure.height * scale
    const { lift, float, surface } = world
    let base = floats ? tall * HANGS : 0
    if (surface) base += surface(x, 0) - (floats ? 0 : sunk(-lift, tall, draught))
    // Nobody hangs higher than its own size allows
    else base += Math.min(lift, tall * 0.3)
    const sway = Math.min(Math.max(float, floats ? 0.07 : 0), tall * 0.035)
    if (!surface) base += Math.sin(time.value * 1.3 + index * 1.9) * sway
    return lerp(PROJECTOR_LIFT, base, open)
  }

  private pose(
    figure: Figure,
    subject: Subject,
    place: Place,
    base: number,
    scale: number,
    index: number,
    pair: Pair,
    { track, open, delta, calm }: Pick<Moment, 'track' | 'delta' | 'calm'> & { open: number },
  ): void {
    const { root, hologram, mixer, turn } = figure
    const { turned, azimuth } = this.rig
    const t = time.value
    // A picture is thin: it never shows its edge
    if (turn === null) root.rotation.y = azimuth + Math.sin(turned) * 0.5
    else {
      root.rotation.y = yawOf(figure, subject, index) + turned
      if (!calm) root.rotation.y += Math.sin(t * 0.35 + index) * 0.2 * (1 - open)
      // The small one looks at whoever looks at it
      if (index === this.sight.small && this.sight.far) {
        root.rotation.y += azimuth * 0.75 * open
      }
    }
    const { heart } = this.measured!.bodies[index]!
    const off = turnedBy(root.rotation.y, heart.x * scale, heart.z * scale)
    root.position.set(place.x - off.x, base, -off.z)
    root.scale.setScalar(scale)
    if (!calm) {
      const giant = subject.giant === true
      if (mixer) mixer.update(delta * (giant ? lerp(1, 0.55, open) : 1))
      else {
        const breath = Math.sin(t * (giant ? 1.1 : 2) + index)
        root.scale.multiply(at.set(1 + breath * 0.004, 1 + breath * 0.012, 1 + breath * 0.004))
      }
    }
    figure.clouds?.gather(ease(clamp(open * 1.5 - 0.5, 0, 1)))
    const on = track.colour < 1
    hologram.uOn.value = on ? 1 : 0
    hologram.uShow.value = track.presence
    hologram.uVeil.value = 0
    // One line of light for both
    const tops = pair.figures.map((one) => (one ? PROJECTED.high : 0))
    hologram.uSweep.value = PROJECTOR_LIFT - 0.12 + ease(track.colour) * (Math.max(...tops) + 0.3)
    setTransparent(figure, on)
    if (root.renderOrder !== 0) root.traverse((o) => (o.renderOrder = 0))
  }

  private poseChild({ child }: Line, open: number, there: number): void {
    const shown = there * (open === 1 ? 1 : 0)
    if (!this.child) {
      if (!shown) return
      this.child = createChild()
    }
    const mesh = this.child
    mesh.visible = shown > 0
    mesh.position.set(child.x, 0, -child.left * 0.4)
    mesh.rotation.y = this.rig.azimuth
    mesh.scale.setScalar(child.top)
    mesh.material.opacity = shown * 0.94
  }

  private boxOf(
    { x, left, right, leftZ, rightZ }: Place,
    base: number,
    tall: number,
    width: number,
    height: number,
  ): Box {
    const { camera } = this.rig
    const across = (dx: number, z: number) =>
      ((at.set(x + dx, base + tall / 2, z).project(camera).x + 1) / 2) * width
    const up = (y: number) => ((1 - at.set(x, y, 0).project(camera).y) / 2) * height
    return {
      left: across(-left, leftZ),
      right: across(right, rightZ),
      top: up(base + tall),
      bottom: up(base),
    }
  }
}

const at = new Vector3()

/** One of the sides of both together */
function extent({ places }: Line, side: 1 | -1): number {
  const ends = places.flatMap((place) =>
    place ? [side > 0 ? place.x + place.right : place.x - place.left] : [],
  )
  return side > 0 ? Math.max(...ends) : Math.min(...ends)
}

/** They look at the visitor, a little towards each other */
function yawOf(figure: Figure, { long }: Subject, index: number): number {
  if (figure.turn === null) return 0
  const face = figure.turn - POSE
  const [c, s] = [Math.abs(Math.cos(face)), Math.abs(Math.sin(face))]
  const deeper = figure.x * s + figure.z * c > figure.x * c + figure.z * s
  return face + (index === 0 ? 1 : -1) * (long && deeper ? PROFILE : POSE)
}

function bodyOf(figure: Figure, subject: Subject, index: number): Measured {
  const { height, wide, crown } = figure
  return {
    metres: subject.height,
    long: subject.long === true,
    height,
    longest: Math.max(height, wide),
    ...reachOf(figure, yawOf(figure, subject, index)),
    top: Math.max(height, crown ? crown.y + crown.radius * 0.42 : 0),
  }
}

interface Measured extends Body {
  /** Where the most of it is. It stands and turns there, and not in the middle of its box, or a long
      tail would push the rest of the body towards the camera and make it look bigger. */
  heart: { x: number; z: number }
}

/** How far it goes once it is turned: its box would count the air of its corners */
function reachOf(
  { root, turn, x, z }: Figure,
  yaw: number,
): Pick<Measured, 'left' | 'right' | 'near' | 'leftZ' | 'rightZ' | 'heart'> {
  if (turn === null) {
    return { left: x / 2, right: x / 2, near: z, leftZ: 0, rightZ: 0, heart: { x: 0, z: 0 } }
  }
  // Alone, or its scene would count
  root.removeFromParent()
  root.position.set(0, 0, 0)
  root.rotation.y = 0
  root.scale.setScalar(1)
  const points = pointsOf(root, root.children[0], 900)
  const heart = { x: 0, z: 0 }
  for (let i = 0; i < points.length; i += 3) {
    heart.x += (points[i] * 3) / points.length
    heart.z += (points[i + 2] * 3) / points.length
  }
  const reach = { left: 0.01, right: 0.01, near: 0.01, leftZ: 0, rightZ: 0, heart }
  for (let i = 0; i < points.length; i += 3) {
    const { x: px, z: pz } = turnedBy(yaw, points[i] - heart.x, points[i + 2] - heart.z)
    if (-px > reach.left) Object.assign(reach, { left: -px, leftZ: pz })
    if (px > reach.right) Object.assign(reach, { right: px, rightZ: pz })
    reach.near = Math.max(reach.near, pz)
  }
  return reach
}

/** Around the vertical, as three does */
const turnedBy = (yaw: number, x: number, z: number) => ({
  x: x * Math.cos(yaw) + z * Math.sin(yaw),
  z: z * Math.cos(yaw) - x * Math.sin(yaw),
})

/** Fitted to its half of the projector */
const projected = ({ height, left, right }: Body): number =>
  Math.min(PROJECTED.high / height, PROJECTED.wide / (left + right))
