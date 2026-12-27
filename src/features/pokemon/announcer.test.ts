import { describe, expect, it } from 'vitest'
import { chooseVoice, createSwitch, spoken } from './announcer'

describe('what the Pokedex says', () => {
  it('says who it is and what kind, as sentences', () => {
    expect(spoken('Pikachu', 'Pokémon Ratón')).toBe('Pikachu. Pokémon Ratón.')
    expect(spoken('Pikachu, Gorra Hoenn', undefined)).toBe('Pikachu, Gorra Hoenn.')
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

describe('the switch of the sound', () => {
  const memory = () => {
    const kept = new Map<string, string>()
    return {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
    }
  }

  it('starts on, tells the changes and remembers them', () => {
    const storage = memory()
    const sound = createSwitch(() => storage)
    let told = 0
    const leave = sound.subscribe(() => told++)
    expect(sound.read()).toBe(true)
    sound.set(false)
    expect([sound.read(), told]).toEqual([false, 1])
    leave()
    sound.set(true)
    sound.set(false)
    expect(told).toBe(1)
    expect(createSwitch(() => storage).read()).toBe(false)
  })

  it('works for the visit when nothing can be saved', () => {
    const sound = createSwitch(() => {
      throw new Error('blocked')
    })
    expect(sound.read()).toBe(true)
    sound.set(false)
    expect(sound.read()).toBe(false)
  })
})
