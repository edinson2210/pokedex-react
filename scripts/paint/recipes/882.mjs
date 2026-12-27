// Dracovish
import { eye, mix, oval, step } from '../paint.mjs'

const [GREEN, RED, PINK, BLUE] = ['#0f7b64', '#e4404f', '#ff9296', '#aad5f4']

export default {
  file: 'pm0882_00_00',
  look: '0,0.95,0.3,0.5',
  pose: {
    turn: {
      Neck1: [-10, 0, 0],
      Neck2: [-10, 0, 0],
      Neck3: [14, 0, 0],
      Neck4: [22, 0, 0],
      Neck5: [24, 0, 0],
      Neck6: [24, 0, 0],
    },
  },
  size: ({ material }) => (/Eye/.test(material) ? 256 : 1024),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye')
      return Math.abs(p.z + 0.041) < 0.0052 && Math.abs(p.y - 0.944) < 0.0125
        ? '#17171a'
        : '#ffffff'
    if (material === 'Mouth') return '#a63a46'
    if (material === 'BodyEnv') {
      if (x > 0.185) return '#f3f6fa'
      const white = p.z < 0 ? oval(x, p.y, 0.05, 0.925, 0.075, 0.06, 0.008) : 0
      const red = p.z < -0.02 ? oval(x, p.y, 0, 0.83, 0.062, 0.12, 0.004) : 0
      return mix(mix(BLUE, '#ffffff', white), '#d94a55', red)
    }
    if (p.z > 0.078 && p.y > 0.13) return PINK
    if (p.y < 0.03 || (p.y < 0.075 && p.z > 0.0 && x > 0.1)) return PINK
    if (x > 0.085 && p.y < 0.31) {
      const r = Math.hypot(p.z + 0.045, (p.y - 0.2) * 0.8)
      return (r > 0.022 && r < 0.038) || Math.abs(p.y - 0.12) < 0.008 ? RED : GREEN
    }
    if (p.z > 0.035 && x < 0.062) return RED
    return mix(GREEN, '#6cb79a', step(-0.075, -0.1, p.z))
  },
}
