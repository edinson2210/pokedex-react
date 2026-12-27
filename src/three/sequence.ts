import type { Phase } from './types'

/**
 * What is on screen is a position along one line, and every change of plan only moves the goal:
 *
 *   0 empty projector --> 1 hologram --> 2 full colour --> 3 world open
 *
 * Going back walks the same line, so any interruption is continuous by construction. Another
 * subject means walking to 0, swapping there, and walking up again.
 */
export const EMPTY = 0
export const HOLOGRAM = 1
export const COLOUR = 2
export const WORLD = 3

/** Seconds each stretch takes, from the one that leaves 0 */
const FORWARD = [0.85, 1.05, 1.75]
const BACK = [0.35, 0.6, 1.1]
/** Going away to make room for another subject */
const LEAVE = [0.28, 0.3, 0.7]
/** Time to look at the hologram before the scan */
const HOLD = 0.3

export class Track {
  position = EMPTY
  goal = EMPTY
  /** Seconds to wait on the empty projector before the next way up */
  lead = 0
  /** How many times faster somebody leaves to make room for the next one */
  haste = 1
  private held = 0

  /** Moves towards the goal without going over `limit`, which is as far as what has loaded allows. */
  advance(seconds: number, limit = WORLD): void {
    const goal = Math.min(this.goal, Math.max(limit, 0))
    let left = seconds
    while (left > 0 && this.position !== goal) {
      const up = goal > this.position
      if (up && this.position === EMPTY && this.lead > 0) {
        const wait = Math.min(left, this.lead)
        this.lead -= wait
        left -= wait
        continue
      }
      if (up && this.position === HOLOGRAM && this.held < HOLD) {
        const wait = Math.min(left, HOLD - this.held)
        this.held += wait
        left -= wait
        continue
      }
      const stretch = up ? Math.floor(this.position) : Math.ceil(this.position) - 1
      const pace = up
        ? FORWARD[stretch]
        : this.goal === EMPTY
          ? LEAVE[stretch] / this.haste
          : BACK[stretch]
      const end = up ? Math.min(goal, stretch + 1) : Math.max(goal, stretch)
      const need = Math.abs(end - this.position) * pace
      if (need <= left) this.position = end
      else this.position += (up ? left : -left) / pace
      left -= need
    }
    if (this.position < HOLOGRAM) this.held = 0
  }

  /** Without animation. Waits where it is while the goal has not loaded. */
  cut(limit = WORLD): void {
    if (this.goal <= limit) this.position = this.goal
  }

  /** How much of each stretch is done, 0 to 1 */
  get presence(): number {
    return Math.min(1, this.position)
  }
  get colour(): number {
    return Math.min(1, Math.max(0, this.position - HOLOGRAM))
  }
  get open(): number {
    return Math.max(0, this.position - COLOUR)
  }
}

export function phaseAt(position: number): Phase {
  if (position <= HOLOGRAM) return 'hologram'
  return position < WORLD ? 'scan' : 'world'
}

export interface Crew<S, F, W> {
  figure(subject: S): Promise<F>
  world(subject: S): Promise<W>
  /** Compiles and uploads before anything is shown, so that the sequence does not stutter */
  prepare(figure: F, world: W | null): Promise<void>
  same(a: S, b: S): boolean
}

type Stop = 'hologram' | 'world'

/** Whoever plays wants the next secret soon */
const SECRET_HASTE = 1.6

/**
 * Decides what is on screen. `figure` and `world` are only ever set to things that are loaded and
 * prepared, and only change on an empty projector: the drawing loop can trust them at any time.
 */
export class Sequence<S, F, W> {
  readonly track = new Track()
  figure: F | null = null
  world: W | null = null
  phase: Phase = 'loading'

  private readonly crew: Crew<S, F, W>
  private wanted: S | null = null
  private stop: Stop = 'world'
  /** The figure on screen is the wanted one */
  private ready = false
  private failed = false
  private fetching = false
  /** Waits as a hologram until it is revealed. See `show`. */
  private secret = false
  /** The world of a secret one was asked for already */
  private ahead = false
  /** Changes with each subject: async work of another turn is stale */
  private turn = 0
  private arrived: (() => void)[] = []
  private emptied: (() => void)[] = []
  private readonly listeners = new Set<(phase: Phase) => void>()

  constructor(crew: Crew<S, F, W>) {
    this.crew = crew
  }

  /**
   * Resolves when the subject gets where it was told to stop, and also when another call takes over
   * or when it cannot be loaded (phase 'error'), so that callers never hang or need a catch.
   *
   * A `secret` one gets its world ready while it waits as a hologram. Without a world it is
   * revealed anyway, in colour over the projector, instead of going back to being a hologram.
   */
  show(subject: S, stop: Stop = 'world', lead = 0, secret = false): Promise<void> {
    this.release()
    this.stop = stop
    this.secret = secret
    this.track.haste = secret ? SECRET_HASTE : 1
    if (this.wanted === null || !this.crew.same(this.wanted, subject)) {
      this.wanted = subject
      this.ready = this.failed = this.fetching = this.ahead = false
      this.track.goal = EMPTY
      this.track.lead = lead
      void this.load(++this.turn, subject)
    } else this.aim()
    this.refresh()
    return new Promise((resolve) => this.arrived.push(resolve))
  }

  go(stop: Stop): void {
    if (this.stop !== stop) this.release()
    this.stop = stop
    this.aim()
    this.refresh()
  }

  tick(seconds: number, instant = false): void {
    const { track } = this
    const limit = this.world === null ? COLOUR : WORLD
    if (instant) track.cut(limit)
    else track.advance(seconds, limit)
    if (track.position === EMPTY && track.goal === EMPTY) this.clear()
    if (this.secret && this.ready && !this.ahead && track.position === HOLOGRAM) {
      this.ahead = true
      if (this.world === null && !this.fetching) void this.fetchWorld()
    }
    this.refresh()
    if (this.ready && track.position === track.goal) this.release()
  }

  /** Nothing is moving and nothing is about to */
  get still(): boolean {
    return this.track.position === this.track.goal && (this.ready || this.failed)
  }

  onPhase(listener: (phase: Phase) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  dispose(): void {
    this.turn++
    this.listeners.clear()
    this.release()
    this.clear()
  }

  private async load(turn: number, subject: S): Promise<void> {
    const stale = () => turn !== this.turn
    try {
      const coming = this.crew.figure(subject)
      // It is awaited later: without this, an early failure would count as unhandled
      coming.catch(() => {})
      await this.empty()
      if (stale()) return
      // Building a world blocks for a moment, so it waits for the projector to be empty
      const world = this.stop === 'world' ? await this.worldOrNull(subject) : null
      if (stale()) return
      const figure = await coming
      if (stale()) return
      await this.crew.prepare(figure, world)
      if (stale()) return
      this.figure = figure
      this.world = world
      this.ready = true
      this.aim()
    } catch (error) {
      if (stale()) return
      console.error(error)
      this.wanted = null
      this.failed = true
      this.release()
    }
    this.refresh()
  }

  private async worldOrNull(subject: S): Promise<W | null> {
    try {
      return await this.crew.world(subject)
    } catch (error) {
      console.warn('The world could not be loaded', error)
      return null
    }
  }

  private aim(): void {
    if (!this.ready) return
    this.track.goal = this.stop === 'world' ? WORLD : HOLOGRAM
    if (this.stop === 'world' && this.world === null && !this.fetching) void this.fetchWorld()
  }

  /** For a subject that was only going to be a hologram */
  private async fetchWorld(): Promise<void> {
    const { turn, wanted, figure } = this
    if (wanted === null || figure === null) return
    this.fetching = true
    let world = await this.worldOrNull(wanted)
    if (turn !== this.turn) return
    if (world !== null) {
      try {
        await this.crew.prepare(figure, world)
      } catch (error) {
        console.warn('The world could not be prepared', error)
        world = null
      }
    }
    if (turn !== this.turn) return
    this.fetching = false
    this.world = world
    if (world !== null) return
    // Better a hologram, or somebody without a world, than a subject waiting for ever
    if (!this.secret) this.go('hologram')
    else if (this.stop === 'world') this.track.goal = COLOUR
  }

  private empty(): Promise<void> {
    if (this.track.position === EMPTY) {
      this.clear()
      return Promise.resolve()
    }
    return new Promise((resolve) => this.emptied.push(resolve))
  }

  private clear(): void {
    this.figure = this.world = null
    for (const resolve of this.emptied.splice(0)) resolve()
  }

  private release(): void {
    for (const resolve of this.arrived.splice(0)) resolve()
  }

  private refresh(): void {
    const phase = this.failed ? 'error' : this.ready ? phaseAt(this.track.position) : 'loading'
    if (phase === this.phase) return
    this.phase = phase
    for (const listener of this.listeners) listener(phase)
  }
}
