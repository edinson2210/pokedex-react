// Iron Bundle
import { eye, mix, noise, step } from '../paint.mjs'

const [RED, WHITE, YELLOW, SKY, INK] = ['#dc2f2c', '#f8f8f8', '#f2dc4c', '#4ab2f6', '#26262b']

export default {
  file: 'pm0991_00_00',
  look: '-0.02,0.5,0.8,0.5',
  // One glass is enough, with the eyes painted on it
  drop: ({ node }) => /EyeSkin|GlassB/.test(node),
  // The long poles that join its head and its sack when it unfolds
  cut: ({ node, material }, p) =>
    material === 'BodyBInc' &&
    Math.abs(p.x) < 0.03 &&
    (/Tail/.test(node) ? p.z > -0.515 : p.y > 0.34 && p.y < 0.672),
  pose: { whole: true, turn: { left_arm_01: [0, -14, -58], right_arm_01: [0, 14, 58] } },
  size: ({ material }) => (/A0[01]|Tra|Para/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/GlassA/.test(node)) {
      return eye(INK, x, p.y, {
        at: [0.054, 0.774],
        white: [0.027, 0.039, '#58b4f2'],
        pupil: [0.0145, 0.024, INK, -0.002],
        light: [-0.006, 0.011, 0.005],
      })
    }
    if (/TailSkin/.test(node)) {
      if (material === 'BodyBInc') return p.z < -0.8 ? '#e9eef2' : INK
      const snow = noise(p.x * 34, p.y * 34, p.z * 34)
      return mix(mix(SKY, '#2f97e0', step(0.2, -0.8, n.y)), '#ffffff', step(0.83, 0.88, snow))
    }
    if (material === 'BodyBInc') return p.z > 0.82 && p.y < 0.3 ? SKY : INK
    if (material === 'BodyA00') return WHITE
    if (material === 'BodyA02') return YELLOW
    if (material === 'BodyA03') return INK
    return mix(RED, '#b01f20', step(0, -0.9, n.y))
  },
  move({ node }, p, n) {
    if (/Tail/.test(node) && p.z < -0.4) {
      // The sack waits at its side, with the mouth to the front
      p.set(-p.x - 0.3, p.y, -(p.z + 0.68) + 0.68)
      n.set(-n.x, n.y, -n.z)
    } else if (p.y > 0.6) p.y -= 0.268
  },
}
