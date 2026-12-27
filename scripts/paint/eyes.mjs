// Where the eyes and mouths of a file are, and the view to look at them with grids.mjs:
// node scripts/paint/eyes.mjs <folder> <file>...
import { readGlb } from '../models/glb.mjs'
import { measure, partsOf } from './paint.mjs'

const [folder, ...files] = process.argv.slice(2)
const views = []
for (const file of files) {
  const parts = partsOf(await readGlb(`${folder}/${file}.glb`))
  measure(parts)
  const range = (list) => [Math.min(...list), Math.max(...list)]
  const show = (list) =>
    range(list)
      .map((n) => n.toFixed(3))
      .join('..')
  const found = parts.filter(({ material }) => /eye|mouth/i.test(material))
  for (const { material, at } of found)
    console.log(
      file,
      material,
      'x',
      show(at.map((p) => p.x)),
      'y',
      show(at.map((p) => p.y)),
      'z',
      show(at.map((p) => p.z)),
    )
  const eyes = found.filter(({ material }) => /eye/i.test(material))
  if (eyes.length === 0) continue
  const all = eyes.flatMap(({ at }) => at)
  const normals = eyes.flatMap(({ normal }) => normal)
  const mean = (list) => list.reduce((sum, n) => sum + Math.abs(n), 0) / list.length
  const ways = {
    front: mean(normals.map((n) => n.z)),
    side: mean(normals.map((n) => n.x)),
    top: mean(normals.map((n) => n.y)),
  }
  const way = Object.keys(ways).reduce((a, b) => (ways[b] > ways[a] ? b : a))
  const [x, y, z] = ['x', 'y', 'z'].map((axis) => range(all.map((p) => p[axis])))
  const middle = ([a, b]) => ((a + b) / 2).toFixed(3)
  const span = ([a, b]) => b - a
  const at = {
    front: [middle(x), middle(y)],
    side: [(-middle(z)).toFixed(3), middle(y)],
    top: [middle(x), (-middle(z)).toFixed(3)],
  }[way]
  const size =
    {
      front: Math.max(span(x), span(y)),
      side: Math.max(span(z), span(y)),
      top: Math.max(span(x), span(z)),
    }[way] * 1.7
  views.push(`/${folder}/${file}.glb|${way}|${at}|${size.toFixed(3)}`)
}
console.log(`VIEWS="${views.join(';')}"`)
