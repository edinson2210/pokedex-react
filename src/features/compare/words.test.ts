import { describe, expect, it } from 'vitest'
import {
  introduce,
  length,
  sizeWords,
  statWords,
  thingAsHeavy,
  thingAsTall,
  weightWords,
} from './words'
import type { Measured } from './words'

const one = (name: string, height: number, weight = 10, long = false): Measured => ({
  name,
  height,
  weight,
  long,
})
const pikachu = one('Pikachu', 0.4, 6)
const charizard = one('Charizard Gigamax', 28, 0)
const wailord = one('Wailord', 14.5, 398, true)
const joltik = one('Joltik', 0.1, 0.6)

describe('length', () => {
  it('uses centimetres for the small ones', () => {
    expect(length(0.4)).toBe('40 cm')
    expect(length(0.1)).toBe('10 cm')
    expect(length(1)).toBe('1 m')
    expect(length(14.5)).toBe('14,5 m')
  })
})

describe('sizeWords', () => {
  const verdict = (a: Measured, b: Measured) => sizeWords(a, b).verdict

  it('counts how many times, whatever the order', () => {
    expect(verdict(pikachu, charizard)).toBe(
      'Charizard Gigamax mide unas 70 veces lo que mide Pikachu',
    )
    expect(verdict(charizard, pikachu)).toBe(
      'Charizard Gigamax mide unas 70 veces lo que mide Pikachu',
    )
  })

  it('does not claim more than the data knows', () => {
    // Heights have one decimal: 0.1 may be anything from 0.05 to 0.15
    expect(verdict(wailord, pikachu)).toBe('Wailord mide unas 36 veces lo que mide Pikachu')
    expect(verdict(joltik, one('Centiskorch Gigamax', 75, 0, true))).toBe(
      'Centiskorch Gigamax mide unas 750 veces lo que mide Joltik',
    )
    expect(verdict(joltik, one('Eternatus Dinamax Infinito', 100))).toBe(
      'Eternatus Dinamax Infinito mide unas 1.000 veces lo que mide Joltik',
    )
  })

  it('has its own words for the small numbers', () => {
    expect(verdict(one('A', 1), one('B', 2))).toBe('B mide el doble que A')
    expect(verdict(one('A', 1), one('B', 3))).toBe('B mide el triple que A')
    expect(verdict(one('Munchlax', 0.6), one('Snorlax', 2.1))).toBe(
      'Snorlax mide 3 veces y media lo que mide Munchlax',
    )
    expect(verdict(one('A', 1), one('B', 1.5))).toBe('B mide una vez y media lo que mide A')
    expect(verdict(one('A', 1.7), one('B', 3.8))).toBe('B mide más del doble que A')
    expect(verdict(one('A', 1), one('B', 1.9))).toBe('B mide casi el doble que A')
  })

  it('says the difference when it is small', () => {
    expect(verdict(one('Kyogre', 4.5, 1, true), one('Groudon', 3.5))).toBe(
      'Kyogre le saca 1 m a Groudon',
    )
    expect(verdict(one('A', 1.7), one('B', 1.8))).toBe('B le saca 10 cm a A')
  })

  it('knows when there is none, and when they are the same one', () => {
    expect(verdict(one('Rapidash', 1.7), one('Rapidash de Galar', 1.7))).toBe(
      'Rapidash y Rapidash de Galar miden lo mismo',
    )
    expect(verdict(pikachu, pikachu)).toBe('Son dos Pikachu: miden lo mismo')
  })

  it('piles them up only when there is something to pile', () => {
    expect(sizeWords(pikachu, charizard).pile).toBe(
      'Hacen falta unos 70 Pikachu, uno arriba del otro, para llegar tan alto como Charizard Gigamax.',
    )
    expect(sizeWords(wailord, pikachu).pile).toBe(
      'Hacen falta unos 36 Pikachu, uno arriba del otro, para igualar el largo de Wailord.',
    )
    expect(sizeWords(one('Wingull', 0.6, 9.5, true), one('Lugia', 5.2)).pile).toBe(
      'Hacen falta unos 9 Wingull, puestos en fila, para igualar la altura de Lugia.',
    )
    expect(sizeWords(one('A', 1.7), one('B', 2)).pile).toBeNull()
    expect(sizeWords(pikachu, pikachu).pile).toBeNull()
  })

  it('tells that some are measured by their length, and only those', () => {
    expect(sizeWords(wailord, pikachu).note).toBe(
      'La Pokédex da una sola medida. La de Wailord es de largo, de punta a punta.',
    )
    expect(sizeWords(wailord, one('Kyogre', 4.5, 1, true)).note).toBe(
      'La Pokédex da una sola medida. Las de Wailord y Kyogre son de largo, de punta a punta.',
    )
    expect(sizeWords(pikachu, charizard).note).toBeNull()
  })
})

describe('introduce', () => {
  it('presents the small one', () => {
    expect(introduce(pikachu)).toBe('Este es Pikachu. Mide 40 cm')
    expect(introduce(wailord)).toBe('Este es Wailord. Mide 14,5 m de largo')
  })
})

describe('things that children know', () => {
  it('are only named when it is true', () => {
    expect(thingAsTall(one('', 0.3))).toBe('una regla de la escuela')
    expect(thingAsTall(one('', 1.2))).toBe('un chico de 7 años')
    expect(thingAsTall(one('', 2))).toBe('una puerta')
    expect(thingAsTall(one('', 3))).toBe('un aro de básquet')
    expect(thingAsTall(one('', 28))).toBe('un edificio de 9 pisos')
    expect(thingAsTall(one('', 75))).toBe('un edificio de 25 pisos')
    expect(thingAsTall(one('', 14.5, 1, true))).toBe('una ballena jorobada')
    expect(thingAsTall(one('', 4.5, 1, true))).toBe('un auto')
    for (const height of [0.4, 0.5, 1.4, 3.6]) expect(thingAsTall(one('', height))).toBeNull()
  })

  it('weigh too', () => {
    expect(thingAsHeavy(1)).toBe('una botella de agua de un litro')
    expect(thingAsHeavy(70)).toBe('una persona grande')
    expect(thingAsHeavy(999.9)).toBe('un auto chico')
    expect(thingAsHeavy(6)).toBeNull()
    expect(thingAsHeavy(0)).toBeNull()
  })
})

describe('weightWords', () => {
  it('compares the weights that are known', () => {
    expect(weightWords(wailord, pikachu)).toBe('Wailord pesa unas 66 veces lo que pesa Pikachu.')
    expect(weightWords(one('A', 1, 20), one('B', 1, 24))).toBe('B pesa 4 kg más que A.')
    expect(weightWords(pikachu, one('Otro', 1, 6))).toBe('Pesan lo mismo.')
  })

  it('never compares one that nobody knows', () => {
    expect(weightWords(pikachu, charizard)).toBe(
      'Nadie sabe cuánto pesa Charizard Gigamax, así que no se puede comparar.',
    )
    expect(weightWords(charizard, charizard)).toBe('Nadie sabe cuánto pesa ninguno de los dos.')
  })
})

describe('statWords', () => {
  it('counts who wins', () => {
    const a = [35, 55, 40, 50, 50, 90]
    const b = [78, 84, 78, 109, 85, 90]
    expect(statWords('Pikachu', a, 'Charizard', b)).toBe(
      'Charizard gana en 5 de las 6 y empatan en la otra.',
    )
    expect(statWords('Pikachu', a, 'Raichu', [60, 90, 55, 90, 80, 110])).toBe(
      'Raichu gana en las 6.',
    )
    expect(statWords('A', [2, 2, 2, 1, 1, 1], 'B', [1, 1, 1, 2, 2, 2])).toBe(
      'Están parejos: cada uno gana en 3.',
    )
    expect(statWords('A', [2, 2, 2, 2, 1, 1], 'B', [1, 1, 1, 1, 2, 1])).toBe(
      'A gana en 4 y B en 1. Empatan en 1.',
    )
    expect(statWords('A', a, 'A', a)).toBe('Tienen las mismas estadísticas.')
  })
})
