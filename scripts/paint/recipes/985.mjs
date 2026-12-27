// Scream Tail
import { eye, mix, oval, step } from '../paint.mjs'

const [PINK, ROSE] = ['#fcd6da', '#f0728a']

export default {
  file: 'pm0985_00_00',
  look: '0,0.42,0.7,0.95',
  pose: {
    whole: true,
    turn: Object.fromEntries(
      [3, 4, 5, 6, 7, 8, 9].map((n) => [
        `hair_${String(n).padStart(2, '0')}`,
        [n < 5 ? -8 : -17, n > 4 ? 5 : 0, 0],
      ]),
    ),
  },
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    const skin = mix(PINK, '#eeb2bd', step(0, -0.9, n.y) * 0.8)
    if (/Eye/.test(material)) {
      const cheek = mix(skin, ROSE, oval(x, p.y, 0.205, 0.258, 0.03, 0.016, 0.003))
      const lash = mix(cheek, '#f58d8f', oval(x, p.y, 0.19, 0.44, 0.06, 0.028, 0.004))
      return eye(lash, x, p.y, {
        at: [0.157, 0.358],
        white: [0.078, 0.092],
        iris: [0.056, 0.069, '#dcb71d', -0.002],
        light: [-0.016, 0.034, 0.0165],
        edge: [0.004, '#b7838c'],
      })
    }
    if (p.y > 0.6 && p.z < 0.25 && x < 0.16) {
      const far = step(0.12, -0.02, p.z + (p.y - 0.75) * 0.3)
      return mix(skin, ROSE, p.y > 0.86 && p.z < -0.02 ? 1 : far)
    }
    // Ears
    if (x > 0.2 && p.y > 0.49 && p.z > 0.5 && n.z > 0.35) {
      const [u, v] = [x - 0.2, p.y - 0.49]
      if (u + v > 0.115 && x < 0.352 && p.y < 0.642 && u > 0.035) return '#24232b'
    }
    if (p.z > 0.8 && x < 0.052 && p.y > 0.258 && p.y < 0.292) return n.z > 0.75 ? skin : '#8f3a50'
    return skin
  },
}
