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
}

/** hologram: on the projector. scan: colour rises. world: its habitat has opened. */
export type Phase = 'loading' | 'hologram' | 'scan' | 'world' | 'error'

export interface Stage {
  /** Projects the subject and, unless told otherwise, scans it and opens its world. */
  /** lead: seconds that the empty projector waits, for whatever the page shows going into it */
  show(subject: Subject, options?: { stopAt?: 'hologram' | 'world'; lead?: number }): Promise<void>
  /** Goes on to the world, or back to the hologram */
  go(phase: 'hologram' | 'world'): void
  /** 0 at the top of the page, 1 at the end of the content: moves the camera around the subject */
  scroll(progress: number): void
  /** Where the free space for the subject is, as fractions of the viewport from its centre */
  frame(offset: { x: number; y: number; zoom: number }): void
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
