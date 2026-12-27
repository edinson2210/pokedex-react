// Shroodle
import { mix, oval, step } from '../paint.mjs'

const [BROWN, SLATE, WHITE, CREAM] = ['#40332f', '#7f99a8', '#f3f4f5', '#eef0cf']

export default {
  file: 'pm0944_00_00',
  look: '0,0.36,0.3,1',
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      const mint = mix('#86ecb6', '#b9fbd8', oval(x, p.y, 0.24, 0.45, 0.08, 0.06, 0.03))
      return mix(mint, '#24402f', oval(x, p.y, 0.17, 0.27, 0.013, 0.014, 0.003))
    }
    if (!/BodySkin/.test(node)) {
      if (p.y > 0.5) return CREAM
      if (p.z > 0.4) return mix('#a06be0', '#f7f3ea', step(0.055, 0.075, p.y))
      return WHITE
    }
    const back = p.z + (p.y - 0.4) * 0.12 < -0.16 && x < 0.4
    if (back) return p.y < 0.2 ? WHITE : SLATE
    return mix(BROWN, '#2c2422', step(0, -0.9, n.y))
  },
}
