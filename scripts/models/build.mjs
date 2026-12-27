// Writes public/data/models.json, public/data/form-models.json and our copies in public/models. Run
// it with `pnpm models`. What is used, and how, is decided by eye in decisions.json and
// form-decisions.json, and which file is each form in forms.json: see README.md.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { checkBook, makeEntry } from './book.mjs'
import { isForm, listForms, readForms, readMapping } from './forms.mjs'
import { download, inParallel, listModels, readTree } from './source.mjs'

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))
const json = (path) => JSON.parse(readFileSync(root(path), 'utf8'))
/** `pnpm models 25,10034` makes only those again, to try a decision quickly */
const only = process.argv[2]?.split(',')
const problems = []

const tree = await readTree()
const species = listModels(tree)
const mapping = readMapping()
const book = await makeBook({
  models: species,
  decisions: 'scripts/models/decisions.json',
  file: 'public/data/models.json',
  folder: 'public/models',
})
await makeBook({
  models: listForms(tree, mapping, species),
  decisions: 'scripts/models/form-decisions.json',
  file: 'public/data/form-models.json',
  folder: 'public/models/forms',
  forms: readForms(),
  same: (id) => mapping[id].species && (book[mapping[id].species] ?? null),
})
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

/**
 * Makes the entries of all the models, or of those asked for, and writes their book. With `same`, a
 * function that gives the entry of another book when it is the model of its species.
 */
async function makeBook({ models, decisions, file, folder, forms, same = () => undefined }) {
  const decided = json(decisions)
  const old = only && existsSync(root(file)) ? json(file) : {}
  const chosen = [...models].filter(([id]) => !only || only.includes(String(id)))
  if (only && chosen.length === 0 && !only.some((id) => isForm(id) === Boolean(forms))) return old
  mkdirSync(root(folder), { recursive: true })

  const failed = []
  const save = (place, bytes) => writeFileSync(root(`public/${place}`), bytes)
  const entries = await inParallel(chosen, 6, async ([id, files]) => {
    try {
      const entry = same(id)
      return [
        id,
        entry === undefined ? await makeEntry(id, files, decided[id] ?? {}, download, save) : entry,
      ]
    } catch (error) {
      failed.push(`${id}: ${error.message}`)
      return [id, null]
    }
  })
  if (failed.length) {
    console.error(failed.join('\n'))
    process.exit(1)
  }

  const book = { ...old }
  for (const [id, entry] of entries) {
    if (entry) book[id] = entry
    else delete book[id]
  }
  problems.push(...checkBook(book, (url) => readFileSync(root(`public${url}`)).length, forms))
  writeFileSync(root(file), `${JSON.stringify(book)}\n`)

  const all = Object.values(book)
  const place = `${folder.replace('public', '')}/`
  const files = all.flatMap((one) => [one, one.shiny]).filter((one) => one?.url.startsWith(place))
  const used = new Set(files.map(({ url }) => url.replace(place, '')))
  const unused = readdirSync(root(folder)).filter(
    (name) => name.endsWith('.glb') && !used.has(name),
  )
  if (unused.length)
    problems.push(`Delete these files of ${folder}, nothing uses them: ${unused.join(' ')}`)
  const megabytes = files.reduce((sum, { bytes }) => sum + bytes, 0) / 1e6
  const heaviest = files.toSorted((a, b) => b.bytes - a.bytes)[0]
  console.log(`${file}: ${all.length} models, ${all.filter((one) => one.clip).length} with a clip`)
  console.log(
    `${files.length} copies, ${megabytes.toFixed(1)} MB, heaviest ${JSON.stringify(heaviest)}`,
  )
  return book
}
