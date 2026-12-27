// How somebody stands when it is not alone: where the most of its body is, how far it goes to each
// side once it is turned, and where its feet are in a world. For pairs and for teams.
import { sunk } from './figure'
import type { Figure } from './figure'
import { pointsOf } from './models'
import type { Subject, World } from './types'
import { time } from './worlds/kit'

export interface Shape {
  /** Places of its vertices around its heart, as its file is. Null for a picture. */
  points: number[] | null
  /** Where the most of it is. It stands and turns there, and not in the middle of its box, or a long
      tail would push the rest of the body towards the camera and make it look bigger. */
  heart: { x: number; z: number }
  /** Of a picture */
  half: number
  deep: number
}

export interface Reached {
  left: number
  right: number
  near: number
  /** How far forward the ends of both sides are */
  leftZ: number
  rightZ: number
}

export function shapeOf({ root, turn, x, z }: Figure): Shape {
  if (turn === null) return { points: null, heart: { x: 0, z: 0 }, half: x / 2, deep: z }
  // Alone, or its scene would count
  root.removeFromParent()
  root.position.set(0, 0, 0)
  root.rotation.y = 0
  root.scale.setScalar(1)
  const points = pointsOf(root, root.children[0], 900)
  const heart = { x: 0, z: 0 }
  for (let i = 0; i < points.length; i += 3) {
    heart.x += (points[i] * 3) / points.length
    heart.z += (points[i + 2] * 3) / points.length
  }
  for (let i = 0; i < points.length; i += 3) {
    points[i] -= heart.x
    points[i + 2] -= heart.z
  }
  return { points, heart, half: x / 2, deep: z }
}

/** How far it goes once it is turned: its box would count the air of its corners */
export function reachOf({ points, half, deep }: Shape, yaw: number): Reached {
  if (!points) return { left: half, right: half, near: deep, leftZ: 0, rightZ: 0 }
  const reach = { left: 0.01, right: 0.01, near: 0.01, leftZ: 0, rightZ: 0 }
  for (let i = 0; i < points.length; i += 3) {
    const { x, z } = turnedBy(yaw, points[i], points[i + 2])
    if (-x > reach.left) Object.assign(reach, { left: -x, leftZ: z })
    if (x > reach.right) Object.assign(reach, { right: x, rightZ: z })
    reach.near = Math.max(reach.near, z)
  }
  return reach
}

/** Around the vertical, as three does */
export const turnedBy = (yaw: number, x: number, z: number) => ({
  x: x * Math.cos(yaw) + z * Math.sin(yaw),
  z: z * Math.cos(yaw) - x * Math.sin(yaw),
})

/** Share of its height that somebody without feet hangs over the ground */
const HANGS = 0.1

/** Height of the feet of somebody `tall` in its world. `index` keeps them from moving as one. */
export function feetOf(
  { floats, draught }: Subject,
  tall: number,
  { lift, float, surface }: World,
  x: number,
  z: number,
  index: number,
): number {
  let base = floats ? tall * HANGS : 0
  if (surface) base += surface(x, z) - (floats ? 0 : sunk(-lift, tall, draught))
  // Nobody hangs higher than its own size allows
  else base += Math.min(lift, tall * 0.3)
  const sway = Math.min(Math.max(float, floats ? 0.07 : 0), tall * 0.035)
  if (!surface) base += Math.sin(time.value * 1.3 + index * 1.9) * sway
  return base
}
