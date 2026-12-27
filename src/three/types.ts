import type { PokemonTypeName } from '../lib/pokemonTypes'
import type { ModelEntry } from '../data/types'
import type { Scene } from 'three'

/** What the stage has to show. Without a model it projects the picture instead. */
export interface Subject {
  id: number
  types: PokemonTypeName[]
  height: number
  model: ModelEntry | null
  /** Official HOME render, 512 x 512, transparent */
  picture: string
  /** As big as a building, with the clouds of the gigamax over its head */
  giant?: boolean
  /** It has no feet, or it flies: it stays over the ground */
  floats?: boolean
  /** Its number of metres is its length, from end to end. Only counts beside another. */
  long?: boolean
  /** Share of its height under the water of its world, when it is not the usual one */
  draught?: number
}

/** hologram: on the projector. scan: colour rises. world: its habitat has opened. */
export type Phase = 'loading' | 'hologram' | 'scan' | 'world' | 'error'

export interface ShowOptions {
  stopAt?: 'hologram' | 'world'
  /** Seconds that the empty projector waits, for whatever the page shows going into it */
  lead?: number
  /**
   * Nobody can tell who it is until its scan: a flat shape made of light, slowly turning, that
   * faces the visitor as it gets its colours.
   */
  disguised?: boolean
  /**
   * Somebody else at its right, both at their real scale, in the world of the first. If one of them
   * cannot be loaded the other is shown anyway.
   */
  beside?: Subject
  /**
   * A whole team in one photo, with softened sizes, in the world of the subject of `show`. Null for
   * an empty place. Each one comes when it is ready. Showing another team of the same world changes
   * only those that are different.
   */
  team?: readonly (TeamMate | null)[]
}

export interface TeamMate extends Subject {
  /** Another picture, for when the first one does not come either */
  spare?: string
}

/** Pixels of the canvas, from its upper left corner */
export interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

/** Where everybody is on screen right now, for the page to write over it */
export interface Sight {
  /** The first and the one beside it. Null for the one that could not be loaded. */
  boxes: readonly [Box | null, Box | null]
  child: Box | null
  /** Which one is the small one */
  small: 0 | 1
  /** They are so different that the camera has a way to go between the small one and both */
  far: boolean
  /** Of that way: 0 beside the small one, 1 with both */
  at: number
  /** Its world is open: they are at their real scale */
  real: boolean
}

/** Where one of a team is. coming: only its place is there. lost: nothing of it could be loaded. */
export interface TeamSpot extends Box {
  state: 'coming' | 'there' | 'lost'
  /** From the one behind, 0 */
  row: number
}
export interface TeamSight {
  /** One for each place */
  spots: readonly (TeamSpot | null)[]
  /** Its world is open */
  real: boolean
}

export interface Stage {
  /** Projects the subject and, unless told otherwise, scans it and opens its world. */
  show(subject: Subject, options?: ShowOptions): Promise<void>
  /** Gets ready somebody who may come next, without showing anything */
  preload(subject: Subject): Promise<void>
  /** Goes on to the world, or back to the hologram */
  go(phase: 'hologram' | 'world'): void
  /** 0 at the top of the page, 1 at the end of the content: moves the camera around the subject */
  scroll(progress: number): void
  /**
   * Where the free space for the subject is, as fractions of the viewport from its centre. `room`:
   * its width over its height, for whoever has to fit in it and not in the whole viewport.
   */
  frame(offset: { x: number; y: number; zoom: number; room?: number }): void
  /** Stops drawing while hidden */
  pause(paused: boolean): void
  onPhase(listener: (phase: Phase) => void): () => void
  /** With two of them: brings the camera to the small one, or takes it back until both are seen */
  look(at: 'small' | 'both'): void
  /** With two of them: the shape of a child of 1.20 m, at the same scale */
  child(shown: boolean): void
  /** With two of them, after each drawing. The same object every time. */
  onSight(listener: (sight: Sight) => void): () => void
  /** With a team, after each drawing */
  onTeam(listener: (sight: TeamSight) => void): () => void
  dispose(): void
}

export interface World {
  scene: Scene
  /** Height of the subject's base: water sinks it, some float */
  lift: number
  /** Up and down movement, in scene metres */
  float: number
  bloom: number
  tick?(seconds: number, delta: number): void
  /** Height of the water, for somebody too small not to ride its waves */
  surface?(x: number, z: number): number
  dispose(): void
}

export type Quality = 'low' | 'high'
/** Each file in src/three/worlds/<type>.ts exports one as default */
export type CreateWorld = (quality: Quality) => World
