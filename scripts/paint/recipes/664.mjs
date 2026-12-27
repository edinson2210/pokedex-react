// Scatterbug
import { line, mix, oval, step } from '../paint.mjs'

const GREY = '#6c7074'
const CREAM = '#f0d9a8'

export default {
  file: 'pm0664_00_00',
  look: '0,0.15,-0.2,1.2',
  pose: { turn: { Hips: [32, 0, 0], Tail: [38, 0, 0] } },
  size: () => 1024,
  // The file has it looking at the ground: here z is up and the face is below
  paint({ node, material }, p) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      const a = Math.atan2(x, 0.5 - p.y)
      const base = mix(GREY, '#3c3e41', oval(a, p.z, 0.72, 0.15, 0.27, 0.19, 0.01))
      const color = mix(base, CREAM, oval(a, p.z, 0.72, 0.15, 0.245, 0.17, 0.01))
      return Math.abs(a - 0.72) < 0.1 && Math.abs(p.z - 0.15) < 0.095 ? '#141416' : color
    }
    if (material === 'BodyDodoVco') return '#ffffff'
    if (material === 'Body01') return '#17171a'
    if (!/BodySkin/.test(node)) return '#ffffff'
    if (material === 'Mouth')
      return mix(
        GREY,
        '#3c3e41',
        line(
          x,
          p.z,
          [
            [0, -0.12],
            [0.14, -0.2],
          ],
          0.008,
          0.003,
        ),
      )
    if (p.y < 0.04 && p.z < -0.02) return '#ffffff'
    if (p.z < -0.36) {
      const round = 0.1 + (-p.z - 0.35) * 0.19
      if (Math.hypot(p.x, p.y - 0.5) > Math.min(0.215, round) + 0.014) return CREAM
      return mix(
        GREY,
        '#45484b',
        step(0.012, 0.006, Math.abs(((((p.z * 5) % 1) + 1) % 1) - 0.5) * 0.2),
      )
    }
    return mix(GREY, '#45484b', step(0.008, 0.004, x) * (p.z > -0.05 && p.y < 0.6 ? 1 : 0))
  },
  move(_, p, n) {
    p.set(p.x, p.z, -p.y)
    n.set(n.x, n.z, -n.y)
  },
}
