// Sandslash, Alola form
import { eye, mix, oval, step } from '../paint.mjs'

const BLUE = '#c3dfee'

export default {
  file: 'pm0028_61_00',
  size: ({ material }) => (/BodyA$|Eye/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      return eye('#17161d', x, p.y, {
        at: [0.057, 0.502],
        iris: [0.019, 0.021, '#2f93a8', 0, -0.004],
        pupil: [0.011, 0.013, '#0d0c12', 0, 0],
        light: [-0.008, 0.008, 0.0062],
      })
    }
    if (/Spc/.test(material)) return '#f4f3f6'
    if (/Powalen/.test(material)) {
      const far = Math.hypot(p.x, p.y - 0.4, p.z - 0.1)
      return mix('#3fb9dd', '#b5edf6', step(0.12, 0.5, far))
    }
    if (p.y > 0.41) return mix('#eef7fb', '#cfe5f0', step(0.58, 0.68, p.y))
    const belly = p.z > 0.05 ? oval(x, p.y, 0, 0.25, 0.095, 0.15, 0.015) : 0
    return mix(BLUE, '#ffffff', belly)
  },
}
