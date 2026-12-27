import { describe, expect, it } from 'vitest'
import { failureOf, guide, long, sizeWords } from './words'

describe('the size that is said', () => {
  it.each([
    [28, 1, '28 m, tamaño real'],
    [0.4, 1, '40 cm, tamaño real'],
    [0.99, 1, '99 cm, tamaño real'],
    [1.7, 1, '1,7 m, tamaño real'],
  ])('of %d m at %d is %s', (metres, ratio, words) => {
    expect(sizeWords(metres, ratio, false)).toBe(words)
  })

  it('is the one on the floor, and not the one of the Pokedex', () => {
    expect(sizeWords(28, 1 / 28, true)).toBe('1 m, miniatura')
    expect(sizeWords(0.4, 2, false)).toBe('80 cm, más grande que el real')
    expect(sizeWords(0.4, 0.5, false)).toBe('20 cm, más chico que el real')
  })

  it('never says 100 cm', () => {
    expect(long(0.999)).toBe('1 m')
    expect(long(0.1)).toBe('10 cm')
  })
})

describe('guide', () => {
  it('tells how to find the floor, and then to touch it', () => {
    const at = { slow: false, name: 'Pikachu' }
    expect(guide({ phase: 'searching', ...at })).toBe('Mové el teléfono despacio apuntando al piso')
    expect(guide({ phase: 'searching', ...at, slow: true })).toContain('luz')
    expect(guide({ phase: 'aiming', ...at })).toBe('Tocá la pantalla y aparece Pikachu')
    expect(guide({ phase: 'arriving', ...at })).toBe('')
    expect(guide({ phase: 'there', ...at })).toContain('girarlo')
  })
})

describe('failureOf', () => {
  it('tells apart who said no to the camera', () => {
    const of = (name: string) => failureOf(new DOMException('', name))
    expect(of('NotAllowedError')).toContain('permiso')
    expect(of('NotSupportedError')).toContain('Servicios de Google Play para RA')
    expect(of('InvalidStateError')).toContain('otra vez')
    expect(failureOf(new TypeError('x'))).toContain('otra vez')
  })
})
