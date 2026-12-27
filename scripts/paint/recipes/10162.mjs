// Ponyta, Galar form
import { eye, mix, noise, oval, step } from '../paint.mjs'

const [LILAC, MINT, PURPLE] = ['#dfc8f1', '#93e4cf', '#43186b']

export default {
  file: 'pm0077_00_31',
  size: ({ material }) => (/BodyA|Eye/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    if (material === 'Eye') {
      return eye('#fcfbfd', p.z, p.y, {
        at: [0.505, 0.652],
        white: [0.036, 0.043, '#35104f'],
        iris: [0.026, 0.017, '#7fdcc8', 0, -0.024],
        light: [0.006, 0.018, 0.0115],
      })
    }
    if (material === 'BodyA') {
      if (p.y < 0.036) return PURPLE
      const ear =
        Math.abs(p.x) > 0.1 && p.y > 0.66 && n.z > 0.15
          ? oval(Math.abs(p.x), p.y, 0.152, 0.745, 0.034, 0.024, 0.006)
          : 0
      return mix(mix('#fcfbfd', '#e3dcec', step(0, -0.9, n.y)), PURPLE, ear)
    }
    if (/CIncVco01/.test(material))
      return Math.abs(((((p.y * 26) % 1) + 1) % 1) - 0.5) < 0.09 ? '#ffffff' : PURPLE
    const soft = (noise(p.x * 9, p.y * 9, p.z * 9) - 0.5) * 0.12
    if (/BIncVco/.test(material))
      return mix(LILAC, MINT, Math.max(step(-0.1, -0.24, p.z + soft), step(0.92, 0.97, p.y)))
    if (/BInc/.test(material) && p.y > 0.16) return mix(LILAC, MINT, step(0.44, 0.36, p.y + soft))
    if (/BInc/.test(material) && p.z < -0.3) return MINT
    return LILAC
  },
}
