// Glimmet
import { mix, oval, step } from '../paint.mjs'

const [BLUE, LILAC] = ['#1a70e6', '#aa9fd6']
const NECK = 0.68

export default {
  file: 'pm0969_00_00',
  look: '0,0.5,1,1.1',
  // Its eyes shine inside of a glass: they are painted on it
  drop: ({ node, material }) => /Eye/.test(node) || material === 'Body01',
  size: () => 1024,
  paint({ node, material }, p, n) {
    if (/BodyASkin/.test(node)) return '#3d6a5e'
    if (material === 'BodyEnv') {
      const eyes = oval(Math.abs(p.x), p.y, 0.092, 0.5, 0.034, 0.062, 0.006)
      const glass = mix('#c9d9f4', '#8fa9d8', step(0.55, 0.05, n.z))
      return mix(glass, '#fff03a', p.z > 0.97 ? eyes : 0)
    }
    if (/BodyBSkin/.test(node)) {
      const a = (Math.atan2(p.x, p.y - 0.5) / Math.PI) * 3
      const r = Math.hypot(p.x, p.y - 0.5)
      const vein = Math.abs(a - Math.round(a)) * r < 0.006 && r > 0.26 && r < 0.42
      return vein ? '#59cbe8' : mix(BLUE, '#1450b8', step(0.42, 0.22, r))
    }
    const seam = Math.abs(p.x) < 0.008 || Math.abs(p.y - 0.5) < 0.008
    return mix(LILAC, '#7468a6', Math.max(seam ? 0.7 : 0, step(-1.25, -1.45, p.z) * 0.5))
  },
  move(_, p, n) {
    // The body lies behind the flower in the file: it hangs from it
    if (p.z > NECK) return
    const [y, z] = [p.y - 0.5, p.z - NECK]
    p.set(p.x, 0.5 + z, NECK - y)
    n.set(n.x, n.z, -n.y)
  },
}
