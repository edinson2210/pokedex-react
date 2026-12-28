// How the voice of the phone, which reads Spanish, has to be told each name: they are English ones.
// said.txt has them in the order of the Pokedex, 25 in each line, with _ for a space.
//   node scripts/data/said.mjs        writes public/data/said.json, without those read as written
import { readFileSync, writeFileSync } from 'node:fs'

const at = (path) => new URL(path, import.meta.url)
export const readSaid = () =>
  readFileSync(at('said.txt'), 'utf8')
    .trim()
    .split(/\s+/)
    .map((name) => name.replaceAll('_', ' '))

if (process.argv[1]?.endsWith('said.mjs')) {
  const index = JSON.parse(readFileSync(at('../../public/data/index.json'), 'utf8'))
  const said = readSaid()
  if (said.length !== index.length) throw new Error(`${said.length} for ${index.length} names`)
  const book = Object.fromEntries(
    index.flatMap(({ id, name }, n) => (name === said[n] ? [] : [[id, said[n]]])),
  )
  writeFileSync(at('../../public/data/said.json'), `${JSON.stringify(book)}\n`)
  console.log(Object.keys(book).length, 'names written')
}
