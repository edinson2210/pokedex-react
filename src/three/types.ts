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
  dispose(): void
}

export type Quality = 'low' | 'high'
/** Each file in src/three/worlds/<type>.ts exports one as default */
export type CreateWorld = (quality: Quality) => World
