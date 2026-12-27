// Orbeetle gigamax
import { mix, oval, step } from '../paint.mjs'

const RED = '#c4262c'
const TEAL = '#56d0c8'
const DARK = '#3d3236'
/** Middle of each eye painted on the shell, from above */
const EYES = [
  [0, 0.46, 0.105],
  [0.24, 0, 0.12],
  [0.465, 0.345, 0.16],
  [0.465, -0.44, 0.16],
]

function rings(r) {
  const at = Math.floor(r * 7)
  return r > 1 ? '#3b3f7c' : at % 2 ? TEAL : '#f3fbfa'
}

export default {
  file: 'pm0826_81_00',
  // The ray that comes out of it: a solid column without its transparency
  drop: ({ node }) => /Light/.test(node),
  size: ({ material }) => (/BodyB01|CInc01|AInc01/.test(material) ? 1024 : 512),
  unwrap: ({ material }) => /BodyB01|CInc01|AInc01/.test(material),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (/CInc01/.test(material)) {
      const near = EYES.map(([u, v, r]) => Math.hypot(x - u, p.z - v) / r)
      return rings(Math.min(...near))
    }
    if (/CInc00/.test(material))
      return rings(Math.hypot((x - 0.045) / 0.034, (p.y - 0.548) / 0.026))
    if (/BodyB01/.test(material)) {
      const rim = step(0.79, 0.82, Math.hypot(p.x, p.z + 0.05))
      return mix(mix(RED, '#8e1420', step(0.55, 1, p.y)), '#e2373a', rim)
    }
    if (/AInc01/.test(material)) {
      // Below: a lake of light and lamps around it
      const r = Math.hypot(p.x, p.z + 0.05)
      if (r < 0.3) return mix('#7af0ea', '#3cc4d6', r / 0.3)
      const angle = (Math.atan2(p.z + 0.05, p.x) / Math.PI) * 3
      const lamp = Math.hypot((angle - Math.round(angle)) * 0.52, r - 0.54)
      if (lamp < 0.15) return Math.floor(lamp * 40) % 2 ? '#e79a35' : '#5fc9c0'
      return DARK
    }
    if (/AInc00/.test(material)) return mix(DARK, '#57484d', step(0, 1, n.y))
    if (material === 'BodyA00') {
      // Grey face with a red grin
      const grin =
        Math.abs(p.y - (0.505 + x * 0.12)) < 0.004 + 0.004 * Math.sin(x * 420) && x < 0.07
      return grin ? RED : mix('#d9d5da', '#a9a4ad', step(0.55, 0.62, p.y))
    }
    return x > 0.1 && p.y > 0.54 ? '#d9822b' : mix(DARK, '#e08a2c', step(0.31, 0.29, p.y))
  },
}
