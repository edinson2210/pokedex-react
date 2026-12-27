// Flittle
import { eye, mix, step } from '../paint.mjs'

const [YELLOW, WHITE, PINK, PURPLE, ORANGE] = [
  '#fdea8e',
  '#fcfcfc',
  '#f7a6ea',
  '#ac8bea',
  '#f0953a',
]

export default {
  file: 'pm0955_00_00',
  look: '0,0.5,0.3,0.65',
  // One set of lashes for each of its looks
  drop: ({ node }) => /Eye[B-H]Skin/.test(node),
  size: ({ node }) => (/BodyA/.test(node) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    // Its open eyes are a black disc with the lashes
    if (/EyeA/.test(node))
      return eye('#1d1a22', x, p.y, { at: [0.116, 0.478], white: [0.0185, 0.044, '#a6e6df'] })
    if (/Skirt/.test(node)) return mix(PINK, '#dd84cf', step(0, -0.9, n.y))
    if (/Mouth/.test(node)) return PURPLE
    if (material === 'Body02') return p.y > 0.078 ? WHITE : PURPLE
    if (/BodyB/.test(node)) return ORANGE
    if (x > 0.14 && p.y > 0.735 && p.y - 0.735 > (0.2 - x) * 0.6 && !(x < 0.19 && p.y < 0.8))
      return WHITE
    if (p.z > 0.15 && p.y > 0.4 && p.y < 0.68) {
      const mark = p.y > 0.565 && p.y < 0.655 && x < (p.y - 0.565) * 0.66
      if (mark) return '#b79af0'
      return eye(YELLOW, x, p.y, {
        at: [0.116, 0.482],
        white: [0.024, 0.05, '#a6e6df'],
        edge: [0.011, '#1d1a22'],
      })
    }
    return mix(YELLOW, '#e6cc62', step(0, -0.9, n.y))
  },
}
