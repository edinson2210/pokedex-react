// Darmanitan in its trance
import { eye, line, mix, oval, step } from '../paint.mjs'

const [BLUE, SHADE, PALE, INK] = ['#58a9c6', '#3f87a5', '#a3c4ea', '#27323c']

export default {
  file: 'pm0555_12_00',
  look: '0,0.72,0.3,0.6',
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyVco') {
      if (p.y > 0.76 && x < 0.32) return mix('#f8ad42', '#e28d25', step(0.1, -0.9, n.y))
      const nails = p.y < 0.2 ? [0.06, 0.1, 0.14] : [0.34, 0.43, 0.52]
      const front = p.y < 0.2 ? p.z > 0.3 : p.z > -0.02
      if (front && nails.some((y) => Math.abs(p.y - y) < 0.0045)) return INK
      return PALE
    }
    const skin = mix(BLUE, SHADE, step(0, -0.9, n.y))
    if (p.z < 0.1) return skin
    // Its mask, between its eyebrows and its moustache
    const lip = 0.645 + 0.045 * Math.cos(x * 24) * (x < 0.14 ? 1 : 0) + Math.max(0, x - 0.14) * 0.25
    const mask = p.y > lip && p.y < 0.855 - x * 0.05 && x < 0.385 - (p.y - 0.65) * 0.42
    let color = mask ? PALE : skin
    if (
      Math.abs(
        p.y -
          (0.578 + 0.028 * Math.cos(x * 24) * (x < 0.14 ? 1 : 0) - 0.05 * Math.max(0, x - 0.14)),
      ) < 0.0055 &&
      x < 0.36
    )
      color = INK
    color = eye(color, x, p.y, {
      at: [0.148, 0.74],
      edge: [0.007, INK],
      white: [0.066, 0.058],
    })
    for (const at of [0, 0.2])
      color = mix(color, PALE, oval(x, p.y, at, 0.36, 0.056, 0.098, 0.004) * step(0.2, 0.25, p.z))
    return color
  },
}
