// Runerigus
import { eye, line, mix, step } from '../paint.mjs'

const SHADOW = '#4a4c53'
const arc = (cx, cy, r, from, to) =>
  Array.from({ length: 15 }, (_, n) => {
    const a = from + ((to - from) * n) / 14
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  })
/** A snake that turns along the stone */
const DRAWING = [
  arc(0.05, 0.27, 0.17, -1.9, 1.7),
  arc(0.05, 0.27, 0.09, -1.9, 1.7),
  arc(-0.02, 0.52, 0.17, 2.0, 5.0),
  [
    [0.05, 0.1],
    [-0.12, 0.05],
  ],
  [
    [0.14, 0.27],
    [0.22, 0.29],
  ],
  [
    [0.11, 0.36],
    [0.16, 0.42],
  ],
  [
    [0.1, 0.18],
    [0.16, 0.12],
  ],
]
const FACE = [
  arc(-0.02, 0.665, 0.115, 0.3, 2.9),
  [
    [-0.13, 0.69],
    [-0.17, 0.6],
    [-0.1, 0.545],
    [0.03, 0.55],
    [0.12, 0.53],
  ],
  [
    [-0.15, 0.605],
    [-0.02, 0.595],
    [0.13, 0.61],
  ],
  [
    [-0.1, 0.6],
    [-0.08, 0.57],
    [-0.055, 0.6],
    [-0.03, 0.57],
    [-0.005, 0.6],
    [0.02, 0.57],
    [0.045, 0.6],
  ],
  arc(0.13, 0.68, 0.045, -1.2, 2.6),
]

export default {
  file: 'pm0867_00_31',
  look: '0,0.72,1.1,0.8',
  // The shadow that wraps the stones, closed as in its rest
  drop: ({ node }) => /Shell|Tail|HeadSkin/.test(node),
  // The stones of the hands wait inside the body
  pose: {
    move: {
      FeelerA2: [0, 0.12, 0.3],
      FeelerB2: [1.42, 0.42, 0.08],
      FeelerC2: [-1.42, 0.54, 0.08],
    },
  },
  size: () => 1024,
  paint({ material }, p, n) {
    if (material === 'BodyB') return SHADOW
    const stone = mix('#ddd0cc', '#a3938f', step(0.7, 0.1, n.z))
    if (material === 'Eye') {
      return eye(SHADOW, p.x, p.y, {
        at: [-0.01, 0.695],
        white: [0.036, 0.034, '#b45fe0'],
        pupil: [0.006, 0.014, '#221330'],
      })
    }
    if (n.z < 0.7) return stone
    const drawing = p.z > 0.9 && p.y > 0.5 && Math.abs(p.x) < 0.2 ? [...FACE, ...DRAWING] : DRAWING
    return mix(
      stone,
      '#d8323a',
      Math.max(...drawing.map((points) => line(p.x, p.y, points, 0.0075, 0.0012))),
    )
  },
}
