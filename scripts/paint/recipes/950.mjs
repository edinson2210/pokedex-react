// Klawf
import { eye, mix, step } from '../paint.mjs'

const [ORANGE, CREAM, MOSS, MAROON] = ['#f68b35', '#f4d6a6', '#4a552e', '#93404e']

export default {
  file: 'pm0950_00_00',
  look: '0,0.68,0.5,1.05',
  drop: ({ node }) => /IncSkin/.test(node),
  pose: {
    whole: true,
    turn: {
      left_arm_01: [0, -12, 62],
      right_arm_01: [0, 12, -62],
      left_arm_02: [0, -20, 46],
      right_arm_02: [0, 20, -46],
    },
  },
  size: ({ material }) => (/BodyA00|BodyB/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/EyeSkin/.test(node)) {
      if (p.z < 0.5 && x < 0.27) return CREAM
      return eye('#ffffff', x, p.y, { at: [0.335, 0.715], pupil: [0.014, 0.02, '#17181a'] })
    }
    if (material === 'BodyA01') return mix(MOSS, '#313a1d', step(0.4, -0.7, n.y))
    if (material === 'BodyB') return mix(ORANGE, '#d86d20', step(0.1, -0.9, n.y))
    if (/FaceSkin/.test(node) && p.y < 0.6 && p.z < 0.485) return MAROON
    const seam = Math.abs(((((x * 3.1) % 1) + 1) % 1) - 0.5) < 0.012 && p.y < 0.56 ? 0.5 : 0
    return mix(mix(CREAM, '#d9b684', step(0, -0.9, n.y)), '#b58f5f', seam)
  },
}
