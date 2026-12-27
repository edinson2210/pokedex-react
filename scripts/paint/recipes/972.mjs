// Houndstone
import { line, mix, noise, step } from '../paint.mjs'

const [HAIR, PURPLE, BONE, STONE] = ['#f3f3f5', '#b6aedd', '#d3d3d0', '#a8aaa8']

export default {
  file: 'pm0972_00_00',
  look: '0,0.6,0.6,0.95',
  pose: { whole: true, turn: { tail_01: [34, 0, 0], tail_02: [14, 0, 0] } },
  size: () => 1024,
  paint({ node }, p, n) {
    const x = Math.abs(p.x)
    if (/HairSkin|BodySkin/.test(node)) {
      const edge = (/Hair/.test(node) ? 0.57 : 0.71) + (noise(p.x * 14, 1, p.z * 14) - 0.5) * 0.06
      return mix(
        mix(HAIR, '#cfcfdb', step(0.2, -0.8, n.y)),
        PURPLE,
        step(edge - 0.015, edge + 0.015, p.y),
      )
    }
    if (/HeadSkin/.test(node) && p.z < 0.47 && p.y > 0.66) {
      const waves =
        n.z > 0.5
          ? Math.max(
              ...[0.89, 0.835, 0.785].map((y) =>
                line(
                  p.x,
                  p.y,
                  [
                    [-0.05, y],
                    [-0.025, y - 0.012],
                    [0, y],
                    [0.025, y - 0.012],
                    [0.05, y],
                  ],
                  0.0042,
                  0.001,
                ),
              ),
            )
          : 0
      return mix(STONE, '#5d5f5e', waves)
    }
    if (/HeadSkin/.test(node)) {
      // The hole of its nose, and the shadow of the mouth
      if (p.z > 0.6 && p.y > 0.575 && x < 0.05 - (p.y - 0.575) * 0.55 && n.z > 0.1) return '#1f1f22'
      if (n.y < -0.4 && p.y < 0.58) return '#2a2a2d'
      return mix(BONE, '#a9a9a6', step(0.1, -0.9, n.y))
    }
    if (/JawSkin/.test(node) && n.y > 0.2 && x < 0.1 && p.y > 0.36 && p.z < 0.7) return '#1f1f22'
    return mix(BONE, '#a9a9a6', step(0.1, -0.9, n.y))
  },
}
