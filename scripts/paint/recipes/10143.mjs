// Mimikyu, busted
import { line, mix, noise, step } from '../paint.mjs'

const [CLOTH, SHADE, INK] = ['#f1e3a6', '#cdb878', '#2c2a28']

export default {
  file: 'pm0778_12_00',
  look: '0.25,0.4,0.3,0.7',
  drop: ({ node }) => /Eff|Feeler/.test(node),
  size: ({ material }) => (material === 'Body00' ? 2048 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Body02')
      return Math.abs(((p.y * 14) % 1) - 0.5) < 0.05 ? '#6b4d3a' : '#8f6d55'
    if (material === 'Body01Vco') return INK
    if (p.y > 0.86 + noise(p.x * 60, 1, p.z * 60) * 0.03) return INK
    const cloth = mix(CLOTH, SHADE, step(-0.1, -0.9, n.y))
    if (p.z < 0.1) return cloth
    // Its own eyes, that look through the cloth
    if (p.y < 0.3) return Math.hypot((x - 0.05) / 0.013, (p.y - 0.2) / 0.034) < 1 ? INK : cloth
    // The face that somebody drew
    const [u, v] = [x - 0.115, p.y - 0.62]
    const far = Math.hypot(u, v)
    const scribble = Math.abs(Math.sin(far * 190 + Math.atan2(u, v) * 2)) > 0.25
    if (far < 0.05 && scribble) return INK
    const cheek = Math.hypot(x - 0.175, p.y - 0.5)
    if (cheek < 0.05 && noise(p.x * 150, p.y * 150, 1) > 0.42) return '#ee8c35'
    const mouth = [
      [-0.1, 0.5],
      [-0.055, 0.465],
      [-0.03, 0.5],
      [0.01, 0.46],
      [0.04, 0.5],
      [0.1, 0.475],
    ]
    return line(p.x, p.y, mouth, 0.0085, 0.002) > 0.5 ? INK : cloth
  },
  // Its head has fallen to a side
  move({ material }, p, n) {
    const [from, radius, most] = [0.27, 0.13, 1.85]
    if (material !== 'Body00' || p.y <= from) return
    const a = Math.min(most, (p.y - from) / radius)
    const rest = p.y - from - a * radius
    const [sin, cos, off] = [Math.sin(a), Math.cos(a), p.x]
    p.x = radius * (1 - cos) + rest * sin + off * cos
    p.y = Math.max(0.015, from + radius * sin + rest * cos - off * sin)
    const { x, y } = n
    n.x = x * cos + y * sin
    n.y = y * cos - x * sin
  },
}
