import { describe, expect, it } from 'vitest'
import { abilityEffects, defences } from './typeChart'
import { TYPE_ORDER } from './pokemonTypes'

describe('defences', () => {
  it('multiplies both types: Charizard', () => {
    expect(defences(['fire', 'flying'])).toEqual([
      { factor: 4, types: ['rock'] },
      { factor: 2, types: ['water', 'electric'] },
      { factor: 0.5, types: ['fire', 'fighting', 'steel', 'fairy'] },
      { factor: 0.25, types: ['grass', 'bug'] },
      { factor: 0, types: ['ground'] },
    ])
  })

  it('knows several immunities: Gengar', () => {
    expect(defences(['ghost', 'poison'])).toEqual([
      { factor: 2, types: ['ground', 'psychic', 'ghost', 'dark'] },
      { factor: 0.5, types: ['grass', 'fairy'] },
      { factor: 0.25, types: ['poison', 'bug'] },
      { factor: 0, types: ['normal', 'fighting'] },
    ])
  })

  it('cancels a weakness of one with a resistance of the other: Steelix', () => {
    const steelix = defences(['steel', 'ground'])
    expect(steelix).toEqual([
      { factor: 2, types: ['fire', 'water', 'fighting', 'ground'] },
      {
        factor: 0.5,
        types: ['normal', 'flying', 'psychic', 'bug', 'dragon', 'steel', 'fairy'],
      },
      { factor: 0.25, types: ['rock'] },
      { factor: 0, types: ['electric', 'poison'] },
    ])
  })

  it('has as many entries as the official chart', () => {
    const count = (factor: number) =>
      TYPE_ORDER.flatMap((type) => defences([type]))
        .filter((group) => group.factor === factor)
        .flatMap((group) => group.types).length
    expect([count(2), count(0.5), count(0)]).toEqual([51, 61, 8])
  })
})

describe('abilityEffects', () => {
  it('says what an ability changes, only when it changes something', () => {
    expect(abilityEffects(26, ['ghost', 'poison'])).toBe(
      'los ataques de tipo Tierra no le hacen nada',
    )
    expect(abilityEffects(26, ['fire', 'flying'])).toBeNull()
    expect(abilityEffects(47, ['normal'])).toBe(
      'recibe la mitad de los ataques de tipo Fuego y Hielo',
    )
    expect(abilityEffects(66, ['fire'])).toBeNull()
  })
})
