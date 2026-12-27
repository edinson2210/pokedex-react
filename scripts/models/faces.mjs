// Sheets of faces next to the official pictures, drawn by the code of the running app (`pnpm dev`),
// because its materials decide how eyes look. They go to .playwright-mcp/eyes, out of git.
//   node scripts/models/faces.mjs [ids]           picture, front and three quarters of each face
//   node scripts/models/faces.mjs [ids] --body    the same, of the whole body
// ids: 1,4,25-30, or 10034 for a form, or --forms for all of them. Those go to .playwright-mcp/forms.
// Options: --shiny for the shiny files, --app=http://localhost:5173, --size=200, --columns=9, --name=x to
// name the images, --before=folder with an older `models` and `data` to see both, --look=x,y,half to
// point the camera by hand (parts of the body).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isForm, readSet } from './forms.mjs'
import { CACHE, CDN, download, inParallel, readTree } from './source.mjs'
import { openStudio } from './studio.mjs'

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))
const json = (path) => JSON.parse(readFileSync(path, 'utf8'))
const PICTURES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/'

const words = process.argv.slice(2)
const option = (name) =>
  words.find((word) => word.split('=')[0] === `--${name}`)?.replace(/^--[a-z]+=?/, '')
const list = words.find((word) => !word.startsWith('--'))
const wanted = list?.split(',').flatMap((part) => {
  const [from, to = from] = part.split('-').map(Number)
  return Array.from({ length: to - from + 1 }, (_, at) => from + at)
})
const shiny = option('shiny') !== undefined
const body = option('body') !== undefined
const before = option('before')
const look = option('look')?.split(',').map(Number)
const size = Number(option('size') ?? 200)
const columns = Number(option('columns') ?? 9)
const app = option('app') ?? 'http://localhost:5173'

const forms = option('forms') !== undefined || (wanted?.some(isForm) ?? false)
const { models, info, book } = readSet(await readTree(), forms)
const folder = root(`.playwright-mcp/${forms ? 'forms' : 'eyes'}`)
const now = json(root(`public/${book}`))
const old = before ? json(join(before, book)) : {}
const ids = Object.keys({ ...old, ...now })
  .map(Number)
  .filter((id) => (!wanted || wanted.includes(id)) && (!shiny || (now[id] ?? old[id]).shiny))

await inParallel(ids, 12, async (id) => {
  const { regular, shiny: other } = models.get(id)
  await download(shiny ? other : regular)
  await savePicture(id)
})

const kinds = before ? ['before', 'public'] : ['public']
const perSpecies = 1 + 2 * kinds.length
const cells = ids.flatMap((id) => {
  const { name, height, types } = info.get(id)
  const label = `${id} ${name}`
  const views = kinds.flatMap((from) => {
    const entry = (from === 'before' ? old : now)[id]
    const url = entry && placeOf(shiny ? entry.shiny?.url : entry.url, from)
    return [0, body ? 1.2 : 0.65].map((side) => ({
      url,
      entry,
      height,
      types,
      look,
      body,
      from: side,
      label: kinds.length > 1 ? { before: 'before', public: 'after' }[from] : '',
    }))
  })
  return [{ picture: `home/${id}.png`, label }, ...views]
})

mkdirSync(folder, { recursive: true })
const perSheet =
  Math.max(1, Math.floor(1600 / size)) * Math.floor(columns / perSpecies) * perSpecies
const folders = { source: CACHE, public: root('public'), home: join(CACHE, 'home') }
// Any file of the app will do: its own page would start drawing too
const studio = await openStudio(
  { ...folders, ...(before && { before }) },
  `${app}/data/models.json`,
)
const title = `${option('name') ?? 'faces'}${shiny ? '-shiny' : ''}`
try {
  for (let at = 0; at < cells.length; at += perSheet) {
    const { image, problems } = await studio.draw(cells.slice(at, at + perSheet), { columns, size })
    const file = join(folder, `${title}-${String(at / perSheet + 1).padStart(2, '0')}.jpg`)
    writeFileSync(file, image)
    console.log(file, ...problems)
  }
} finally {
  await studio.close()
}

function placeOf(url, from) {
  if (url?.startsWith(CDN)) return `source/${url.slice(CDN.length)}`
  return url && `${from}${url}`
}

async function savePicture(id) {
  const file = join(CACHE, 'home', `${id}.png`)
  if (existsSync(file)) return
  let response = await fetch(`${PICTURES}home/${id}.png`)
  if (!response.ok) response = await fetch(`${PICTURES}official-artwork/${id}.png`)
  if (!response.ok) return
  mkdirSync(join(CACHE, 'home'), { recursive: true })
  writeFileSync(file, Buffer.from(await response.arrayBuffer()))
}
