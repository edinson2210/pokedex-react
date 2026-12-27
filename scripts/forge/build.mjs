// Makes the forms that nobody has modelled, out of the models that we have, and keeps them:
// public/models/forged/<id>.glb and public/data/forged-models.json. Needs Blender.
//
//   node scripts/forge/build.mjs 10094,10281      those
//   node scripts/forge/build.mjs all
//
// A recipe is named after the id of its form. BASES says out of which model.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { compress, readGlb, writeGlb } from '../models/glb.mjs'

const BASES = { 10094: '25', 10281: '149' }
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
for (const id of ids) {
  const base = JSON.parse(readFileSync('public/data/models.json', 'utf8'))[BASES[id]]
  const raw = resolve(WORK, `${id}.glb`)
  const words = execFileSync(
    BLENDER,
    [
      '-b',
      '--factory-startup',
      '--python-exit-code',
      '1',
      '-P',
      join(import.meta.dirname, `${id}.py`),
      '--',
    ].concat(resolve(`public${base.url}`), raw, resolve(WORK, String(id))),
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  )
  if (process.env.WORDS) console.log(words)
  const document = await readGlb(raw)
  await compress(document)
  const file = join(KEPT, `${id}.glb`)
  writeFileSync(file, await writeGlb(document))
  const clip = document.getRoot().listAnimations()[0]?.getName()
  book[id] = { url: `/models/forged/${id}.glb`, bytes: statSync(file).size, ...(clip && { clip }) }
  console.log(id, `${Math.round(book[id].bytes / 1024)} KB`, clip ?? 'still')
}
writeFileSync(BOOK, `${JSON.stringify(book)}\n`)
