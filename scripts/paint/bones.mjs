// The skeleton of a file, with the place of each bone in heights of the model: node scripts/paint/bones.mjs <file> [filter]
import { Vector3 } from 'three'
import { readGlb } from '../models/glb.mjs'

const [file, filter = '.'] = process.argv.slice(2)
const root = (await readGlb(file)).getRoot()
const joints = new Set(root.listSkins().flatMap((skin) => skin.listJoints()))
const place = (node) => new Vector3().setFromMatrixPosition({ elements: node.getWorldMatrix() })
const all = [...joints].map(place)
const tall = Math.max(...all.map((p) => p.y))
for (const joint of joints) {
  if (!new RegExp(filter, 'i').test(joint.getName())) continue
  let depth = 0
  for (let up = joint.getParentNode(); up && joints.has(up); up = up.getParentNode()) depth++
  const at = place(joint)
    .toArray()
    .map((n) => (n / tall).toFixed(2))
  console.log(`${' '.repeat(depth)}${joint.getName()} ${at.join(' ')}`)
}
