// Zarude, with the cloth of a father
import { eye, hang, mix, roll, step } from '../paint.mjs'

const [FUR, SHADE, HAND, VINE, CLOTH] = ['#3f4046', '#292a2f', '#1f2c3d', '#86cc3e', '#dc86d3']

export default {
  file: 'pm0893_12_00',
  look: '0,0.88,0.2,0.32',
  drop: ({ node }) => /IvyStraight/.test(node),
  size: ({ material }) => (/A00|Eye/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Mantle/.test(node)) return mix(CLOTH, '#b25fae', step(0.1, -0.9, n.y))
    if (/BodyB/.test(material)) return mix(VINE, '#5f9f25', step(0.2, -0.9, n.y))
    if (material === 'BodyA01') return '#7a2a33'
    const fur = mix(FUR, SHADE, step(0, -0.9, n.y))
    if (/Eye/.test(material))
      return eye(fur, x, p.y, {
        at: [0.05, 0.92],
        edge: [0.005, '#1c1c20'],
        white: [0.03, 0.023],
        iris: [0.0175, 0.0165, '#ee4f27', -0.006, -0.001],
        pupil: [0.006, 0.0075, '#1c1517', -0.007, -0.001],
        light: [-0.004, 0.006, 0.003],
        lid: (u, v) => v > 0.011 + u * 0.5,
      })
    if (x > 0.52 || p.y < 0.285) return HAND
    if (p.y > 0.8 && p.z > 0.345 && x < 0.05 && p.y < 0.905) return '#f0eff0'
    // The skin of its belly, with its ribs
    if (p.z > 0.14 && p.y < 0.68 && p.y > 0.46 && x < 0.1 && n.z > 0.2)
      return mix('#77787f', fur, step(0.07, 0.1, x))
    return fur
  },
  move({ material }, p, n) {
    if (material === 'BodyA00' && p.z < -0.02 && p.y < 0.6)
      roll(p, n, { from: -0.02, level: 0.485, radius: 0.15, turn: 2 })
    if (Math.abs(p.x) > 0.17 && p.y > 0.7)
      hang(p, n, { from: 0.17, level: 0.79, radius: 0.16, turn: 0.95 })
  },
}
