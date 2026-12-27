// Glimmora
import { mix, noise, oval, step } from '../paint.mjs'

const [BLUE, TEAL, PURPLE] = ['#1d44dc', '#46b9b4', '#8f7bd0']

export default {
  file: 'pm0970_00_00',
  look: '0,0.51,0.3,0.45',
  drop: ({ node }) => /Eye|BodyASkin/.test(node),
  size: ({ material }) => (material === 'BodyA' ? 1024 : 512),
  paint({ material }, p, n) {
    const [u, v] = [p.x, p.y - 0.51]
    const r = Math.hypot(u, v)
    if (material === 'BodyEnv') {
      const eyes = oval(Math.abs(u), v, 0.026, 0, 0.0105, 0.02, 0.002)
      return mix(
        mix('#b3cdea', '#6f93bf', step(0.6, 0.05, n.z)),
        '#fff03a',
        p.z > 0.17 && n.z > 0.05 ? eyes : 0,
      )
    }
    if (material === 'BodyB00') return mix(PURPLE, '#5a4aa6', step(-0.05, -0.3, p.z))
    const a = (Math.atan2(u, v) / Math.PI) * 3
    const off = Math.abs(a - Math.round(a)) * r
    const vein = Math.abs(off - 0.035) < 0.0028 && r > 0.16 && r < 0.33
    const petal = mix(BLUE, '#142c96', step(0.12, 0.05, r))
    const tip = mix(mix(petal, TEAL, step(0.34, 0.45, r)), PURPLE, step(0.475, 0.5, r))
    return vein ? '#3f9df0' : mix(tip, '#2c62f0', noise(u * 9, v * 9, p.z * 9) * 0.25)
  },
}
