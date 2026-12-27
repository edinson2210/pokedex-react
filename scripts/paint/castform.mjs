// The face of Castform, which it keeps in every weather
import { eye, line, mix, oval } from './paint.mjs'

/** On a ball of this radius with its middle at `at`. `face` and `mask` are colours. */
export const face = (color, p, { at, r, face, mask }) => {
  const [x, y] = [p.x / r, (p.y - at) / r]
  const u = Math.abs(x)
  color = mix(color, face, oval(x, y, 0, 0, 1, 1, 0.012))
  const bridge = oval(x, y, 0, 0.12, 0.34, 0.2 + u * 0.35, 0.02)
  color = mix(color, mask, Math.max(oval(u, y, 0.47, 0.1, 0.42, 0.42, 0.02), bridge))
  color = eye(color, u, y, {
    at: [0.47, 0.13],
    white: [0.135, 0.165, '#17151a'],
    light: [-0.03, 0.055, 0.052],
  })
  const smile = y < -0.36 + u * 0.12 ? oval(x, y, 0, -0.36, 0.2, 0.24, 0.015) : 0
  color = mix(color, '#d9606a', smile)
  return mix(
    color,
    '#3a2024',
    line(
      u,
      y,
      [
        [0, -0.36],
        [0.21, -0.335],
      ],
      0.016,
      0.01,
    ),
  )
}
