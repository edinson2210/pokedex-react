// Darmanitan of Galar in its trance: a snowman with a flame
import { eye, line, mix, oval, step } from '../paint.mjs'

const [SNOW, SHADE, RED, FIRE] = ['#f1f8fb', '#c4d8e2', '#d8401f', '#fbf0a4']

export default {
  file: 'pm0555_12_31',
  look: '0,0.45,-0.1,0.6',
  size: ({ material }) => (material === 'BodyA' ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyB') {
      const far = p.z + x * 1.6
      return mix(mix(FIRE, '#f9a52c', step(0.12, 0.32, far)), '#ea4a1b', step(0.3, 0.48, far))
    }
    if (material === 'BodyAVco01') {
      const nail = [0.34, 0.39, 0.44].some((y) => Math.abs(p.y - y) < 0.004) && p.z > -0.2
      return nail ? '#8a3f16' : mix('#f08a45', '#cf6a28', step(0.2, -0.8, n.y))
    }
    if (/AVco0[02]/.test(material)) return '#e3eff3'
    let color = mix(SNOW, SHADE, step(-0.1, -1, n.y) * 0.8)
    if (p.z < -0.24) return color
    for (const y of [0.147, 0.09]) {
      color = mix(color, RED, oval(x, p.y, 0, y, 0.058, 0.0215, 0.002))
      color = mix(color, FIRE, oval(x, p.y, 0, y, 0.047, 0.0135, 0.002))
    }
    const mask = oval(x, p.y, 0.085, 0.425 + (x - 0.085) * 0.25, 0.092, 0.042, 0.003)
    if (p.y > 0.375)
      color = mix(
        color,
        RED,
        Math.max(mask, x < 0.05 ? oval(x, p.y, 0, 0.415, 0.09, 0.024, 0.003) : 0),
      )
    color = eye(color, x, p.y, {
      at: [0.064, 0.418],
      edge: [0.004, '#31282a'],
      white: [0.026, 0.026],
    })
    if (p.y < 0.5) return color
    color = mix(color, RED, oval(x, p.y, 0.104, 0.672, 0.036, 0.04, 0.002))
    color = mix(color, FIRE, oval(x, p.y, 0.104, 0.672, 0.026, 0.03, 0.002))
    const mouth = [
      [0.118, 0.585],
      [0.1, 0.562],
      [0.07, 0.553],
      [0.045, 0.565],
      [0.02, 0.553],
      [0, 0.545],
    ]
    return mix(color, '#5b7480', line(x, p.y, mouth, 0.0065, 0.002))
  },
}
