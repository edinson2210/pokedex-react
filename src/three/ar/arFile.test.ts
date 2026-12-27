import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
} from 'three'
import { describe, expect, it } from 'vitest'
import { bake, fireColour } from './arFile'

const triangle = () => {
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3),
  )
  geometry.setAttribute(
    'normal',
    new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3),
  )
  return geometry
}
const numbers = (geometry: BufferGeometry, name: string) =>
  [...geometry.attributes[name].array].map((n) => Math.round(n * 1000) / 1000 + 0)

describe('bake', () => {
  it('leaves the vertices where they are seen, in metres', () => {
    const mesh = new Mesh(triangle(), new MeshStandardMaterial())
    const root = new Group()
    root.scale.setScalar(0.5)
    root.rotation.y = Math.PI / 2
    root.add(mesh)
    root.updateMatrixWorld(true)
    const baked = bake(mesh)
    expect(numbers(baked, 'position')).toEqual([0, 0, 0, 0, 0, -0.5, 0, 0.5, 0])
    expect(numbers(baked, 'normal')).toEqual([1, 0, 0, 1, 0, 0, 1, 0, 0])
  })

  it('takes the pose of the bones and the shapes', () => {
    const geometry = triangle()
    geometry.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(12), 4))
    const weights = new Float32Array(12)
    weights[0] = weights[4] = weights[8] = 1
    geometry.setAttribute('skinWeight', new BufferAttribute(weights, 4))
    geometry.morphAttributes.position = [
      new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 0]), 3),
    ]
    geometry.morphTargetsRelative = true
    const mesh = new SkinnedMesh(geometry, new MeshStandardMaterial())
    const bone = new Bone()
    mesh.add(bone)
    mesh.bind(new Skeleton([bone]))
    mesh.morphTargetInfluences = [1]
    bone.rotation.z = Math.PI / 2
    mesh.updateMatrixWorld(true)
    const baked = bake(mesh)
    // The second one is at x = 2 by its shape, and up by its bone
    expect(numbers(baked, 'position')).toEqual([0, 0, 0, 0, 2, 0, -1, 0, 0])
    expect(Object.keys(baked.morphAttributes)).toEqual([])
    expect(baked.hasAttribute('skinIndex')).toBe(false)
  })

  it('keeps the outside out in a mirrored one', () => {
    const mesh = new Mesh(triangle(), new MeshStandardMaterial())
    mesh.scale.x = -1
    mesh.updateMatrixWorld(true)
    expect([...bake(mesh).index!.array]).toEqual([0, 2, 1])
  })

  it('gives a back to what is seen from both sides, a little inside', () => {
    const mesh = new Mesh(triangle(), new MeshStandardMaterial({ side: DoubleSide }))
    mesh.updateMatrixWorld(true)
    const baked = bake(mesh)
    expect([...baked.index!.array]).toEqual([0, 1, 2, 3, 5, 4])
    expect(numbers(baked, 'normal').slice(9)).toEqual([0, 0, -1, 0, 0, -1, 0, 0, -1])
    expect(baked.attributes.position.getZ(3)).toBeLessThan(0)
    expect(baked.attributes.position.getZ(3)).toBeGreaterThan(-0.01)
  })
})

describe('fireColour', () => {
  it('goes from a dark red to a yellow, as the shader', () => {
    const [cold, hot] = [fireColour(0), fireColour(1)]
    expect(cold[0]).toBeGreaterThan(cold[1] * 2)
    expect(hot[1]).toBeGreaterThan(cold[1])
    expect(hot[0]).toBeGreaterThan(hot[2])
  })
})
