// Garbodor gigamax
import { line, mix, noise, oval, step } from '../paint.mjs'

const GREEN = '#24604a'
const SAND = '#cdbf9f'
const TOYS = ['#e8455a', '#3f86d8', '#f2c53d', '#62c04b', '#e98ab4', '#f1ece0']
/** Its body is not in the middle, because its arms are not alike */
const MIDDLE = 0.048
const pick = (p) => TOYS[Math.floor(noise(p.x * 4.5 + 9, p.y * 4.5, p.z * 4.5) * 5.99)]

export default {
  file: 'pm0569_81_00',
  size: ({ node, material }) => (/BodySkin/.test(node) || /Ship|Plane/.test(node) ? 1024 : 512),
  pose: {
    turn: {
      LArm1: [0, -40, -22],
      LForeArm1: [0, -45, -18],
      RArm1: [0, 30, -14],
      RForeArm1: [0, 40, -28],
    },
  },
  paint({ node, material }, p) {
    const lump = noise(p.x * 9, p.y * 9, p.z * 9)
    if (material === 'Eye') {
      const x = Math.abs(p.x - MIDDLE)
      let color = GREEN
      color = mix(color, '#2a1030', oval(x, p.y, 0.133, 0.728, 0.041, 0.037))
      color = mix(color, '#ff8fd0', oval(x, p.y, 0.133, 0.728, 0.034, 0.03))
      color = mix(color, '#fff3fb', oval(x, p.y, 0.133, 0.728, 0.022, 0.019))
      return mix(color, '#2a1030', oval(x, p.y, 0.133, 0.728, 0.007, 0.006))
    }
    if (material === 'BodyA02') return pick(p)
    if (material === 'BodyA01' && !/BodySkin/.test(node)) return '#f3efe6'
    if (material === 'BodyA01') {
      const hole = p.z > 0.3 ? oval(p.x - MIDDLE, p.y, 0, 0.735, 0.062, 0.05, 0.003) : 0
      return mix(mix(GREEN, '#163f33', step(0.4, 0.85, p.y) * 0.5 + lump * 0.3), '#0a1512', hole)
    }
    if (material === 'BodyB02') return mix('#6a4a72', '#3d2646', lump)
    if (material === 'BodyB01') return mix(SAND, '#9b8e76', step(0.5, 0.72, lump))
    if (/Plane/.test(node))
      return mix('#3f7fd0', '#d5e4f6', step(0.62, 0.66, noise(p.x * 22, p.y * 22, 3)))
    if (/Ship/.test(node)) {
      if (material === 'BodyC03') return mix('#d8303a', '#22242c', step(0.315, 0.32, p.y))
      if (material === 'BodyC02') return '#c9ccd4'
      const windows =
        line(
          p.y,
          0,
          [
            [0.235, -1],
            [0.235, 1],
          ],
          0.008,
        ) * (Math.sin(p.x * 260) > -0.2 ? 1 : 0)
      return mix('#f2f2f4', '#2c3140', windows)
    }
    if (/Pippi/.test(node)) return material === 'BodyC03' ? '#f7b5cf' : '#f090b6'
    if (material === 'BodyC01') {
      // A tower of blocks at one side, a train behind
      if (p.z < -0.15) return p.z < -0.6 ? '#e8455a' : p.z < -0.4 ? '#3f86d8' : '#f2c53d'
      if (p.x < -0.22 && p.y > 0.35)
        return ['#7a4bb8', '#4aa84f', '#3f6fd0', '#f0a030'][
          Math.floor((p.x * 0.7 + p.y) * 9 + 40) % 4
        ]
      return pick(p)
    }
    return SAND
  },
}
