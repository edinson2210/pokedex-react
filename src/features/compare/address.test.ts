import { describe, expect, it } from 'vitest'
import type { DexDetail, DexEntry } from '../../data/types'
import { addressOf, askedPair, doorTo, fullName } from './address'

const index = import.meta.glob<DexEntry[]>('../../../public/data/index.json', {
  import: 'default',
  eager: true,
})
const details = import.meta.glob<DexDetail>('../../../public/data/p/*.json', {
  import: 'default',
  eager: true,
})
const entries = Object.values(index)[0]
const asked = (search: string) => {
  const { sides, missing } = askedPair(entries, new URLSearchParams(search))
  return [...sides.map(({ entry, form }) => form ?? entry.slug), ...missing]
}

describe('the address of a pair', () => {
  it('takes two names, two numbers, or two forms', () => {
    expect(asked('a=wailord&b=pikachu')).toEqual(['wailord', 'pikachu'])
    expect(asked('a=321&b=0025')).toEqual(['wailord', 'pikachu'])
    expect(asked('a=pikachu&b=charizard-gmax')).toEqual(['pikachu', 'charizard-gmax'])
    expect(asked('a=mr-mime-galar&b=porygon-z')).toEqual(['mr-mime-galar', 'porygon-z'])
  })

  it('may ask for the same one twice', () => {
    expect(asked('a=eevee&b=eevee')).toEqual(['eevee', 'eevee'])
  })

  it('gives a sensible pair for whatever is missing or does not exist', () => {
    expect(asked('')).toEqual(['pikachu', 'charizard-gmax', 'a', 'b'])
    expect(asked('a=agumon&b=99999')).toEqual(['pikachu', 'charizard-gmax', 'a', 'b'])
    expect(asked('a=snorlax')).toEqual(['snorlax', 'pikachu', 'b'])
    expect(asked('b=snorlax')).toEqual(['pikachu', 'snorlax', 'a'])
    expect(asked('a=pikachu&b=')).toEqual(['pikachu', 'charizard-gmax', 'b'])
    expect(asked('b=pikachu')).toEqual(['charizard-gmax', 'pikachu', 'a'])
    expect(asked('a=pikachu-gmax&b=nobody')).toEqual(['pikachu-gmax', 'pikachu', 'b'])
  })

  it('reads what it writes, for every form that exists', () => {
    for (const { id, forms } of Object.values(details)) {
      const entry = entries[id - 1]
      for (const { slug } of forms) {
        const address = addressOf(slug, 'pikachu')
        expect(address).toBe(`/comparar?a=${slug}&b=pikachu`)
        const { sides } = askedPair(entries, new URLSearchParams(address.split('?')[1]))
        expect(sides[0]).toEqual({ entry, form: slug })
      }
    }
  })

  it('leads from a page with its form and asks for the other', () => {
    expect(doorTo('charizard-mega-x')).toEqual({
      pathname: '/comparar',
      search: '?a=charizard-mega-x',
    })
  })
})

describe('fullName', () => {
  it('says the species once', () => {
    const species = { name: 'Charizard' }
    expect(fullName(species, null)).toBe('Charizard')
    expect(fullName(species, { name: 'Charizard Gigamax' })).toBe('Charizard Gigamax')
    expect(fullName({ name: 'Rapidash' }, { name: 'Forma de Galar' })).toBe('Rapidash de Galar')
    expect(fullName({ name: 'Eternatus' }, { name: 'Dinamax Infinito' })).toBe(
      'Eternatus Dinamax Infinito',
    )
  })
})
