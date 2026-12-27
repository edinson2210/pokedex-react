// Sandaconda gigamax
import { mix, noise, oval, step } from '../paint.mjs'

const CREAM = '#f1ece2'

export default {
  file: 'pm0844_81_00',
  size: ({ material }) => (/Dust|BodyB/.test(material) ? 1024 : 512),
  unwrap: ({ material }) => material === 'Dust',
  paint({ material }, p, n) {
    if (material === 'Dust') {
      const a = Math.atan2(p.x, p.z)
      const r = Math.hypot(p.x, p.z)
      // Sand that turns: long clouds along the ring
      const cloud =
        noise(a * 5 + r * 9 + 30, r * 13, p.y * 13) * 0.65 +
        noise(a * 13 + 60, r * 30, p.y * 30) * 0.35
      return mix(
        mix('#c3a78f', '#8f7565', step(0.35, 0.65, cloud)),
        '#6e5a50',
        step(0.1, -0.9, n.y) * 0.6,
      )
    }
    if (/CVco/.test(material)) return '#8f7565'
    if (material === 'Eye') {
      const eye = oval(p.z, p.y, 0.075, 0.922, 0.026, 0.015, 0.002)
      let color = mix('#8a7468', '#2c2226', eye)
      color = mix(color, '#f3d6dc', oval(p.z, p.y, 0.075, 0.922, 0.02, 0.0105, 0.001))
      return mix(color, '#3a1c22', oval(p.z, p.y, 0.077, 0.922, 0.0055, 0.0085, 0.001))
    }
    if (material === 'BodyB') {
      // A chain of dark diamonds along every coil
      const a = (Math.atan2(p.x, p.z) / Math.PI + 1) / 2
      const turn = (p.y - 0.035) / 0.075 - a
      const across = Math.abs((((turn % 1) + 1) % 1) - 0.5) * 2
      const along = Math.abs(((((a * 14) % 1) + 1) % 1) - 0.5) * 2
      const d = across * 1.15 + along * 0.75
      return d < 0.42 ? '#8d7a63' : d < 0.72 ? '#25211f' : CREAM
    }
    if (p.y < 0.2) return CREAM
    // Head: brown above, cream below, two big holes in front
    const hole = p.z > 0.15 ? oval(Math.abs(p.x), p.y, 0.038, 0.925, 0.019, 0.024, 0.003) : 0
    return mix(mix(CREAM, '#8a7468', step(0.86, 0.885, p.y)), '#241c1c', hole)
  },
}
