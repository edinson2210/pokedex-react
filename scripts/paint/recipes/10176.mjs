// Darumaka, Galar form
import { eye, line, mix, oval, step } from '../paint.mjs'

const BLUE = '#6d9ae8'

export default {
  file: 'pm0554_00_31',
  size: ({ material }) => (/Eye|Mouth/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    const snow = mix('#ffffff', '#cfe3ee', step(0.1, -0.9, n.y))
    if (/BodyEnv/.test(material)) return mix('#7fe3d5', '#4fc2b6', step(0.3, -0.6, n.y))
    if (material === 'Body01') return BLUE
    if (material === 'Eye' || material === 'Mouth') {
      const mask = Math.max(
        oval(x, p.y, 0.195, 0.735, 0.105, 0.1, 0.004),
        x < 0.2 && p.y > 0.7 ? 1 : 0,
      )
      let color = eye(mix(snow, BLUE, mask), x, p.y, {
        at: [0.195, 0.735],
        white: [0.08, 0.077],
        pupil: [0.021, 0.026, '#121826', -0.012],
        light: [-0.006, 0.011, 0.007],
        edge: [0.006, '#34589c'],
      })
      // A wide row of teeth between both eyes
      const teeth = p.y > 0.662 && p.y < 0.712 + x * 0.05 && x < 0.112 - Math.abs(p.y - 0.688) * 0.4
      const edge = p.y > 0.654 && p.y < 0.72 + x * 0.05 && x < 0.12 - Math.abs(p.y - 0.688) * 0.4
      if (edge) color = '#34589c'
      if (teeth)
        color = mix(
          '#ffffff',
          '#8fa9cf',
          line(
            ((x + 0.0275) % 0.055) - 0.0275,
            0,
            [
              [0, -1],
              [0, 1],
            ],
            0.003,
            0.001,
          ),
        )
      return color
    }
    return snow
  },
}
