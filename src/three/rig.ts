import { MathUtils, PerspectiveCamera } from 'three'

/** Where the camera looks from, before the visitor or the page move it */
export interface Shot {
  /** Height it looks at */
  y: number
  distance: number
  /** Radians over the horizon and around the subject */
  elevation: number
  azimuth: number
  /** Size of what has to fit in the picture, in scene metres */
  wide: number
  high: number
}

const TURN_LIMIT = 1.1
/** Pixels to the side after which a finger is turning the subject, and may also tilt it */
const SIDEWAYS = 8
const { clamp, damp, lerp, smoothstep } = MathUtils

export function mixShots(a: Shot, b: Shot, t: number): Shot {
  return {
    y: lerp(a.y, b.y, t),
    distance: lerp(a.distance, b.distance, t),
    elevation: lerp(a.elevation, b.elevation, t),
    azimuth: lerp(a.azimuth, b.azimuth, t),
    wide: lerp(a.wide, b.wide, t),
    high: lerp(a.high, b.high, t),
  }
}

/** The camera: a shot, plus dragging, scrolling and the layout of the page */
export class Rig {
  readonly camera = new PerspectiveCamera(32, 1, 0.1, 200)
  /** Around the subject right now, for pictures that look at the camera */
  azimuth = 0
  private readonly canvas: HTMLCanvasElement
  private readonly drag = { turn: 0, tilt: 0 }
  private readonly dragGoal = { turn: 0, tilt: 0 }
  private pointer: { id: number; x: number; y: number; sideways: number } | null = null
  private scrolled = 0
  private scrollGoal = 0
  private readonly place = { x: 0, y: 0, zoom: 1 }
  private placeGoal = { x: 0, y: 0, zoom: 1 }
  private fresh = true
  private readonly touchAction: string

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.touchAction = canvas.style.touchAction
    // The page keeps the gestures that start up or down: the browser cancels ours when it takes one.
    // Those that start to the side are ours to the end, in every direction.
    canvas.style.touchAction = 'pan-y'
    canvas.addEventListener('pointerdown', this.down)
    canvas.addEventListener('pointermove', this.move)
    canvas.addEventListener('pointerup', this.up)
    canvas.addEventListener('pointercancel', this.up)
  }

  set scroll(progress: number) {
    this.scrollGoal = clamp(Number.isFinite(progress) ? progress : 0, 0, 1)
  }

  frame(place: { x: number; y: number; zoom: number }): void {
    this.placeGoal = { ...place, zoom: Math.max(0.1, place.zoom) }
  }

  /** Forgets what the visitor turned: another subject is coming */
  reset(): void {
    if (!this.pointer) this.dragGoal.turn = this.dragGoal.tilt = 0
  }

  update(shot: Shot, width: number, height: number, delta: number, calm: boolean): void {
    const { camera, drag, dragGoal, place, placeGoal } = this
    const cut = calm || this.fresh
    const ease = (from: number, to: number, speed: number) =>
      cut ? to : damp(from, to, speed, delta)
    drag.turn = ease(drag.turn, dragGoal.turn, 9)
    drag.tilt = ease(drag.tilt, dragGoal.tilt, 9)
    place.x = ease(place.x, placeGoal.x, 5)
    place.y = ease(place.y, placeGoal.y, 5)
    place.zoom = ease(place.zoom, placeGoal.zoom, 5)
    this.scrolled = calm ? 0 : ease(this.scrolled, this.scrollGoal, 6)
    this.fresh = false

    const aspect = width / height
    // Narrow screens get a wider lens, as in the approved look
    camera.fov = lerp(44, 32, smoothstep(aspect, 0.75, 1.25))
    const slope = Math.tan(MathUtils.degToRad(camera.fov / 2))
    // `wide` counts half of its depth: the near side of the subject looks bigger
    const fit = Math.max(
      (shot.wide * 0.5) / (slope * aspect) + shot.wide * 0.25,
      (shot.high * 0.56) / slope,
    )
    const s = this.scrolled
    const distance = Math.max(shot.distance, Math.min(fit, 11)) * (1 + 0.2 * s)
    const turn = clamp(drag.turn + 0.75 * s, -TURN_LIMIT, TURN_LIMIT)
    this.azimuth = shot.azimuth + turn
    const elevation = clamp(shot.elevation + drag.tilt + 0.07 * s, 0.015, 0.68)

    camera.position.set(
      Math.sin(this.azimuth) * Math.cos(elevation) * distance,
      shot.y + Math.sin(elevation) * distance,
      Math.cos(this.azimuth) * Math.cos(elevation) * distance,
    )
    camera.lookAt(0, shot.y, 0)
    camera.aspect = aspect
    camera.zoom = place.zoom
    camera.setViewOffset(width, height, -place.x * width, -place.y * height, width, height)
    camera.updateMatrixWorld()
  }

  dispose(): void {
    const { canvas } = this
    canvas.style.touchAction = this.touchAction
    canvas.removeEventListener('pointerdown', this.down)
    canvas.removeEventListener('pointermove', this.move)
    canvas.removeEventListener('pointerup', this.up)
    canvas.removeEventListener('pointercancel', this.up)
  }

  private readonly down = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return
    this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, sideways: 0 }
    this.canvas.setPointerCapture(event.pointerId)
  }

  private readonly move = (event: PointerEvent) => {
    const { pointer, dragGoal } = this
    if (pointer?.id !== event.pointerId) return
    const side = Math.min(this.canvas.clientWidth, 900) || 1
    const turn = dragGoal.turn - ((event.clientX - pointer.x) / side) * 2.6
    dragGoal.turn = clamp(turn, -TURN_LIMIT, TURN_LIMIT)
    pointer.sideways += Math.abs(event.clientX - pointer.x)
    if (event.pointerType !== 'touch' || pointer.sideways > SIDEWAYS) {
      const tilt = dragGoal.tilt + ((event.clientY - pointer.y) / side) * 1.6
      dragGoal.tilt = clamp(tilt, -0.1, 0.6)
    }
    pointer.x = event.clientX
    pointer.y = event.clientY
  }

  private readonly up = (event: PointerEvent) => {
    if (this.pointer?.id === event.pointerId) this.pointer = null
  }
}
