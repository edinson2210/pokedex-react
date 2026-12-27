// Lechonk
import { eye, line, mix, oval, step } from '../paint.mjs'

const [COAL, BROWN, PINK] = ['#535d60', '#aa8562', '#f78fa8']

export default {
  file: 'pm0915_00_00',
  look: '0,0.42,0.3,0.95',
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    const face = p.z > 0.2 ? oval(x, p.y, 0.1, 0.42, 0.205, 0.25, 0.006) : 0
    const skin = mix(COAL, BROWN, face)
    if (/Eye/.test(material)) {
      return eye(skin, x, p.y, {
        at: [0.214, 0.39],
        white: [0.06, 0.1],
        pupil: [0.02, 0.036, '#17181a', -0.008, 0.03],
        light: [-0.013, 0.043, 0.006],
        lid: (u, v) => v > 0.05 - u * 0.1,
      })
    }
    if (material === 'Body02') return PINK
    if (material === 'Body01') {
      if (x > 0.17) return '#f6df8a'
      const hole =
        p.z > 0.5
          ? line(
              x,
              p.y,
              [
                [0.03, 0.39],
                [0.056, 0.31],
                [0.078, 0.23],
              ],
              0.0165,
              0.003,
            )
          : 0
      return mix(PINK, '#1f1618', hole)
    }
    // Ears: brown at the tip
    const out = (x / 0.41) ** 2 + ((p.y - 0.475) / 0.42) ** 2 + (p.z / 0.46) ** 2
    if (p.y > 0.49 && x > 0.13 && p.z > 0.33 && out > 1.08) return p.z > 0.47 ? BROWN : COAL
    return mix(skin, '#3b4446', step(0, -0.9, n.y) * (1 - face))
  },
  move({ material }, p, n) {
    // A curl for the tail, which is a straight stick in the file: along (0, 0.684, -0.73)
    if (material !== 'Body00' || p.z > -0.4 || p.y < 0.7) return
    const along = (p.y - 0.77) * 0.684 - (p.z + 0.445) * 0.73
    if (along <= 0) return
    const up = (p.y - 0.77) * 0.73 + (p.z + 0.445) * 0.684
    const r = 0.05
    const a = along / r
    const [cos, sin] = [Math.cos(a), Math.sin(a)]
    const far = sin * (r - p.x)
    const lift = up + along * 0.16
    p.set(r - (r - p.x) * cos, 0.77 + far * 0.684 + lift * 0.73, -0.445 - far * 0.73 + lift * 0.684)
    const [nd, nu] = [n.y * 0.684 - n.z * 0.73, n.y * 0.73 + n.z * 0.684]
    const [nx, ne] = [n.x * cos + nd * sin, nd * cos - n.x * sin]
    n.set(nx, ne * 0.684 + nu * 0.73, -ne * 0.73 + nu * 0.684)
  },
}
