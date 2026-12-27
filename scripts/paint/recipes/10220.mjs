// Centiskorch gigamax
import { CatmullRomCurve3, Vector3 } from 'three'
import { mix, noise, oval, step } from '../paint.mjs'

/** Half of its length in the file, where it lies straight as a ruler */
const HALF = 5.24
const WIDE = 2.7
const path = new CatmullRomCurve3(
  [
    [-2.7, 0.5, 0.6],
    [-2.2, 0.95, 0.3],
    [-1.6, 0.35, 0],
    [-0.8, 0.3, 0.75],
    [0.4, 0.3, 1.15],
    [1.4, 0.35, 0.5],
    [1.2, 0.45, -0.6],
    [0.3, 0.8, -1],
    [-0.35, 1.6, -0.75],
    [-0.2, 2.5, -0.4],
    [0.35, 3.2, -0.15],
    [0.2, 3.85, 0.15],
    [-0.5, 4.1, 0.55],
  ].map((at) => new Vector3(...at)),
)

/** Its place on the path: from straight along z to a cobra that rises */
function follow(p, n) {
  const t = Math.min(1, Math.max(0, (p.z + HALF) / (2 * HALF)))
  const at = path.getPointAt(t)
  const ahead = path.getTangentAt(t)
  // The back with its circles looks up on the ground and forwards when it stands
  const up = new Vector3(0, 1, 0).lerp(new Vector3(0.1, 0.15, 1), step(0.45, 1.3, at.y))
  up.addScaledVector(ahead, -up.dot(ahead)).normalize()
  const side = up.clone().cross(ahead)
  const over = (Math.abs(p.z) - HALF) * Math.sign(p.z)
  const [x, y, nx, ny, nz] = [p.x * WIDE, (p.y - 0.5) * WIDE, n.x, n.y, n.z]
  p.copy(at).addScaledVector(side, x).addScaledVector(up, y)
  if (Math.abs(over) > 0 && t % 1 === 0) p.addScaledVector(ahead, over)
  n.set(0, 0, 0).addScaledVector(side, nx).addScaledVector(up, ny).addScaledVector(ahead, nz)
}

export default {
  file: 'pm0851_81_00',
  // Pillars and masks of the fire at both ends, which is a film in the game
  drop: ({ material }) => /Fire|BEye/.test(material),
  glow: ({ material }) => material === 'BodyBInc',
  tile: ({ material }) => (material === 'BodyBInc' ? 0.385 : 0),
  size: () => 512,
  unwrap: ({ material }) => material === 'BodyAInc',
  paint({ material }, p, n) {
    if (material === 'BodyBInc') {
      const along = p.z / 0.385
      const r = Math.hypot(p.x, (along - Math.round(along)) * 0.34)
      const ring =
        Math.abs(r - 0.022) < 0.008 || Math.abs(r - 0.052) < 0.006 || Math.abs(r - 0.078) < 0.004
      return ring ? '#fff06a' : mix('#ffa51f', '#ff8416', r / 0.14)
    }
    if (material === 'AEye')
      return oval(Math.abs(p.x), p.z, 0.06, 5.2, 0.022, 0.016) > 0.5 ? '#ffd93b' : '#4a1c18'
    if (/AVco/.test(material) || material === 'BodyA')
      return mix('#5a211c', '#8a3a2c', step(-0.5, 1, n.y))
    return mix('#d8291f', '#f2602a', noise(p.x * 9, 1, p.z * 3) * 0.5)
  },
  move({ material }, p, n) {
    // Its panels lay so close to the body that a curve would hide them
    if (material === 'BodyBInc') p.y += 0.012
    follow(p, n)
  },
}
