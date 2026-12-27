import type { AnimationMixer, Group, Mesh, MeshStandardMaterial } from 'three'
import type { Clouds, Crown } from './clouds'
import type { HologramUniforms } from './hologram'
import type { Subject } from './types'
import { disposeTree } from './worlds/kit'

/** A subject ready to be placed: a model or a picture, standing on y = 0 around the origin. */
export interface Figure {
  /** Moved, turned and scaled by the stage. Its content is already in scene metres. */
  root: Group
  /** Scene metres */
  height: number
  wide: number
  /** The same, from side to side and from front to back, as its file is */
  x: number
  z: number
  /** Turn that shows it best, in radians. null: it always looks at the camera. */
  turn: number | null
  hologram: HologramUniforms
  materials: MeshStandardMaterial[]
  /** Absent when it has no animation of its own: then it breathes */
  mixer?: AnimationMixer
  /** Only for giants */
  clouds?: Clouds
  crown?: Crown
}

/**
 * Longest side in scene metres. Real sizes go from 0.1 to 20 m: this keeps the order between them
 * and everything within the frame. Wide ones (wings, tails) get more, or their body looks tiny.
 */
export function sceneSize(metres: number, wide: number, high: number, giant = false): number {
  const known = Math.log(Math.max(0.1, metres || 1))
  const stretch = Math.min(giant ? 1.4 : 1.25, Math.max(1, (wide / high) ** 0.6))
  // Worlds are made for somebody of up to 3.3. A giant does not fit: that is how it is a giant.
  if (giant) return Math.min(9.4, (5.2 + 0.6 * known) * stretch)
  return Math.min(3.3, Math.max(1.4, 2.12 + 0.63 * known) * stretch)
}

/** Share of its height that the water may cover of anybody */
const COVERED = 0.2

/**
 * Metres of somebody under the water of its world. Worlds say how deep a tall one stands, and that
 * would drown whoever is flat: Kyogre is 0.7 m high here.
 */
export const sunk = (deepest: number, height: number, share = COVERED): number =>
  Math.min(deepest, height * share)

/** The projector has a fixed width, so there every subject is fitted to it */
export const projectorScale = (f: Pick<Figure, 'height' | 'wide'>): number =>
  Math.min(2.2 / f.height, 3 / f.wide)

export const figureKey = ({ id, model, picture }: Subject): string =>
  `${id} ${model ? `${model.url} ${model.clip ?? ''}` : picture}`

export function setTransparent(figure: Figure, hologram: boolean): void {
  for (const material of figure.materials) {
    const transparent = hologram || material.userData.transparent === true
    if (material.transparent === transparent) continue
    material.transparent = transparent
    material.needsUpdate = true
  }
}

export function disposeFigure(figure: Figure): void {
  figure.mixer?.stopAllAction()
  figure.root.removeFromParent()
  disposeTree(figure.root)
}

export const isMesh = (o: object): o is Mesh => 'isMesh' in o && o.isMesh === true
