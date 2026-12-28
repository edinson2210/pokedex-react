import { describe, expect, it } from 'vitest'
import { chooseVoice, spoken } from './announcer'

describe('what the Pokedex says', () => {
  it('says who it is and what kind, as sentences', () => {
    expect(spoken('Pikachu', 'Pokémon Ratón')).toBe('Pikachu. Pokémon Ratón.')
    expect(spoken('Pikachu, Gorra Hoenn', undefined)).toBe('Pikachu, Gorra Hoenn.')
  })

  it('writes an English name as a Spanish voice has to read it', () => {
    expect(spoken('Ivysaur', 'Pokémon Semilla', 'Ivysaur', 'Áivisor')).toBe(
      'Áivisor. Pokémon Semilla.',
    )
    expect(spoken('Mega-Charizard X', undefined, 'Charizard', 'Chárizard')).toBe(
      'Mega-Chárizard X.',
    )
  })

  it('reads what is only a mark as a word', () => {
    expect(spoken('Nidoran♀', 'Pokémon Pin Veneno')).toBe('Nidoran hembra. Pokémon Pin Veneno.')
    expect(spoken('Nidoran♂')).toBe('Nidoran macho.')
  })
})

describe('chooseVoice', () => {
  const of = (...langs: string[]) => langs.map((lang) => ({ lang }))

  it('prefers the Spanish of here, then any other', () => {
    expect(chooseVoice(of('en-US', 'es-ES', 'es-AR'))?.lang).toBe('es-AR')
    expect(chooseVoice(of('es-ES', 'es_MX'))?.lang).toBe('es_MX')
    expect(chooseVoice(of('en-US', 'es-ES'))?.lang).toBe('es-ES')
  })

  it('has none without Spanish', () => {
    expect(chooseVoice(of('en-US', 'est-EE'))).toBeUndefined()
    expect(chooseVoice([])).toBeUndefined()
  })
})
