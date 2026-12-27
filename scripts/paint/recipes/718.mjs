// Zygarde, 50% form
import { mix, noise, oval, step } from '../paint.mjs'

const BLACK = '#3a3031'
const GREEN = '#9be61a'
/** 1 inside of a hexagon */
const hexagon = (x, y, cx, cy, r) => {
  const [u, v] = [Math.abs(x - cx), Math.abs(y - cy)]
  return Math.max(u * 0.866 + v * 0.5, v) < r ? 1 : 0
}

export default {
  file: 'pm0718_00_00',
  look: '0.02,0.86,0.08,0.4',
  drop: ({ material }) => material === 'EffBInc00',
  pose: {
    turn: {
      Hips: [-12, 0, 0],
      Tail1: [12, 0, 0],
      Tail2: [28, 0, 0],
      Tail3: [30, 0, 0],
      Tail4: [26, 18, 0],
      Tail5: [6, 16, 0],
      Tail6: [-8, 12, 0],
      Tail7: [-8, 0, 0],
    },
  },
  size: ({ material }) => (/BodyA|EffBInc01/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    if (material === 'EffAEyeInc')
      return mix(GREEN, '#ffffff', oval(p.x, p.z, 0.037, 0.093, 0.009, 0.011, 0.002))
    if (material === 'EffAInc') return GREEN
    if (material === 'EffBInc01') {
      const cell = Math.max(
        hexagon(p.x, p.y, 0.012, 0.56, 0.016),
        hexagon(p.x, p.y, -0.02, 0.36, 0.014),
        hexagon(p.x, p.y, 0.02, 0.24, 0.012),
      )
      return cell ? '#f4ffdc' : mix(GREEN, '#7cc010', noise(p.x * 40, p.y * 12, 1) * 0.5)
    }
    if (material === 'BodyBVco') return mix(BLACK, '#5a4b4c', step(0.2, 1, n.z))
    const side = Math.abs(p.x) > 0.095
    if (p.y < 0.13 || (side && p.y < 0.7) || (p.y < 0.68 && p.y > 0.6 && n.z > 0)) return GREEN
    // White stripes on the side without eyes
    const stripe =
      p.x < -0.02 && p.y > 0.86 && Math.abs(((((p.z * 34) % 1) + 1) % 1) - 0.5) < 0.12 && n.y > 0.3
    return stripe ? '#ffffff' : BLACK
  },
}
