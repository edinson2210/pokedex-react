// node scripts/paint/run.mjs <ids of the recipes> <folder of the colourless files> <folder for the results>
import { writeFileSync } from 'node:fs'
import { paint } from './paint.mjs'

const [ids, from, to] = process.argv.slice(2)
for (const id of ids.split(',')) {
  const { default: recipe } = await import(`./recipes/${id}.mjs`)
  const bytes = await paint(recipe, `${from}/${recipe.file}.glb`)
  writeFileSync(`${to}/${id}.glb`, bytes)
  console.log(id, `${Math.round(bytes.length / 1024)} KB`)
}
