// Rillaboom gigamax
import { mix, noise, oval, step } from '../paint.mjs'

const bark = (p) => {
  const grain = noise(p.x * 34, p.y * 7, p.z * 34)
  return mix('#a86f38', '#6e4422', grain * 0.8 + step(0.45, 0.9, p.y) * 0.25)
}
const wood = (r, radius) => {
  const ring = Math.sin((r / radius) * 24) > 0.72 ? 0.35 : 0
  return mix('#f2dfab', '#c9a566', ring)
}

export default {
  file: 'pm0812_81_00',
  size: ({ node }) => (/BodySkin|DramASkin/.test(node) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const [x, y] = [p.x - 0.128, p.y]
    if (/Hair/.test(node)) {
      if (material !== 'BodyAVco') return mix('#9c5a34', '#e08a4e', step(0.7, 0.76, y))
      return mix(
        '#1c6b3f',
        '#48ab5a',
        noise(p.x * 26, y * 26, p.z * 26) * 0.7 + step(-0.2, 1, n.y) * 0.4,
      )
    }
    if (material === 'Eye')
      return mix('#f4e6c0', '#1c1a18', oval(Math.abs(x), y, 0.0065, 0.637, 0.0022, 0.0022, 0.0006))
    if (/BodySkin/.test(node)) {
      if (material === 'BodyA02') return '#4aa552'
      if (material === 'BodyA01') return '#c98a4e'
      // Orange muzzle and chest, dark brown fur
      const chest = p.z > 0.05 ? oval(x, y, 0, 0.592, 0.024, 0.026, 0.004) : 0
      const muzzle = p.z > 0.05 ? oval(x, y, 0, 0.623, 0.008, 0.008, 0.002) : 0
      return mix('#6b4630', '#c98a4e', Math.max(chest, muzzle))
    }
    if (material === 'BodyA03') return '#c98a4e'
    if (/DramASkin/.test(node)) {
      if (material === 'BodyB') return mix('#7a4c26', '#a06a38', noise(p.x * 20, y * 20, 1))
      const r = Math.hypot(x, y - 0.27)
      if (n.z > 0.75 && r < 0.232) return mix(wood(r, 0.232), '#1f8f4c', 1 - step(0.082, 0.086, r))
      // Skins of the little drums on top
      if (n.y > 0.8 && y > 0.5) return '#f2dfab'
      return y > 0.5 && y < 0.56
        ? mix(bark(p), '#e8cf98', Math.sin(p.x * 260) > 0 ? 0.8 : 0)
        : bark(p)
    }
    // Cymbals: slices of a trunk
    if (material === 'BodyB' && !/Dram/.test(node)) {
      if (Math.abs(n.y) > 0.75 && y > 0.6)
        return mix('#c08a58', '#e6bd86', step(0, 1, n.y) * 0.6 + noise(p.x * 30, 1, p.z * 30) * 0.4)
      return bark(p)
    }
    if (material === 'BodyC' && n.y > 0.8 && y > 0.38) return '#f2dfab'
    return bark(p)
  },
}
