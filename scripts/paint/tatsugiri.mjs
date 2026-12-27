// Tatsugiri on its rice: the droopy and the stretchy one
import { droop, eye, mix, step } from './paint.mjs'

export const tatsugiri = ({ file, skin, shade, tips, lid }) => ({
  file,
  look: '0,0.62,0.5,0.4',
  cut: ({ material }, p) => material === 'Body' && p.y > 0.33,
  size: ({ material }) => (material === 'Body' ? 512 : 1024),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Body') return mix('#ffffff', '#dfe1ea', step(0.1, -0.9, n.y))
    if (p.y > 0.862) return '#fdfdfd'
    if (/Eye/.test(material) || p.z > 0.5) {
      return eye(skin, x, p.y, {
        at: [0.093, 0.725],
        white: [0.036, 0.074],
        pupil: [0.021, 0.054, '#1b1a1e', -0.006, 0.002],
        light: [-0.007, 0.024, 0.0085],
        edge: [0.007, '#1b1a1e'],
        lid,
      })
    }
    if (tips && x > 0.5) return '#fdfdfd'
    return mix(skin, shade, step(-0.1, -0.9, n.y))
  },
  move({ material }, p, n) {
    if (material === 'Body') {
      p.y += 0.262
      p.x *= 1.1
      return
    }
    if (Math.abs(p.x) > 0.19) droop(p, n, { from: 0.19, level: 0.72, radius: 0.17, back: 0.35 })
    // It lies over its rice: its head and its tail hang
    p.y -= 0.26 * p.z * p.z
  },
})
