// Checks the generated files as they will be served, so a bad run of `pnpm models` cannot pass.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkBook } from './book.mjs'

const at = (path) => new URL(`../../${path}`, import.meta.url)
const book = JSON.parse(readFileSync(at('public/data/models.json'), 'utf8'))
const decisions = JSON.parse(readFileSync(at('scripts/models/decisions.json'), 'utf8'))
const entries = Object.entries(book)
const files = entries.flatMap(([, one]) => [one, one.shiny]).filter(Boolean)
const copies = files.filter(({ url }) => url.startsWith('/'))

/** The first chunk of a .glb is a JSON that tells all it has */
function contentOf(url) {
  const bytes = readFileSync(at(`public${url}`))
  return JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
}

describe('models.json', () => {
  it('has only species, pinned addresses, existing files, true sizes and light copies', () => {
    expect(checkBook(book, (url) => statSync(at(`public${url}`)).size)).toEqual([])
    expect(entries.length).toBeGreaterThan(900)
  })

  it('has only what the contract says', () => {
    for (const [id, entry] of entries) {
      const { url, bytes, clip, turn, shiny, ...rest } = entry
      expect(rest, id).toEqual({})
      expect(typeof url === 'string' && bytes > 0, id).toBe(true)
      expect(['string', 'undefined'], id).toContain(typeof clip)
      expect(turn === undefined || Math.abs(turn) <= Math.PI * 2, id).toBe(true)
      if (shiny) expect(Object.keys(shiny), id).toEqual(['url', 'bytes'])
    }
  })

  it('follows the reviewed decisions', () => {
    for (const [id, { exclude, clip, turn }] of Object.entries(decisions)) {
      if (exclude) expect(book[id], id).toBeUndefined()
      else expect(book[id], id).toMatchObject({ ...(clip && { clip }), ...(turn && { turn }) })
    }
  })
})

describe('copies', () => {
  it('are all used, and weigh less than 40 MB', () => {
    const names = copies.map(({ url }) => url.replace('/models/', ''))
    expect(readdirSync(at('public/models')).toSorted()).toEqual(names.toSorted())
    expect(copies.reduce((sum, { bytes }) => sum + bytes, 0)).toBeLessThan(40e6)
  })

  it('have something to draw, their clip and no lights', () => {
    for (const [id, { url, clip }] of entries.filter(([, one]) => one.url.startsWith('/'))) {
      const { meshes = [], animations = [], extensionsUsed } = contentOf(url)
      expect(meshes.length, id).toBeGreaterThan(0)
      expect(
        animations.map((one) => one.name),
        id,
      ).toEqual(clip ? [clip] : [])
      expect(extensionsUsed, id).toContain('KHR_draco_mesh_compression')
      expect(extensionsUsed, id).not.toContain('KHR_lights_punctual')
    }
  })
})

it('tells the reason of every decision', () => {
  for (const [id, { exclude, why }] of Object.entries(decisions))
    expect(exclude ?? why, id).toMatch(/\w{3}/)
})
