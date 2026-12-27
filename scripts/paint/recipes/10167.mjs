// Weezing, Galar form
import { eye, line, mix, oval, step } from '../paint.mjs'

const GREY = '#84898f'
const BIG = -0.03

export default {
  file: 'pm0110_00_31',
  drop: ({ node, material }) => /Smoke/.test(material) || /Cloud/.test(node),
  size: ({ material }) => (/BodyA|Eye/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    if (material === 'BodyC') return mix('#e2f38f', '#b7cf5c', step(0.1, -0.9, n.y))
    if (material === 'Eye') {
      return eye(GREY, Math.abs(p.x - 0.0675), p.y, {
        at: [0.0145, 0.3315],
        white: [0.0095, 0.006],
        pupil: [0.002, 0.003, '#1b1d20', 0.001, 0.001],
        lid: (_, v) => v > 0.003,
      })
    }
    if (/BodyCSkin/.test(node)) return mix('#7b8086', '#5e6369', step(0.4, 0.47, p.y) * 0.5)
    if (material === 'BodyB' || p.z < 0 || p.x > 0.03)
      return mix(GREY, '#62676d', step(0.1, -0.9, n.y))
    const [u, v] = [Math.abs(p.x - BIG), p.y]
    let color = eye(mix(GREY, '#62676d', step(0.1, -0.9, n.y)), u, v, {
      at: [0.0235, 0.3335],
      white: [0.0145, 0.008],
      pupil: [0.003, 0.004, '#1b1d20', -0.002, 0.001],
      lid: (_, w) => w > 0.0045,
    })
    // Open mouth with fangs under its moustache, and the skull on the belly
    color = mix(color, '#7c2530', oval(u, v, 0, 0.3165, 0.045, 0.006, 0.001))
    const fang = Math.max(
      oval(u, v, 0.0405, 0.3195, 0.0032, 0.008, 0.0006),
      oval(u, v, 0.0145, 0.322, 0.0055, 0.003, 0.0006),
    )
    color = mix(color, '#ffffff', fang)
    const skull = Math.max(
      Math.min(
        oval(u, v, 0, 0.29, 0.0135, 0.0095, 0.001),
        1 - oval(u, v, 0, 0.29, 0.0085, 0.0052, 0.001),
      ),
      line(
        u,
        v,
        [
          [0, 0.2745],
          [0.03, 0.2655],
        ],
        0.0021,
        0.0006,
      ),
      line(
        u,
        v,
        [
          [0, 0.2745],
          [0.03, 0.2835],
        ],
        0.0021,
        0.0006,
      ),
    )
    return mix(color, '#efe2b4', skull)
  },
}
