// Yamask, Galar form
import { eye, line, mix, step } from '../paint.mjs'

const BLACK = '#4b4b52'
const arc = (cx, cy, r, from, to) =>
  Array.from({ length: 13 }, (_, n) => {
    const a = from + ((to - from) * n) / 12
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  })
const DRAWING = [
  arc(-0.06, 0.15, 0.042, -1.2, 3.9),
  arc(-0.02, 0.17, 0.115, 2.6, 5.2),
  [
    [-0.02, 0.3],
    [-0.015, 0.2],
    [0.05, 0.13],
    [0.06, 0.06],
  ],
  [
    [0.045, 0.315],
    [0.05, 0.22],
    [0.12, 0.15],
  ],
  [
    [-0.015, 0.2],
    [0.05, 0.22],
  ],
]

export default {
  file: 'pm0562_00_31',
  pose: {
    turn: {
      LArm1: [0, 0, -34],
      LArm3: [0, -25, 22],
      LArm5: [0, -25, 24],
      RArm1: [0, 0, 34],
      RArm3: [0, 25, -22],
      RArm5: [0, 25, -24],
    },
  },
  size: () => 1024,
  paint({ material }, p, n) {
    if (material === 'Eye') {
      const color = eye(BLACK, p.z, p.y, {
        at: [0.052, 0.777],
        white: [0.038, 0.041, '#b06be0'],
        pupil: [0.0085, 0.011, '#141218', 0.002, 0.002],
      })
      return mix(
        color,
        '#b06be0',
        line(
          p.z,
          p.y,
          [
            [0.035, 0.75],
            [0.024, 0.735],
          ],
          0.0085,
          0.002,
        ),
      )
    }
    if (material === 'Mouth') return '#34343a'
    if (material === 'Body02') {
      const red =
        n.z > 0.7 ? Math.max(...DRAWING.map((points) => line(p.x, p.y, points, 0.0068, 0.001))) : 0
      return mix(mix('#ddd3cf', '#a99d9b', step(0.2, -0.8, n.y)), '#d4262c', red)
    }
    return mix(BLACK, '#33333a', step(0.1, -0.9, n.y))
  },
}
