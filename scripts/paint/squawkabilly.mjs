// Squawkabilly: its four plumages only change the colour of its feathers
import { eye, mix, oval, step } from './paint.mjs'

const [WHITE, BEAK, HAIR] = ['#f8f8f6', '#f9b72e', '#3f4147']

export const squawkabilly = ({ file, feathers, shade }) => ({
  file,
  look: '0,0.76,0.3,0.55',
  // It has both wings open and folded: one of each, as in its picture
  cut: ({ node }, p) => (/BodySkin/.test(node) ? p.x > 0.172 && p.y > 0.26 && p.y < 0.72 : p.x < 0),
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      return eye(x > 0.115 ? feathers : WHITE, x, p.y, {
        at: [0.1, 0.745],
        white: [0.029, 0.047],
        pupil: [0.0075, 0.018, '#191a1d', -0.006, -0.003],
        edge: [0.003, '#2b2d31'],
        lid: (_, v) => v > 0.026,
      })
    }
    if (!/BodySkin/.test(node)) return p.z < 0.02 && p.y < 0.36 ? WHITE : feathers
    if (x > 0.2 && p.y > 0.26) return x > 0.56 ? WHITE : feathers
    if (p.y > 0.735 && p.z > 0.31 && x < 0.125 && (p.z > 0.4 || p.y > 0.8)) return HAIR
    if (p.y > 0.8 && x < 0.055 && p.z < 0.33) return HAIR
    if (p.z > 0.345 && p.y > 0.52 && p.y < 0.76) return BEAK
    if (p.y < 0.07) return p.y < 0.03 && p.z > 0.24 ? '#f0b13a' : '#f4cfb4'
    const front =
      p.z > 0.2
        ? Math.max(
            oval(x, p.y, 0, 0.36, 0.085, 0.24, 0.005),
            p.y > 0.5 ? oval(x, p.y, 0.03, 0.6, 0.095, 0.13, 0.005) : 0,
          )
        : 0
    return mix(mix(feathers, shade, step(0, -0.9, n.y)), WHITE, front)
  },
})
