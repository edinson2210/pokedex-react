// Writes public/data/models.json and our copies in public/models. Run it with `pnpm models`.
// What is used, and how, is decided by eye in decisions.json: see README.md.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { checkBook, makeEntry } from './book.mjs'
import { download, inParallel, listModels, readTree } from './source.mjs'

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))
const FOLDER = root('public/models')
const decisions = JSON.parse(readFileSync(root('scripts/models/decisions.json'), 'utf8'))
/** `pnpm models 25,133` makes only those again, to try a decision quickly */
const only = process.argv[2]?.split(',')

const models = listModels(await readTree())
const old = only ? JSON.parse(readFileSync(root('public/data/models.json'), 'utf8')) : {}
const chosen = [...models].filter(([id]) => !only || only.includes(String(id)))
mkdirSync(FOLDER, { recursive: true })

const failed = []
const entries = await inParallel(chosen, 6, async ([id, files]) => {
  const decision = decisions[id] ?? {}
  const save = (name, bytes) => writeFileSync(`${FOLDER}/${name}`, bytes)
  try {
    return [id, await makeEntry(id, files, decision, download, save)]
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
const problems = checkBook(book, (url) => readFileSync(root(`public${url}`)).length)
writeFileSync(root('public/data/models.json'), `${JSON.stringify(book)}\n`)

const all = Object.values(book)
const files = all.flatMap((one) => [one, one.shiny]).filter((one) => one?.url.startsWith('/'))
const used = new Set(files.map(({ url }) => url.replace('/models/', '')))
const unused = readdirSync(FOLDER).filter((name) => !used.has(name))
if (unused.length) problems.push(`Delete these files, nothing uses them: ${unused.join(' ')}`)
const megabytes = files.reduce((sum, { bytes }) => sum + bytes, 0) / 1e6
const heaviest = files.toSorted((a, b) => b.bytes - a.bytes)[0]
console.log(`${all.length} models, ${all.filter((one) => one.clip).length} with a clip`)
console.log(
  `${files.length} copies, ${megabytes.toFixed(1)} MB, heaviest ${JSON.stringify(heaviest)}`,
)
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
