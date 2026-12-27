import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { drawChild, SIZE } from './childShape'

/**
 * A child made of the light of the projector, one unit tall, that waves. Only a shape: it is there
 * to be measured against, and any child is that one.
 */
export function createChild(): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const map = new CanvasTexture(drawChild())
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const { width, height } = SIZE
  const mesh = new Mesh(
    new PlaneGeometry(width / height, 1).translate(0, 0.5, 0),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false }),
  )
  mesh.renderOrder = 2
  return mesh
}
