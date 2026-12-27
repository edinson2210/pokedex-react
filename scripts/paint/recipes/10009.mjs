// Rotom in a washing machine
import { eye, line, mix, oval, step } from '../paint.mjs'

export default {
  file: 'pm0479_13_00',
  look: '0.03,0.66,0,0.3',
  // The glow around it, that would hide it here
  drop: ({ material }) => /Fire/.test(material),
  size: ({ material }) => (material === 'BodyRotom00' ? 1024 : 512),
  paint({ node, material }, p, n) {
    if (/Arm/.test(node)) return '#12a0e6'
    if (material === 'Mouth') return '#fdfdfd'
    if (material === 'BodyRotomVco02')
      return mix('#1fa4f0', '#7fd6ff', step(0.2, 0.9, n.y + n.z * 0.4))
    if (/Vco0[01]/.test(material)) return '#25262a'
    if (material === 'BodyRotom02') return '#25262a'
    const orange = mix('#f58427', '#d9631a', step(0.1, -0.9, n.y))
    if (material === 'BodyRotom01') return orange
    if (p.z > 0 && p.y > 0.7) {
      const x = Math.abs(p.x - 0.03)
      const [u, v] = [x - 0.066, p.y - 0.793]
      const [a, b] = [u * 0.94 + v * -0.34, u * 0.34 + v * 0.94]
      let color = mix(orange, '#23252a', oval(a, b, 0, 0, 0.041, 0.056, 0.002))
      color = mix(color, '#ffffff', oval(a, b, 0, 0, 0.037, 0.052, 0.002))
      return mix(color, '#25c4ee', oval(a, b, 0, 0, 0.02, 0.034, 0.002))
    }
    return orange
  },
}
