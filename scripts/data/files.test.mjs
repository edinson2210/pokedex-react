// Checks the generated files as they will be served, so a bad run of `pnpm data` cannot pass.
import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { TYPE_ORDER } from '../../src/lib/pokemonTypes.ts'

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../../public/data/${name}`, import.meta.url), 'utf8'))

const index = read('index.json')
const details = index.map((entry) => read(`p/${entry.id}.json`))
const moves = read('moves.json')
const abilities = read('abilities.json')

const entry = (slug) => index.find((one) => one.slug === slug)
const detail = (slug) => details[entry(slug).id - 1]
const nodes = (node) => [node, ...node.to.flatMap(nodes)]
const waysTo = (slug) =>
  nodes(detail(slug).evolution).find((node) => node.id === entry(slug).id).how

describe('index', () => {
  it('has the 1025 species in order, and one detail file for each', () => {
    expect(index.map((one) => one.id)).toEqual(Array.from({ length: 1025 }, (_, at) => at + 1))
    expect(details.map((one) => one.id)).toEqual(index.map((one) => one.id))
    expect(readdirSync(new URL('../../public/data/p', import.meta.url))).toHaveLength(1025)
  })

  it('has complete entries with known types', () => {
    for (const one of index) {
      expect(one.name, one.slug).toBeTruthy()
      expect(one.types.length === 1 || one.types.length === 2, one.slug).toBe(true)
      expect(TYPE_ORDER, one.slug).toEqual(expect.arrayContaining(one.types))
      expect(
        one.stats.filter((stat) => stat > 0),
        one.slug,
      ).toHaveLength(6)
      expect(one.height > 0 && one.weight > 0, one.slug).toBe(true)
    }
  })

  it('puts the primary type first', () => {
    expect(entry('butterfree').types).toEqual(['bug', 'flying'])
    expect(entry('charizard')).toEqual({
      id: 6,
      slug: 'charizard',
      name: 'Charizard',
      types: ['fire', 'flying'],
      gen: 1,
      rarity: null,
      height: 1.7,
      weight: 90.5,
      stats: [78, 84, 78, 109, 85, 100],
    })
    expect(entry('gholdengo').types).toEqual(['steel', 'ghost'])
  })

  it('knows legendary, mythical and baby species', () => {
    expect(entry('mewtwo').rarity).toBe('legendary')
    expect(entry('mew').rarity).toBe('mythical')
    expect(entry('pichu').rarity).toBe('baby')
  })

  it('uses the default form of species without a plain one', () => {
    expect(entry('deoxys').stats).toEqual([50, 150, 50, 150, 50, 150])
    expect(entry('wormadam').types).toEqual(['bug', 'grass'])
  })
})

describe('details', () => {
  it('tells everything in the page', () => {
    for (const one of details) {
      const name = index[one.id - 1].slug
      expect(one.genus, name).toBeTruthy()
      expect(one.texts.length, name).toBeGreaterThan(0)
      expect(one.moves.length, name).toBeGreaterThan(0)
      expect(one.abilities.length, name).toBeGreaterThan(0)
      expect(one.eggGroups.length, name).toBeGreaterThan(0)
      expect(one.hatch > 0 && one.captureRate > 0, name).toBe(true)
    }
  })

  it('has texts without line breaks, soft hyphens or repetitions', () => {
    for (const one of details) {
      const texts = one.texts.map(({ text }) => text)
      expect(new Set(texts).size, String(one.id)).toBe(texts.length)
      expect(texts.join(), String(one.id)).not.toMatch(/[\u00ad\f\n\r]|POK[éÉ]MON/)
    }
  })

  it('refers only to moves and abilities that exist', () => {
    const missing = details.flatMap((one) => [
      ...one.moves.filter((move) => !moves[move.id]?.text),
      ...[one, ...one.forms]
        .flatMap((form) => form.abilities)
        .filter((ability) => !abilities[ability.id]?.text),
    ])
    expect(missing).toEqual([])
  })

  it('gives a level only to the moves learned by level', () => {
    for (const move of details.flatMap((one) => one.moves)) {
      expect('level' in move).toBe(move.how === 'level')
    }
  })

  it('has the other forms and never the default one', () => {
    expect(detail('charizard').forms.map((form) => form.name)).toEqual([
      'Mega-Charizard X',
      'Mega-Charizard Y',
      'Charizard Gigamax',
    ])
    expect(detail('deoxys').forms.map((form) => form.name)).toEqual([
      'Forma Ataque',
      'Forma Defensa',
      'Forma Velocidad',
    ])
    expect(detail('wormadam').forms.map((form) => form.types)).toEqual([
      ['bug', 'ground'],
      ['bug', 'steel'],
    ])
    for (const form of details.flatMap((one) => one.forms)) {
      expect(form.id, form.slug).toBeGreaterThan(10000)
      expect(form.slug).not.toMatch(/totem/)
    }
  })

  it('has places with the newest game first', () => {
    const games = detail('pikachu').places.map((place) => place.game)
    expect(games.indexOf('Espada y Escudo')).toBeLessThan(games.indexOf('Platino'))
    expect(games.at(-1)).toBe('Rojo y Azul')
  })
})

describe('evolution', () => {
  it('has only species that exist, once each, and the species itself', () => {
    for (const one of details) {
      const ids = nodes(one.evolution).map((node) => node.id)
      expect(new Set(ids).size, String(one.id)).toBe(ids.length)
      expect(ids, String(one.id)).toContain(one.id)
      expect(
        ids.every((id) => id >= 1 && id <= 1025),
        String(one.id),
      ).toBe(true)
    }
  })

  it('says how to reach every species but the first', () => {
    for (const one of details) {
      const [root, ...rest] = nodes(one.evolution)
      expect(root.how, String(one.id)).toEqual([])
      expect(
        rest.filter((node) => node.how.length === 0),
        String(one.id),
      ).toEqual([])
    }
  })

  it('opens the eight branches of Eevee', () => {
    const { evolution } = detail('eevee')
    expect(evolution.id).toBe(133)
    expect(evolution.to.map((node) => node.id)).toEqual([134, 135, 136, 196, 197, 470, 471, 700])
    expect(waysTo('umbreon')).toEqual(['Amistad alta de noche'])
  })

  it('gives the same tree to a whole family', () => {
    expect(detail('charmander').evolution).toEqual(detail('charizard').evolution)
  })

  it('tells regional ways in the same node', () => {
    expect(waysTo('charizard')).toEqual(['Nivel 36'])
    expect(waysTo('steelix')[0]).toBe('Intercambio con Revestimiento metálico')
    expect(waysTo('persian')).toEqual(['Nivel 28', 'Amistad alta (forma de Alola)'])
    expect(waysTo('perrserker')).toEqual(['Nivel 28 (desde la forma de Galar)'])
    expect(waysTo('gholdengo')).toEqual(['Reunir 999 Monedas de Gimmighoul'])
  })
})
