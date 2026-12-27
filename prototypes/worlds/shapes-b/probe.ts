// What a world costs by itself, without a subject. look.mjs imports it in the page.
import { HalfFloatType, PerspectiveCamera, WebGLRenderTarget, WebGLRenderer } from 'three'
import type { CreateWorld, Quality, World } from '../../../src/three/types'

export async function probe(type: string, quality: Quality) {
  const module = (await import(`../../../src/three/worlds/${type}.ts`)) as { default: CreateWorld }
  const times: number[] = []
  for (let i = 0; i < 4; i++) {
    const begin = performance.now()
    const world = module.default(quality)
    times.push(Math.round(performance.now() - begin))
    world.dispose()
  }

  const renderer = new WebGLRenderer()
  renderer.shadowMap.enabled = true
  renderer.info.autoReset = false
  renderer.setSize(720, 405)
  const target = new WebGLRenderTarget(720, 405)
  renderer.setRenderTarget(target)
  const camera = new PerspectiveCamera(32, 16 / 9, 0.1, 200)
  const { memory, render } = renderer.info
  // The first world leaves what three itself keeps for good, the second must add nothing
  const left: string[] = []
  let calls = 0
  let triangles = 0
  for (let i = 0; i < 2; i++) {
    const world = module.default(quality)
    for (const angle of [0.08, -1.1, 1.18]) {
      camera.position.set(Math.sin(angle) * 6.4, 1.3, Math.cos(angle) * 6.4)
      camera.lookAt(0, 0.9, 0)
      renderer.info.reset()
      renderer.render(world.scene, camera)
      calls = Math.max(calls, render.calls)
      triangles = Math.max(triangles, render.triangles)
    }
    world.dispose()
    left.push(
      `${memory.geometries} geometries, ${memory.textures} textures, ${renderer.info.programs?.length ?? 0} programs`,
    )
  }
  target.dispose()
  renderer.dispose()
  renderer.forceContextLoss()
  return { quality, first: times[0], later: Math.min(...times), calls, triangles, left }
}

/**
 * Milliseconds that the graphics card needs for each world alone, at 2880 x 1620 with four samples.
 * They take turns and the best round counts, so that other programs disturb as little as possible.
 */
export async function race(types: string[], rounds = 12) {
  const renderer = new WebGLRenderer()
  renderer.shadowMap.enabled = true
  const target = new WebGLRenderTarget(2880, 1620, { type: HalfFloatType, samples: 4 })
  const camera = new PerspectiveCamera(32, 16 / 9, 0.1, 200)
  camera.position.set(0.5, 1.3, 6.4)
  camera.lookAt(0, 0.9, 0)
  const pixel = new Uint16Array(4)
  const draw = (world: World, times: number) => {
    const begin = performance.now()
    for (let i = 0; i < times; i++) {
      renderer.setRenderTarget(target)
      renderer.render(world.scene, camera)
    }
    // Waits until the card has finished
    renderer.readRenderTargetPixels(target, 0, 0, 1, 1, pixel)
    return (performance.now() - begin) / times
  }
  const runners: { type: string; world: World; best: number }[] = []
  for (const type of types) {
    const module = (await import(`../../../src/three/worlds/${type}.ts`)) as {
      default: CreateWorld
    }
    const world = module.default('high')
    draw(world, 2)
    runners.push({ type, world, best: Infinity })
  }
  for (let i = 0; i < rounds; i++) {
    for (const r of runners) r.best = Math.min(r.best, draw(r.world, 6))
  }
  for (const r of runners) r.world.dispose()
  target.dispose()
  renderer.dispose()
  renderer.forceContextLoss()
  return runners.map(({ type, best }) => `${type} ${best.toFixed(1)}`)
}
