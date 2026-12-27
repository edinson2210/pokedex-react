// Rapidash, Galar form
import { eye, mix, oval, step } from '../paint.mjs'

const [LILAC, MINT, PURPLE] = ['#dcc3f0', '#8fe3cd', '#43186b']
const fall = (name, from, to, by) =>
  Object.fromEntries(
    Array.from({ length: to - from + 1 }, (_, n) => [`${name}${from + n}`, [by, 0, 0]]),
  )

export default {
  file: 'pm0078_00_31',
  // The light of its horn in an attack
  drop: ({ material }) => material === 'BodyCIncNon',
  // The mane and the tail are straight in the file: here they fall
  pose: {
    turn: {
      ...fall('HairA', 2, 9, -13),
      ...fall('LHairB', 2, 8, -14),
      ...fall('RHairB', 2, 8, -14),
      ...fall('LHairC', 2, 7, -15),
      ...fall('RHairC', 2, 7, -15),
      ...fall('LHairD', 2, 6, -14),
      ...fall('RHairD', 2, 6, -14),
      ...fall('TailA', 2, 6, -13),
      ...fall('LTailB', 2, 5, -13),
      ...fall('RTailB', 2, 5, -13),
    },
  },
  size: ({ material }) => (/A00|Eye/.test(material) ? 1024 : 512),
  unwrap: ({ node, material }) => material === 'BodyB' && /Hair/.test(node),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      return eye('#fcfbfd', p.z, p.y, {
        at: [0.487, 0.676],
        white: [0.0185, 0.0135],
        iris: [0.0095, 0.012, '#4fbfb0', 0.004],
        pupil: [0.004, 0.007, '#1f0b33', 0.004],
        light: [0.007, 0.005, 0.0028],
        edge: [0.0035, '#2b1045'],
      })
    }
    if (material === 'BodyA02')
      return Math.abs(((((p.y * 24 + p.x * 9) % 1) + 1) % 1) - 0.5) < 0.09 ? '#ffffff' : PURPLE
    if (material === 'BodyA01') return LILAC
    if (material === 'BodyA00') {
      if (p.y < 0.04) return PURPLE
      const ear = p.y > 0.74 && n.z > 0.2 ? oval(x, p.y, 0.035, 0.785, 0.009, 0.03, 0.004) : 0
      return mix(mix('#fcfbfd', '#e3dcec', step(0, -0.9, n.y)), PURPLE, ear)
    }
    if (/LegFur/.test(node)) return LILAC
    // One lock of each colour, from the middle to the sides
    const tail = p.y < 0.56 && p.z < 0
    const slope = x / Math.max(0.03, (tail ? -0.02 : 0.42) - p.z)
    const lock = tail
      ? slope < 0.14
        ? 0
        : 1
      : slope < 0.09
        ? 0
        : slope < 0.265
          ? 1
          : slope < 0.48
            ? 2
            : 3
    return lock % 2 ? LILAC : MINT
  },
}
