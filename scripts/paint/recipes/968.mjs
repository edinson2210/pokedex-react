// Orthworm
import { CatmullRomCurve3, Vector3 } from 'three'
import { eye, mix, step } from '../paint.mjs'

const [RED, PEACH, STEEL] = ['#f4594a', '#f9c0ae', '#dcdce0']
const HALF = 3.11
/** The file has it straight along z: it lies on the ground and rises at the front */
const path = new CatmullRomCurve3(
  [
    [2.7, 1, -0.5],
    [1.75, 0.6, -0.15],
    [0.75, 0.5, 0.1],
    [-0.2, 0.75, 0.15],
    [-0.62, 1.55, 0.05],
    [-0.6, 2.4, 0.05],
    [-0.72, 3.05, 0.45],
    [-1.1, 3.2, 1.25],
  ].map((at) => new Vector3(...at)),
)

export default {
  file: 'pm0968_00_00',
  look: '-0.95,3,1,2',
  // Rods that come out of its holes to dig
  drop: ({ node }) => /Feeler/.test(node),
  size: ({ material }) => (/Body00|Env/.test(material) ? 1024 : 256),
  paint({ node, material }, p, n) {
    if (/Eye/.test(material))
      return eye('#8fcaf0', Math.abs(p.x), p.y, {
        at: [0.088, 0.44],
        pupil: [0.014, 0.026, '#1c2430', -0.006],
      })
    if (material === 'Body01') return '#419fd8'
    if (material === 'Body02') return '#6d2a34'
    if (material === 'BodyEnv') return mix(STEEL, '#a9abb4', step(0, -0.9, n.y))
    if (/HeadSkin/.test(node)) return p.y < 0.285 + step(2.9, 2.3, p.z) * 0.08 ? PEACH : RED
    return p.y < 0.45 ? PEACH : RED
  },
  move(_, p, n) {
    const t = Math.min(1, Math.max(0, (p.z + HALF) / (2 * HALF)))
    const at = path.getPointAt(t)
    const ahead = path.getTangentAt(t)
    const up = new Vector3(0, 1, 0).lerp(new Vector3(1, 0, -0.3), Math.max(0, ahead.y) ** 1.5)
    up.addScaledVector(ahead, -up.dot(ahead)).normalize()
    const side = up.clone().cross(ahead)
    const [x, y, nx, ny, nz] = [p.x, p.y - 0.5, n.x, n.y, n.z]
    p.copy(at).addScaledVector(side, x).addScaledVector(up, y)
    n.set(0, 0, 0).addScaledVector(side, nx).addScaledVector(up, ny).addScaledVector(ahead, nz)
  },
}
