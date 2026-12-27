// Scovillain
import { Euler, Matrix4, Vector3 } from 'three'
import { mix, oval, step } from '../paint.mjs'

const [RED, GREEN, LEAF, FOREST] = ['#f5512c', '#5cc56e', '#459e74', '#2f6b4b']
/** The heads float in front in the file: each one goes to its stem */
const HEADS = {
  red: {
    from: new Vector3(0, 0.83, 0.33),
    to: new Vector3(-0.235, 0.92, 0.09),
    matrix: new Matrix4().makeRotationFromEuler(new Euler(0.08, -0.35, 0.1)),
  },
  green: {
    from: new Vector3(0, 0.448, 0.33),
    to: new Vector3(0.235, 0.9, 0.09),
    matrix: new Matrix4().makeRotationFromEuler(new Euler(0.08, 0.35, -0.1)),
  },
}

export default {
  file: 'pm0952_00_00',
  look: '0,0.88,0.2,0.85',
  size: ({ material }) => (/Body03|Eye/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      const y = material === 'EyeA' ? 0.834 : 0.448
      return mix(
        '#2b2a26',
        material === 'EyeA' ? '#c93426' : '#66803c',
        oval(x, p.y, 0.098, y, 0.021, 0.021, 0.003),
      )
    }
    if (material === 'Body02') return '#fbf8ee'
    if (material === 'Body03') {
      const top = p.y > 0.63
      const inside =
        p.z < 0.42 &&
        n.z > 0.1 &&
        x < 0.1 &&
        (top ? p.y < 0.8 && p.y > 0.69 : p.y < 0.42 && p.y > 0.31)
      const skin = top ? RED : GREEN
      return inside
        ? top
          ? '#d5561e'
          : '#d87a28'
        : mix(skin, top ? '#c93a1c' : '#3d9c52', step(0, -0.9, n.y))
    }
    if (material === 'Body01') return LEAF
    return mix(FOREST, '#204d36', step(0, -0.9, n.y))
  },
  move(_, p, n) {
    if (p.z < 0.16) return
    const { from, to, matrix } = p.y > 0.64 ? HEADS.red : HEADS.green
    p.sub(from).applyMatrix4(matrix).add(to)
    n.applyMatrix4(matrix)
  },
}
