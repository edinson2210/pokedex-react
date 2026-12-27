// Reads and writes .glb files, and makes them small.
import { Logger, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions'
import {
  dedup,
  dequantize,
  flatten,
  join,
  prune,
  resample,
  simplify,
  textureCompress,
  uninstance,
  weld,
} from '@gltf-transform/functions'
import draco from 'draco3dgltf'
import sharp from 'sharp'
import { Matrix4, Vector3 } from 'three'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco.createDecoderModule(),
  'draco3d.encoder': await draco.createEncoderModule(),
})

export const readGlb = async (file) =>
  (await io.read(file)).setLogger(new Logger(Logger.Verbosity.WARN))
export const writeGlb = async (document) => Buffer.from(await io.writeBinary(document))

export const MAX_TRIANGLES = 40_000

/** Everything the stage does not use is dropped, and the rest is compressed */
export async function compress(document, { texture = 1024, quality = 82 } = {}) {
  const root = document.getRoot()
  for (const extension of root.listExtensionsUsed()) {
    // The stage has its own lights, and draws no glass: it would render the scene twice
    if (/lights_punctual|transmission|volume|clearcoat/.test(extension.extensionName))
      extension.dispose()
  }
  for (const material of root.listMaterials()) {
    material.setOcclusionTexture(null).setMetallicRoughnessTexture(null)
    material.setMetallicFactor(0).setRoughnessFactor(0.7)
    material.setExtension('KHR_materials_specular', null)
  }
  dropWhite(document)
  await document.transform(dequantize(), uninstance(), resample())
  dropStillChannels(document)
  if (root.listAnimations().length === 0) bakeSkins(document)
  await document.transform(dedup(), prune({ keepAttributes: false }), flatten())
  gatherParts(document)
  await document.transform(join(), weld())
  const triangles = countTriangles(document)
  if (triangles > MAX_TRIANGLES) {
    // Flat faces repeat every point and cannot be joined. The stage makes new normals.
    for (const primitive of primitivesOf(document)) primitive.setAttribute('NORMAL', null)
    const ratio = MAX_TRIANGLES / triangles
    await document.transform(
      weld(),
      simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.004 }),
    )
  }
  const base = { encoder: sharp, targetFormat: 'webp', quality, effort: 80 }
  await document.transform(
    textureCompress({ ...base, resize: [texture, texture] }),
    textureCompress({ ...base, slots: /normal|emissive/, resize: [texture / 2, texture / 2] }),
    prune(),
  )
  document
    .createExtension(KHRDracoMeshCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
      encodeSpeed: 0,
      decodeSpeed: 5,
      quantizationBits: { POSITION: 13, NORMAL: 9, TEX_COORD: 12, COLOR: 8, GENERIC: 12 },
    })
}

const primitivesOf = (document) =>
  document
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives())

export const countTriangles = (document) =>
  primitivesOf(document).reduce((sum, one) => sum + trianglesOf(one), 0)

export const trianglesOf = (primitive) =>
  (primitive.getIndices() ?? primitive.getAttribute('POSITION')).getCount() / 3

/** Colours of points that are all white change nothing */
function dropWhite(document) {
  for (const primitive of primitivesOf(document)) {
    const colours = primitive.getAttribute('COLOR_0')
    if (colours && Math.min(...colours.getMinNormalized([])) > 0.98)
      primitive.setAttribute('COLOR_0', null)
  }
}

/** Most bones do not move in an idle clip, and still each one takes as much room as the others */
function dropStillChannels(document) {
  for (const animation of document.getRoot().listAnimations()) {
    for (const channel of animation.listChannels()) {
      const [sampler, node] = [channel.getSampler(), channel.getTargetNode()]
      const values = sampler.getOutput()
      const first = values.getElement(0, [])
      const scale = Math.max(1e-6, ...first.map(Math.abs))
      const still = Array.from({ length: values.getCount() }, (_, at) => at).every((at) =>
        values.getElement(at, []).every((n, axis) => Math.abs(n - first[axis]) < scale * 1e-4),
      )
      if (!node || !still) continue
      const path = channel.getTargetPath()
      if (path === 'translation') node.setTranslation(first)
      else if (path === 'rotation') node.setRotation(first)
      else if (path === 'scale') node.setScale(first)
      else continue
      channel.dispose()
      if (animation.listChannels().every((one) => one.getSampler() !== sampler)) sampler.dispose()
    }
  }
}

/** Hangs every part right from the bone that moves it, so that the ones of a bone can be joined */
function gatherParts(document) {
  const root = document.getRoot()
  const channels = root.listAnimations().flatMap((animation) => animation.listChannels())
  const moving = new Set(channels.map((channel) => channel.getTargetNode()))
  for (const node of root.listNodes()) {
    if (!node.getMesh() || node.getSkin() || moving.has(node)) continue
    let bone = node.getParentNode()
    while (bone && !moving.has(bone)) bone = bone.getParentNode()
    if (!bone || bone === node.getParentNode()) continue
    const inside = new Matrix4().fromArray(bone.getWorldMatrix()).invert()
    const place = inside.multiply(new Matrix4().fromArray(node.getWorldMatrix()))
    const part = document.createNode(node.getName()).setMesh(node.getMesh())
    bone.addChild(part.setMatrix(place.toArray()))
    node.setMesh(null)
  }
}

/** Leaves the skin as its bones have it, without them: a model that does not move needs no skeleton */
function bakeSkins(document) {
  const root = document.getRoot()
  for (const node of root.listNodes()) {
    const [skin, mesh] = [node.getSkin(), node.getMesh()]
    if (!skin || !mesh) continue
    const inverse = skin.getInverseBindMatrices()
    const bones = skin.listJoints().map((joint, at) => {
      const world = new Matrix4().fromArray(joint.getWorldMatrix())
      return inverse ? world.multiply(new Matrix4().fromArray(inverse.getElement(at, []))) : world
    })
    const baked = document.createMesh(mesh.getName())
    for (const primitive of mesh.listPrimitives())
      baked.addPrimitive(bakePrimitive(primitive.clone(), bones))
    const still = document.createNode(node.getName()).setMesh(baked)
    for (const scene of root.listScenes()) scene.addChild(still)
    node.setMesh(null).setSkin(null)
  }
  for (const skin of root.listSkins()) skin.dispose()
}

function bakePrimitive(primitive, bones) {
  const read = (name) => primitive.getAttribute(name)
  const [at, normal] = [read('POSITION').clone(), read('NORMAL')?.clone()]
  const [point, matrix] = [new Vector3(), new Matrix4()]
  for (let n = 0; n < at.getCount(); n++) {
    const weights = read('WEIGHTS_0').getElement(n, [])
    const joints = read('JOINTS_0').getElement(n, [])
    const total = weights.reduce((sum, one) => sum + one, 0) || 1
    matrix.elements.fill(0)
    weights.forEach((weight, slot) => {
      const from = bones[joints[slot]].elements
      from.forEach((value, cell) => (matrix.elements[cell] += (value * weight) / total))
    })
    at.setElement(n, point.fromArray(at.getElement(n, [])).applyMatrix4(matrix).toArray())
    if (normal)
      normal.setElement(
        n,
        point.fromArray(normal.getElement(n, [])).transformDirection(matrix).toArray(),
      )
  }
  primitive.setAttribute('POSITION', at).setAttribute('NORMAL', normal ?? null)
  for (const name of ['JOINTS_0', 'WEIGHTS_0', 'JOINTS_1', 'WEIGHTS_1', 'TANGENT'])
    primitive.setAttribute(name, null)
  return primitive
}
