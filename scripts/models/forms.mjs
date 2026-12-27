// The forms of the species (megas, gigamax, regional ones...): which file of the collection is each.
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { listModels } from './source.mjs'

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))
const json = (path) => JSON.parse(readFileSync(root(path), 'utf8'))

/** PokeAPI gives numbers over ten thousand to everything that is not a species */
export const isForm = (id) => Number(id) > 10_000

/** Every form of the Pokedex by its number, with the number of its species */
export function readForms() {
  const forms = readdirSync(root('public/data/p')).flatMap((name) => {
    const { id: species, forms = [] } = json(`public/data/p/${name}`)
    return forms.map((form) => [form.id, { ...form, species }])
  })
  return new Map(forms.sort(([a], [b]) => a - b))
}

/**
 * The files of the forms that have one, from the git tree of the collection. Their names say little
 * and some are wrong, so forms.json tells them one by one, after comparing each with its picture:
 * { file, shiny? } or { species } when the model of the species is already this form.
 */
export function listForms(tree, mapping, species = listModels(tree)) {
  const blobs = new Map(tree.filter(({ type }) => type === 'blob').map((one) => [one.path, one]))
  const find = (id, name) => {
    const found = blobs.get(`models/opt/${name}.glb`)
    if (!found) throw new Error(`${id}: the collection has no ${name}`)
    const { path, size, sha } = found
    return { path, size, sha }
  }
  return new Map(
    Object.entries(mapping).map(([id, { file, shiny, species: same }]) => {
      if (same) return [Number(id), { ...species.get(same), species: same }]
      return [Number(id), { regular: find(id, file), ...(shiny && { shiny: find(id, shiny) }) }]
    }),
  )
}

export const readMapping = () => json('scripts/models/forms.json')

/** All that the sheets need to show the species or, with `forms`, their forms */
export function readSet(tree, forms) {
  const name = forms ? 'form-' : ''
  const set = {
    decisions: json(`scripts/models/${name}decisions.json`),
    book: `data/${name}models.json`,
    folder: root(`.playwright-mcp/${forms ? 'forms' : 'models'}`),
  }
  if (!forms) {
    const info = new Map(json('public/data/index.json').map((one) => [one.id, one]))
    return { ...set, info, models: listModels(tree) }
  }
  const mapping = readMapping()
  const info = readForms()
  for (const [id, form] of info) info.set(id, { ...form, name: form.slug })
  // Those that are the model of their species are decided there
  const same = json('scripts/models/decisions.json')
  for (const [id, { species }] of Object.entries(mapping))
    if (species && same[species]) set.decisions[id] = same[species]
  return { ...set, info, models: listForms(tree, mapping) }
}
