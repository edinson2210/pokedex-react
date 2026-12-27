// Where the subject goes on screen, for the camera and for the picture that stands in for it.

export interface Placement {
  /** As the stage wants it: fractions of the viewport from its centre */
  x: number
  y: number
  zoom: number
}

/** From this width on, the data goes in a sheet at the left and the subject stays beside it. */
export const WIDE = 900

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)

/** `reading` goes from 0, on the first screen, to 1, with the data on it. */
export function placeSubject(
  width: number,
  height: number,
  sheet: number,
  reading: number,
): Placement {
  const t = ease(Math.min(1, Math.max(0, reading)))
  if (width < WIDE) return { x: 0, y: mix(-0.17, 0, t), zoom: mix(0.92, 0.86, t) }
  const free = width - sheet
  // The words take the left of the first screen, and more of it when it is not so wide
  const first = Math.min(0.19, Math.max(0.12, 0.12 + (1.7 - width / height) * 0.18))
  const near = Math.min(0.95, (width * 0.64) / (height * 0.92))
  return {
    x: mix(first, (sheet + width) / 2 / width - 0.5, t),
    y: mix(-0.015, -0.03, t),
    zoom: mix(near, Math.min(0.95, free / (height * 0.92)), t),
  }
}

/** Follows the shot of the projector in src/three/stage.ts, seen by the camera in rig.ts. */
const PROJECTED = { y: 0.95, floor: 0.12, size: 2.5, distance: 8.25, wide: 3.5 }

/** Square where the projector shows its subject, in pixels, to put its picture there. */
export function projectionBox(width: number, height: number, { x, y, zoom }: Placement) {
  const aspect = width / height
  const t = Math.min(1, Math.max(0, (aspect - 0.75) / 0.5))
  const slope = Math.tan((mix(44, 32, ease(t)) * Math.PI) / 360)
  const fit = PROJECTED.wide / 2 / (slope * aspect) + PROJECTED.wide / 4
  const distance = Math.max(PROJECTED.distance, Math.min(fit, 11))
  const metre = (height / 2 / (slope * distance)) * zoom
  const size = PROJECTED.size * metre
  const floor = height * (0.5 + y) + (PROJECTED.y - PROJECTED.floor) * metre
  return { size, left: width * (0.5 + x) - size / 2, top: floor - size * 0.94 }
}
