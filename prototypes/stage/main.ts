// Manual test bench of src/three. `?id=6`, `&stop=hologram`, `&bare` (no buttons), `&type=water`
// (forces a world). shoot.mjs drives it through `window.bench`.
import { createStage } from '../../src/three/stage'
import { TYPE_ORDER } from '../../src/lib/pokemonTypes'
import type { PokemonTypeName } from '../../src/lib/pokemonTypes'
import type { Phase, Stage, Subject } from '../../src/three/types'

const MODELS =
  'https://cdn.jsdelivr.net/gh/Pokemon-3D-api/assets@a363e1b8e30102bdb8ec295f27644b867366aa8e/models/opt/regular/'
const PICTURES =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/'

interface Sample {
  types: PokemonTypeName[]
  height: number
  clip?: string
  /** Its model does not exist, or is not even asked for */
  model?: 'none' | 'broken'
}

const SAMPLES: Record<number, Sample> = {
  6: { types: ['fire', 'flying'], height: 1.7, clip: 'Chariard_dizzy' },
  130: { types: ['water', 'flying'], height: 6.5 },
  1: { types: ['grass', 'poison'], height: 0.7, clip: 'model_skeleton|001aidle' },
  94: { types: ['ghost', 'poison'], height: 1.5 },
  25: { types: ['electric'], height: 0.4 },
  150: { types: ['psychic'], height: 2, clip: 'pm0150_00_00_00000_defaultwait01_loop' },
  448: { types: ['fighting', 'steel'], height: 1.2 },
  850: { types: ['fire', 'bug'], height: 0.7, model: 'none' },
  851: { types: ['fire', 'bug'], height: 3, model: 'broken' },
  78: { types: ['fire'], height: 1.7 },
  257: { types: ['fire', 'fighting'], height: 1.9 },
  655: { types: ['fire', 'psychic'], height: 1.5 },
}

/** Counts what really reaches the graphics card, without asking the stage for anything */
const gpu = { calls: 0, triangles: 0, frames: 0, slowest: 0 }
{
  const count = (mode: number, vertices: number, instances = 1) => {
    gpu.calls++
    if (mode === 4) gpu.triangles += (vertices / 3) * instances
  }
  const gl = WebGL2RenderingContext.prototype
  const { drawElements, drawArrays, drawElementsInstanced, drawArraysInstanced } = gl
  gl.drawElements = function (mode, n, type, offset) {
    count(mode, n)
    drawElements.call(this, mode, n, type, offset)
  }
  gl.drawArrays = function (mode, first, n) {
    count(mode, n)
    drawArrays.call(this, mode, first, n)
  }
  gl.drawElementsInstanced = function (mode, n, type, offset, instances) {
    count(mode, n, instances)
    drawElementsInstanced.call(this, mode, n, type, offset, instances)
  }
  gl.drawArraysInstanced = function (mode, first, n, instances) {
    count(mode, n, instances)
    drawArraysInstanced.call(this, mode, first, n, instances)
  }
}

const query = new URLSearchParams(location.search)
const canvas = document.getElementById('scene') as HTMLCanvasElement
const bar = document.getElementById('bar') as HTMLElement
const state = document.getElementById('state') as HTMLElement
document.body.classList.toggle('bare', query.has('bare'))

const phases: { phase: Phase; at: number }[] = []
let stage = start()
function start(): Stage {
  const created = createStage(canvas)
  created.onPhase((phase) => phases.push({ phase, at: Math.round(performance.now()) }))
  return created
}

function subject(id: number): Subject {
  const { types, height, clip, model } = SAMPLES[id] ?? { types: ['normal'], height: 1 }
  const forced = TYPE_ORDER.find((t) => t === query.get('type'))
  return {
    id,
    types: forced ? [forced] : types,
    height,
    picture: `${PICTURES}${id}.png`,
    model: model === 'none' ? null : { url: `${MODELS}${id}.glb`, bytes: 0, clip },
  }
}

const show = (id: number, stopAt?: 'hologram' | 'world') => stage.show(subject(id), { stopAt })

/** Takes `count` small copies of the canvas, right after the stage has drawn each */
function record(every: number, count: number, wide: number): Promise<string[]> {
  return new Promise((resolve) => {
    const shots: string[] = []
    const begin = performance.now()
    const step = () => {
      if (performance.now() - begin >= shots.length * every) {
        const copy = document.createElement('canvas')
        copy.width = wide
        copy.height = Math.round((wide * canvas.height) / canvas.width)
        copy.getContext('2d')?.drawImage(canvas, 0, 0, copy.width, copy.height)
        shots.push(copy.toDataURL('image/jpeg', 0.9))
      }
      if (shots.length < count) requestAnimationFrame(step)
      else resolve(shots)
    }
    requestAnimationFrame(step)
  })
}

/** Averages over some seconds */
async function measure(seconds: number) {
  const from = { ...gpu }
  gpu.slowest = 0
  const begin = performance.now()
  await new Promise((resolve) => setTimeout(resolve, seconds * 1000))
  const frames = gpu.frames - from.frames
  return {
    fps: +((frames * 1000) / (performance.now() - begin)).toFixed(1),
    slowest: +gpu.slowest.toFixed(1),
    calls: Math.round((gpu.calls - from.calls) / frames),
    triangles: Math.round((gpu.triangles - from.triangles) / frames),
    pixels: `${canvas.width}x${canvas.height}`,
  }
}

let last = 0
let seen = { ...gpu }
let since = performance.now()
const frame = (now: number) => {
  gpu.frames++
  if (last) gpu.slowest = Math.max(gpu.slowest, now - last)
  last = now
  if (now - since > 500) {
    const frames = gpu.frames - seen.frames
    state.textContent = `${phases.at(-1)?.phase ?? 'loading'}  ${Math.round((frames * 1000) / (now - since))} fps
${Math.round((gpu.calls - seen.calls) / frames)} calls  ${Math.round((gpu.triangles - seen.triangles) / frames / 1000)}k triangles  ${canvas.width}x${canvas.height}`
    seen = { ...gpu }
    since = now
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

const button = (text: string, run: () => void) => {
  const b = document.createElement('button')
  b.textContent = text
  b.onclick = run
  bar.append(b)
}
for (const id of Object.keys(SAMPLES)) button(id, () => void show(+id))
button('hologram', () => stage.go('hologram'))
button('world', () => stage.go('world'))
let paused = false
button('pause', () => stage.pause((paused = !paused)))
button('dispose and create', () => restart())
const slider = document.createElement('input')
Object.assign(slider, { type: 'range', min: '0', max: '1', step: '0.01', value: '0' })
slider.oninput = () => stage.scroll(+slider.value)
const label = document.createElement('label')
label.append('scroll', slider)
bar.append(label)

function restart(): void {
  stage.dispose()
  stage = start()
  void show(6)
}

const bench = { show, record, measure, restart, phases, gpu, stage: () => stage }
declare global {
  interface Window {
    bench: typeof bench
  }
}
window.bench = bench

// The page lays the subject out: here, over the buttons on phones and a bit to the right elsewhere
if (innerWidth < 820) stage.frame({ x: 0, y: -0.17, zoom: 1 })
else stage.frame({ x: 0.045, y: 0, zoom: 1 })
if (query.get('id') !== '0') {
  void show(+(query.get('id') ?? 6), query.get('stop') === 'hologram' ? 'hologram' : 'world')
}
