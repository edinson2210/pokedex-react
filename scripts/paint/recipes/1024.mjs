// Terapagos, normal form
import { eye, line, mix, step } from '../paint.mjs'

const [NAVY, MINT, LILAC] = ['#35258c', '#3ce8c2', '#b99be8']

export default {
  file: 'pm1024_11_00',
  look: '0,0.62,0.5,0.75',
  drop: ({ material }) => material === 'BodyTra',
  pose: {
    whole: true,
    turn: {
      neck_01: [-16, 0, 0],
      neck_02: [-14, 0, 0],
      neck_03: [-8, 0, 0],
      head: [30, 0, 0],
      tail_02: [10, 0, 0],
      tail_03: [12, 0, 0],
    },
  },
  size: ({ material }) => (/^Body$|Eye/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    if (/Eye/.test(material)) {
      const [u, v] = [Math.abs(p.z - 0.672), Math.abs(p.y - 0.492)]
      const face = eye(NAVY, p.z, p.y, {
        at: [0.668, 0.495],
        white: [0.046, 0.06],
        iris: [0.031, 0.047, '#2d92ea', 0.006],
        pupil: [0.018, 0.029, '#1b2a6e', 0.007],
        edge: [0.008, '#ee3f8e'],
      })
      return Math.sqrt(u) + Math.sqrt(v) < 0.118 ? '#ffffff' : face
    }
    if (material === 'BodyEnv00') return mix(MINT, LILAC, step(0.76, 0.93, p.y))
    if (/BodyInc|Env01/.test(material))
      return mix(
        '#f4f8c4',
        '#b7f0cf',
        step(0.42, 0.24, p.y) * 0.8 + step(0, 0.9, Math.abs(n.x)) * 0.2,
      )
    if (p.z < -0.6) return MINT
    const mouth =
      p.z > 0.66
        ? line(
            Math.abs(p.x),
            p.y,
            [
              [0, 0.378],
              [0.03, 0.383],
              [0.05, 0.395],
            ],
            0.0055,
            0.001,
          )
        : 0
    return mix(mix(NAVY, '#241763', step(0, -0.9, n.y)), '#e8468c', mouth)
  },
}
