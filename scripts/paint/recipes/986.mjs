// Brute Bonnet
import { eye, line, mix, step } from '../paint.mjs'

const [RED, WHITE, BROWN, GREEN] = ['#e23434', '#e9ebdf', '#5d342b', '#8ee98c']
const half = (p) => (p.x > 0 ? RED : WHITE)

export default {
  file: 'pm0986_00_00',
  look: '0,0.6,0.5,1',
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/GlassSkin/.test(node)) return '#4fae5a'
    if (/TopSkin/.test(node)) return half(p)
    if (/HeadSkin/.test(node)) {
      const r = Math.hypot(p.x, p.z - 0.12)
      if (p.y > 0.79) return r < 0.15 ? WHITE : r < 0.2 || x < 0.045 || r > 0.525 ? BROWN : half(p)
      const a = (Math.atan2(p.x, p.z - 0.12) / Math.PI) * 11
      const peak = 0.655 + 0.055 * Math.abs((((a % 1) + 1) % 1) * 2 - 1)
      return p.y > peak
        ? BROWN
        : p.y > peak - 0.022
          ? '#3f7d4c'
          : mix(GREEN, '#62c465', step(0.55, 0.3, p.y))
    }
    if (/Eye/.test(material))
      return eye('#4b2f2a', x, p.y, {
        at: [0.085, 0.712],
        white: [0.035, 0.028, '#ffd92e'],
        iris: [0.011, 0.024, '#c4302c'],
      })
    if (x > 0.42) {
      const r = Math.hypot(p.y - 0.33, p.z - 0.14)
      if (n.x * Math.sign(p.x) < 0.1) return WHITE
      if (r < 0.052) return WHITE
      if (
        r < 0.085 ||
        r > 0.172 ||
        line(
          p.z,
          p.y,
          [
            [-0.1, 0.24],
            [0.38, 0.42],
          ],
          0.016,
          0.002,
        ) > 0.5
      )
        return BROWN
      return p.y - 0.33 > (p.z - 0.14) * 0.375 ? RED : WHITE
    }
    if (p.z > 0.3 && Math.hypot(p.x, p.y - 0.617) < 0.08 && p.y > 0.53) {
      const mouth = line(
        x,
        p.y,
        [
          [0, 0.62],
          [0.025, 0.6],
          [0.045, 0.62],
          [0.065, 0.6],
        ],
        0.0035,
        0.001,
      )
      return mix('#eda0c8', '#b34f86', p.z > 0.36 ? mouth : 0)
    }
    if (p.z < -0.12) return p.y < 0.2 ? BROWN : WHITE
    return p.y < 0.185 ? BROWN : WHITE
  },
}
