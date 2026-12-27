import type { AnimationMixer, Group, Mesh, MeshStandardMaterial } from 'three'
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
  /** Turn that shows it best, in radians. null: it always looks at the camera. */
  turn: number | null
  hologram: HologramUniforms
  materials: MeshStandardMaterial[]
  /** Absent when it has no animation of its own: then it breathes */
  mixer?: AnimationMixer
}

/**
 * Longest side in scene metres. Real sizes go from 0.1 to 20 m: this keeps the order between them
 * and everything within the frame. Wide ones (wings, tails) get more, or their body looks tiny.
 */
export function sceneSize(metres: number, wide: number, high: number): number {
  const size = 2.12 + 0.63 * Math.log(Math.max(0.1, metres || 1))
  return Math.min(3.3, Math.max(1.4, size) * Math.min(1.25, Math.max(1, (wide / high) ** 0.6)))
}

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
