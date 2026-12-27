// Makes the forms that nobody has modelled, out of the models that we have, and keeps them:
// public/models/forged/<id>.glb and public/data/forged-models.json. Needs Blender.
//
//   node scripts/forge/build.mjs 10094,10281      those
//   node scripts/forge/build.mjs all
//
// A recipe is named after the id of its form, and says out of which model in its line `# base:`.
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { compress, readGlb, writeGlb } from '../models/glb.mjs'

const BOOK = 'public/data/forged-models.json'
const KEPT = 'public/models/forged'
const WORK = '.playwright-mcp/forge/work'
const BLENDER = process.env.BLENDER ?? 'blender'

const known = readdirSync(import.meta.dirname)
  .filter((name) => /^\d+\.py$/.test(name))
  .map((name) => parseInt(name, 10))
const asked = process.argv[2] ?? 'all'
const ids = asked === 'all' ? known : asked.split(',').map(Number)
const read = () => {
  try {
    return JSON.parse(readFileSync(BOOK, 'utf8'))
  } catch {
    return {}
  }
}
const book = read()
mkdirSync(KEPT, { recursive: true })
mkdirSync(WORK, { recursive: true })
const models = ['models', 'form-models', 'painted-models'].map((name) =>
  JSON.parse(readFileSync(`public/data/${name}.json`, 'utf8')),
)
const run = promisify(execFile)

/** The file of a base: ours, or a copy of the one of the collection */
async function baseOf(id) {
  const { url } = models.map((one) => one[id]).find(Boolean)
  if (url.startsWith('/')) return resolve(`public${url}`)
  const copy = resolve(WORK, `base-${id}.glb`)
  if (!existsSync(copy)) {
    const answer = await fetch(url)
    if (!answer.ok) throw new Error(`${url}: ${answer.status}`)
    writeFileSync(copy, Buffer.from(await answer.arrayBuffer()))
  }
  return copy
}

async function make(id) {
  const recipe = join(import.meta.dirname, `${id}.py`)
  const base = /^# base: (\d+)$/m.exec(readFileSync(recipe, 'utf8'))[1]
  const raw = resolve(WORK, `${id}.glb`)
  const said = await run(
    BLENDER,
    ['-b', '--factory-startup', '--python-exit-code', '1', '-P', recipe, '--'].concat(
      await baseOf(base),
      raw,
      resolve(WORK, String(id)),
    ),
    { maxBuffer: 1e8 },
  )
  if (process.env.WORDS) console.log(said.stdout, said.stderr)
  const document = await readGlb(raw)
  await compress(document)
  const file = join(KEPT, `${id}.glb`)
  writeFileSync(file, await writeGlb(document))
  const clip = document.getRoot().listAnimations()[0]?.getName()
  book[id] = { url: `/models/forged/${id}.glb`, bytes: statSync(file).size, ...(clip && { clip }) }
  console.log(id, `${Math.round(book[id].bytes / 1024)} KB`, clip ?? 'still')
}

// A few at a time: each one is a whole Blender
let failed = 0
const waiting = [...ids]
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let id = waiting.shift(); id; id = waiting.shift()) {
      await make(id).catch((error) => {
        failed++
        const told = `${error.stdout ?? ''}${error.stderr ?? ''}`
        console.error(id, told.slice(told.indexOf('Traceback')).slice(0, 1500) || error)
      })
    }
  }),
)
writeFileSync(BOOK, `${JSON.stringify(book)}\n`)
process.exitCode = failed ? 1 : 0
