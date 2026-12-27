import { describe, expect, it } from 'vitest'
import type { PokemonTypeName } from '../../lib/pokemonTypes'
import { clash, damageWords } from './clash'

const of = (name: string, ...types: PokemonTypeName[]) => ({ name, types })

describe('clash', () => {
  it('looks at both directions', () => {
    const { verdict, first, second } = clash(of('Kyogre', 'water'), of('Groudon', 'ground'))
    expect(verdict).toBe('Kyogre tiene ventaja')
    expect(first).toEqual([{ type: 'water', factor: 2 }])
    expect(second).toEqual([{ type: 'ground', factor: 1 }])
  })

  it('takes the best type of each, and multiplies the two of the other', () => {
    // Rock and ground against fire and flying: 4 and 0. Fire and flying against them: 0.5 and 0.5.
    const { verdict, first, second } = clash(
      of('Rhyhorn', 'ground', 'rock'),
      of('Charizard', 'fire', 'flying'),
    )
    expect(first).toEqual([
      { type: 'ground', factor: 0 },
      { type: 'rock', factor: 4 },
    ])
    expect(second.map(({ factor }) => factor)).toEqual([0.5, 0.5])
    expect(verdict).toBe('Rhyhorn tiene mucha ventaja')
  })

  it('knows immunities, even from both sides', () => {
    expect(clash(of('Snorlax', 'normal'), of('Gastly', 'ghost')).verdict).toBe(
      'Ninguno le hace nada al otro',
    )
    expect(clash(of('Pikachu', 'electric'), of('Diglett', 'ground')).verdict).toBe(
      'Diglett tiene mucha ventaja',
    )
  })

  it('says when nobody has it, and how', () => {
    expect(clash(of('Pikachu', 'electric'), of('Snorlax', 'normal')).verdict).toBe(
      'Ninguno tiene ventaja',
    )
    // Dragons hurt each other
    expect(clash(of('A', 'dragon'), of('B', 'dragon')).verdict).toBe(
      'Ninguno tiene ventaja: los dos se hacen el doble de daño',
    )
    expect(clash(of('A', 'electric'), of('B', 'electric')).verdict).toBe(
      'Ninguno tiene ventaja: los dos se hacen menos daño',
    )
  })

  it('is the same seen from the other side', () => {
    const a = of('A', 'steel', 'fairy')
    const b = of('B', 'fire', 'dragon')
    expect(clash(a, b).verdict).toBe(clash(b, a).verdict)
    expect(clash(a, b).first).toEqual(clash(b, a).second)
  })
})

describe('damageWords', () => {
  it('has words for every factor of the chart', () => {
    expect([4, 2, 1, 0.5, 0.25, 0].map(damageWords)).toEqual([
      'cuatro veces más daño',
      'el doble de daño',
      'el daño normal',
      'la mitad del daño',
      'un cuarto del daño',
      'nada de daño',
    ])
  })
})
