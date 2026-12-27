import { Document } from '@gltf-transform/core'
import { describe, expect, it } from 'vitest'
import {
  bend,
  clean,
  colourParts,
  contrastParts,
  curl,
  cut,
  dropPieces,
  fadeParts,
  findClip,
  freeze,
  glowParts,
  keepClip,
  liftParts,
  makeOpaque,
  outlineParts,
  removeParts,
  resizeIris,
  refine,
  sampleTimes,
  smooth,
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

  it('takes a layer away from what it covers, along its normals', () => {
    const document = newDocument()
    const layer = addPart(document, 'Pupil', [0, 1.5])
    const normals = new Float32Array(Array.from({ length: 6 }, () => [0, 0, 1]).flat())
    layer.setAttribute('NORMAL', document.createAccessor().setType('VEC3').setArray(normals))
    liftParts(document, { 'Pupil#0': 0.1 })
    const place = layer.getAttribute('POSITION')
    expect(place.getMin([])[2]).toBeCloseTo(0.2)
    expect(place.getMax([])).toEqual([1, 2, place.getMin([])[2]])
    expect(() => liftParts(document, { 'Hat#0': 0.1 })).toThrow('no part Hat')
  })

  it('gives a colour to one part, and leaves the others that share its material', () => {
    const document = newDocument()
    const grey = document.createMaterial('grey').setBaseColorFactor([0.5, 0.5, 0.5, 1])
    const eye = addPart(document, 'Eye', [0], grey)
    addPart(document, 'Hat', [2], grey)
    colourParts(document, { 'Eye#0': '#ffffff' })
    expect(eye.getMaterial().getBaseColorFactor()).toEqual([1, 1, 1, 1])
    expect(grey.getBaseColorFactor()).toEqual([0.5, 0.5, 0.5, 1])
    expect(() => colourParts(document, { 'Nose#0': '#000' })).toThrow('no part Nose')
  })

  it('darkens the dark colours of the points, and keeps their white', () => {
    const document = newDocument()
    const eye = addPart(document, 'Eye', [0])
    const colours = new Float32Array([0.5, 0.5, 0.5, 1, 1, 1, 0, 0, 0])
    eye.setAttribute('COLOR_0', document.createAccessor().setType('VEC3').setArray(colours))
    contrastParts(document, { 'Eye#0': 2 })
    expect([...eye.getAttribute('COLOR_0').getArray()]).toEqual([
      0.25, 0.25, 0.25, 1, 1, 1, 0, 0, 0,
    ])
    expect(() => contrastParts(document, { 'Nose#0': 2 })).toThrow('no part Nose')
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

describe('bend', () => {
  const points = (primitive) =>
    Array.from({ length: primitive.getAttribute('POSITION').getCount() }, (_, n) =>
      primitive.getAttribute('POSITION').getElement(n, []),
    )

  it('lays backwards what hangs under a height, and keeps what is above', () => {
    const document = newDocument()
    const tail = addPart(document, 'Body', [2, -10])
    bend(document, { under: 0, radius: 1 })
    const [above, , , below] = points(tail)
    expect(above).toEqual([0, 2, 0])
    expect(below[1]).toBeCloseTo(-1)
    expect(below[2]).toBeCloseTo(-1 - (10 - Math.PI / 2))
  })

  it('leaves alone what is wider than the tail, such as the feet', () => {
    const document = newDocument()
    const feet = addPart(document, 'Feet', [-10])
    bend(document, { under: 0, radius: 1, wide: 0.5 })
    expect(points(feet)[0][1]).toBeCloseTo(-1)
    expect(points(feet)[1]).toEqual([1, -10, 0])
    const ribbon = newDocument()
    const behind = addPart(ribbon, 'Ribbon', [-10])
    behind.getAttribute('POSITION').setElement(1, [0, -10, -3])
    bend(ribbon, { under: 0, radius: 1, wide: 0.5 })
    expect(points(behind)[1]).toEqual([0, -10, -3])
  })

  it('says when nothing hangs there', () => {
    const document = newDocument()
    addPart(document, 'Body', [2])
    expect(() => bend(document, { under: 0, radius: 1 })).toThrow('nothing under 0')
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

/** One triangle for each three corners, in order */
function addTriangles(document, name, corners) {
  const accessor = (type, array) => document.createAccessor().setType(type).setArray(array)
  const primitive = document
    .createPrimitive()
    .setAttribute('POSITION', accessor('VEC3', new Float32Array(corners.flat())))
    .setIndices(
      accessor(
        'SCALAR',
        Uint16Array.from(corners, (_, n) => n),
      ),
    )
    .setMaterial(document.createMaterial(name))
  const node = document.createNode(name).setMesh(document.createMesh().addPrimitive(primitive))
  document.getRoot().listScenes()[0].addChild(node)
  return primitive
}

const pointsOf = (primitive) => {
  const at = primitive.getAttribute('POSITION')
  return Array.from({ length: at.getCount() }, (_, n) => at.getElement(n, []))
}

describe('refine', () => {
  it('splits long sides, and leaves alone what has no depth', () => {
    const document = newDocument()
    const corners = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 0, -4],
    ]
    const tail = addTriangles(document, 'Tail', corners)
    const depths = refine(document, tail, [0, 0, 4], 1)
    expect(trianglesIn(tail)).toBeGreaterThan(4)
    expect(pointsOf(tail).map(([, , z]) => Math.abs(z))).toEqual(depths)
    const body = addTriangles(document, 'Body', corners)
    refine(document, body, [null, null, null], 1)
    expect(trianglesIn(body)).toBe(1)
  })
})

describe('curl', () => {
  it('lifts what is behind a point, and nothing else', () => {
    const document = newDocument()
    const tail = addTriangles(document, 'Tail', [
      [0, 1, 0],
      [0.1, 1, 0],
      [0, 1, -10],
    ])
    const body = addTriangles(document, 'Body', [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 1],
    ])
    const before = pointsOf(body)
    curl(document, { from: [1, 0], radius: 1, up: 90 })
    const tip = pointsOf(tail).reduce((high, one) => (one[1] > high[1] ? one : high))
    // A quarter of a circle, and the rest straight up
    expect(tip[1]).toBeCloseTo(1 + 1 + 10 - Math.PI / 2, 4)
    expect(tip[2]).toBeCloseTo(-1, 4)
    expect(pointsOf(body)).toEqual(before)
  })
})

describe('looks of a part', () => {
  const closed = [
    [0, 0, 0],
    [0, 1, 0],
    [1, 0, 0],
    [0, 0, 0],
    [1, 0, 0],
    [0, 0, 1],
    [0, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
  const volume = (primitive) => {
    const points = pointsOf(primitive)
    const index = [...primitive.getIndices().getArray()]
    let sum = 0
    for (let n = 0; n < index.length; n += 3) {
      const [a, b, c] = index.slice(n, n + 3).map((one) => points[one])
      sum +=
        a[0] * (b[1] * c[2] - b[2] * c[1]) +
        a[1] * (b[2] * c[0] - b[0] * c[2]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])
    }
    return sum
  }

  it('leaves a shell with only its inner side, whatever side it had', () => {
    for (const corners of [closed, closed.toReversed()]) {
      const document = newDocument()
      const shell = addTriangles(document, 'Plasma', corners)
      outlineParts(document, { 'Plasma#0': '#ff0000' })
      expect(volume(shell)).toBeLessThan(0)
      expect(shell.getMaterial().getDoubleSided()).toBe(false)
      expect(shell.getMaterial().getBaseColorFactor()).toEqual([1, 0, 0, 1])
    }
  })

  it('fades and lights one part, not the others with its material', () => {
    const document = newDocument()
    const material = document.createMaterial('glass')
    const [veil, body] = ['Veil', 'Body'].map((name) => addPart(document, name, [0], material))
    fadeParts(document, { 'Veil#0': 0.5 })
    glowParts(document, { 'Veil#0': '#ffffff' })
    expect(veil.getMaterial().getAlphaMode()).toBe('BLEND')
    expect(veil.getMaterial().getAlpha()).toBe(0.5)
    expect(veil.getMaterial().getEmissiveFactor()).toEqual([1, 1, 1])
    expect(body.getMaterial()).toBe(material)
    expect(material.getAlphaMode()).toBe('OPAQUE')
    expect(material.getEmissiveFactor()).toEqual([0, 0, 0])
  })

  it('gives the same normal to the points in the same place', () => {
    const document = newDocument()
    const roof = addTriangles(document, 'Roof', [
      [0, 1, 0],
      [0, 1, 1],
      [1, 0, 0],
      [0, 1, 0],
      [-1, 0, 0],
      [0, 1, 1],
    ])
    smooth(document)
    const normal = roof.getAttribute('NORMAL')
    const top = normal.getElement(0, [])
    expect(normal.getElement(3, [])).toEqual(top)
    ;[0, 1, 0].forEach((n, axis) => expect(top[axis]).toBeCloseTo(n, 5))
  })
})
