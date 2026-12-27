// Brings the colourless files and the official pictures: node scripts/paint/fetch.mjs <folder> 99:81:00 569:81:00 ...
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const COMMIT = '27703273836f38f0e185976d955b1fbfb15448af'
const MODELS = `https://raw.githubusercontent.com/Lilothestitch16/Pokemon-HOME-GLB-Models/${COMMIT}/`
const PICTURES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/'
const LAST = [151, 251, 386, 493, 649, 721, 809, 905, 1025]

const [folder, ...wanted] = process.argv.slice(2)
mkdirSync(folder, { recursive: true })
const save = async (name, url) => {
  if (existsSync(`${folder}/${name}`)) return true
  const answer = await fetch(url)
  if (answer.ok) writeFileSync(`${folder}/${name}`, Buffer.from(await answer.arrayBuffer()))
  return answer.ok
}
for (const one of wanted) {
  // species:form:variant[:id of the picture]
  const [species, form = '00', variant = '00', picture] = one.split(':')
  const file = `pm${species.padStart(4, '0')}_${form}_${variant}`
  const generation = LAST.findIndex((last) => Number(species) <= last) + 1
  const { forms } = JSON.parse(readFileSync(`public/data/p/${species}.json`, 'utf8'))
  const id = picture ?? forms.find(({ slug }) => slug.endsWith('gmax'))?.id ?? species
  const model = await save(
    `${file}.glb`,
    `${MODELS}Pokemon%20(Generation%20${generation})/${file}.glb`,
  )
  const home = await save(`${id}.png`, `${PICTURES}home/${id}.png`)
  if (!home) await save(`${id}.png`, `${PICTURES}official-artwork/${id}.png`)
  console.log(file, id, model ? '' : 'NO MODEL', home ? '' : 'artwork only')
}
