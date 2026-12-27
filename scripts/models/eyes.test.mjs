import { Document } from '@gltf-transform/core'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { needsCopy } from './book.mjs'
import { clipIris, paint, swapColours } from './eyes.mjs'

const SIDE = 32
const drawing = (content) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${SIDE}" height="${SIDE}">${content}</svg>`,
    ),
  )
    .png()
    .toBuffer()

/**
 * A square whose picture is seen whole. A layer is a little in front of what it covers, and its
 * triangles are cut by the other diagonal.
 */
function addSquare(document, name, picture, z = 0) {
  const accessor = (type, array) => document.createAccessor().setType(type).setArray(array)
  const material = document.createMaterial(name)
  if (picture)
    material.setBaseColorTexture(
      document.createTexture(name).setImage(picture).setMimeType('image/png'),
    )
  const primitive = document
    .createPrimitive()
    .setAttribute(
      'POSITION',
      accessor('VEC3', new Float32Array([0, 0, z, 1, 0, z, 1, 1, z, 0, 1, z])),
    )
    .setAttribute('TEXCOORD_0', accessor('VEC2', new Float32Array([0, 0, 1, 0, 1, 1, 0, 1])))
    .setIndices(accessor('SCALAR', new Uint16Array(z ? [0, 1, 3, 1, 2, 3] : [0, 1, 2, 0, 2, 3])))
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

/** The colour of a primitive at a place of its picture, both from 0 to 1 */
async function colourAt(primitive, u, v) {
  const picture = Buffer.from(primitive.getMaterial().getBaseColorTexture().getImage())
  const { data, info } = await sharp(picture)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const at = (Math.floor(v * info.height) * info.width + Math.floor(u * info.width)) * 4
  return [...data.subarray(at, at + 4)]
}

describe('clipIris', () => {
  // Blue skin with a white eye in its left half, and a red iris that comes out of it by the right
  const face = `<rect width="32" height="32" fill="#48f"/>
    <rect x="3" y="7" width="14" height="18" fill="#111"/>
    <rect x="5" y="9" width="10" height="14" fill="#fff"/>`
  const eyes = async () => {
    const document = newDocument()
    const eye = addSquare(document, 'eye', await drawing(face))
    addSquare(document, 'iris', await drawing('<circle cx="15" cy="16" r="6" fill="#e00"/>'), 0.01)
    return { document, eye }
  }

  it('paints the iris only over the white of the eye, and removes its layer', async () => {
    const { document, eye } = await eyes()
    await clipIris(document, { part: 'iris#0', clip: 'eye#0' })
    const [inside, white, outline, skin] = [
      await colourAt(eye, 0.4, 0.5),
      await colourAt(eye, 0.2, 0.35),
      await colourAt(eye, 0.5, 0.5),
      await colourAt(eye, 0.6, 0.5),
    ]
    expect(inside[0]).toBeGreaterThan(200)
    expect(inside[1]).toBeLessThan(40)
    expect(Math.min(...white)).toBeGreaterThan(240)
    expect(Math.max(...outline.slice(0, 3))).toBeLessThan(80)
    expect(skin[2]).toBeGreaterThan(200)
    const parts = document
      .getRoot()
      .listNodes()
      .filter((node) => node.getMesh()?.listPrimitives().length)
    expect(parts.map((node) => node.getName())).toEqual(['eye'])
  })

  it('leaves pale skin alone, also right after a thin line around the eye', async () => {
    const pale = `<rect width="32" height="32" fill="#f2f0ea"/>
      <rect x="4" y="8" width="12" height="16" fill="#111"/>
      <rect x="5" y="9" width="10" height="14" fill="#fff"/>`
    const document = newDocument()
    const eye = addSquare(document, 'eye', await drawing(pale))
    const iris = await drawing('<circle cx="15" cy="16" r="6" fill="#e00"/>')
    addSquare(document, 'iris', iris, 0.01)
    await clipIris(document, { part: 'iris#0', clip: 'eye#0' })
    expect((await colourAt(eye, 0.4, 0.5))[1]).toBeLessThan(60)
    for (const u of [0.52, 0.55, 0.6])
      expect((await colourAt(eye, u, 0.5))[1], String(u)).toBeGreaterThan(215)
  })

  it('says when a part does not exist, or when the eye has no white under the iris', async () => {
    const { document } = await eyes()
    await expect(clipIris(document, { part: 'nose#0', clip: 'eye#0' })).rejects.toThrow('nose#0')
    await expect(clipIris(document, { part: 'iris#0', clip: 'ear#0' })).rejects.toThrow('ear#0')
    const blind = newDocument()
    addSquare(blind, 'eye', await drawing('<rect width="32" height="32" fill="#48f"/>'))
    addSquare(blind, 'iris', await drawing('<circle cx="16" cy="16" r="6" fill="#e00"/>'))
    await expect(clipIris(blind, { part: 'iris#0', clip: 'eye#0' })).rejects.toThrow('no white')
  })
})

describe('paint', () => {
  it('draws over the picture of a part, measured from 0 to 100', async () => {
    const document = newDocument()
    const eye = addSquare(
      document,
      'eye',
      await drawing('<rect width="32" height="32" fill="#fff"/>'),
    )
    await paint(document, { 'eye#0': '<circle cx="50" cy="50" r="20" fill="#000"/>' })
    expect(await colourAt(eye, 0.5, 0.5)).toEqual([0, 0, 0, 255])
    expect(await colourAt(eye, 0.1, 0.1)).toEqual([255, 255, 255, 255])
  })

  it('makes the picture of a part that lost its own, with its true colours', async () => {
    const document = newDocument()
    const eye = addSquare(document, 'eye')
    const other = addSquare(document, 'other').setMaterial(eye.getMaterial())
    eye.getMaterial().setBaseColorFactor([0.1, 0.1, 0.1, 1])
    await paint(document, { 'eye#0': '<rect width="100" height="100" fill="#fd0"/>' })
    expect(await colourAt(eye, 0.5, 0.5)).toEqual([255, 221, 0, 255])
    expect(eye.getMaterial().getBaseColorFactor()).toEqual([1, 1, 1, 1])
    expect(other.getMaterial().getBaseColorTexture()).toBeNull()
  })

  it('draws alone, without the old picture, and leaves holes where nothing is drawn', async () => {
    const document = newDocument()
    const square = await drawing('<rect width="32" height="32" fill="#fff"/>')
    const eye = addSquare(document, 'eye', square)
    await paint(document, {
      'eye#0': { alone: true, draw: '<circle cx="50" cy="50" r="20" fill="#fd0"/>' },
    })
    expect(await colourAt(eye, 0.5, 0.5)).toEqual([255, 221, 0, 255])
    expect((await colourAt(eye, 0.1, 0.1))[3]).toBe(0)
    expect(eye.getMaterial().getAlphaMode()).toBe('MASK')
  })

  it('fills the holes of a picture with a colour', async () => {
    const document = newDocument()
    const holed = await drawing('<circle cx="16" cy="16" r="8" fill="#fff"/>')
    const eye = addSquare(document, 'eye', holed)
    await paint(document, { 'eye#0': { under: '#aa8866' } })
    expect(await colourAt(eye, 0.5, 0.5)).toEqual([255, 255, 255, 255])
    expect(await colourAt(eye, 0.05, 0.05)).toEqual([170, 136, 102, 255])
  })

  it('says when the part does not exist, and asks for a copy of the file', async () => {
    await expect(paint(newDocument(), { 'nose#0': '' })).rejects.toThrow('nose#0')
    expect(needsCopy({ paint: { 'eye#0': '' } }, 10)).toBe(true)
  })
})

describe('swapColours', () => {
  it('changes a colour with its shades, and keeps the ones that have to stay', async () => {
    const document = newDocument()
    const half = `<rect width="16" height="32" fill="#ff0000"/><rect width="8" height="32" fill="#800000"/>`
    const picture = await drawing(`<rect width="32" height="32" fill="#ffffff"/>${half}`)
    const body = addSquare(document, 'Body', picture)
    await swapColours(document, {
      'Body#0': [
        ['#ff0000', '#0000ff'],
        ['#ffffff', '#ffffff'],
      ],
    })
    const [dark, red, white] = await Promise.all([0.1, 0.4, 0.8].map((u) => colourAt(body, u, 0.5)))
    expect(red[2]).toBeGreaterThan(245)
    expect(red[0]).toBeLessThan(10)
    expect(dark[2]).toBeGreaterThan(110)
    expect(dark[2]).toBeLessThan(150)
    expect(white.every((one) => one > 245)).toBe(true)
  })

  it('refuses a part without a picture', async () => {
    const document = newDocument()
    addSquare(document, 'Body')
    await expect(swapColours(document, { 'Body#0': [] })).rejects.toThrow('Body#0 has no picture')
  })
})
