// Sizzlipede
import { eye, mix, oval, step } from '../paint.mjs'

const RED = '#e6312d'

export default {
  file: 'pm0850_00_00',
  look: '0,2.6,4.6,3',
  pose: {
    turn: {
      Spine1: [-22, 0, 0],
      Spine2: [-18, 8, 0],
      Spine4: [6, 10, 0],
      Spine5: [14, 0, 0],
      Spine6: [16, 0, 0],
      Neck: [12, 0, 0],
      Hips2: [10, -14, 0],
      Hips3: [12, -14, 0],
      Hips5: [-12, 0, 0],
    },
  },
  size: ({ material }) => (/Eye|AInc00/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      return eye(RED, x, p.y, {
        at: [0.36, 0.735],
        white: [0.27, 0.15, '#ffd840'],
        pupil: [0.05, 0.12, '#35160f', -0.02],
        edge: [0.03, '#6b1a14'],
        lid: (u, v) => v > 0.03 + u * 0.32,
      })
    }
    if (material === 'BodyBInc') return mix('#ffb42c', '#ff7a1c', step(0.35, 0, p.y))
    if (material === 'BodyAInc01' || material === 'BodyA01') return '#ffc53a'
    if (material === 'BodyA00')
      return Math.abs(((((p.z / 1.4 + 0.5) % 1) + 1) % 1) - 0.5) < 0.025 ? '#4a211b' : '#7a3c31'
    if (n.y < -0.6 && x < 0.5) {
      const z = p.z / 1.4
      const r = Math.hypot(p.x, (z - Math.round(z)) * 1.4)
      return r > 0.2 && r < 0.32 ? '#ffc53a' : RED
    }
    return mix(RED, '#ffb42c', p.z > 4 && n.y > 0.8 ? oval(p.x, p.z, 0, 4.7, 0.3, 0.12, 0.03) : 0)
  },
}
