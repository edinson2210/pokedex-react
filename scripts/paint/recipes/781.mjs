// Dhelmise
import { eye, mix, noise, step } from '../paint.mjs'

export default {
  file: 'pm0781_00_00',
  look: '0.05,0.84,0.05,0.4',
  // Its second anchor and the chain only come out in an attack
  drop: ({ node, material }) => /BladeB/.test(node) || material === 'BodyANon',
  paint({ node, material }, p, n) {
    if (/Glass/.test(node)) {
      return eye('#c9b26a', p.x, p.y, {
        at: [0.092, 0.845],
        white: [0.031, 0.031, '#f5f0cc'],
        iris: [0.006, 0.024, '#d8342a'],
      })
    }
    if (/Blade/.test(node)) {
      if (material === 'BodyBEnv') {
        const rust = noise(p.x * 34, p.y * 34, p.z * 34)
        return mix('#b5753c', '#5c5148', step(0.68, 0.74, rust))
      }
      return mix('#1f8f99', '#136a75', step(0.2, -0.8, n.y))
    }
    if (/Env/.test(material)) return mix('#f3dc27', '#c9a716', step(0.2, -0.8, n.y))
    return mix('#91707d', '#6f5260', noise(p.x * 30, p.y * 30, 1) * 0.7)
  },
}
