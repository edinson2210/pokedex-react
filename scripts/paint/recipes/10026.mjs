// Aegislash, blade form
import { mix, oval, step } from '../paint.mjs'

const [GOLD, DARK, STEEL, INK, VIOLET] = ['#efd163', '#b08f3d', '#f3f4f7', '#3a3128', '#cf97ee']

export default {
  file: 'pm0681_12_00',
  look: '0,0.6,0,0.5',
  // One of its arms ends behind its shield
  cut: ({ node }, p) => /Cloth/.test(node) && p.x > 0.74,
  size: ({ material }) => (/Eye|A?Vco|B01/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Hole/.test(node)) return '#1c1814'
    if (material === 'BodyB00') return mix('#b99a4a', '#8a7030', step(0.6, 0.1, n.z))
    if (material === 'BodyB01') {
      const [u, v] = [p.x, p.y - 0.383]
      const far = Math.hypot(u, v)
      if (n.z < -0.2 || far > 0.175) return DARK
      const turn = Math.atan2(u, v)
      const slice = Math.abs(((turn / (Math.PI / 6) + 60) % 1) - 0.5) > 0.47
      const thorn = Math.abs(((turn / ((Math.PI * 2) / 3) + 9.5) % 1) - 0.5) * 2.4 > far / 0.17
      return slice ? DARK : thorn && far < 0.15 ? GOLD : mix(GOLD, DARK, 0.25)
    }
    if (/Cloth/.test(node)) {
      const out = x - (p.y - 0.4) * 0.35
      if (Math.hypot(x - 0.76, p.y - 0.29) < 0.03) return VIOLET
      return out > 0.8 ? VIOLET : INK
    }
    if (/01$/.test(material)) return mix(STEEL, '#c9ccd6', step(0.3, -0.7, n.z))
    if (/karn00$/.test(material)) return mix(GOLD, '#fff0ac', step(0.4, 0.1, p.y))
    if (material === 'Eye') {
      let color = mix(INK, '#ffffff', oval(p.x, p.y, 0, 0.627, 0.034, 0.03, 0.002))
      color = mix(color, '#a35fc4', oval(p.x, p.y, 0, 0.627, 0.0275, 0.0245, 0.002))
      return mix(color, '#ffffff', oval(p.x, p.y, 0, 0.627, 0.005, 0.0145, 0.0015))
    }
    if (/04$/.test(material)) {
      const row = (p.y - x * 1.9) * 9
      return Math.abs(row - Math.round(row)) < 0.035 ? DARK : GOLD
    }
    return /03$/.test(material) ? DARK : mix(GOLD, '#d3b246', step(0, -0.9, n.y))
  },
  move({ node }, p) {
    if (/Shield|Hole/.test(node)) p.set(p.x + 0.64, p.y - 0.04, p.z + 0.05)
  },
}
