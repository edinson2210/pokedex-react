// Oricorio, pa'u style
import { eye, mix, step } from '../paint.mjs'

const [PINK, LIGHT, CREAM] = ['#f4568f', '#fbb6c8', '#fef7e6']

export default {
  file: 'pm0741_13_00',
  look: '0,0.75,0.2,0.4',
  size: ({ material }) => (/Eye|A00/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    if (/Vco|A02|BodyB$/.test(material)) return mix(CREAM, '#e2d3b4', step(0.2, -0.8, n.y))
    if (/Kuchi|Fan/.test(node)) return LIGHT
    if (material === 'BodyA01')
      return /BodySkin/.test(node) ? PINK : mix(LIGHT, '#e48ba4', step(0.1, -0.9, n.y))
    const skin = mix(PINK, '#cf3a72', step(0, -0.9, n.y))
    if (material !== 'Eye') return skin
    return eye(skin, Math.abs(p.x), p.y, {
      at: [0.1, 0.762],
      edge: [0.005, '#fbb6c8'],
      white: [0.019, 0.032, '#26222a'],
      light: [-0.004, 0.012, 0.0065],
      lid: (u, v) => v > 0.021 + u * 0.4,
    })
  },
}
