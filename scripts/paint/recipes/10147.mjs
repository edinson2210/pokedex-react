// Magearna, in its colours of five hundred years ago
import { mix, oval, step } from '../paint.mjs'

const [GOLD, CREAM, RED, WHITE, INK] = ['#e8c419', '#efdb92', '#b3162b', '#f6f5f4', '#2d2927']
/** Its middle: the file has a cannon at a side */
const X = 0.155

export default {
  file: 'pm0801_12_00',
  look: '0.155,0.74,0.1,0.4',
  drop: ({ node }) => /Blaster|Flower/.test(node),
  size: ({ material }) => (/Body09|Eye/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x - X)
    if (/Ear/.test(node)) return material === 'Body06' ? GOLD : RED
    if (/BallB/.test(node)) {
      if (material === 'Body07') return GOLD
      if (material === 'Body00') return INK
      if (material === 'Body10') return mix(WHITE, '#d8d6dc', step(0, -1, n.y))
      if (p.y < 0.297) return INK
      const turn = Math.atan2(p.x - X, p.z)
      for (const [row, shift] of [
        [0.468, 0],
        [0.392, 0.5],
      ]) {
        const s = ((((turn / (Math.PI / 3.2) + shift) % 1) + 1) % 1) * 2 - 1
        const middle = row - 0.034 * (1 - s * s)
        if (Math.abs(s) < 0.86 && Math.abs(p.y - middle) < 0.0085 * (1 - s * s) + 0.0015)
          return GOLD
      }
      return mix(RED, '#8d0f20', step(0.3, -0.6, n.y))
    }
    if (/BallA/.test(node)) return material === 'Body07' ? GOLD : RED
    if (material === 'Eye') {
      const v = p.y - 0.747
      const u = x - 0.048
      let color = mix('#f0607c', '#fbc4cf', oval(u, v, 0, 0, 0.022, 0.032, 0.002))
      color = mix(color, '#ee6d88', oval(u, v, 0, 0, 0.013, 0.02, 0.002))
      return mix(color, '#ffffff', oval(u, v, 0, 0, 0.0065, 0.01, 0.0015))
    }
    if (material === 'Body02') return WHITE
    if (material === 'Body07') return GOLD
    if (material === 'Body03') {
      if (p.z < 0) return '#dff0f2'
      const at = oval(x, p.y, 0, 0.59, 0.02, 0.02, 0.0015)
      return mix('#dff0f2', p.x < X ? '#17758a' : '#d8433b', at)
    }
    if (material === 'Body10') return '#dff0f2'
    return mix(CREAM, '#d2b765', step(0, -0.9, n.y))
  },
}
