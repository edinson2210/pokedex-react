import { Document } from '@gltf-transform/core'
import { describe, expect, it } from 'vitest'
import {
  clean,
  cut,
  dropPieces,
  findClip,
  freeze,
  keepClip,
  makeOpaque,
  removeParts,
  resizeIris,
  sampleTimes,
  valueAt,
} from './edit.mjs'

/** A row of loose triangles, one for each height */
function addPart(document, name, heights, material = null) {
  const accessor = (type, array) => document.createAccessor().setType(type).setArray(array)
  const points = heights.flatMap((y) => [0, y, 0, 1, y, 0, 0, y + 0.5, 0])
  const primitive = document
    .createPrimitive()
    .setAttribute('POSITION', accessor('VEC3', new Float32Array(points)))
    .setIndices(
      accessor(
        'SCALAR',
        Uint16Array.from({ length: heights.length * 3 }, (_, n) => n),
      ),
    )
    .setMaterial(material)
  const node = document.createNode(name).setMesh(document.createMesh().addPrimitive(primitive))
  document.getRoot().listScenes()[0].addChild(node)
  return primitive
}

function newDocument() {
  const document = new Document()
  document.createBuffer()
  document.createScene()
  return document
}

const partsOf = (document) =>
  document
    .getRoot()
    .listNodes()
    .filter((node) => node.getMesh()?.listPrimitives().length)
    .map((node) => node.getName())

const trianglesIn = (primitive) => primitive.getIndices().getCount() / 3

describe('parts', () => {
  it('removes the ones asked for, by name or by how they start', () => {
    const document = newDocument()
    for (const name of ['Body', 'Vine', 'Dust1', 'Dust2']) addPart(document, name, [0])
    removeParts(document, ['Vine', 'Dust*'])
    expect(partsOf(document)).toEqual(['Body'])
    expect(() => removeParts(document, ['Hat'])).toThrow('no part Hat')
  })

  it('cleans what is invisible and the coarse copies of a finer part', () => {
    const document = newDocument()
    const skin = document.createMaterial('skin')
    addPart(document, 'Body', [0, 1, 2, 3], skin)
    addPart(document, 'Again', [0, 3], skin)
    addPart(document, 'Hat', [5], skin)
    addPart(document, 'Ghost', [0], document.createMaterial('no').setAlphaMode('BLEND').setAlpha(0))
    expect(clean(document)).toBe(2)
    expect(partsOf(document)).toEqual(['Body', 'Hat'])
  })

  it('keeps a coarse copy when there is nothing better', () => {
    const document = newDocument()
    addPart(document, 'Body_lod1', [0])
    expect(clean(document)).toBe(0)
    expect(partsOf(document)).toEqual(['Body_lod1'])
  })

  it('cuts what is out of a range, and drops loose pieces inside a box', () => {
    const document = newDocument()
    const body = addPart(document, 'Body', [-5, 0, 1, 7])
    cut(document, { y: [-1, null] })
    expect(trianglesIn(body)).toBe(3)
    dropPieces(document, [
      [-1, 6, -1],
      [2, 8, 1],
    ])
    expect(trianglesIn(body)).toBe(2)
    const nowhere = [
      [50, 50, 50],
      [60, 60, 60],
    ]
    expect(() => dropPieces(document, nowhere)).toThrow('no loose piece')
  })

  it('makes only the asked materials solid', () => {
    const document = newDocument()
    const [body, glass] = ['body', 'glass'].map((name) =>
      document.createMaterial(name).setAlphaMode('BLEND'),
    )
    makeOpaque(document, ['body'])
    expect([body.getAlphaMode(), glass.getAlphaMode()]).toEqual(['OPAQUE', 'BLEND'])
  })
})

describe('clips', () => {
  /** A bone that goes up and stays there: its end does not meet its start */
  function animated(...names) {
    const document = newDocument()
    const bone = document.createNode('Bone')
    document.getRoot().listScenes()[0].addChild(bone)
    for (const name of names) {
      const sampler = document
        .createAnimationSampler()
        .setInput(document.createAccessor().setArray(new Float32Array([0, 1, 2])))
        .setOutput(
          document
            .createAccessor()
            .setType('VEC3')
            .setArray(new Float32Array([0, 0, 0, 0, 4, 0, 0, 4, 0])),
        )
      const channel = document
        .createAnimationChannel()
        .setTargetNode(bone)
        .setTargetPath('translation')
        .setSampler(sampler)
      document.createAnimation(name).addSampler(sampler).addChannel(channel)
    }
    return { document, bone }
  }

  it('reads values between two keys', () => {
    const times = [0, 1]
    expect(valueAt(times, [0, 0, 0, 2, 4, 6], 3, 'LINEAR', 0.5)).toEqual([1, 2, 3])
    expect(valueAt(times, [0, 0, 0, 2, 4, 6], 3, 'STEP', 0.5)).toEqual([0, 0, 0])
    expect(valueAt(times, [0, 0, 0, 2, 4, 6], 3, 'LINEAR', 9)).toEqual([2, 4, 6])
    const half = valueAt(times, [0, 0, 0, 1, 0, 0, 1, 0], 4, 'LINEAR', 0.5)
    expect(Math.hypot(...half)).toBeCloseTo(1)
  })

  it('samples a piece up to its exact end', () => {
    const times = sampleTimes([1, 1.05])
    expect(times[0]).toBe(1)
    expect(times.at(-1)).toBe(1.05)
  })

  it('finds a clip with another prefix, as shiny files have', () => {
    const { document } = animated('Shiny|run01_loop', 'pm0006_00_00_00000_wait01_loop')
    expect(findClip(document, 'Normal|run01_loop').getName()).toBe('Shiny|run01_loop')
    expect(findClip(document, 'pm0006_11_00_00000_wait01_loop').getName()).toMatch(/^pm0006/)
    expect(() => findClip(document, 'faint')).toThrow('no clip faint')
  })

  it('keeps one clip with its name, or none', () => {
    const { document } = animated('idle', 'run')
    keepClip(document, 'idle')
    expect(
      document
        .getRoot()
        .listAnimations()
        .map((one) => one.getName()),
    ).toEqual(['idle'])
    keepClip(document)
    expect(document.getRoot().listAnimations()).toHaveLength(0)
  })

  it('closes a piece so that it ends as it starts, from zero', () => {
    const { document } = animated('idle')
    keepClip(document, 'idle', [0.5, 2])
    const [sampler] = document.getRoot().listAnimations()[0].listSamplers()
    const [input, output] = [sampler.getInput(), sampler.getOutput()]
    expect(input.getMin([])).toEqual([0])
    expect(input.getMax([])[0]).toBeCloseTo(1.5)
    expect(output.getElement(0, [])[1]).toBeCloseTo(2)
    expect(output.getElement(output.getCount() - 1, [])[1]).toBeCloseTo(2)
    expect(output.getMax([])[1]).toBeCloseTo(4)
  })

  it('leaves the model as it is at a moment of a clip', () => {
    const { document, bone } = animated('jump')
    freeze(document, { clip: 'jump', at: 0.5 })
    expect(bone.getTranslation()).toEqual([0, 2, 0])
  })
})

describe('resizeIris', () => {
  const eye = () => {
    const document = newDocument()
    const at = document
      .createAccessor()
      .setType('VEC2')
      .setArray(new Float32Array([0.5, 0.5, 0.9, 0.5, 0.5, 0.1]))
    const primitive = addPart(document, 'eye', [0])
    primitive.setAttribute('TEXCOORD_0', at)
    const read = () => [0, 1, 2].map((n) => primitive.getAttribute('TEXCOORD_0').getElement(n, []))
    return { document, read }
  }

  it('shows a smaller piece of the picture, centred where it was asked', () => {
    const { document, read } = eye()
    resizeIris(document, { part: 'eye#0', from: [0.5, 0.5], to: [0.9, 0.5], size: 2 })
    expect(read()[1][0]).toBeCloseTo(0.5)
    expect(read()[0][0]).toBeCloseTo(0.3)
    expect(read()[2][1]).toBeCloseTo(0.3)
  })

  it('says when the part does not exist', () => {
    const { document } = eye()
    expect(() => resizeIris(document, { part: 'nose#0', from: [0, 0] })).toThrow('nose#0')
  })
})
