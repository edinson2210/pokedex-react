import { MathUtils, PerspectiveCamera } from 'three'
import { firstDepth, standOn } from './pair'
import type { Free, View } from './pair'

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
  /** 1: from the ground, as near as the whole of it can be seen, from its feet to `top` */
  rise: number
  /** What has to be seen over its head: its height, and how far it comes towards the camera */
  top: { y: number; z: number }
  /** Height of the eyes that look at it */
  eye: number
  /** Degrees that the lens opens over the usual one: near things grow and far ones shrink */
  lens: number
}

const TURN_LIMIT = 1.1
const NEAR = 0.1
/** The lowest that the camera gets, over the ground of every world */
const EYE = 0.55
/**
 * Share of the picture, from top to bottom, for somebody seen from the ground. On narrow screens
 * the words of the page take the other half.
 */
const RISEN = { narrow: 0.51, wide: 0.93, room: 0.88 }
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
    rise: lerp(a.rise, b.rise, t),
    // It only counts with `rise`
    top: a.rise > b.rise ? a.top : b.top,
    eye: a.rise > b.rise ? a.eye : b.eye,
    lens: lerp(a.lens, b.lens, t),
  }
}

/**
 * Where to stand on the ground to see a giant whole. `fit` is as near as its width allows. Its
 * height is an angle here and not a length: the top is much farther than the feet, or much nearer.
 */
export function standUnder(
  { top, eye }: Pick<Shot, 'top' | 'eye'>,
  /** Degrees that it may take */
  room: number,
  fit: number,
  limit: number,
): { away: number; tilt: number } {
  const most = MathUtils.degToRad(room)
  const up = (away: number) => Math.atan2(top.y - eye, Math.max(1, away - top.z))
  const down = (away: number) => Math.atan2(eye, Math.max(1, away - 1.5))
  let away = fit
  while (away < limit && up(away) + down(away) > most) away += 0.05
  return { away, tilt: (up(away) - down(away)) / 2 }
}

/** The camera: a shot, plus dragging, scrolling and the layout of the page */
export class Rig {
  readonly camera = new PerspectiveCamera(32, 1, NEAR, 200)
  /** Around the subject right now, for pictures that look at the camera */
  azimuth = 0
  private readonly canvas: HTMLCanvasElement
  private readonly drag = { turn: 0, tilt: 0 }
  private readonly dragGoal = { turn: 0, tilt: 0 }
  private pointer: { id: number; x: number; y: number; sideways: number } | null = null
  private scrolled = 0
  private scrollGoal = 0
  private readonly place = { x: 0, y: 0, zoom: 1 }
  private placeGoal: { x: number; y: number; zoom: number; room?: number } = { x: 0, y: 0, zoom: 1 }
  private fresh = true
  /** With two of them dragging turns their bodies, all around, and not the camera */
  private loose = false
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

  frame(place: { x: number; y: number; zoom: number; room?: number }): void {
    this.placeGoal = { ...place, zoom: Math.max(0.1, place.zoom) }
  }

  /** Forgets what the visitor turned: another subject is coming */
  reset(): void {
    if (!this.pointer) this.dragGoal.turn = this.dragGoal.tilt = 0
  }

  update(shot: Shot, width: number, height: number, delta: number, calm: boolean): void {
    const { camera, drag, place, placeGoal } = this
    this.loose = false
    this.settle(delta, calm)

    const aspect = width / height
    // Narrow screens get a wider lens, as in the approved look
    camera.fov = lerp(44, 32, smoothstep(aspect, 0.75, 1.25)) + shot.lens
    const slope = Math.tan(MathUtils.degToRad(camera.fov / 2))
    // Its own space, or the whole window
    const { room = aspect } = placeGoal
    // `wide` counts half of its depth: the near side of the subject looks bigger
    const across = (shot.wide * 0.5) / (slope * room) + shot.wide * 0.25
    const fit = Math.max(across, (shot.high * 0.56) / slope)
    const s = this.scrolled
    let distance = Math.max(shot.distance, Math.min(fit, 11))
    let { y, elevation: from } = shot
    if (shot.rise > 0) {
      const share = placeGoal.room
        ? RISEN.room
        : lerp(RISEN.narrow, RISEN.wide, smoothstep(aspect, 0.75, 1.25))
      const near = Math.max(shot.distance, Math.min(across, 20))
      const { away, tilt } = standUnder(shot, camera.fov * share, near, 24)
      distance = lerp(distance, away / Math.cos(tilt), shot.rise)
      y = lerp(y, shot.eye + away * Math.tan(tilt), shot.rise)
      from = lerp(from, -tilt, shot.rise)
    }
    distance *= 1 + 0.2 * s
    const turn = clamp(drag.turn + 0.75 * s, -TURN_LIMIT, TURN_LIMIT)
    this.azimuth = shot.azimuth + turn
    // Only a shot from below may look up, and never from under the ground
    const under = -Math.asin(clamp((y - EYE) / distance, 0, 1))
    const lowest = Math.min(0.015, Math.max(from, under))
    const elevation = clamp(from + drag.tilt + 0.07 * s, lowest, 0.68)

    camera.position.set(
      Math.sin(this.azimuth) * Math.cos(elevation) * distance,
      y + Math.sin(elevation) * distance,
      Math.cos(this.azimuth) * Math.cos(elevation) * distance,
    )
    camera.lookAt(0, y, 0)
    camera.near = NEAR
    camera.zoom = place.zoom
    this.frameIn(width, height)
  }

  /** Before `stand`: moves what is moving, and says how much of the picture is free. */
  open(width: number, height: number, delta: number, calm: boolean): Free {
    const { camera, place, placeGoal } = this
    this.loose = true
    this.settle(delta, calm)
    const aspect = width / height
    camera.fov = lerp(46, 36, smoothstep(aspect, 0.75, 1.25))
    const high = Math.tan(MathUtils.degToRad(camera.fov / 2)) * place.zoom
    return { high, wide: high * (placeGoal.room ?? aspect / place.zoom) }
  }

  /** How much the visitor has turned the bodies */
  get turned(): number {
    return -this.drag.turn
  }

  /** For two: anywhere in the scene, as close as the smallest needs, or the waves of a `floor` that moves. */
  stand(view: View, width: number, height: number, floor: number | null): void {
    const { camera } = this
    const { x, y, distance, azimuth, elevation } = standOn(
      { ...view, elevation: Math.min(0.6, view.elevation + this.drag.tilt) },
      floor ?? 0,
    )
    this.azimuth = azimuth
    camera.position.set(
      x + Math.sin(azimuth) * Math.cos(elevation) * distance,
      y + Math.sin(elevation) * distance,
      Math.cos(azimuth) * Math.cos(elevation) * distance,
    )
    camera.lookAt(x, y, 0)
    const down = Math.tan(MathUtils.degToRad(camera.fov / 2)) * (1 - 2 * this.place.y)
    camera.near = firstDepth(camera.position.y, distance, elevation, down, floor !== null)
    camera.zoom = 1
    this.frameIn(width, height)
  }

  private settle(delta: number, calm: boolean): void {
    const { drag, dragGoal, place, placeGoal } = this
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
  }

  private frameIn(width: number, height: number): void {
    const { camera, place } = this
    camera.aspect = width / height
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
    dragGoal.turn = this.loose ? turn : clamp(turn, -TURN_LIMIT, TURN_LIMIT)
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
