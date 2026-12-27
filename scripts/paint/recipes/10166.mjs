// Farfetch'd, Galar form
import { eye, line, mix, oval, step } from '../paint.mjs'

const BROWN = '#5e4c49'

export default {
  file: 'pm0083_00_31',
  pose: { turn: { LArm: [0, -20, -50], RArm: [0, 20, 35] } },
  size: ({ material }) => (/Eye|BodyA$/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      const face = eye(BROWN, x, p.y, {
        at: [0.036, 0.318],
        white: [0.0195, 0.0145],
        pupil: [0.0055, 0.0075, '#1a1414', -0.005],
        lid: (u, v) => v > 0.001 + u * 0.55,
      })
      const brow = Math.max(
        line(
          x,
          p.y,
          [
            [0.006, 0.303],
            [0.036, 0.325],
            [0.062, 0.343],
          ],
          0.0052,
        ),
        line(
          x,
          p.y,
          [
            [0.0, 0.326],
            [0.022, 0.346],
          ],
          0.0042,
        ),
      )
      return mix(face, '#1d1718', brow)
    }
    if (material === 'BodyAVco') return mix('#f3b42c', '#d38e1d', step(0.1, -0.9, n.y))
    if (material === 'BodyBVco')
      return mix('#f4f2e6', mix('#8fc24a', '#2f8a34', step(0.5, 0.7, p.y)), step(0.36, 0.52, p.y))
    if (/BodySkin/.test(node)) {
      const chest = p.z > 0.1 ? oval(x, p.y, 0, 0.12, 0.07, 0.115, 0.006) : 0
      return mix(BROWN, '#efe6d8', chest)
    }
    return BROWN
  },
  move({ material }, p, n) {
    // Its leek stood behind like a tree: it rests on the shoulder, with the leaves behind
    if (material !== 'BodyBVco') return
    const turn = ({ x, y, z }) => [x, -0.42 * y + 0.9075 * z, -0.9075 * y - 0.42 * z]
    const [x, y, z] = turn({ x: p.x, y: p.y, z: p.z + 0.18 })
    p.set(x - 0.12, y + 0.45, z + 0.4)
    n.set(...turn(n))
  },
}
