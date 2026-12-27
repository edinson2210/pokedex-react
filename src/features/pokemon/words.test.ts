import { describe, expect, it } from 'vitest'
import { captureWords, effortWords, sexWords } from './words'

describe('sexWords', () => {
  it.each([
    [null, 'No tiene sexo'],
    [0, 'Siempre es macho'],
    [100, 'Siempre es hembra'],
    [50, 'Mitad hembras, mitad machos'],
    [12.5, '1 de cada 8 es hembra'],
    [25, '1 de cada 4 es hembra'],
    [75, '1 de cada 4 es macho'],
    [87.5, '1 de cada 8 es macho'],
  ])('%s', (female, words) => expect(sexWords(female)).toBe(words))
})

describe('captureWords', () => {
  it.each([
    [255, 'Muy fácil de atrapar', 2],
    [190, 'Fácil de atrapar', 3],
    [120, 'Ni fácil ni difícil', 4],
    [45, 'Difícil de atrapar', 8],
    [3, 'Dificilísimo de atrapar', 64],
  ])('%s', (rate, title, tries) => expect(captureWords(rate)).toEqual({ title, tries }))
})

describe('effortWords', () => {
  it('lists what it gives', () => {
    expect(effortWords([0, 0, 0, 3, 0, 0])).toBe('3 en ataque especial')
    expect(effortWords([1, 0, 2, 0, 0, 0])).toBe('1 en PS y 2 en defensa')
    expect(effortWords([0, 0, 0, 0, 0, 0])).toBeNull()
  })
})
