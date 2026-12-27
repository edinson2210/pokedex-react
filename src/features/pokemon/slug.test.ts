import { describe, expect, it } from 'vitest'
import { findSpecies } from './slug'

const entries = [
  { id: 6, slug: 'charizard' },
  { id: 122, slug: 'mr-mime' },
  { id: 137, slug: 'porygon' },
  { id: 386, slug: 'deoxys' },
  { id: 413, slug: 'wormadam' },
  { id: 474, slug: 'porygon-z' },
]
const find = (slug: string) => {
  const found = findSpecies(entries, slug)
  return found && { slug: found.entry.slug, form: found.form }
}

describe('findSpecies', () => {
  it('takes the name of the species', () => {
    expect(find('charizard')).toEqual({ slug: 'charizard', form: null })
    expect(find('mr-mime')).toEqual({ slug: 'mr-mime', form: null })
  })
  it('takes a number, also with zeros', () => {
    expect(find('6')).toEqual({ slug: 'charizard', form: null })
    expect(find('0386')).toEqual({ slug: 'deoxys', form: null })
  })
  it('ignores case and spaces around', () => {
    expect(find(' Charizard ')).toEqual({ slug: 'charizard', form: null })
  })
  it('takes the old names of forms', () => {
    expect(find('deoxys-normal')).toEqual({ slug: 'deoxys', form: 'deoxys-normal' })
    expect(find('wormadam-plant')).toEqual({ slug: 'wormadam', form: 'wormadam-plant' })
    expect(find('charizard-mega-x')).toEqual({ slug: 'charizard', form: 'charizard-mega-x' })
    expect(find('mr-mime-galar')).toEqual({ slug: 'mr-mime', form: 'mr-mime-galar' })
  })
  it('prefers the longest species', () => {
    expect(find('porygon-z')).toEqual({ slug: 'porygon-z', form: null })
    expect(find('porygon-z-x')).toEqual({ slug: 'porygon-z', form: 'porygon-z-x' })
  })
  it('finds nothing for the rest', () => {
    for (const slug of ['', '0', '1026', 'charizar', 'charizardo', 'agumon']) {
      expect(find(slug)).toBeNull()
    }
  })
})
