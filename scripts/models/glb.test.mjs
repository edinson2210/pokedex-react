import { Document } from '@gltf-transform/core'
import { expect, it } from 'vitest'
import { compress, readGlb, writeGlb } from './glb.mjs'

/** A triangle that follows a bone moved after it was tied to it */
function skinned() {
  const document = new Document()
  const buffer = document.createBuffer()
  const accessor = (type, array) =>
    document.createAccessor().setBuffer(buffer).setType(type).setArray(array)
  const bone = document.createNode('Bone').setTranslation([0, 5, 0])
  const primitive = document
    .createPrimitive()
    .setAttribute('POSITION', accessor('VEC3', new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0])))
    .setAttribute('JOINTS_0', accessor('VEC4', new Uint8Array(12)))
    .setAttribute(
      'WEIGHTS_0',
      accessor('VEC4', new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0])),
    )
    .setIndices(accessor('SCALAR', new Uint16Array([0, 1, 2])))
    .setMaterial(document.createMaterial('skin').setMetallicFactor(1))
  const body = document
    .createNode('Body')
    .setMesh(document.createMesh().addPrimitive(primitive))
    .setSkin(document.createSkin().addJoint(bone))
  document.createScene().addChild(bone).addChild(body)
  return document
}

it('leaves a still model in its pose without its skeleton', async () => {
  const document = skinned()
  await compress(document)
  const root = (await readGlb(await temporary(await writeGlb(document)))).getRoot()
  expect(root.listSkins()).toHaveLength(0)
  const node = root.listNodes().find((one) => one.getMesh())
  const [primitive] = node.getMesh().listPrimitives()
  const at = primitive.getAttribute('POSITION')
  const [, height] = node.getWorldTranslation()
  expect(at.getMin([])[1] * node.getWorldScale()[1] + height).toBeCloseTo(5, 2)
  expect(at.getMax([])[1] * node.getWorldScale()[1] + height).toBeCloseTo(6, 2)
  expect(primitive.getMaterial().getMetallicFactor()).toBe(0)
  expect(root.listExtensionsRequired().map((one) => one.extensionName)).toContain(
    'KHR_draco_mesh_compression',
  )
})

async function temporary(bytes) {
  const { mkdtempSync, rmSync, writeFileSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { onTestFinished } = await import('vitest')
  const folder = mkdtempSync(join(tmpdir(), 'pokedex-glb-'))
  onTestFinished(() => rmSync(folder, { recursive: true }))
  writeFileSync(join(folder, 'model.glb'), bytes)
  return join(folder, 'model.glb')
}
