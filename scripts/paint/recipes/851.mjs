// Centiskorch
import { eye, mix, step } from '../paint.mjs'

const RED = '#e2302c'

export default {
  file: 'pm0851_00_00',
  look: '0,2.2,1.3,1.6',
  drop: ({ material }) => /FireMask/.test(material),
  glow: ({ material }) => /Fire/.test(material),
  pose: {
    whole: true,
    scale: Object.fromEntries(
      ['LUpper', 'RUpper', 'LLower', 'RLower'].flatMap((side) => [
        [`${side}Hair1`, 0.55],
        [`${side}Tail1`, 0.55],
      ]),
    ),
    turn: {
      ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [`Spine${n}`, [-14, 0, 0]])),
      ...Object.fromEntries([8, 9, 10, 11, 12].map((n) => [`Spine${n}`, [15, 0, 0]])),
      Neck: [14, 0, 0],
      Hips1: [0, 16, 0],
      Hips2: [0, 18, 0],
      Hips3: [0, 16, 0],
      Hips5: [0, -18, 0],
      Hips6: [0, -20, 0],
      Hips7: [10, -18, 0],
      Hips8: [16, 0, 0],
      Hips9: [14, 0, 0],
    },
  },
  size: ({ material }) => (/Fire/.test(material) ? 256 : 1024),
  unwrap: ({ material }) => material === 'BodyAInc',
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (/Fire/.test(material))
      return mix('#ffd63a', '#ff5a14', step(0.1, 0.75, Math.hypot(p.x, p.y - 0.6)))
    if (/Eye/.test(material)) {
      return eye(RED, x, p.y, {
        at: [0.12, 0.6],
        white: [0.07, 0.034, '#ffdc48'],
        pupil: [0.011, 0.028, '#33140e'],
        edge: [0.008, '#6b1a14'],
        lid: (u, v) => v > 0.006 + u * 0.25,
      })
    }
    if (material === 'BodyAVco' || material === 'BodyA') {
      const seam =
        material === 'BodyA' &&
        x < 0.24 &&
        Math.abs(((((p.z / 0.333 + 0.5) % 1) + 1) % 1) - 0.5) < 0.03
      return seam ? '#4a211b' : '#80402f'
    }
    if (n.y > -0.5)
      return p.z > 1.7 && x < 0.1 && n.y > 0.7 && Math.abs(p.z - 1.95 + x * 0.6) < 0.045
        ? '#ffc53a'
        : RED
    // Lamps along its belly
    const z = p.z / 0.333 - 0.5
    const r = Math.hypot(p.x, (z - Math.round(z)) * 0.333)
    return r < 0.045
      ? '#fff07a'
      : r < 0.085
        ? '#ffb52a'
        : r < 0.1
          ? '#fff07a'
          : r < 0.135
            ? '#ff9a22'
            : RED
  },
}
