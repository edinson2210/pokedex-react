// Comfey
import { eye, line, mix } from '../paint.mjs'

const RING = 0.165
const HEAD = (128 * Math.PI) / 180
const FLOWERS = { Body02: '#ff5a3c', Body03: '#ffd21a', Body04: '#f77fb9', Body05: '#e6e9ec' }

export default {
  file: 'pm0764_00_00',
  look: '-0.1,0.14,0.05,0.24',
  size: ({ material }) => (/Eye|Mouth/.test(material) ? 256 : 512),
  paint({ material, node }, p) {
    const x = Math.abs(p.x)
    if (/Flower/.test(node)) {
      if (material === 'BodyVco00') return '#b9d6de'
      const y = p.y - 0.2975
      const v = y - Math.round(y / 0.0895) * 0.0895
      const a = Math.atan2(p.x, v)
      const arm = ((a / (2 * Math.PI)) * 5 + 10.5) % 1
      const r = Math.hypot(p.x, v)
      const star = r < 0.034 && Math.abs(arm - 0.5) * r * 1.26 < 0.0034 * (1.2 - r / 0.034)
      return star ? '#ffffff' : FLOWERS[material]
    }
    if (material === 'Eye') {
      return eye('#ffb01c', x, p.y, {
        at: [0.0172, 0.0485],
        white: [0.0062, 0.0105, '#f6fbdc'],
        iris: [0.0035, 0.0068, '#a9cf7c', 0, -0.0012],
        edge: [0.0012, '#7c8f3a'],
      })
    }
    if (material === 'Mouth')
      return mix(
        '#ffb01c',
        '#8a5a10',
        line(
          x,
          p.y,
          [
            [0, 0.0385],
            [0.0035, 0.0398],
          ],
          0.0007,
          0.0003,
        ),
      )
    if (material === 'Body01') return '#ffb01c'
    if (material === 'BodyVco01') return '#f4eab9'
    return '#dfe88f'
  },
  move({ node }, p, n) {
    // The garland comes straight in the file: it closes around, and Comfey holds it
    if (/Flower/.test(node)) {
      const a = HEAD + 0.2 + ((p.y - 0.08) / 0.92) * 5.9
      const r = RING + p.x
      const [cos, sin] = [Math.cos(a), Math.sin(a)]
      p.set(cos * r, sin * r, p.z)
      n.set(n.x * cos - n.y * sin, n.x * sin + n.y * cos, n.z)
      return
    }
    p.set(
      Math.cos(HEAD) * RING + p.x * 1.45,
      Math.sin(HEAD) * RING + (p.y - 0.05) * 1.45,
      p.z * 1.45 + 0.02,
    )
  },
}
