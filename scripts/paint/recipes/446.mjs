// Munchlax
import { eye, mix, oval, step } from '../paint.mjs'

const TEAL = '#3d7a87'
const CREAM = '#f6e3a2'

export default {
  file: 'pm0446_00_00',
  look: '0,0.62,0.15,0.6',
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Body02') return '#ffffff'
    if (/Eye/.test(material)) {
      const face = eye(TEAL, x, p.y, {
        at: [0.062, 0.66],
        white: [0.034, 0.05],
        pupil: [0.006, 0.0085, '#15181c', -0.006, -0.004],
        edge: [0.004, '#1f4550'],
      })
      return mix(face, '#cf6268', step(0.573, 0.568, p.y) * step(0.165, 0.155, x))
    }
    if (material === 'Body00' || material === 'Body03')
      return mix(TEAL, CREAM, step(0.556, 0.55, p.y))
    if (p.y < 0.07 && Math.hypot(p.x, p.z) < 0.25)
      return n.y < -0.6 ? '#9c6a3a' : p.z > 0.115 && n.z > 0.2 ? '#fbfaf6' : CREAM
    return mix(TEAL, CREAM, p.z > 0 ? oval(x, p.y, 0, 0.345, 0.085, 0.085, 0.004) : 0)
  },
}
