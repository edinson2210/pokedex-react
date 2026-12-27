// A sheet to measure a base: its official picture, and four sides of it with rulers in heights.
//   node scripts/forge/study.mjs <base.glb> <picture> <sheet.jpg> [width of the view, 1.6]
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'

const [base, picture, sheet, wide = '1.6'] = process.argv.slice(2)
const S = 800
const raw = join(tmpdir(), `forge-${process.pid}`)
const args = ['-b', '--factory-startup', '-P', join(import.meta.dirname, 'study.py'), '--']
const said = execFileSync('blender', [...args, base, raw, wide], { encoding: 'utf8' })
console.log(
  said
    .split('\n')
    .filter((line) => line.startsWith('PART'))
    .join('\n'),
)
const W = Number(wide)
const step = W > 2.4 ? 0.2 : 0.1
const rulers = (across, up, from) => {
  const lines = []
  for (let k = -30; k <= 30; k++) {
    const at = k * step
    const x = S / 2 + (at / W) * S * across
    const y = S / 2 - ((at - from) / W) * S
    const strong = k % 5 === 0 ? 0.75 : 0.28
    lines.push(`<path d="M${x} 0V${S}M0 ${y}H${S}" stroke="#d00" stroke-opacity="${strong}"/>`)
    lines.push(`<text x="${x + 2}" y="12" font-size="13" fill="#00c">${at.toFixed(1)}</text>`)
    lines.push(`<text x="2" y="${y - 2}" font-size="13" fill="#070">${(at * up).toFixed(1)}</text>`)
  }
  return Buffer.from(`<svg width="${S}" height="${S}" font-family="Arial">${lines.join('')}</svg>`)
}
const RULERS = {
  front: rulers(1, 1, 0.5),
  side: rulers(1, 1, 0.5),
  back: rulers(-1, 1, 0.5),
  top: rulers(1, 1, 0),
}
const cells = [
  {
    input: await sharp(picture)
      .flatten({ background: '#dde' })
      .resize(S, S, { fit: 'contain' })
      .toBuffer(),
    left: 0,
    top: 0,
  },
]
let n = 1
for (const [view, input] of Object.entries(RULERS)) {
  const drawn = await sharp(`${raw}-${view}.png`)
    .flatten({ background: '#ddd' })
    .modulate({ brightness: 1.5 })
    .toBuffer()
  cells.push({ input: drawn, left: n * S, top: 0 }, { input, left: n * S, top: 0 })
  n++
}
await sharp({ create: { width: S * 5, height: S, channels: 3, background: '#fff' } })
  .composite(cells)
  .jpeg({ quality: 88 })
  .toFile(sheet)
