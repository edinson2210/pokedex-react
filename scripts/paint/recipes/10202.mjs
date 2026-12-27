// Gengar gigamax
import { line, mix, noise, oval, step } from '../paint.mjs'

const skin = ({ x, y, z }) => {
  const cloud = noise(x * 9, y * 9, z * 9)
  const low = mix('#e35ff0', '#a24bc4', step(0.02, 0.3, y + cloud * 0.12))
  return mix(low, '#3c2170', step(0.36, 0.6, y + cloud * 0.08))
}

function face(p) {
  const x = Math.abs(p.x)
  let color = skin(p)
  // Slanted: straight on top, round below
  const top = 0.7725 + (x - 0.03) * 0.52
  const low = 0.7565 + ((x - 0.085) / 0.075) ** 2 * 0.024
  const inside = Math.min(top - p.y, p.y - low, (0.158 - x) * 0.7, x - 0.022)
  color = mix(color, '#ff9a3c', step(-0.011, 0.002, inside) * 0.75)
  const fire = mix('#fff08a', '#f0761c', step(0.055, 0.15, x) * 0.6 + step(0.775, 0.83, p.y) * 0.5)
  color = mix(color, fire, step(-0.001, 0.0015, inside))
  if (inside > 0) {
    color = mix(color, '#d81e7a', oval(x, p.y, 0.078, 0.7745, 0.0145, 0.0185))
    color = mix(color, '#fff3fa', oval(x, p.y, 0.078, 0.7745, 0.0085, 0.0135))
  }
  // Creases between the eyes
  const crease = line(
    x,
    p.y,
    [
      [0.012, 0.775],
      [0.02, 0.795],
    ],
    0.0012,
  )
  return mix(color, '#21103f', crease)
}

function teeth({ x, y }) {
  const upper = y > 0.5
  const each = upper ? 0.054 : 0.09
  const gap = Math.abs(((((x / each + 0.5) % 1) + 1) % 1) - 0.5) * each
  const shade = upper ? mix('#fbf7ff', '#b9aecb', step(0.69, 0.735, y)) : '#fbf7ff'
  return mix(shade, '#6d5a86', 1 - step(0.0008, 0.0026, gap))
}

function throat({ x, y, z }) {
  // Rings that get darker towards the bottom
  const depth = 0.18 - z + (noise(x * 14, y * 14, z * 14) - 0.5) * 0.015
  const rings = [
    ['#d3224f', 0],
    ['#a81645', 0.1],
    ['#7c1040', 0.2],
    ['#4c0b30', 0.3],
    ['#24081d', 0.4],
  ]
  return rings.reduce(
    (color, [next, from]) => mix(color, next, step(from, from + 0.02, depth)),
    rings[0][0],
  )
}

export default {
  file: 'pm0094_81_00',
  drop: ({ material }) => /BEye/.test(material),
  size: ({ material, node }) => (/Eye|AVco/.test(material) && /Body/.test(node) ? 1024 : 512),
  paint({ material, node }, p) {
    if (/Eye/.test(material)) return face(p)
    if (/Teeth/.test(node)) return teeth(p)
    if (/Tangue/.test(node)) {
      const middle = 1 - step(0, 0.09, Math.abs(p.x))
      return mix('#b3245f', '#ee6ea0', middle * 0.7 + step(0.35, 0.68, p.z) * 0.3)
    }
    if (material === 'BodyB') return throat(p)
    if (/Tail/.test(node)) return mix('#a24bc4', '#3c2170', step(0.08, 0.4, p.y))
    return skin(p)
  },
  move({ node }, p) {
    // The arms and the tail come out of the ground around it
    if (/Arm/.test(node)) {
      p.y += 0.055
      p.x -= Math.sign(p.x) * 0.045
      p.z += 0.05
    }
    if (/Tail/.test(node)) p.z += 0.11
    if (/Tangue/.test(node) && p.z > 0.22) {
      const out = p.z - 0.22
      p.y += out * out * 1.5
      p.z -= out * out * 0.35
      p.x *= 1 + out * 0.5
    }
  },
}
