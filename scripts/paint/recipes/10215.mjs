// Coalossal gigamax
import { mix, noise, step } from '../paint.mjs'

const ROCK = '#5d5a5c'

export default {
  file: 'pm0839_81_00',
  size: ({ material }) => (/BInc00|AVco/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const grain = noise(p.x * 24, p.y * 24, p.z * 24)
    const small = noise(p.x * 60, p.y * 60, p.z * 60)
    if (/CInc/.test(material)) return mix('#ff9b22', '#ffe45c', small)
    if (/BInc00/.test(material)) {
      // Embers: hot in the windows of its belly, dying towards the peak
      if (p.y < 0.36) return mix('#ff7a14', '#ffc637', small)
      const hot = step(0.62, 0.8, grain * 0.55 + small * 0.55) * step(0.98, 0.6, p.y)
      const coal = mix('#a01c12', '#2a0f10', step(0.5, 0.95, p.y) + (small - 0.5) * 0.7)
      return mix(coal, '#ff8a20', hot)
    }
    if (/BInc01/.test(material)) return mix('#c23a12', '#ff9b22', small)
    if (/AEnv/.test(material)) return mix('#2f2e33', '#55525a', step(0, 1, n.y))
    const light = step(-0.6, 1, n.y) * 0.45 + grain * 0.25
    return mix(mix('#474548', ROCK, 0.4), '#8d898a', light)
  },
}
