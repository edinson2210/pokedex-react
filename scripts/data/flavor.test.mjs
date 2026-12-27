import { describe, expect, it } from 'vitest'
import { flavorCleaner } from './flavor.mjs'

const clean = flavorCleaner(['Charizard', 'Farfetch’d', 'Mr. Mime'])

describe('flavorCleaner', () => {
  it('writes names and old capitals as today', () => {
    expect(clean('Si CHARIZARD ve a otro POKéMON, usa ONDA TRUENO.')).toBe(
      'Si Charizard ve a otro Pokémon, usa Onda Trueno.',
    )
    expect(clean('FARFETCH’D y MR. MIME.')).toBe('Farfetch’d y Mr. Mime.')
  })

  it('adds the lost full stop and the lost space between sentences', () => {
    expect(clean('Tiene nutrientes.La semilla brota')).toBe('Tiene nutrientes. La semilla brota.')
    expect(clean('¿Quién es?')).toBe('¿Quién es?')
  })

  it('joins the words cut at the end of a line only where the game cut them', () => {
    expect(clean('La tempera-tura de su des- carga.', { cutWords: true })).toBe(
      'La temperatura de su descarga.',
    )
    expect(clean('Un golpe tipo- ninja de ondas-alfa.')).toBe('Un golpe tipo-ninja de ondas-alfa.')
  })
})
