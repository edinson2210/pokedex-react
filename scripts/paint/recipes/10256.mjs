// Palafin, hero form
import { eye, mix, oval, step } from '../paint.mjs'

const [BLUE, SHADE, WHITE, HEART, AQUA, CLEAR] = [
  '#2a6fd6',
  '#1a4fa6',
  '#fbfcfe',
  '#a3274f',
  '#8dcff4',
  '#bfe9fc',
]

export default {
  file: 'pm0964_12_00',
  look: '0,0.68,0.1,0.4',
  drop: ({ node }) => /BubbleBSkin/.test(node),
  size: ({ material }) => (/A00|Eye|A01/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyBTra') return CLEAR
    if (material === 'BodyB') return mix(AQUA, '#5fa9da', step(0.1, -0.9, n.y))
    const skin = mix(BLUE, SHADE, step(0, -0.9, n.y))
    if (material === 'Eye')
      return eye(skin, x, p.y, {
        at: [0.068, 0.775],
        edge: [0.004, '#123a7c'],
        white: [0.026, 0.0165],
        pupil: [0.008, 0.011, '#1d5fb8', -0.004],
      })
    if (material === 'BodyA01') return p.y < 0.725 ? WHITE : skin
    if (p.z < 0.06 || n.z < 0.12 || p.y < 0.13) return skin
    if (p.y > 0.665) return p.y < 0.7 && p.z > 0.15 && x < 0.075 ? WHITE : skin
    // The white of its front, a wing to each side and a point below
    const chest =
      p.y > 0.46 ? 0.155 - Math.max(0, p.y - 0.6) * 1.3 : Math.max(0, (p.y - 0.16) * 0.31)
    if (x > chest) return skin
    const top = 0.612 - 0.03 * Math.abs(Math.cos(x * 27))
    const heart = p.y < top && p.y > 0.5 + x * 0.12 - Math.max(0, 0.035 - x) * 1.3 && x < 0.122
    return heart ? HEART : WHITE
  },
}
