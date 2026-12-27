// Turns the rows of pokemon_evolution.csv into short Spanish sentences.
// Anything this file does not know makes the build fail instead of reaching the page half told.

const TIMES = {
  day: 'de día',
  night: 'de noche',
  dusk: 'al atardecer',
  'full-moon': 'con luna llena',
}

const GENDERS = { 1: 'hembra', 2: 'macho' }

const PHYSICAL_STATS = {
  1: 'con más Ataque que Defensa',
  0: 'con Ataque y Defensa iguales',
  '-1': 'con más Defensa que Ataque',
}

// Each game has its own place for the same idea, so the idea is what gets told.
const MAGNETIC_FIELD = 'en un campo magnético especial'
const MOSS_ROCK = 'junto a la Roca Musgo'
const ICE_ROCK = 'junto a la Roca Hielo'
const PLACES = {
  10: MAGNETIC_FIELD,
  379: MAGNETIC_FIELD,
  446: MAGNETIC_FIELD,
  629: MAGNETIC_FIELD,
  771: MAGNETIC_FIELD,
  789: MAGNETIC_FIELD,
  775: 'en el Monte Lanakila',
  890: 'bajo el gran arco de piedra de la Cuenca Polvorienta',
  599: 'por Ciudad Luminalia',
}
const ROCKS = {
  8: MOSS_ROCK,
  375: MOSS_ROCK,
  438: MOSS_ROCK,
  650: MOSS_ROCK,
  750: MOSS_ROCK,
  48: ICE_ROCK,
  380: ICE_ROCK,
  445: ICE_ROCK,
  640: ICE_ROCK,
  775: ICE_ROCK,
}

/** Games whose own rules would confuse if told as the usual way */
const ODD_GAMES = { 24: 'Leyendas: Arceus', 30: 'Leyendas: Z-A' }

const KNOWN_COLUMNS = new Set([
  'id',
  'evolved_species_id',
  'evolution_trigger_id',
  'version_group_id',
  'is_default',
  'trigger_item_id',
  'minimum_level',
  'gender_id',
  'location_id',
  'held_item_id',
  'time_of_day',
  'known_move_id',
  'known_move_type_id',
  'minimum_happiness',
  'minimum_beauty',
  'minimum_affection',
  'relative_physical_stats',
  'party_species_id',
  'party_type_id',
  'trade_species_id',
  'needs_overworld_rain',
  'turn_upside_down',
  'needs_multiplayer',
  'near_special_rock',
  'region_id',
  'required_pokemon_form_id',
  'evolved_pokemon_form_id',
  'used_move_id',
  'minimum_move_count',
  'minimum_steps',
  'minimum_damage_taken',
  'nature_bitmask',
  'condition_expression',
  'percentage_chance',
])

function lookUp(table, key, what) {
  if (!Object.hasOwn(table, key)) throw new Error(`Evolution: unknown ${what} ${key}`)
  return table[key]
}

const isOn = (value) => value === '1'

function levelUp(row) {
  if (row.minimum_level) return `Nivel ${row.minimum_level}`
  if (row.minimum_happiness) return 'Amistad alta'
  if (row.minimum_affection) return 'Afecto alto'
  if (row.minimum_beauty) return 'Belleza alta'
  return 'Subir de nivel'
}

const useMove = (row, names) =>
  `Usar ${names.move(row.used_move_id)} ${row.minimum_move_count} veces`

/** Opening of the sentence, by trigger. What it already tells is not repeated afterwards. */
const TRIGGERS = {
  1: { text: levelUp },
  2: {
    text: (row, names) =>
      row.held_item_id ? `Intercambio con ${names.item(row.held_item_id)}` : 'Intercambio',
    tells: ['held_item_id'],
  },
  3: { text: (row, names) => names.item(row.trigger_item_id) },
  4: { text: () => 'Al evolucionar Nincada, con un hueco en el equipo y una Poké Ball' },
  // The sweet, the turn and the hour only choose among the looks of Alcremie
  5: { text: () => 'Girar llevando un confite', tells: ['held_item_id', 'time_of_day'] },
  6: { text: () => 'Entrenar en la Torre de las Sombras' },
  7: { text: () => 'Entrenar en la Torre de las Aguas' },
  8: { text: () => 'Tres golpes críticos en un mismo combate' },
  9: { text: (row) => `Perder ${row.minimum_damage_taken} PS y pasar` },
  10: { text: (row) => `${levelUp(row)} en combate` },
  11: { text: (row, names) => `${useMove(row, names)} con estilo rápido` },
  12: { text: (row, names) => `${useMove(row, names)} con estilo fuerte` },
  13: { text: (row) => `Perder ${row.minimum_damage_taken} PS por daño de retroceso` },
  14: { text: useMove },
  15: { text: () => 'Derrotar a tres Bisharp que lleven Distintivo de Líder' },
  16: { text: () => 'Reunir 999 Monedas de Gimmighoul' },
  17: { text: () => '400 Caramelos Meltan en Pokémon GO' },
}

function describe(row, names) {
  for (const [column, value] of Object.entries(row)) {
    if (value !== '' && !KNOWN_COLUMNS.has(column)) {
      throw new Error(`Evolution: unknown condition ${column} (${value})`)
    }
  }

  const trigger = lookUp(TRIGGERS, row.evolution_trigger_id, 'trigger')
  const pending = (column) => row[column] && !trigger.tells?.includes(column)
  const parts = [trigger.text(row, names)]

  if (pending('time_of_day')) parts.push(lookUp(TIMES, row.time_of_day, 'time of day'))
  if (pending('held_item_id')) parts.push(`llevando ${names.item(row.held_item_id)}`)
  if (row.known_move_id) parts.push(`conociendo ${names.move(row.known_move_id)}`)
  if (row.known_move_type_id) {
    parts.push(`conociendo un movimiento de tipo ${names.type(row.known_move_type_id)}`)
  }
  if (row.location_id) {
    const places = isOn(row.near_special_rock) ? ROCKS : PLACES
    parts.push(lookUp(places, row.location_id, 'location'))
  }
  if (row.relative_physical_stats) {
    parts.push(lookUp(PHYSICAL_STATS, row.relative_physical_stats, 'stat relation'))
  }
  if (row.party_species_id) parts.push(`con ${names.species(row.party_species_id)} en el equipo`)
  if (row.party_type_id) {
    parts.push(`con un Pokémon de tipo ${names.type(row.party_type_id)} en el equipo`)
  }
  if (row.trade_species_id) parts.push(`por ${names.species(row.trade_species_id)}`)
  if (isOn(row.needs_overworld_rain)) parts.push('con lluvia')
  if (isOn(row.turn_upside_down)) parts.push('con la consola boca abajo')
  if (isOn(row.needs_multiplayer)) parts.push('jugando con otra persona')
  if (row.nature_bitmask) parts.push('según su naturaleza')
  if (row.minimum_steps) parts.push(`tras dar ${row.minimum_steps} pasos juntos`)
  if (row.region_id) parts.push(`en ${names.region(row.region_id)}`)

  const notes = []
  if (row.gender_id) notes.push(lookUp(GENDERS, row.gender_id, 'gender'))
  const form = names.formNote(row)
  if (form) notes.push(form)
  if (row.percentage_chance) {
    if (!form) notes.push('al azar')
    notes.push(`${row.percentage_chance} %`)
  }

  const note = notes.length > 0 ? ` (${notes.join(', ')})` : ''
  const plain = parts.join(' ') + note
  const game = ODD_GAMES[row.version_group_id]
  const isOdd = !isOn(row.is_default) && game && !row.region_id && !row.location_id
  return { plain, full: isOdd ? `${parts.join(' ')} en ${game}${note}` : plain }
}

/**
 * Every different way of reaching one species, the current ones first.
 * `names` turns ids into Spanish: item, move, type, species, region, and formNote(row), which
 * returns the form involved or null.
 */
export function evolutionWays(rows, names) {
  const sorted = rows.toSorted((a, b) => Number(isOn(b.is_default)) - Number(isOn(a.is_default)))
  const plain = new Set()
  const ways = []
  for (const row of sorted) {
    const way = describe(row, names)
    if (plain.has(way.plain)) continue
    plain.add(way.plain)
    ways.push(way.full)
  }
  return ways
}
