// Sinistcha, unremarkable form
import { line, mix, noise, oval, step } from '../paint.mjs'

const [CREAM, BLACK, TEA, BROWN, WHISK] = ['#f3ecdc', '#3f3437', '#4fb865', '#6d4a34', '#f3ebae']
const ring = (x, y, cx, cy, rx, ry, wide) =>
  Math.min(oval(x, y, cx, cy, rx, ry, 0.0008), 1 - oval(x, y, cx, cy, rx - wide, ry - wide, 0.0008))

export default {
  file: 'pm1013_11_00',
  look: '0,0.42,0.2,0.55',
  // Another whisk, its drops and the other ghost that comes out below
  drop: ({ node }) => /HairB|Drop|Body[BDE]Skin/.test(node),
  size: ({ node }) => (/Fake|BodyA/.test(node) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Hair/.test(node)) return p.y > 0.572 && p.y < 0.59 ? '#2a2023' : WHISK
    if (/Cup/.test(node)) return '#e8b98f'
    if (/Fake/.test(node)) {
      if (p.y > 0.383) return BROWN
      if (p.y < 0.163) return '#d8c79a'
      const front = p.z > 0.14 && x < 0.135
      if (!front) return BLACK
      const drawing = Math.max(
        ring(x, p.y, 0.072, 0.292, 0.036, 0.056, 0.0062),
        ring(x, p.y, 0.072, 0.292, 0.0195, 0.038, 0.0055),
        line(
          x,
          p.y,
          [
            [0, 0.222],
            [0.03, 0.222],
            [0.055, 0.232],
            [0.08, 0.24],
            [0.1, 0.236],
          ],
          0.0036,
          0.001,
        ),
        ...[0.055, 0.075].map((at) =>
          line(
            x,
            p.y,
            [
              [at, 0.233],
              [at + 0.005, 0.208],
            ],
            0.003,
            0.001,
          ),
        ),
      )
      return mix(CREAM, '#2a2023', drawing)
    }
    const green = mix(TEA, '#3a9850', noise(p.x * 24, p.y * 24, p.z * 24) * 0.5)
    if (!/Eye|Mouth/.test(material)) return green
    const [u, v] = [x - 0.028, p.y - 0.532]
    const spiral = Math.abs(
      Math.hypot(u, v * 0.85) - 0.0045 - ((Math.atan2(v, u) + Math.PI) / (2 * Math.PI)) * 0.0075,
    )
    const drawn = Math.hypot(u, v * 0.85) < 0.0145 ? step(0.0027, 0.0017, spiral) : 0
    return mix(
      green,
      '#e9ee6a',
      Math.max(
        drawn,
        line(
          x,
          p.y,
          [
            [0, 0.4955],
            [0.008, 0.498],
            [0.013, 0.504],
          ],
          0.0022,
          0.0007,
        ),
      ),
    )
  },
}
