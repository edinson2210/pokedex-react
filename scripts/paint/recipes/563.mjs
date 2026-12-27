// Cofagrigus
import { mix, oval, step } from '../paint.mjs'

export default {
  file: 'pm0563_00_00',
  look: '0,0.68,0.1,0.6',
  // The shadow around it is closed in the file: open in front, it is an outline
  cut: ({ material }, p) => material === 'BodyC' && Math.abs(p.x) < 0.285 && p.z > -0.03,
  pose: {
    whole: true,
    scale: { LUpperArm1: 0.72, RUpperArm1: 0.72, LLowerArm1: 0.72, RLowerArm1: 0.72 },
    turn: {
      LUpperArm1: [0, 0, 32],
      LUpperArm3: [0, 0, -38],
      LUpperArm5: [0, -15, 58],
      RUpperArm1: [0, 0, -32],
      RUpperArm3: [0, 0, 38],
      RUpperArm5: [0, 15, -58],
      LLowerArm1: [0, 0, 14],
      LLowerArm3: [0, 0, -52],
      LLowerArm5: [0, -15, 34],
      RLowerArm1: [0, 0, -14],
      RLowerArm3: [0, 0, 52],
      RLowerArm5: [0, 15, -34],
    },
  },
  // The medal of the lid goes over the eyes when it opens them
  move({ material }, p) {
    if (material === 'BodyBEnvVco') p.y += 0.055
  },
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyC') return '#4b5054'
    if (/BodyBEnvVco/.test(material)) return '#f2c14a'
    if (material === 'Eye')
      return mix('#f0452c', '#3a1210', oval(x, p.y, 0.045, 0.677, 0.008, 0.007, 0.002))
    if (material === 'BodyA') return '#3b4046'
    const gold = mix('#f7cf57', '#d99a2c', step(0.2, -0.7, n.y))
    if (p.y < 0.5) {
      const seam = Math.min(Math.abs(x - 0.05), Math.abs(p.y - 0.33 - x * 0.2)) < 0.006
      return seam ? '#8d5f18' : gold
    }
    // Stripes of the headdress open like rays from the forehead
    const ray = (Math.atan2(x, p.y - 0.6) / Math.PI) * 9
    return ((ray % 2) + 2) % 2 < 1 ? '#1f74b8' : gold
  },
}
