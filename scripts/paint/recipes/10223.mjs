// Alcremie gigamax
import { mix, noise, oval, step } from '../paint.mjs'

const CREAM = '#fff6e3'
const MIDDLE = -0.017

export default {
  file: 'pm0869_81_00',
  size: ({ material }) => (/A01|A02|Eye/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x - MIDDLE)
    if (material === 'Eye') {
      let color = mix('#fdf0dc', '#e8578f', oval(x, p.y, 0.0175, 0.8685, 0.0062, 0.0088, 0.0008))
      color = mix(color, '#7c1d49', oval(x, p.y, 0.0175, 0.8675, 0.0035, 0.0055, 0.0008))
      color = mix(color, '#ffffff', oval(x, p.y, 0.0157, 0.872, 0.0018, 0.0022, 0.0005))
      return mix(color, '#f6a9b8', oval(x, p.y, 0.0275, 0.8585, 0.0045, 0.0028, 0.001) * 0.8)
    }
    if (material === 'Mouth')
      return mix('#fdf0dc', '#c23a5e', oval(x, p.y, 0, 0.8515, 0.007, 0.004, 0.0008))
    if (material === 'BodyA00')
      return p.y > 0.86 || x > 0.07
        ? mix('#fbe4cf', '#f4bfa8', noise(p.x * 40, p.y * 40, 1) * 0.5)
        : '#f7a8b8'
    if (/BodyC00/.test(material)) return p.y > 0.755 ? '#3f74bf' : '#7fb0e0'
    if (material === 'BodyA02') {
      if (p.y > 0.58) return '#f08a9c'
      if (p.y > 0.42) return '#f0b27a'
      if (p.y > 0.26) return Math.abs(p.y - 0.33) < 0.018 ? '#9a5fb8' : '#f6b6d0'
      return mix(
        '#f5dc8e',
        CREAM,
        step(0.19, 0.2, p.y + 0.012 * Math.sin(Math.atan2(p.x, p.z) * 14)),
      )
    }
    if (material === 'BodyB02')
      return p.y > 0.3 ? '#ef7d2f' : mix('#ffd23f', '#ffb52a', step(0.12, 0.16, p.y))
    if (material === 'BodyB01') return p.y > 0.5 ? '#e8456b' : '#c79be8'
    if (material === 'BodyB00' && !/Deco/.test(node))
      return mix('#ffffff', '#f6e3d6', step(0.1, -0.7, n.y))
    if (material === 'BodyB00') {
      // Clover on the butterfly, berries over it, and little pearls
      if (p.y > 0.28 && p.y < 0.4 && x < 0.06) return mix('#57b947', '#8fdc6a', step(0, 1, n.y))
      if (p.y > 0.42 && p.y < 0.56) return mix('#2f4a8f', '#5c7cc9', step(0.1, 1, n.y))
      return '#ffffff'
    }
    const fold = noise(p.x * 9, p.y * 9, p.z * 9)
    return mix(CREAM, '#f3dfb4', step(0.2, -0.6, n.y) * 0.6 + fold * 0.3)
  },
}
