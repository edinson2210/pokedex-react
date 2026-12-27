// Rabsca
import { mix, oval, step } from '../paint.mjs'

const [TEAL, WHITE, RED] = ['#4dbccd', '#f7f8f8', '#ea3151']

export default {
  file: 'pm0954_00_00',
  look: '0,0.2,0.1,0.42',
  // What the glass of its ball hides
  drop: ({ node }) => /BallC|BallA|BodyBSkin/.test(node),
  size: () => 1024,
  paint({ material }, p, n) {
    if (material === 'BodyBDsp') return mix('#d32bee', '#9d1fbd', step(0.5, -0.8, n.y))
    if (material === 'BodyBTra01') {
      const r = Math.hypot(p.x, p.y - 0.71)
      const ring = mix('#ff5a78', '#b5287e', step(0.115, 0.14, r))
      return mix(ring, '#ff6d7d', step(0.185, 0.215, r))
    }
    if (material === 'BodyA01') return WHITE
    if (material === 'Eye') {
      const [u, v] = [Math.abs(p.x), Math.abs(p.y - 0.136)]
      return Math.sqrt(u) + Math.sqrt(v) < 0.1 ? WHITE : RED
    }
    const zigzag = Math.abs(p.y - 0.265 - 0.02 * Math.abs(((((p.x * 14) % 1) + 1) % 1) * 2 - 1))
    const mark = p.z > 0.04 && Math.abs(p.x) < 0.06 ? step(0.005, 0.003, zigzag) : 0
    return mix(
      mix(TEAL, '#3795a6', step(0, -0.9, n.y)),
      WHITE,
      Math.max(mark, oval(p.x, p.y, 0, 0.3, 0.001, 0.001)),
    )
  },
}
