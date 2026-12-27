import { MathUtils, Vector3 } from 'three'
import type { Scene } from 'three'
import { disposeFigure, figureKey, setTransparent } from './figure'
import type { Figure } from './figure'
import { POSE } from './models'
import { between } from './pair'
import type { View } from './pair'
import { PROJECTOR, WHOLE } from './pairShow'
import { PROJECTOR_LIFT } from './projector'
import type { Rig } from './rig'
import type { Track } from './sequence'
import { feetOf, reachOf, shapeOf, turnedBy } from './stance'
import type { Shape } from './stance'
import { seatsOf, softSize, takePhoto } from './team'
import type { Build, Spot } from './team'
import type { TeamMate, TeamSight, TeamSpot, World } from './types'
import { closeness, time } from './worlds/kit'

const { lerp, clamp } = MathUtils
const ease = (t: number) => t * t * (3 - 2 * t)

/** How many are asked for at once. One that takes long does not stop the rest. */
const LANES = 2
/** Seconds that one that comes late takes to be drawn by the projector, and to get its colours */
const DRAWN = 0.5
const COLOURED = 0.8
/** What the projector can hold: half of its width, and its height */
const HOLDS = { wide: 1.65, high: 2 }
/** Radians that those at the ends turn towards the middle */
const INWARDS = 0.34
/** The usual camera is this far. Closer, the dust of the air has to be smaller. */
const USUAL = 6.4

interface Stand {
  x: number
  z: number
  scale: number
  yaw: number
}

interface Mate {
  name: string
  subject: TeamMate
  state: TeamSpot['state']
  asked: boolean
  figure: Figure | null
  shape: Shape | null
  /** Out of the team: it goes as soon as nobody is working on it */
  gone: boolean
  busy: number
  /** 0 nothing, 1 a hologram, 2 in colour. Those that come with the world follow its opening. */
  own: number
  /** Where it is going, and where it is */
  goal: Stand | null
  now: Stand | null
  spot: Spot | null
}

interface Work {
  load(subject: TeamMate): Promise<Figure>
  /** Compiles it for those scenes, so that it comes without a jolt */
  compile(figure: Figure, scenes: readonly Scene[]): Promise<void>
}

export interface TeamMoment {
  world: World | null
  track: Track
  width: number
  height: number
  delta: number
  calm: boolean
}

/** Up to six of them at once: they come one by one, and those that leave give their memory back. */
export class TeamShow {
  readonly sight: { spots: (TeamSpot | null)[]; real: boolean } & TeamSight = {
    spots: [],
    real: false,
  }
  readonly feet = new Vector3()
  readonly focus = { x: 0, y: 0, radius: 5, distance: 6 }
  /** The line of light of the scan */
  sweep = 0
  /** Somebody is coming or moving: this is not how fast the device is */
  moving = false
  private mates: (Mate | null)[] = []
  private readonly rig: Rig
  private readonly work: Work
  private scenes: readonly Scene[] = []
  private running = 0
  private waiting: (() => void)[] = []
  private stale = true
  private view: View | null = null
  private shot: View | null = null
  private free = { wide: 0, high: 0 }

  constructor(rig: Rig, work: Work) {
    this.rig = rig
    this.work = work
  }

  get giant(): boolean {
    return this.mates.some((mate) => mate?.subject.giant)
  }

  /** Those that are ready */
  get figures(): Figure[] {
    return this.mates.flatMap((mate) =>
      mate?.figure && mate.state === 'there' ? [mate.figure] : [],
    )
  }

  /** Who the team is now. Whoever stays keeps its body, even in another place. */
  set(team: readonly (TeamMate | null)[]): void {
    const names = team.map((subject) => subject && nameOf(subject))
    const pool = new Set(this.mates.filter((mate) => mate !== null))
    // First those that are in their place already
    const next = names.map((name, slot) => {
      const own = this.mates[slot]
      if (!own || own.name !== name) return null
      pool.delete(own)
      return own
    })
    this.mates = team.map((subject, slot) => {
      if (!subject || next[slot]) return next[slot]
      const found = [...pool].find((mate) => mate.name === names[slot])
      if (found) pool.delete(found)
      return found ?? newMate(names[slot]!, subject)
    })
    for (const mate of pool) this.drop(mate)
    this.stale = true
    this.settle()
    this.next()
  }

  /** Until somebody is ready, or nobody is going to be. Fails when none of them could be loaded. */
  async first(): Promise<void> {
    if (!this.settled()) await new Promise<void>((resolve) => this.waiting.push(resolve))
    const all = this.mates.filter((mate) => mate !== null)
    if (all.length && all.every(({ state }) => state === 'lost')) {
      throw new Error('None of the team could be loaded')
    }
  }

  /** The scenes where they are going to be, from now on */
  async prepare(scenes: readonly Scene[]): Promise<void> {
    this.scenes = scenes
    await Promise.all(this.mates.map((mate) => mate?.figure && this.compile(mate)))
  }

  update({ world, track, width, height, delta, calm }: TeamMoment): void {
    const { rig, focus } = this
    const free = rig.open(width, height, delta, calm)
    const open = world ? ease(track.open) : 0
    if (Math.abs(free.wide - this.free.wide) + Math.abs(free.high - this.free.high) > 1e-3) {
      this.free = { ...free }
      this.stale = true
    }
    if (this.stale) this.arrange()

    const pace = calm ? 1 : 1 - Math.exp(-5 * delta)
    const shot = this.shot!
    const last = this.view ?? shot
    this.view = {
      x: lerp(last.x, shot.x, pace),
      y: lerp(last.y, shot.y, pace),
      distance: lerp(last.distance, shot.distance, pace),
      azimuth: 0,
      elevation: lerp(last.elevation, shot.elevation, pace),
    }
    let view = this.view
    if (open < 1) {
      const distance = Math.max(WHOLE.wide / free.wide, WHOLE.high / free.high)
      view = between({ ...PROJECTOR, distance }, view, open)
    }
    rig.stand(view, width, height, null)
    closeness.value = Math.min(1, view.distance / USUAL)
    focus.x = view.x
    focus.distance = view.distance
    focus.radius = view.distance * Math.max(free.wide, free.high) * 1.25

    const small = this.holds() ** (1 - open)
    this.sweep = 0
    this.moving = false
    this.mates.forEach((mate, slot) => {
      if (!mate) return
      this.move(mate, pace)
      this.pose(mate, slot, small, open, { world, track, delta, calm })
    })
    this.feet.set(0, world ? 0 : PROJECTOR_LIFT, 0)
    this.look(small, open, width, height)
  }

  enter(scene: Scene): void {
    for (const { root } of this.figures) if (root.parent !== scene) scene.add(root)
  }

  leave(): void {
    for (const { root } of this.figures) root.removeFromParent()
    this.view = null
    closeness.value = 1
  }

  /** Nobody, and none of their memory */
  clear(): void {
    if (!this.mates.length) return
    this.leave()
    this.set([])
    this.scenes = []
  }

  private next(): void {
    while (this.running < LANES) {
      const [mate] = this.mates
        .filter((one) => one !== null && !one.asked)
        .sort((a, b) => weightOf(a!.subject) - weightOf(b!.subject))
      if (!mate) return
      mate.asked = true
      this.running++
      void this.bring(mate).finally(() => {
        this.running--
        this.settle()
        this.next()
      })
    }
  }

  private async bring(mate: Mate): Promise<void> {
    const { subject } = mate
    try {
      const figure = await this.work.load(subject).catch((error: unknown) => {
        if (!subject.spare || mate.gone) throw error
        return this.work.load({ ...subject, model: null, picture: subject.spare })
      })
      mate.figure = figure
      if (mate.gone) return this.drop(mate)
      mate.shape = shapeOf(figure)
      await this.compile(mate)
      if (mate.gone) return
      mate.state = 'there'
    } catch (error) {
      if (!mate.gone) console.warn(`${subject.id} could not join its team`, error)
      mate.state = 'lost'
    }
    this.stale = true
  }

  private async compile(mate: Mate): Promise<void> {
    mate.busy++
    try {
      await this.work.compile(mate.figure!, this.scenes)
    } finally {
      mate.busy--
      if (mate.gone) this.drop(mate)
    }
  }

  private drop(mate: Mate): void {
    mate.gone = true
    // three would never end of compiling what is not there any more
    if (mate.busy || !mate.figure) return
    disposeFigure(mate.figure)
    mate.figure = null
  }

  private settled(): boolean {
    const all = this.mates.filter((mate) => mate !== null)
    return all.some(({ state }) => state === 'there') || all.every(({ state }) => state === 'lost')
  }

  private settle(): void {
    if (this.settled()) for (const resolve of this.waiting.splice(0)) resolve()
  }

  private arrange(): void {
    this.stale = false
    const builds = this.mates.map((mate): Build | null => {
      if (!mate) return null
      const { subject, figure } = mate
      return {
        metres: subject.height,
        giant: subject.giant === true,
        // Until it comes, somebody as wide as high
        high: figure?.height ?? 1,
        wide: figure ? Math.max(figure.height, figure.wide) : 1,
      }
    })
    const seats = seatsOf(builds, this.free)
    const sizes = builds.map((one) => (one ? softSize(one) / Math.max(one.high, one.wide) : 0))
    const yaws = this.mates.map((mate, slot) => {
      const turn = mate?.figure?.turn
      return typeof turn === 'number' ? turn - POSE - seats[slot]!.side * INWARDS : 0
    })
    const { spots, view } = takePhoto(
      seats,
      this.mates.map((mate, slot) => {
        if (!mate) return null
        const by = sizes[slot]
        const { figure, shape } = mate
        if (!figure || !shape) {
          return { left: by * 0.4, right: by * 0.4, near: by * 0.3, top: by, high: by }
        }
        const { left, right, near } = reachOf(shape, yaws[slot])
        const { crown, height } = figure
        const top = Math.max(height, crown ? crown.y + crown.radius * 0.42 : 0) * by
        return { left: left * by, right: right * by, near: near * by, top, high: height * by }
      }),
      this.free,
    )
    this.shot = view
    this.mates.forEach((mate, slot) => {
      if (!mate) return
      const spot = spots[slot]!
      mate.spot = spot
      mate.goal = { x: spot.x, z: spot.z, scale: sizes[slot], yaw: yaws[slot] }
    })
  }

  /** How much smaller the photo has to be to stand on the projector */
  private holds(): number {
    const spots = this.mates.flatMap((mate) => mate?.spot ?? [])
    const wide = Math.max(1, ...spots.map((one) => Math.abs(one.x) + (one.left + one.right) / 2))
    const high = Math.max(1, ...spots.map(({ top }) => top))
    return Math.min(1, HOLDS.wide / wide, HOLDS.high / high)
  }

  private move(mate: Mate, pace: number): void {
    const goal = mate.goal!
    // Whoever has just come is already in its place
    if (!mate.now || mate.own === 0) {
      mate.now = { ...goal }
      return
    }
    const { now } = mate
    const round = Math.PI * 2
    const turn = goal.yaw - now.yaw
    now.x = lerp(now.x, goal.x, pace)
    now.z = lerp(now.z, goal.z, pace)
    now.scale = lerp(now.scale, goal.scale, pace)
    now.yaw += (turn - Math.round(turn / round) * round) * pace
    if (Math.abs(now.x - goal.x) + Math.abs(now.z - goal.z) > 0.02) this.moving = true
  }

  private pose(
    mate: Mate,
    slot: number,
    small: number,
    open: number,
    { world, track, delta, calm }: Pick<TeamMoment, 'world' | 'track' | 'delta' | 'calm'>,
  ): void {
    const { figure, subject, shape } = mate
    if (mate.state === 'coming') this.moving = true
    if (!figure || !shape || mate.state !== 'there') return
    // It comes with the rest, or after them
    if (track.presence === 0 || calm) mate.own = 2
    else if (mate.own < 2) {
      mate.own = Math.min(2, mate.own + delta / (mate.own < 1 ? DRAWN : COLOURED))
      this.moving = true
    }
    const colour = Math.min(track.colour, Math.max(0, mate.own - 1))
    const { root, hologram, mixer, clouds } = figure
    const { x, z, scale, yaw } = mate.now!
    const own = scale * small
    const tall = figure.height * own
    const t = time.value
    const { turned, azimuth } = this.rig
    // A picture is thin: it never shows its edge
    root.rotation.y = figure.turn === null ? azimuth + Math.sin(turned) * 0.5 : yaw + turned
    const off = turnedBy(root.rotation.y, shape.heart.x * own, shape.heart.z * own)
    const base = world
      ? lerp(PROJECTOR_LIFT, feetOf(subject, tall, world, x, z, slot), open)
      : PROJECTOR_LIFT
    root.position.set(x * small - off.x, base, z * small - off.z)
    root.scale.setScalar(own)
    if (!calm) {
      const giant = subject.giant === true
      if (mixer) mixer.update(delta * (giant ? lerp(1, 0.55, open) : 1))
      else {
        const breath = Math.sin(t * (giant ? 1.1 : 2) + slot)
        root.scale.multiply(at.set(1 + breath * 0.004, 1 + breath * 0.012, 1 + breath * 0.004))
      }
    }
    clouds?.gather(ease(clamp(open * 1.5 - 0.5, 0, 1)) * ease(clamp(mate.own - 1, 0, 1)))
    const on = colour < 1
    hologram.uOn.value = on ? 1 : 0
    hologram.uShow.value = Math.min(track.presence, mate.own)
    hologram.uVeil.value = 0
    hologram.uSweep.value = base - 0.12 + ease(colour) * (tall + 0.3)
    if (track.colour < 1) this.sweep = Math.max(this.sweep, hologram.uSweep.value)
    setTransparent(figure, on)
    if (root.renderOrder !== 0) root.traverse((o) => (o.renderOrder = 0))
  }

  /** Where each one is on the screen */
  private look(small: number, open: number, width: number, height: number): void {
    const { camera } = this.rig
    const { sight } = this
    sight.real = open === 1
    sight.spots = this.mates.map((mate) => {
      if (!mate?.now || !mate.spot) return null
      const { spot, now, figure, state } = mate
      const { left, right, high, row } = spot
      const base = figure ? figure.root.position.y : 0
      const [x, z] = [now.x * small, now.z * small]
      const tall = high * small
      const across = (dx: number) =>
        ((at.set(x + dx * small, base + tall / 2, z).project(camera).x + 1) / 2) * width
      const up = (y: number) => ((1 - at.set(x, y, z).project(camera).y) / 2) * height
      return {
        left: across(-left),
        right: across(right),
        top: up(base + tall),
        bottom: up(base),
        state,
        row,
      }
    })
  }
}

const at = new Vector3()

/** Their measure counts: it is what gives them their size */
const nameOf = (subject: TeamMate) => `${figureKey(subject)} ${subject.height}`

/** Bytes to bring. A picture is on its way already, for the page. */
const weightOf = ({ model }: TeamMate) => (model ? model.bytes || Infinity : 0)

const newMate = (name: string, subject: TeamMate): Mate => ({
  name,
  subject,
  state: 'coming',
  asked: false,
  figure: null,
  shape: null,
  gone: false,
  busy: 0,
  own: 0,
  goal: null,
  now: null,
  spot: null,
})
