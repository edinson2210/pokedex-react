// Capsakid
import { eye, mix, oval, step } from '../paint.mjs'

const [GREEN, LEAF, WHITE, BEAK] = ['#6cc88b', '#3f9a7a', '#f7f6ee', '#f7a63a']

export default {
  file: 'pm0951_00_00',
  look: '0,0.68,0.2,0.75',
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      return eye(GREEN, x, p.y, {
        at: [0.165, 0.617],
        white: [0.082, 0.082, '#30352f'],
        iris: [0.048, 0.05, '#7f9762', -0.004, -0.045],
        pupil: [0.05, 0.05, '#30352f', -0.004, 0.006],
        edge: [0.005, '#1e211d'],
        lid: (u, v) => v > 0.012 + u * 0.55,
      })
    }
    if (material === 'Body01' || material === 'Body03') return WHITE
    if (material === 'Body02') return LEAF
    if (/HeadSkin/.test(node)) {
      const beak = step(0.262, 0.29, p.z) * step(0.62, 0.57, p.y) * step(0.085, 0.06, x)
      const mouth = p.z > 0.1 && p.z < 0.262 ? oval(x, p.y, 0.115, 0.487, 0.055, 0.02, 0.003) : 0
      return mix(mix(GREEN, BEAK, beak), '#a5324a', mouth)
    }
    return mix('#84d59b', '#63b67d', step(0, -0.9, n.y))
  },
}
