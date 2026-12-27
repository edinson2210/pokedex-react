// Nymble
import { mix, oval, step } from '../paint.mjs'

const [BLUE, WHITE] = ['#5f7291', '#e9ebf0']

export default {
  file: 'pm0919_00_00',
  look: '0,0.5,0.35,0.75',
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      const [u, v] = [p.z - 0.312, p.y - 0.485]
      const petals = [
        [0.018, 0.018],
        [-0.018, -0.018],
        [0.02, -0.02],
        [-0.02, 0.02],
      ]
      return petals.some(([a, b]) => Math.hypot(u - a, v - b) < 0.0215) ? '#15151a' : '#f6b81c'
    }
    const outside = n.x * Math.sign(p.x)
    if (x > 0.15 && p.y > 0.38 && p.z < 0.27) {
      const r = Math.hypot((p.z - 0.075) / 0.85, p.y - 0.835)
      return outside > 0.4 && r > 0.045 && r < 0.082 ? WHITE : BLUE
    }
    if (x > 0.125 && p.y < 0.43 && (p.y > 0.262 || p.y < 0.022)) return WHITE
    if (p.y < 0.27 && x > 0.14) return BLUE
    if (p.z > 0.4 && oval(x, p.y, 0.05, 0.6, 0.02, 0.072, 0.002) > 0.5) return WHITE
    if (p.z > 0.2) return p.y < 0.345 ? WHITE : mix(BLUE, '#4a5b78', step(0, -0.9, n.y))
    const back = p.y > 0.52 + p.z * 0.35
    const ring = Math.abs(((((p.z * 7) % 1) + 1) % 1) - 0.5) < 0.03
    return back ? BLUE : ring ? '#9ba3b1' : WHITE
  },
}
