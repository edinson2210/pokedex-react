// Thundurus, therian form
import { eye, mix, noise, oval, roll, step } from '../paint.mjs'

const [SKY, SHADE, PURPLE, WHITE] = ['#6cc3f4', '#469fd4', '#514779', '#f7f8fb']

export default {
  file: 'pm0642_12_00',
  look: '0,0.7,0.7,0.35',
  size: ({ material }) => (/^BodyA$|Eye/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Ball/.test(node)) return mix('#4a4d54', '#2c2e33', step(0.2, -0.8, n.y))
    if (/Hige/.test(node) || material === 'BodyB00' || material === 'BodyBDodoVco')
      return mix(WHITE, '#cfd6e2', step(0.1, -0.9, n.y))
    if (/Cloud/.test(node)) return PURPLE
    if (material === 'BodyB02') return p.y < 0.45 && p.y > 0.3 && p.z > 0.4 ? '#1f8fe0' : PURPLE
    if (material === 'Eye')
      return eye(SKY, x, p.y, {
        at: [0.045, 0.735],
        edge: [0.003, '#232a3a'],
        white: [0.02, 0.0145, '#f8dc48'],
        pupil: [0.0045, 0.0055, '#1c1c20', -0.004],
      })
    const skin = mix(SKY, SHADE, step(0, -0.9, n.y))
    if (/Ago/.test(node)) return skin
    // Its legs, and the marks of its chest, its shoulders and its back
    if (p.y < 0.235 + 0.02 * Math.sin(x * 90)) return mix(PURPLE, '#3c345c', step(0, -0.9, n.y))
    const chest = p.z > 0.55 ? oval(x, p.y, 0.045, 0.52 + x * 0.2, 0.062, 0.05, 0.004) : 0
    const spots = [
      [0.17, 0.52],
      [0.13, 0.36],
      [0.07, 0.62],
    ]
    const behind =
      p.z < 0.62 ? Math.max(...spots.map(([u, v]) => oval(x, p.y, u, v, 0.026, 0.03, 0.004))) : 0
    return mix(skin, PURPLE, Math.max(chest, behind))
  },
  move({ node, material }, p, n) {
    if (/Ball/.test(node) || material === 'BodyB02')
      roll(p, n, { from: 0.28, level: 0.225, radius: 0.34, turn: 2.6 })
  },
}
