import { DirectionalLight, FogExp2, PointLight, Vector3 } from 'three'
import type { Scene } from 'three'

/** What the lights of a world were made with */
interface Made {
  points: { light: PointLight; position: Vector3; distance: number; intensity: number }[]
  fog: number
  sun?: { light: DirectionalLight; position: Vector3; reach: number; far: number; bias: number }
  times: number
  focused: boolean
}
const madeOf = new WeakMap<Scene, Made>()

/** Where shadows are drawn: the finer, the smaller */
export interface Focus {
  x: number
  y: number
  radius: number
  /** From how far it is looked at */
  distance: number
}

/** The air of the worlds is made for this distance: from farther, giants would be only fog */
const CLEAR = 9

function measure(scene: Scene): Made {
  const fog = scene.fog instanceof FogExp2 ? scene.fog.density : 0
  const made: Made = { points: [], fog, times: 1, focused: false }
  scene.traverse((o) => {
    if (o instanceof PointLight) {
      const { distance, intensity } = o
      made.points.push({ light: o, position: o.position.clone(), distance, intensity })
    } else if (o instanceof DirectionalLight && o.castShadow) {
      const { camera, normalBias } = o.shadow
      const position = o.position.clone()
      made.sun = { light: o, position, reach: camera.right, far: camera.far, bias: normalBias }
    }
  })
  return made
}

/**
 * Moves the lights of a world `times` farther from its middle than they were made for, with the
 * same light on whoever stands there. A giant would swallow the near ones, or burn against them.
 * With `focus`, the shadows are only drawn there: next to a giant, those of somebody tiny would be
 * smaller than a dot of the usual drawing.
 */
export function spreadLights(scene: Scene, times: number, focus?: Focus): void {
  let made = madeOf.get(scene)
  if (!made) madeOf.set(scene, (made = measure(scene)))
  if (made.times === times && !focus && !made.focused) return
  if (made.times !== times) {
    for (const { light, position, distance, intensity } of made.points) {
      light.position.copy(position).multiplyScalar(times)
      light.distance = distance * times
      light.intensity = intensity * times ** light.decay
    }
  }
  if (scene.fog instanceof FogExp2) {
    scene.fog.density = made.fog * Math.min(1, CLEAR / (focus?.distance ?? CLEAR))
  }
  made.times = times
  made.focused = focus !== undefined
  if (!made.sun) return
  const { light, position, reach, far, bias } = made.sun
  const by = focus ? focus.radius / reach : times
  // Only its direction gives light: its place is where its shadows start
  light.position.copy(position).multiplyScalar(by)
  light.target.position.set(focus?.x ?? 0, focus?.y ?? 0, 0)
  light.position.add(light.target.position)
  light.target.updateMatrixWorld()
  const { camera } = light.shadow
  camera.right = camera.top = reach * by
  camera.left = camera.bottom = -reach * by
  camera.near = focus ? by : 1
  camera.far = far * by
  camera.updateProjectionMatrix()
  light.shadow.normalBias = bias * by
}
