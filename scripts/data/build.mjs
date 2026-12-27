// Writes public/data from the CSV files of PokeAPI. The shape is the one of src/data/types.ts.
//   node scripts/data/build.mjs [folder with the CSV files, to skip the download]
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { cleanText } from './csv.mjs'
import { evolutionWays } from './evolution.mjs'
import { flavorCleaner } from './flavor.mjs'
import * as labels from './labels.mjs'
import { placeName } from './places.mjs'
import { COMMIT, withSource } from './source.mjs'

const OUTPUT = join(import.meta.dirname, '../../public/data')
const SPECIES_COUNT = 1025
const STEPS_PER_CYCLE = 128
const PLACES_PER_GAME = 12

/** Weight the source gives to every Gigantamax form. The games show it as unknown. */
const UNKNOWN_WEIGHT = '10000'

// Colosseum and XD copy the lists of Ruby and Sapphire. Champions has no levels or machines.
const GAMES_WITHOUT_OWN_MOVES = new Set(['colosseum', 'xd', 'champions'])
// They have their own battle rules and short lists, so any main game goes before them
const SIDE_GAMES = new Set(['legends-arceus', 'legends-za'])
// The same places as the later Red and Blue
const GAMES_ONLY_IN_JAPAN = new Set(['red-green-japan', 'blue-japan'])

const GAMES_WITH_CUT_WORDS = new Set(['gold-silver', 'crystal'])

const MOVE_WAYS = {
  'level-up': 'level',
  machine: 'machine',
  egg: 'egg',
  'light-ball-egg': 'egg',
  tutor: 'tutor',
  reminder: 'tutor',
  'form-change': 'tutor',
  'zygarde-cube': 'tutor',
}
const WAY_ORDER = ['level', 'machine', 'egg', 'tutor']

/** Texts of the source that say nothing about the move */
const EMPTY_TEXT = /^Dummy data$|^Este movimiento no se puede usar/

const byText = new Intl.Collator('es', { numeric: true }).compare

const groupBy = (rows, column) => Map.groupBy(rows, (row) => row[column])
const keyBy = (rows, column) => new Map(rows.map((row) => [row[column], row]))
const must = (value, what) => {
  if (value === undefined || value === '') throw new Error(`Missing ${what}`)
  return value
}

/** Counts, by kind of field, how many texts had no Spanish and used something else */
const fallbacks = new Map()
const countFallback = (kind, from) => {
  const key = `${kind}: ${from}`
  fallbacks.set(key, (fallbacks.get(key) ?? 0) + 1)
}

function build(table) {
  const languages = keyBy(table('languages'), 'identifier')
  const ES = languages.get('es').id
  const EN = languages.get('en').id

  /** Reads a table of names once and gives the Spanish one, or the English one and counts it */
  function translator(kind, file, idColumn, column = 'name') {
    const es = new Map()
    const en = new Map()
    for (const row of table(file)) {
      if (!row[column]) continue
      if (row.local_language_id === ES) es.set(row[idColumn], cleanText(row[column]))
      if (row.local_language_id === EN) en.set(row[idColumn], cleanText(row[column]))
    }
    const missing = new Set()
    return (id) => {
      if (es.has(id)) return es.get(id)
      if (!missing.has(id)) countFallback(kind, 'English')
      missing.add(id)
      return must(en.get(id), `${kind} ${id}`)
    }
  }

  const label = (kind, map, identifier) => must(map[identifier], `Spanish ${kind} "${identifier}"`)

  // --- Reference tables -----------------------------------------------------------------------

  const types = keyBy(table('types'), 'id')
  const typeName = (id) => must(types.get(id)?.identifier, `type ${id}`)
  const groups = keyBy(table('version_groups'), 'id')
  const groupOrder = (id) => Number(groups.get(id).order)
  const versions = keyBy(table('versions'), 'id')
  const versionOrder = (id) => groupOrder(versions.get(id).version_group_id) * 100 + Number(id)
  const gameLabel = (groupId) => label('game', labels.GAMES, groups.get(groupId).identifier)

  const versionName = translator('version', 'version_names', 'version_id')
  const speciesName = translator('species name', 'pokemon_species_names', 'pokemon_species_id')
  const genus = translator('genus', 'pokemon_species_names', 'pokemon_species_id', 'genus')
  const eggGroup = translator('egg group', 'egg_group_prose', 'egg_group_id')
  const moveName = translator('move name', 'move_names', 'move_id')
  const spanishType = translator('type name', 'type_names', 'type_id')
  const itemFromCsv = translator('item name', 'item_names', 'item_id')
  const items = keyBy(table('items'), 'id')
  const itemName = (id) => labels.ITEMS[items.get(id).identifier] ?? itemFromCsv(id)

  // --- Pokemon and forms ----------------------------------------------------------------------

  const species = table('pokemon_species').filter((row) => Number(row.id) <= SPECIES_COUNT)
  const speciesById = keyBy(species, 'id')
  const pokemon = table('pokemon')
  const pokemonById = keyBy(pokemon, 'id')
  const pokemonBySpecies = groupBy(pokemon, 'species_id')
  const typeRows = groupBy(table('pokemon_types'), 'pokemon_id')
  const statRows = groupBy(table('pokemon_stats'), 'pokemon_id')
  const abilityRows = groupBy(table('pokemon_abilities'), 'pokemon_id')
  const usedAbilities = new Set()

  const bySlot = (a, b) => Number(a.slot) - Number(b.slot)
  const typesOf = (id) =>
    must(typeRows.get(id), `types of ${id}`)
      .toSorted(bySlot)
      .map((row) => typeName(row.type_id))
  const statsOf = (id, column = 'base_stat') => {
    const rows = must(statRows.get(id), `stats of ${id}`)
    if (rows.length !== 6) throw new Error(`Pokemon ${id} has ${rows.length} stats`)
    return rows
      .toSorted((a, b) => Number(a.stat_id) - Number(b.stat_id))
      .map((r) => Number(r[column]))
  }
  const abilitiesOf = (id) =>
    (abilityRows.get(id) ?? []).toSorted(bySlot).map((row) => {
      usedAbilities.add(row.ability_id)
      return { id: Number(row.ability_id), hidden: row.is_hidden === '1' }
    })
  const sizeOf = (row) => ({
    height: Number(row.height) / 10,
    weight: row.weight === UNKNOWN_WEIGHT ? 0 : Number(row.weight) / 10,
  })

  const forms = keyBy(table('pokemon_forms'), 'id')
  const formOfPokemon = new Map(
    [...forms.values()].filter((row) => row.is_default === '1').map((row) => [row.pokemon_id, row]),
  )
  const spanishForms = new Map(
    table('pokemon_form_names')
      .filter((row) => row.local_language_id === ES && row.form_name)
      .map((row) => [row.pokemon_form_id, cleanText(row.form_name)]),
  )
  const formsNamedByHand = new Set()
  function formName(form) {
    const owner = pokemonById.get(form.pokemon_id)
    const special = labels.SPECIAL_FORMS[form.identifier]
    if (spanishForms.has(form.id)) return special ?? spanishForms.get(form.id)
    if (!formsNamedByHand.has(form.id)) countFallback('form name', 'translated by hand')
    formsNamedByHand.add(form.id)
    if (special) return special
    const base = speciesName(owner.species_id)
    if (form.form_identifier === 'gmax') return `${base} Gigamax`
    const mega = /^mega(?:-([xyz]))?$/.exec(form.form_identifier)
    if (mega) return `Mega-${base}${mega[1] ? ` ${mega[1].toUpperCase()}` : ''}`
    return label('form', labels.FORMS, form.form_identifier)
  }
  const formsOf = (id) =>
    pokemonBySpecies
      .get(id)
      .filter((row) => row.is_default === '0' && !labels.isTechnicalForm(row.identifier))
      .map((row) => ({
        id: Number(row.id),
        slug: row.identifier,
        name: formName(must(formOfPokemon.get(row.id), `form of ${row.identifier}`)),
        types: typesOf(row.id),
        stats: statsOf(row.id),
        ...sizeOf(row),
        abilities: abilitiesOf(row.id),
      }))

  // --- Evolution ------------------------------------------------------------------------------

  const REGIONAL = /^(alola|galar|hisui|paldea)\b/
  const isOwnPokemon = (form) => form && pokemonById.get(form.pokemon_id).is_default === '0'
  const evolutionRows = groupBy(
    // Feebas asks for a Prism Scale. The source has the item before it in one game by mistake.
    table('pokemon_evolution').filter(
      (row) => !(row.evolved_species_id === '350' && row.held_item_id === '537'),
    ),
    'evolved_species_id',
  )
  const speciesWithOwnForms = new Set()
  /** Form a row leads to or starts from, when it is not just the same look carried over */
  function formNote(row) {
    const from = forms.get(row.required_pokemon_form_id)
    const to = forms.get(row.evolved_pokemon_form_id)
    const inside = (name) => name[0].toLowerCase() + name.slice(1)
    if (to && from?.form_identifier === to.form_identifier && !REGIONAL.test(to.form_identifier)) {
      return null
    }
    if (to && (isOwnPokemon(to) || speciesWithOwnForms.has(row.evolved_species_id))) {
      const isNamed = isOwnPokemon(to) || spanishForms.has(to.id) || to.form_identifier
      // The gender is already told by the condition
      if (isNamed && !/^(fe)?male$/.test(to.form_identifier)) return inside(formName(to))
    }
    return isOwnPokemon(from) ? `desde la ${inside(formName(from))}` : null
  }
  for (const [id, rows] of evolutionRows) {
    const reached = rows.map((row) => [row, forms.get(row.evolved_pokemon_form_id)])
    const isOwn = ([row, to]) =>
      isOwnPokemon(to) &&
      !REGIONAL.test(to.form_identifier) &&
      forms.get(row.required_pokemon_form_id)?.form_identifier !== to.form_identifier
    if (reached.some(isOwn)) speciesWithOwnForms.add(id)
  }
  const evolutionNames = {
    item: itemName,
    move: moveName,
    type: spanishType,
    species: speciesName,
    region: (id) => label('region', labels.REGIONS, regions.get(id).identifier),
    formNote,
  }
  const regions = keyBy(table('regions'), 'id')
  const children = groupBy(species, 'evolves_from_species_id')

  function evolutionNode(row) {
    const isRoot = row.evolves_from_species_id === ''
    const rows = isRoot ? [] : must(evolutionRows.get(row.id), `evolution of ${row.identifier}`)
    return {
      id: Number(row.id),
      how: evolutionWays(rows, evolutionNames),
      to: (children.get(row.id) ?? []).map(evolutionNode),
    }
  }
  function evolutionRoot(row) {
    const parent = speciesById.get(row.evolves_from_species_id)
    return parent ? evolutionRoot(parent) : row
  }

  // --- Moves ----------------------------------------------------------------------------------

  const methods = keyBy(table('pokemon_move_methods'), 'id')
  const usedMoves = new Set()
  const learned = new Map()
  const moveRank = (group) =>
    groupOrder(group) - (SIDE_GAMES.has(groups.get(group).identifier) ? 1000 : 0)
  for (const row of table('pokemon_moves')) {
    if (pokemonById.get(row.pokemon_id).is_default === '0') continue
    if (GAMES_WITHOUT_OWN_MOVES.has(groups.get(row.version_group_id).identifier)) continue
    const how = MOVE_WAYS[methods.get(row.pokemon_move_method_id).identifier]
    if (!how) continue
    const best = learned.get(row.pokemon_id)
    if (best && moveRank(best.group) > moveRank(row.version_group_id)) continue
    const current =
      best?.group === row.version_group_id
        ? best
        : { group: row.version_group_id, moves: new Map() }
    learned.set(row.pokemon_id, current)
    const key = `${row.move_id} ${how}`
    const level = Number(row.level)
    const known = current.moves.get(key)
    if (known) known.level = Math.min(known.level, level)
    else current.moves.set(key, { id: Number(row.move_id), how, level })
  }
  function movesOf(id) {
    const { group, moves } = must(learned.get(id), `moves of ${id}`)
    const sorted = [...moves.values()].sort(
      (a, b) =>
        WAY_ORDER.indexOf(a.how) - WAY_ORDER.indexOf(b.how) || a.level - b.level || a.id - b.id,
    )
    for (const move of sorted) usedMoves.add(String(move.id))
    return {
      moves: sorted.map(({ id, how, level }) =>
        how === 'level' ? { id, how, level } : { id, how },
      ),
      movesFrom: gameLabel(group),
    }
  }

  // --- Texts ----------------------------------------------------------------------------------

  const cleanFlavor = flavorCleaner(species.map((row) => speciesName(row.id)))
  const flavorRows = groupBy(
    table('pokemon_species_flavor_text').filter(
      (r) => r.language_id === ES || r.language_id === EN,
    ),
    'species_id',
  )
  function textsOf(id) {
    const rows = flavorRows.get(id) ?? []
    const spanish = rows.filter((row) => row.language_id === ES)
    if (spanish.length === 0) countFallback('species text', 'English')
    const sorted = (spanish.length > 0 ? spanish : rows).toSorted(
      (a, b) => versionOrder(a.version_id) - versionOrder(b.version_id),
    )
    // Same words with other spacing or capitals are one text: first game, latest spelling
    const texts = new Map()
    for (const row of sorted) {
      const group = groups.get(versions.get(row.version_id).version_group_id).identifier
      const text = cleanFlavor(row.flavor_text, { cutWords: GAMES_WITH_CUT_WORDS.has(group) })
      const key = text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
      const version = texts.get(key)?.version ?? versionName(row.version_id)
      texts.set(key, { version, text })
    }
    return [...texts.values()]
  }

  /** Latest Spanish text that says something, by id */
  function latestTexts(file, idColumn) {
    const latest = new Map()
    for (const row of table(file)) {
      if (row.language_id !== ES) continue
      const text = cleanText(row.flavor_text)
      if (!text || EMPTY_TEXT.test(text)) continue
      const order = groupOrder(row.version_group_id)
      if ((latest.get(row[idColumn])?.order ?? -1) < order)
        latest.set(row[idColumn], { order, text })
    }
    return (id) => latest.get(id)?.text
  }

  // --- Items and places -----------------------------------------------------------------------

  const itemRows = groupBy(table('pokemon_items'), 'pokemon_id')
  function itemsOf(id) {
    const rows = itemRows.get(id) ?? []
    if (rows.length === 0) return []
    const newest = Math.max(
      ...rows.map((row) => groupOrder(versions.get(row.version_id).version_group_id)),
    )
    const best = new Map()
    for (const row of rows) {
      if (groupOrder(versions.get(row.version_id).version_group_id) !== newest) continue
      const name = itemName(row.item_id)
      best.set(name, Math.max(best.get(name) ?? 0, Number(row.rarity)))
    }
    return [...best]
      .map(([name, rarity]) => ({ name, rarity }))
      .sort((a, b) => b.rarity - a.rarity || byText(a.name, b.name))
  }

  const spanishPlaces = new Map()
  const englishPlaces = new Map()
  for (const row of table('location_names')) {
    if (row.local_language_id === ES) spanishPlaces.set(row.location_id, cleanText(row.name))
    if (row.local_language_id === EN) englishPlaces.set(row.location_id, cleanText(row.name))
  }
  const placeNames = new Map(
    table('locations').map(({ id, identifier }) => [
      id,
      placeName({ identifier, es: spanishPlaces.get(id), en: englishPlaces.get(id) }),
    ]),
  )
  const locationOfArea = new Map(table('location_areas').map((row) => [row.id, row.location_id]))
  const chance = new Map(table('encounter_slots').map((row) => [row.id, Number(row.rarity) || 0]))
  const usedPlaces = new Set()
  /** species, version, place name: best chance of one encounter there */
  const encounters = new Map()
  for (const row of table('encounters')) {
    const group = groups.get(versions.get(row.version_id).version_group_id).identifier
    if (GAMES_ONLY_IN_JAPAN.has(group)) continue
    const location = locationOfArea.get(row.location_area_id)
    const place = placeNames.get(location)
    if (!place) continue
    usedPlaces.add(location)
    const id = pokemonById.get(row.pokemon_id).species_id
    const games = encounters.get(id) ?? encounters.set(id, new Map()).get(id)
    const areas =
      games.get(row.version_id) ?? games.set(row.version_id, new Map()).get(row.version_id)
    areas.set(
      place.name,
      Math.max(areas.get(place.name) ?? 0, chance.get(row.encounter_slot_id) ?? 0),
    )
  }
  function shortList(areas) {
    const likely = [...areas]
      .sort((a, b) => b[1] - a[1] || byText(a[0], b[0]))
      .map(([name]) => name)
    const shown = likely.slice(0, PLACES_PER_GAME).sort(byText)
    const rest = likely.length - shown.length
    return rest > 0 ? [...shown, `y ${rest} más`] : shown
  }
  function placesOf(id) {
    const games = [...(encounters.get(id) ?? [])]
    const byGroup = Map.groupBy(games, ([version]) => versions.get(version).version_group_id)
    const siblings = groupBy([...versions.values()], 'version_group_id')
    return [...byGroup]
      .sort(([a], [b]) => groupOrder(b) - groupOrder(a))
      .flatMap(([group, list]) => {
        const told = list
          .sort(([a], [b]) => Number(a) - Number(b))
          .map(([version, areas]) => ({ version, areas: shortList(areas) }))
        const isSame = told.every(({ areas }) => areas.join('|') === told[0].areas.join('|'))
        if (isSame && told.length === siblings.get(group).length) {
          return [{ game: gameLabel(group), areas: told[0].areas }]
        }
        return told.map(({ version, areas }) => ({ game: versionName(version), areas }))
      })
  }

  // --- Output ---------------------------------------------------------------------------------

  const eggRows = groupBy(table('pokemon_egg_groups'), 'species_id')
  const habitats = keyBy(table('pokemon_habitats'), 'id')
  const growthRates = keyBy(table('growth_rates'), 'id')

  const index = []
  const details = []
  for (const row of species.toSorted((a, b) => Number(a.id) - Number(b.id))) {
    const main = must(
      pokemonBySpecies.get(row.id)?.find((one) => one.is_default === '1'),
      `default form of ${row.identifier}`,
    )
    index.push({
      id: Number(row.id),
      slug: row.identifier,
      name: speciesName(row.id),
      types: typesOf(main.id),
      gen: Number(row.generation_id),
      rarity:
        row.is_mythical === '1'
          ? 'mythical'
          : row.is_legendary === '1'
            ? 'legendary'
            : row.is_baby === '1'
              ? 'baby'
              : null,
      ...sizeOf(main),
      stats: statsOf(main.id),
    })
    details.push({
      id: Number(row.id),
      genus: genus(row.id),
      texts: textsOf(row.id),
      habitat: row.habitat_id
        ? label('habitat', labels.HABITATS, habitats.get(row.habitat_id).identifier)
        : null,
      captureRate: Number(must(row.capture_rate, 'capture rate')),
      female: row.gender_rate === '-1' ? null : (Number(must(row.gender_rate, 'gender')) / 8) * 100,
      eggGroups: must(eggRows.get(row.id), `egg groups of ${row.id}`).map((egg) =>
        eggGroup(egg.egg_group_id),
      ),
      hatch: Number(must(row.hatch_counter, 'hatch counter')) * STEPS_PER_CYCLE,
      growth: label('growth', labels.GROWTH, growthRates.get(row.growth_rate_id).identifier),
      happiness: Number(must(row.base_happiness, 'happiness')),
      baseExperience: Number(must(main.base_experience, `experience of ${row.id}`)),
      effort: statsOf(main.id, 'effort'),
      abilities: abilitiesOf(main.id),
      ...movesOf(main.id),
      items: itemsOf(main.id),
      forms: formsOf(row.id),
      evolution: evolutionNode(evolutionRoot(row)),
      places: placesOf(row.id),
    })
  }

  const numerically = (a, b) => Number(a) - Number(b)
  const moveText = latestTexts('move_flavor_text', 'move_id')
  const moveRows = keyBy(table('moves'), 'id')
  const damageClasses = keyBy(table('move_damage_classes'), 'id')
  const numberOrNull = (value) => (value === '' ? null : Number(value))
  const moves = Object.fromEntries(
    [...usedMoves].sort(numerically).map((id) => {
      const row = must(moveRows.get(id), `move ${id}`)
      const text = moveText(id)
      if (!text) countFallback('move text', `none (${row.identifier})`)
      return [
        id,
        {
          name: moveName(id),
          type: typeName(row.type_id),
          kind: damageClasses.get(row.damage_class_id).identifier,
          power: numberOrNull(row.power),
          accuracy: numberOrNull(row.accuracy),
          pp: numberOrNull(row.pp),
          text: text ?? '',
        },
      ]
    }),
  )

  const abilityName = translator('ability name', 'ability_names', 'ability_id')
  const abilityText = latestTexts('ability_flavor_text', 'ability_id')
  const abilities = Object.fromEntries(
    [...usedAbilities].sort(numerically).map((id) => {
      const own = labels.ABILITIES[id]
      if (own?.name) countFallback('ability name', 'translated by hand')
      const text = abilityText(id)
      if (!text) countFallback('ability text', 'translated by hand')
      return [
        id,
        {
          name: own?.name ?? abilityName(id),
          text: text ?? must(own?.text, `text of ability ${id}`),
        },
      ]
    }),
  )

  const sources = Map.groupBy(usedPlaces, (id) => placeNames.get(id).source)
  const coverage = Object.fromEntries([...sources].map(([source, ids]) => [source, ids.length]))
  const untranslated = (sources.get('english') ?? []).map((id) => placeNames.get(id).name)
  return { index, details, moves, abilities, coverage, untranslated }
}

function write(name, value) {
  const text = JSON.stringify(value)
  writeFileSync(join(OUTPUT, name), text)
  return Buffer.byteLength(text)
}

const data = withSource(process.argv[2], build)
if (data.index.length !== SPECIES_COUNT) throw new Error(`Only ${data.index.length} species`)

mkdirSync(join(OUTPUT, 'p'), { recursive: true })
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`
const indexSize = write('index.json', data.index)
const movesSize = write('moves.json', data.moves)
const abilitiesSize = write('abilities.json', data.abilities)
const detailSizes = data.details
  .map((detail) => write(`p/${detail.id}.json`, detail))
  .sort((a, b) => a - b)
const detailsSize = detailSizes.reduce((sum, size) => sum + size, 0)

console.log(`Source: PokeAPI ${process.argv[2] ?? COMMIT}`)
console.log(
  `index.json      ${kb(indexSize)}, gzip ${kb(gzipSync(JSON.stringify(data.index)).length)}`,
)
console.log(`moves.json      ${kb(movesSize)}`)
console.log(`abilities.json  ${kb(abilitiesSize)}`)
console.log(
  `p/*.json        ${kb(detailsSize)}, median ${kb(detailSizes[SPECIES_COUNT >> 1])}, largest ${kb(detailSizes.at(-1))}`,
)
console.log(`Total           ${kb(indexSize + movesSize + abilitiesSize + detailsSize)}`)
console.log('Fields without Spanish in the source (habitats, growth and games are always ours):')
for (const [kind, count] of [...fallbacks].sort()) console.log(`  ${kind}: ${count}`)
if (fallbacks.size === 0) console.log('  none')
console.log(`Place names: ${JSON.stringify(data.coverage)}`, data.untranslated.join('; '))
