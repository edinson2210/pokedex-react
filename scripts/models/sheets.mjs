// Contact sheets to review the models by eye. They go to .playwright-mcp/models, out of git.
//   node scripts/models/sheets.mjs source [ids]   files as they come, with the reviewed turn and clip
//   node scripts/models/sheets.mjs book [ids]     what models.json points at
//   node scripts/models/sheets.mjs loops [ids]    six moments of the clips of models.json
//   node scripts/models/sheets.mjs clips [ids]    six moments of the clip that looks like an idle
//   node scripts/models/sheets.mjs sides [ids]    source from four sides
// ids: 1,4,25-30. Options: --shiny for the shiny files, --all for every clip of the file, --size=400 for bigger
// cells, --name=x to name the images.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CACHE, CDN, download, inParallel, listModels, readTree } from './source.mjs'
import { openStudio } from './studio.mjs'

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))
const json = (path) => JSON.parse(readFileSync(root(path), 'utf8'))
const FOLDER = root('.playwright-mcp/models')
const DECISIONS = 'scripts/models/decisions.json'

const words = process.argv.slice(2)
const option = (name) =>
  words.find((word) => word.startsWith(`--${name}`))?.replace(/^--[a-z]+=?/, '')
const [what = 'source', list] = words.filter((word) => !word.startsWith('--'))
const kind = option('shiny') === undefined ? 'regular' : 'shiny'
const wanted = list?.split(',').flatMap((part) => {
  const [from, to = from] = part.split('-').map(Number)
  return Array.from({ length: to - from + 1 }, (_, at) => from + at)
})
/** Parts of a clip, enough to see it jump, walk away or fall */
const MOMENTS = [0, 0.17, 0.33, 0.5, 0.67, 0.83]
const chosen = (id) => !wanted || wanted.includes(id)

const models = listModels(await readTree())
const names = new Map(json('public/data/index.json').map((one) => [one.id, one.name]))
const decisions = existsSync(root(DECISIONS)) ? json(DECISIONS) : {}
const label = (id) => `${id} ${names.get(id)}`

const cells = what === 'book' || what === 'loops' ? bookCells() : await sourceCells()
const columns = { clips: 12, loops: 12 }[what] ?? 8
const size = Number(option('size') ?? { clips: 130, loops: 130, sides: 180 }[what] ?? 200)
const perSheet = columns * Math.max(1, Math.floor(1250 / size))
const title = option('name') ?? `${what}${kind === 'shiny' ? '-shiny' : ''}`

mkdirSync(FOLDER, { recursive: true })
const studio = await openStudio({ source: CACHE, public: root('public') })
try {
  for (let at = 0; at < cells.length; at += perSheet) {
    const { image, problems } = await studio.draw(cells.slice(at, at + perSheet), { columns, size })
    const file = join(FOLDER, `${title}-${String(at / perSheet + 1).padStart(2, '0')}.jpg`)
    writeFileSync(file, image)
    console.log(file, ...problems)
  }
} finally {
  await studio.close()
}

async function sourceCells() {
  const ids = [...models.keys()].filter((id) => models.get(id)[kind] && chosen(id))
  await inParallel(ids, 12, (id) => download(models.get(id)[kind]))
  return ids.flatMap((id) => {
    const { path } = models.get(id)[kind]
    const { clip, turn } = decisions[id] ?? {}
    const cell = { url: `/source/${path}`, label: label(id), turn }
    if (what === 'sides')
      return [0, 1, 2, 3].map((side) => ({ ...cell, clip, from: (side * Math.PI) / 2 }))
    if (what !== 'clips') return [{ ...cell, clip }]
    const clips = clipsOf(join(CACHE, path))
    const likely =
      [/defaultwait/i, /waitA/i, /idle|idol/i]
        .map((usual) => clips.filter((name) => usual.test(name)))
        .find((found) => found.length) ?? []
    const shown = option('all') === undefined && likely.length ? likely.slice(0, 1) : clips
    return shown.flatMap((name) =>
      MOMENTS.map((time) => ({ ...cell, clip: name, time, note: name.slice(-26) })),
    )
  })
}

function bookCells() {
  const book = Object.entries(json('public/data/models.json'))
  return book.flatMap(([id, { url, clip, turn, shiny }]) => {
    const shown = kind === 'shiny' ? shiny?.url : url
    if (!shown || !chosen(Number(id))) return []
    const remote = shown.startsWith(CDN)
    const from = remote ? `/source/${shown.slice(CDN.length)}` : `/public${shown}`
    const cell = { url: from, label: `${label(Number(id))}${remote ? '' : ' *'}`, clip, turn }
    if (what === 'book') return [cell]
    return clip ? MOMENTS.map((time) => ({ ...cell, time })) : []
  })
}

/** Names of the clips of a .glb: its first chunk is a JSON */
function clipsOf(file) {
  const bytes = readFileSync(file)
  const { animations = [] } = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
  return animations.map((clip) => clip.name)
}
