// Checks the generated files as they will be served, so a bad run of `pnpm models` cannot pass.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkBook } from './book.mjs'
import { readForms, readMapping } from './forms.mjs'

const at = (path) => new URL(`../../${path}`, import.meta.url)
const json = (path) => JSON.parse(readFileSync(at(path), 'utf8'))
const sizeOf = (url) => statSync(at(`public${url}`)).size
const filesOf = (book) =>
  Object.values(book)
    .flatMap((one) => [one, one.shiny])
    .filter(Boolean)

/** The first chunk of a .glb is a JSON that tells all it has */
function contentOf(url) {
  const bytes = readFileSync(at(`public${url}`))
  return JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
}

const species = {
  name: 'models.json',
  book: json('public/data/models.json'),
  decisions: json('scripts/models/decisions.json'),
  folder: '/models/',
  least: 900,
}
const forms = {
  name: 'form-models.json',
  book: json('public/data/form-models.json'),
  decisions: json('scripts/models/form-decisions.json'),
  folder: '/models/forms/',
  least: 150,
  known: readForms(),
}

describe.each([species, forms])('$name', ({ book, decisions, folder, least, known }) => {
  const entries = Object.entries(book)
  const copies = filesOf(book).filter(({ url }) => url.startsWith(folder))

  it('has known numbers, pinned addresses, existing files, true sizes and light copies', () => {
    expect(checkBook(book, sizeOf, known)).toEqual([])
    expect(entries.length).toBeGreaterThan(least)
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

  it('uses every copy of its folder', () => {
    const names = copies.map(({ url }) => url.replace(folder, ''))
    const inside = readdirSync(at(`public${folder}`)).filter((name) => name.endsWith('.glb'))
    expect(inside.toSorted()).toEqual(names.toSorted())
  })

  it('has copies with something to draw, their clip and no lights', () => {
    for (const [id, { url, clip }] of entries.filter(([, one]) => one.url.startsWith(folder))) {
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

  it('tells the reason of every decision', () => {
    for (const [id, { exclude, why }] of Object.entries(decisions))
      expect(exclude ?? why, id).toMatch(/\w{3}/)
  })
})

it('has every form of the mapping that is not excluded, and no other', () => {
  const wanted = Object.keys(readMapping()).filter((id) => !forms.decisions[id]?.exclude)
  expect(Object.keys(forms.book).toSorted()).toEqual(wanted.toSorted())
})

it('gives the forms that look like their species the same model', () => {
  for (const [id, one] of Object.entries(readMapping()))
    if (one.species) expect(forms.book[id], one.slug).toEqual(species.book[one.species])
})

it('keeps all the copies under 60 MB', () => {
  const files = [species, forms].flatMap(({ book, folder }) =>
    filesOf(book).filter(({ url }) => url.startsWith(folder)),
  )
  expect(files.reduce((sum, { bytes }) => sum + bytes, 0)).toBeLessThan(60e6)
})
