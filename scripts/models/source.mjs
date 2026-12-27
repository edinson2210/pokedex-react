// The third party collection of models: which files it has, and a local copy of them.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const REPOSITORY = 'Pokemon-3D-api/assets'
/** Pinned so that two runs give the same files. Change it to bring newer models, and look at them all again. */
export const COMMIT = 'a363e1b8e30102bdb8ec295f27644b867366aa8e'
export const CDN = `https://cdn.jsdelivr.net/gh/${REPOSITORY}@${COMMIT}/`
const TREE = `https://api.github.com/repos/${REPOSITORY}/git/trees/${COMMIT}?recursive=1`
export const SPECIES = 1025

/** Kept between runs: it is half a gigabyte. The system empties it on its own. */
export const CACHE = join(tmpdir(), `pokedex-models-${COMMIT.slice(0, 8)}`)

/**
 * The files of the collection that belong to a species, from its git tree. Its own JSON is not
 * used because it names files that do not exist. Three species only have a file for each sex
 * ("521-F", "521-M"): theirs is the male, as in the pictures of the Pokedex.
 */
export function listModels(tree) {
  const models = new Map()
  for (const { type, path, size, sha } of tree) {
    const [, kind, number] = /^models\/opt\/(regular|shiny)\/(\d+)(?:-M)?\.glb$/.exec(path) ?? []
    const id = Number(number)
    if (type !== 'blob' || !id || id > SPECIES) continue
    if (path.includes('-M') && models.get(id)?.[kind]) continue
    models.set(id, { ...models.get(id), [kind]: { path, size, sha } })
  }
  return new Map([...models].filter(([, model]) => model.regular).sort(([a], [b]) => a - b))
}

export async function readTree() {
  const file = join(CACHE, 'tree.json')
  if (!existsSync(file)) {
    const response = await fetch(TREE)
    if (!response.ok) throw new Error(`${TREE} answered ${response.status}`)
    const { tree, truncated } = await response.json()
    if (truncated) throw new Error('GitHub did not give the whole tree')
    save(file, JSON.stringify(tree))
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}

/** Path of the local copy of a file, downloading it only the first time. It is only read as data. */
export async function download({ path, sha }) {
  const file = join(CACHE, path)
  if (existsSync(file)) return file
  const response = await fetch(CDN + path)
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  if (gitHash(bytes) !== sha) throw new Error(`${path} is not the file of the commit`)
  save(file, bytes)
  return file
}

export const gitHash = (bytes) =>
  createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')

/** Moved into place at the end, so that an interrupted run does not leave half a file */
function save(file, content) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(`${file}.part`, content)
  renameSync(`${file}.part`, file)
}

/** Runs `work` over the items, a few at a time, and gives the results in order */
export async function inParallel(items, limit, work) {
  const results = []
  let next = 0
  const lane = async () => {
    while (next < items.length) {
      const at = next++
      results[at] = await work(items[at], at)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane))
  return results
}
