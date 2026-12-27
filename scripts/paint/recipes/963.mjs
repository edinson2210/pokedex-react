// Finizen
import { eye, mix, oval, step } from '../paint.mjs'

const [BLUE, WHITE] = ['#58c3dc', '#f7fafb']

export default {
  file: 'pm0963_00_00',
  look: '0,0.42,0.6,0.95',
  pose: {
    whole: true,
    turn: { tail_01: [-12, 0, 0], tail_02: [-14, 0, 0], tail_03: [-10, 0, 0], neck: [6, 0, 0] },
  },
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      return eye(WHITE, x, p.y, {
        at: [0.243, 0.44],
        white: [0.043, 0.108],
        iris: [0.03, 0.084, '#2d7fd2', -0.003],
        pupil: [0.016, 0.046, '#1f2440', -0.004],
        light: [-0.005, 0.045, 0.011],
        edge: [0.004, '#22304f'],
      })
    }
    if (material === 'BodyTra') return '#a9ccfa'
    if (material === 'Body01') return '#f3a3b8'
    if (!/BodySkin/.test(node)) return '#2d6f8c'
    if (p.y > 0.8 && x < 0.05) return p.y > 0.88 + (p.z + 0.05) * 0.25 ? WHITE : BLUE
    // Fins and tail in blue; belly, chin and around the eye in white
    if (x > 0.345 || p.z < -0.62) return BLUE
    if (p.z > 0.86) return p.y > 0.325 ? BLUE : WHITE
    const around = Math.hypot((p.y - 0.43) / 0.17, (p.z - 0.755) / 0.115) < 1 && x > 0.15
    const belly = p.y < 0.335 + step(0.2, 0.7, p.z) * 0.04
    if (around || belly) return WHITE
    // A wave drawn along the side
    const wave = 0.55 - (0.4 - p.z) * 0.2 + 0.035 * Math.sin(p.z * 17)
    const drawn = p.z < 0.48 && p.z > -0.42 ? step(0.017, 0.012, Math.abs(p.y - wave)) : 0
    return mix(
      mix(BLUE, '#3fa7c4', step(0, -0.9, n.y)),
      WHITE,
      Math.max(drawn, oval(p.z, p.y, 0.05, wave + 0.05, 0.001, 0.001)),
    )
  },
}
