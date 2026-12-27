import { describe, expect, it } from 'vitest'
import { evolutionWays } from './evolution.mjs'

const named = (names) => (id) => names[id] ?? `?${id}`

const names = {
  item: named({
    82: 'Piedra Fuego',
    110: 'Piedra Oval',
    109: 'Piedra Alba',
    210: 'Revestimiento metálico',
    1167: 'Confite Fresa',
    1169: 'Confite Fruto',
    2230: 'Mineral Negro',
  }),
  move: named({ 102: 'Mimético', 828: 'Asalto Barrera', 889: 'Puño Furia' }),
  type: named({ 17: 'Siniestro', 18: 'Hada' }),
  species: named({ 223: 'Remoraid', 616: 'Shelmet' }),
  region: named({ 7: 'Alola' }),
  formNote: () => null,
}

const row = (trigger, values = {}) => ({
  evolved_species_id: '1',
  evolution_trigger_id: String(trigger),
  version_group_id: '1',
  is_default: '1',
  needs_overworld_rain: '0',
  turn_upside_down: '0',
  needs_multiplayer: '0',
  near_special_rock: '0',
  ...values,
})

const one = (trigger, values, context = names) => {
  const ways = evolutionWays([row(trigger, values)], context)
  expect(ways).toHaveLength(1)
  return ways[0]
}

describe('evolutionWays', () => {
  it.each([
    ['Nivel 16', 1, { minimum_level: '16' }],
    ['Nivel 20 (hembra)', 1, { minimum_level: '20', gender_id: '1' }],
    ['Nivel 39 de noche', 1, { minimum_level: '39', time_of_day: 'night' }],
    ['Nivel 50 con lluvia', 1, { minimum_level: '50', needs_overworld_rain: '1' }],
    ['Nivel 30 con la consola boca abajo', 1, { minimum_level: '30', turn_upside_down: '1' }],
    [
      'Nivel 20 con Ataque y Defensa iguales',
      1,
      { minimum_level: '20', relative_physical_stats: '0' },
    ],
    [
      'Nivel 20 con más Defensa que Ataque',
      1,
      { minimum_level: '20', relative_physical_stats: '-1' },
    ],
    [
      'Nivel 32 con un Pokémon de tipo Siniestro en el equipo',
      1,
      { minimum_level: '32', party_type_id: '17' },
    ],
    [
      'Nivel 7 (al azar, 50 %)',
      1,
      { minimum_level: '7', percentage_chance: '50', condition_expression: 'PID' },
    ],
    ['Nivel 30 según su naturaleza', 1, { minimum_level: '30', nature_bitmask: '5' }],
    ['Amistad alta', 1, { minimum_happiness: '160' }],
    ['Amistad alta de día', 1, { minimum_happiness: '160', time_of_day: 'day' }],
    [
      'Amistad alta conociendo un movimiento de tipo Hada',
      1,
      { minimum_happiness: '160', known_move_type_id: '18' },
    ],
    ['Belleza alta', 1, { minimum_beauty: '170' }],
    ['Subir de nivel conociendo Mimético', 1, { known_move_id: '102' }],
    ['Subir de nivel de día llevando Piedra Oval', 1, { held_item_id: '110', time_of_day: 'day' }],
    ['Subir de nivel con Remoraid en el equipo', 1, { party_species_id: '223' }],
    ['Subir de nivel tras dar 1000 pasos juntos', 1, { minimum_steps: '1000' }],
    ['Intercambio', 2, {}],
    ['Intercambio con Revestimiento metálico', 2, { held_item_id: '210' }],
    ['Intercambio por Shelmet', 2, { trade_species_id: '616' }],
    ['Piedra Fuego', 3, { trigger_item_id: '82' }],
    ['Piedra Alba (macho)', 3, { trigger_item_id: '109', gender_id: '2' }],
    [
      'Perder 49 PS y pasar bajo el gran arco de piedra de la Cuenca Polvorienta',
      9,
      { minimum_damage_taken: '49', location_id: '890' },
    ],
    ['Al evolucionar Nincada, con un hueco en el equipo y una Poké Ball', 4, {}],
    ['Entrenar en la Torre de las Sombras', 6, {}],
    ['Entrenar en la Torre de las Aguas', 7, {}],
    ['Tres golpes críticos en un mismo combate', 8, {}],
    ['Nivel 25 en combate', 10, { minimum_level: '25' }],
    [
      'Usar Asalto Barrera 20 veces con estilo rápido',
      11,
      { used_move_id: '828', minimum_move_count: '20' },
    ],
    [
      'Usar Asalto Barrera 20 veces con estilo fuerte',
      12,
      { used_move_id: '828', minimum_move_count: '20' },
    ],
    [
      'Perder 294 PS por daño de retroceso (macho)',
      13,
      { minimum_damage_taken: '294', gender_id: '2' },
    ],
    ['Usar Puño Furia 20 veces', 14, { used_move_id: '889', minimum_move_count: '20' }],
    ['Derrotar a tres Bisharp que lleven Distintivo de Líder', 15, {}],
    ['Reunir 999 Monedas de Gimmighoul', 16, {}],
    ['400 Caramelos Meltan en Pokémon GO', 17, {}],
  ])('says "%s"', (text, trigger, values) => {
    expect(one(trigger, values)).toBe(text)
  })

  it('says one thing for the many sweets of Alcremie', () => {
    const rows = ['1167', '1169'].map((held_item_id) =>
      row(5, { held_item_id, time_of_day: 'day', condition_expression: 'SPIN_DIR 0 ==' }),
    )
    expect(evolutionWays(rows, names)).toEqual(['Girar llevando un confite'])
  })

  it('names the magnetic fields and the special rocks instead of a place of one game', () => {
    expect(one(1, { location_id: '10' })).toBe('Subir de nivel en un campo magnético especial')
    expect(one(1, { location_id: '8', near_special_rock: '1' })).toBe(
      'Subir de nivel junto a la Roca Musgo',
    )
    expect(one(1, { location_id: '48', near_special_rock: '1' })).toBe(
      'Subir de nivel junto a la Roca Hielo',
    )
  })

  it('puts the current ways first, without repeating, and names the game of the odd ones', () => {
    const rows = [
      row(3, { is_default: '0', version_group_id: '24', trigger_item_id: '82' }),
      row(1, { is_default: '0', location_id: '10' }),
      row(2),
      row(1, { is_default: '0', location_id: '379' }),
      row(2),
    ]
    expect(evolutionWays(rows, names)).toEqual([
      'Intercambio',
      'Piedra Fuego en Leyendas: Arceus',
      'Subir de nivel en un campo magnético especial',
    ])
  })

  it('adds the form after the condition', () => {
    const context = { ...names, formNote: () => 'forma de Alola' }
    expect(one(3, { trigger_item_id: '82', region_id: '7' }, context)).toBe(
      'Piedra Fuego en Alola (forma de Alola)',
    )
  })

  it('refuses what it does not know', () => {
    expect(() => one(18, {})).toThrow('unknown trigger 18')
    expect(() => one(1, { location_id: '9999' })).toThrow('unknown location 9999')
    expect(() => one(1, { time_of_day: 'dawn' })).toThrow('unknown time of day dawn')
    expect(() => one(1, { minimum_level: '3', brand_new_rule: '4' })).toThrow('brand_new_rule')
  })
})
