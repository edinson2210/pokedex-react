// Clobbopus
import { eye, mix, oval, step } from '../paint.mjs'

const CREAM = '#f7f0e4'
const ORANGE = '#ff7a35'
const SPOTS = [
  [0, 0.16],
  [0.2, 0.02],
  [0.13, -0.22],
  [0.32, -0.12],
]

export default {
  file: 'pm0852_00_00',
  look: '0,0.52,0.3,0.9',
  pose: { turn: { LArm: [0, -12, 22], RArm: [0, 12, -40] } },
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      return eye('#35304c', x, p.y, {
        at: [0.167, 0.505],
        white: [0.072, 0.096, '#7fd3ea'],
        pupil: [0.044, 0.026, '#1d2145', -0.004, 0.006],
      })
    }
    if (material === 'Body01') return mix('#443f63', '#2f2b48', step(0.2, -0.8, n.y))
    if (material === 'Body02') return ORANGE
    const mask =
      p.z > 0.2
        ? Math.max(
            oval(x, p.y, 0.17, 0.5, 0.135, 0.155, 0.03),
            x < 0.17 && p.y > 0.44 && p.y < 0.6 - (0.17 - x) * 0.3 ? 1 : 0,
          )
        : 0
    const top =
      p.y > 0.8 ? Math.max(...SPOTS.map(([u, v]) => oval(x, p.z, u, v, 0.062, 0.062, 0.02))) : 0
    return mix(mix(CREAM, '#dfd3c2', step(0.1, -0.9, n.y)), ORANGE, Math.max(mask, top))
  },
}
