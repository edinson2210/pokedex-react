// Indeedee, female
import { eye, line, mix, oval, step } from '../paint.mjs'

const [NIGHT, SHADE, WHITE, LILAC] = ['#575079', '#3f395c', '#fbfafc', '#aeabd3']

export default {
  file: 'pm0876_01_00',
  look: '0,0.75,0.1,0.42',
  size: ({ material }) => (/Eye|BodyVco/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Body01') return mix(LILAC, '#8885b4', step(0.1, -0.9, n.y))
    const skin = mix(NIGHT, SHADE, step(0, -0.9, n.y))
    if (material === 'Body00') return p.y < 0.4 ? WHITE : skin
    if (p.y < 0.035) return WHITE
    if (p.z < -0.16) return p.y > 0.4 ? LILAC : skin
    if (p.y < 0.58) {
      const belly = oval(x, p.y, 0, 0.375, 0.24, 0.125 + (p.z > 0 ? 0 : -0.03), 0.004)
      return mix(
        skin,
        WHITE,
        Math.max(belly, p.z > 0.08 ? oval(x, p.y, 0, 0.55, 0.05, 0.07, 0.004) : 0),
      )
    }
    if (p.z < 0.05) return skin
    // Its cheeks are white, and a stripe comes down between its eyes
    const cheek = p.y < 0.775 - Math.max(0, x - 0.09) * 0.9 && x > (p.y - 0.688) * 0.55
    let color = cheek ? WHITE : skin
    color = mix(color, '#e65ad0', oval(x, p.y, 0.046, 0.793, 0.016, 0.011, 0.002))
    color = eye(color, x, p.y, {
      at: [0.088, 0.735],
      edge: [0.003, '#3a2f3a'],
      white: [0.0335, 0.05],
      iris: [0.026, 0.043, '#7d5648', -0.002],
      pupil: [0.0115, 0.022, '#33211f', -0.002],
      light: [-0.007, 0.017, 0.007],
    })
    const mouth = [
      [0, 0.655],
      [0.012, 0.65],
      [0.022, 0.656],
    ]
    return mix(color, '#4a3a4a', line(x, p.y, mouth, 0.002, 0.001))
  },
}
