// Poltchageist, counterfeit form
import { line, mix, noise, oval, step } from '../paint.mjs'

const [CREAM, BLACK, TEA, BROWN, SLIME] = ['#f3ecdc', '#3f3437', '#58c06c', '#6d4a34', '#5fcb74']
const ring = (x, y, cx, cy, rx, ry, wide) =>
  Math.min(oval(x, y, cx, cy, rx, ry, 0.0008), 1 - oval(x, y, cx, cy, rx - wide, ry - wide, 0.0008))

export default {
  file: 'pm1012_11_00',
  look: '0,0.45,-0.1,0.42',
  // The tea that overflows in its attacks
  drop: ({ node }) => /Body[CDF]Skin|Head[AC]Skin|UpperPowder/.test(node),
  size: ({ node }) => (/Fake/.test(node) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Body01')
      return mix(SLIME, '#3fa358', noise(p.x * 60, p.y * 60, p.z * 60) * 0.6)
    if (/HeadB/.test(node)) return CREAM
    if (/BodyB/.test(node)) return '#efe3a6'
    if (p.y > 0.578) return BROWN
    if (n.z < 0.12) return BLACK
    const face = Math.max(
      oval(x, p.y, 0, 0.39, 0.112, 0.105, 0.002),
      oval(x, p.y, 0, 0.47, 0.055, 0.092, 0.002),
    )
    const color = mix(BLACK, CREAM, face)
    const drawing = Math.max(
      ring(x, p.y, 0.046, 0.437, 0.027, 0.044, 0.0052),
      ring(x, p.y, 0.046, 0.437, 0.0155, 0.031, 0.0045),
      ring(x, p.y, 0, 0.372, 0.021, 0.0105, 0.0042),
      ...[0.036, 0.048, 0.06].map((at) =>
        line(
          x,
          p.y,
          [
            [at, 0.396],
            [at + 0.004, 0.376],
          ],
          0.0022,
          0.0008,
        ),
      ),
      oval(x, p.y, 0, 0.532, 0.0105, 0.0115, 0.001),
      oval(x, p.y, 0.0145, 0.507, 0.0105, 0.0115, 0.001),
    )
    const drip =
      p.x < -0.02
        ? line(
            p.x,
            p.y,
            [
              [-0.02, 0.6],
              [-0.035, 0.55],
              [-0.06, 0.53],
            ],
            0.006,
            0.001,
          )
        : 0
    return mix(mix(color, '#2a2023', drawing), TEA, drip)
  },
  move({ node }, p, n) {
    if (/HeadB/.test(node)) p.y -= 0.112
    if (!/BodyB/.test(node)) return
    // The spoon that it holds
    const [x, y, z] = [p.x, p.y - 0.32, p.z - 0.12]
    p.set(0.3 + 0.866 * y + 0.5 * z, 0.47 + 0.5 * y - 0.866 * z, -0.13 - x)
    n.set(0.866 * n.y + 0.5 * n.z, 0.5 * n.y - 0.866 * n.z, -n.x)
  },
}
