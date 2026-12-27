// Where the subject goes on screen, for the camera and for the picture that stands in for it.

export interface Placement {
  /** As the stage wants it: fractions of the viewport from its centre */
  x: number
  y: number
  zoom: number
  /** Width over height of the space it has to fit in, when that is not the whole window */
  room?: number
}

/** From this width on, the data goes in a sheet at the left and the subject stays beside it. */
export const WIDE = 900

/** Windows as low as a phone lying down. The same as in pokemon.css. */
export const LOW = '(max-height: 500px) and (orientation: landscape)'

/**
 * There, the words have this share of the width at the left, and the buttons a column at the right
 * and a row under the subject, in pixels. Follow pokemon.css.
 */
const TAKEN = { words: 0.4, side: 68, top: 4, under: 62 }

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)

/** `reading` goes from 0, on the first screen, to 1, with the data on it. */
export function placeSubject(
  width: number,
  height: number,
  sheet: number,
  reading: number,
  /** Only for low windows: how much of the height can be seen, without the bars of the browser */
  low?: number,
): Placement {
  const t = ease(Math.min(1, Math.max(0, reading)))
  if (low !== undefined) return placeLow(width, height, sheet, t, low)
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

function placeLow(width: number, height: number, sheet: number, t: number, seen: number) {
  const { words, side, top, under } = TAKEN
  const beside = width >= WIDE
  // Between the sections of the data there is nothing but the subject, on narrow ones
  const left = mix(width * words, beside ? sheet : 0, t)
  const right = mix(width - side, beside ? width - side : width, t)
  const bottom = mix(seen - under, beside ? seen - under : seen, t)
  const free = { width: Math.max(120, right - left), height: Math.max(120, bottom - top) }
  return {
    x: (left + right) / 2 / width - 0.5,
    y: (top + bottom) / 2 / height - 0.5,
    zoom: free.height / height,
    room: free.width / free.height,
  }
}

/** Follows the shot of the projector in src/three/stage.ts, seen by the camera in rig.ts. */
const PROJECTED = { y: 0.95, floor: 0.12, size: 2.5, distance: 8.25, wide: 3.5 }

/** Pixels of a metre at the subject, with a shot of the stage and without zoom */
function metreAt(
  width: number,
  height: number,
  shot: { distance: number; wide: number },
  room = width / height,
) {
  const aspect = width / height
  const t = Math.min(1, Math.max(0, (aspect - 0.75) / 0.5))
  const slope = Math.tan((mix(44, 32, ease(t)) * Math.PI) / 360)
  const fit = shot.wide / 2 / (slope * room) + shot.wide / 4
  const distance = Math.max(shot.distance, Math.min(fit, 11))
  return height / 2 / (slope * distance)
}

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** Metres of the whole projector on screen, over and under the point the camera looks at */
const WHOLE = { wide: 3.8, over: 1.6, under: 1.95, zoom: 1.08 }

/** Puts the projector inside a free box of the screen, in pixels. */
export function placeInside(width: number, height: number, box: Box): Placement {
  const metre = metreAt(width, height, PROJECTED)
  const high = WHOLE.over + WHOLE.under
  const zoom = Math.min(WHOLE.zoom, box.width / (WHOLE.wide * metre), box.height / (high * metre))
  const middle = box.top + box.height / 2 - ((WHOLE.under - WHOLE.over) / 2) * metre * zoom
  return { x: (box.left + box.width / 2) / width - 0.5, y: middle / height - 0.5, zoom }
}

/** How much of the box somebody fills in its world, and the most that it may grow */
const FILLS = { wide: 0.86, high: 0.74, zoom: 1.7 }

/** The same for a subject of that many metres in its world, where it can take the whole box. */
export function placeInWorld(width: number, height: number, box: Box, metres: number): Placement {
  const longest = longestSide(metres)
  const metre = metreAt(width, height, { distance: 6.4, wide: longest })
  return {
    x: (box.left + box.width / 2) / width - 0.5,
    y: (box.top + box.height / 2) / height - 0.5,
    zoom: Math.min(
      FILLS.zoom,
      (box.width * FILLS.wide) / (longest * metre),
      (box.height * FILLS.high) / (longest * metre),
    ),
  }
}

/** As `sceneSize` in src/three/figure.ts, for somebody as wide as high */
const longestSide = (metres: number) =>
  Math.min(3.3, Math.max(1.4, 2.12 + 0.63 * Math.log(Math.max(0.1, metres || 1))))

/** Square where the projector shows its subject, in pixels, to put its picture there. */
export function projectionBox(width: number, height: number, { x, y, zoom, room }: Placement) {
  const metre = metreAt(width, height, PROJECTED, room) * zoom
  const size = PROJECTED.size * metre
  const floor = height * (0.5 + y) + (PROJECTED.y - PROJECTED.floor) * metre
  return { size, left: width * (0.5 + x) - size / 2, top: floor - size * 0.94 }
}
