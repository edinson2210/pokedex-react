// Paints models and keeps them: public/models/painted/<id>.glb and public/data/painted-models.json.
//
//   node scripts/paint/run.mjs 10202,850          those, into .playwright-mcp/paint, to look at them
//   node scripts/paint/run.mjs all --keep         every recipe, into public
//
// A recipe is named after the id of its species or form. The colourless files are brought by
// fetch.mjs to .playwright-mcp/paint/src.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { paint } from './paint.mjs'

const SOURCE = '.playwright-mcp/paint/src'
const [asked, keep] = process.argv.slice(2)
if (keep && asked !== 'all') throw new Error('The book is written whole: use all')
const known = readdirSync(new URL('./recipes/', import.meta.url)).map((name) => parseInt(name, 10))
const ids = (asked === 'all' ? known : asked.split(',').map(Number)).toSorted((a, b) => a - b)
const folder = keep ? 'public/models/painted' : '.playwright-mcp/paint'
mkdirSync(folder, { recursive: true })
const book = {}
for (const id of ids) {
  const { default: recipe } = await import(`./recipes/${id}.mjs`)
  const bytes = await paint(recipe, `${SOURCE}/${recipe.file}.glb`)
  writeFileSync(`${folder}/${id}.glb`, bytes)
  // turn: radians for the app to turn it, when its best side is not the front
  const { turn } = recipe
  book[id] = { url: `/models/painted/${id}.glb`, bytes: bytes.length, ...(turn && { turn }) }
  console.log(id, `${Math.round(bytes.length / 1024)} KB`)
}
if (keep) writeFileSync('public/data/painted-models.json', `${JSON.stringify(book)}\n`)
