import { describe, expect, it } from 'vitest'
import { isForm, listForms, readForms, readMapping } from './forms.mjs'

const blob = (name) => ({ type: 'blob', path: `models/opt/${name}.glb`, size: 10, sha: name })
const found = ({ path, size, sha }) => ({ path, size, sha })

describe('listForms', () => {
  const tree = [blob('mega/3'), blob('sx/26'), blob('x/26'), blob('regular/710')]

  it('gives each form the files that the mapping says, and no shiny one when there is none', () => {
    const forms = listForms(tree, {
      10033: { slug: 'venusaur-mega', file: 'mega/3' },
      10304: { slug: 'raichu-mega-x', file: 'x/26', shiny: 'sx/26' },
    })
    expect(forms.get(10033)).toEqual({ regular: found(blob('mega/3')) })
    expect(forms.get(10304)).toEqual({ regular: found(blob('x/26')), shiny: found(blob('sx/26')) })
  })

  it('takes the model of the species when it is already the form', () => {
    const forms = listForms(tree, { 10027: { slug: 'pumpkaboo-small', species: 710 } })
    expect(forms.get(10027)).toEqual({ regular: found(blob('regular/710')), species: 710 })
  })

  it('stops when the collection has not the file', () => {
    const mapping = { 10034: { slug: 'charizard-mega-x', file: 'x/6' } }
    expect(() => listForms(tree, mapping)).toThrow('10034: the collection has no x/6')
  })
})

describe('forms.json', () => {
  const mapping = Object.entries(readMapping())
  const forms = readForms()

  it('names forms of the Pokedex, with their own slug', () => {
    expect(mapping.length).toBeGreaterThan(150)
    for (const [id, { slug }] of mapping) {
      expect(isForm(id), id).toBe(true)
      expect(forms.get(Number(id))?.slug, id).toBe(slug)
    }
  })

  it('has one file for each form, or its species', () => {
    for (const [id, { slug, file, shiny, species, ...rest }] of mapping) {
      expect(rest, slug).toEqual({})
      expect(Boolean(file) !== Boolean(species), slug).toBe(true)
      if (species) expect(forms.get(Number(id)).species, slug).toBe(species)
      for (const name of [file, shiny].filter(Boolean)) expect(name, slug).toMatch(/^\w+\/[\w-]+$/)
    }
  })

  it('uses a file twice only for the two that look the same in the games', () => {
    const users = Map.groupBy(
      mapping.filter(([, one]) => one.file),
      ([, one]) => one.file,
    )
    const shared = [...users.values()].filter((some) => some.length > 1)
    expect(shared.map((some) => some.map(([, { slug }]) => slug))).toEqual([
      ['flapple-gmax', 'appletun-gmax'],
    ])
  })

  it('takes the numbers of the files from the species of the form', () => {
    for (const [id, { slug, file }] of mapping) {
      const number = /\/(\d+)/.exec(file ?? '')?.[1]
      // Flapple and Appletun share the file of the second one
      if (number && slug !== 'flapple-gmax')
        expect(Number(number), slug).toBe(forms.get(Number(id)).species)
    }
  })
})
