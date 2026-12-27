// Regidrago
import { Euler, Matrix4, Vector3 } from 'three'
import { mix, step } from '../paint.mjs'

const [GREEN, PINK] = ['#446660', '#f0145f']
const degrees = Math.PI / 180
/** Each half of the head is an arm: the file has them closed around the body */
const ARMS = {
  upper: { from: new Vector3(0, 0.8, 0), to: new Vector3(-0.37, 0.56, 0.04), turn: [75, -62, 8] },
  lower: { from: new Vector3(0, 0.13, 0.12), to: new Vector3(0.36, 0.5, 0), turn: [68, -118, 16] },
}
for (const arm of Object.values(ARMS)) {
  const [x, y, z] = arm.turn.map((one) => one * degrees)
  arm.matrix = new Matrix4()
    .makeRotationFromEuler(new Euler(0, 0, z))
    .multiply(new Matrix4().makeRotationFromEuler(new Euler(0, y, 0)))
    .multiply(new Matrix4().makeRotationFromEuler(new Euler(x, 0, 0)))
}

export default {
  file: 'pm0895_00_00',
  look: '0,0.45,0,0.7',
  size: ({ material }) => (/BodyAInc/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    if (/BIncVco/.test(material)) return '#2f9fe4'
    if (material === 'BodyA') return '#d8125a'
    if (material === 'BodyAIncVco') {
      const a = Math.atan2(p.x, p.z + 0.12)
      const tooth = Math.abs(((((a * 2.4) % 1) + 1) % 1) * 2 - 1) * 0.05
      const jaw = Math.min(Math.abs(p.y - 0.5 - tooth), Math.abs(p.y - 0.35 + tooth))
      return mix(
        mix(PINK, '#b50c48', step(0, -0.9, n.y)),
        '#a30b43',
        p.z > -0.15 ? step(0.005, 0.003, jaw) : 0,
      )
    }
    return mix(GREEN, '#2f4a46', step(0.2, -0.8, n.y))
  },
  move({ material }, p, n) {
    if (!/^BodyA(Inc)?$/.test(material)) return
    const { from, to, matrix } = p.y > 0.5 ? ARMS.upper : ARMS.lower
    p.sub(from).applyMatrix4(matrix).add(to)
    n.applyMatrix4(matrix)
  },
}
