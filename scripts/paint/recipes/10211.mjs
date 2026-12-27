// Inteleon gigamax
import { mix, oval, step } from '../paint.mjs'

const BLUE = '#6fc3dc'
const NAVY = '#2b4a9c'

export default {
  file: 'pm0818_81_00',
  drop: ({ material }) => material === 'Water',
  // A second length of the tower, hidden inside of the first one in the game
  cut: (_, p) => p.y > 0.318 && p.y < 0.845 && Math.abs(p.z - 0.036) < Math.abs(p.z + 0.017),
  tear: 0.09,
  size: () => 512,
  paint({ material }, p) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material))
      return mix('#f7e36a', '#1a1c2c', oval(p.z, p.y, -0.0745, 0.985, 0.003, 0.003, 0.001))
    if (material === 'BodyC') return NAVY
    if (/AVco/.test(material)) return mix('#2f3f86', '#f2c94c', step(-0.02, -0.045, p.z))
    if (material === 'BodyB') return mix(BLUE, '#4d9fc4', step(0.84, 0.9, p.y) * 0.4)
    // The agent: light blue, with a black chest and a yellow fringe
    const chest = p.y < 0.978 ? 1 : 0
    const front = x < 0.008 && p.z > -0.045 && p.z < -0.015 ? chest : 0
    return mix(mix(BLUE, '#8fd6ea', step(0.05, 0.08, x)), '#26304f', front)
  },
  move(_, p) {
    // A tower forty times taller than its agent shows nobody: it keeps a third
    // It lies on its coiled tail: the disc goes right under it
    if (p.y > 0.845 && p.y < 0.88 && Math.hypot(p.x, p.z + 0.017) > 0.0125) {
      p.y += 0.112
      p.z -= 0.043
    }
    const y = p.y
    p.y = y < 0.31 ? y * 0.34 : y < 0.84 ? 0.1054 + (y - 0.31) * 0.3 : y - 0.5756
  },
}
