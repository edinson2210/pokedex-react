import {
  Color,
  Group,
  MathUtils,
  NeutralToneMapping,
  PMREMGenerator,
  Vector3,
  WebGLRenderer,
} from 'three'
import type { Scene, WebGLRenderTarget } from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { patiently } from '../data/patience'
import { TYPE_THEME } from '../lib/pokemonTypes'
import { Cache } from './cache'
import { disposeFigure, figureKey, projectorScale, setTransparent, sunk } from './figure'
import type { Figure } from './figure'
import { hologramUniforms } from './hologram'
import { spreadLights } from './lights'
import type { Focus } from './lights'
import { createModelLoader } from './models'
import { PairShow } from './pairShow'
import type { Pair } from './pairShow'
import { loadPicture } from './picture'
import { MASKED, Pipeline } from './pipeline'
import { PROJECTOR_BLOOM, PROJECTOR_LIFT, createProjector } from './projector'
import { PixelBudget, TOP_RATIO, pickQuality } from './quality'
import { Rig, mixShots } from './rig'
import type { Shot } from './rig'
import { Sequence } from './sequence'
import { TeamShow } from './teamShow'
import type { Sight, Stage, Subject, TeamSight, World } from './types'
import { closeness, disposeTree, pixels, time } from './worlds/kit'
import { loadWorld, worldFor } from './worlds'

/** There is no WebGL here. The page has to show the subject some other way. */
export class StageUnavailable extends Error {
  override readonly name = 'StageUnavailable'
}

const MODELS_KEPT = 4
const WORLDS_KEPT = 2
/** Metres over the ground of whoever floats, and how much it goes up and down */
const HOVER = { lift: 0.4, giant: 0.9, float: 0.07 }
/** So much white so near would cover its own drawing with light */
const GIANT_BLOOM = 0.6
/** Metres over the ground of whoever looks at a giant */
const GIANT_EYE = 1.2
/** Worlds are lit for somebody of the usual size. A giant needs their lights this many times wider. */
const GIANT_LIGHT = 2.1
/** The one in disguise turns to one side and the other, never so far that it hides its shape */
const TURNS = 0.75
/** Seconds that it takes to go and come back */
const TURNS_IN = 13
const { lerp } = MathUtils
const ease = (t: number) => t * t * (3 - 2 * t)

interface Wanted {
  subject: Subject
  disguised: boolean
  beside?: Subject
  /** World of a team. Who is in it is not here: they come and go without starting again. */
  team?: string
}
interface Shown {
  /** Names in the cache of all of its figures */
  keys: string[]
  figure: Figure
  color: Color
  disguised: boolean
  giant: boolean
  floats: boolean
  draught?: number
  /** There are two of them. `figure` is then the first one that could be loaded. */
  pair?: Pair
  /** It is a team, and `figure` is nobody */
  team?: boolean
}
/** Those who are together on the stage */
interface Together {
  enter(scene: Scene, isWorld: boolean): void
  feet: Vector3
  /** How many times wider the lights have to be, and what the shadows have to cover */
  spread: number
  focus: Focus
  giant: boolean
  sweep: number
}
interface Place {
  key: string
  world: World
}

/**
 * The 3D stage, on a canvas that the page has already sized with CSS (its attributes are managed
 * here). `frame` takes fractions of the canvas from its centre: x to the right, y down.
 * @throws {StageUnavailable} without WebGL 2
 */
export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = createRenderer(canvas)
  const quality = pickQuality({
    side: Math.min(screen.width, screen.height),
    cores: navigator.hardwareConcurrency || 8,
    memory: 'deviceMemory' in navigator ? Number(navigator.deviceMemory) : undefined,
    gpu: gpuName(renderer),
  })
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const budget = new PixelBudget()
  const pipeline = new Pipeline(renderer, quality)
  const rig = new Rig(canvas)
  const projector = createProjector(quality)
  const models = createModelLoader(quality)
  const duet = new PairShow(rig)
  const watchers = new Set<(sight: Sight) => void>()
  const squad = new TeamShow(rig, {
    load: loadFigure,
    async compile(figure, scenes) {
      await Promise.all(compileIn([figure], scenes))
    },
  })
  const teamWatchers = new Set<(sight: TeamSight) => void>()
  let teamWanted = false
  let environment = createEnvironment(renderer)
  projector.scene.environment = environment.texture

  const figures = new Cache<Figure>(MODELS_KEPT, disposeFigure)
  const worlds = new Cache<World>(WORLDS_KEPT, (world) => world.dispose())
  /** Being compiled: must not be disposed even if nobody wants them any more */
  const preparing = new Map<string, number>()

  const sequence = new Sequence<Wanted, Shown, Place>({
    // With or without its disguise it is another one: that only changes on an empty projector
    same: (a, b) => a.disguised === b.disguised && nameOf(a) === nameOf(b),
    async figure({ subject, disguised, beside, team }) {
      if (team !== undefined) {
        await squad.first()
        return { ...shownAs(subject, nobody, false), keys: [], team: true }
      }
      if (beside) return loadPair(subject, beside)
      const key = figureKey(subject)
      const figure = await figures.get(key, () => loadFigure(subject))
      return shownAs(subject, figure, disguised)
    },
    async world({ subject }) {
      const key = worldFor(subject.types[0] ?? 'normal')
      const world = await patiently(() =>
        worlds.get(key, async () => (await loadWorld(key))(quality)),
      )
      world.scene.environment = environment.texture
      return { key, world }
    },
    prepare,
  })
  projector.scene.traverse((o) => {
    if ('isLight' in o) o.layers.enable(MASKED)
  })

  async function loadFigure(subject: Subject): Promise<Figure> {
    const picture = () => patiently(() => loadPicture(subject, quality))
    if (!subject.model) return picture()
    try {
      return await models.load(subject, subject.model)
    } catch (error) {
      console.warn(`The model of ${subject.id} failed, showing its picture`, error)
      return picture()
    }
  }

  /** One of them alone is better than nobody */
  async function loadPair(a: Subject, b: Subject): Promise<Shown> {
    const first = figureKey(a)
    // The same one twice needs two bodies
    const second = figureKey(b) === first ? `${first} twin` : figureKey(b)
    const [one, other] = await Promise.allSettled([
      figures.get(first, () => loadFigure(a)),
      figures.get(second, () => loadFigure(b)),
    ])
    for (const { reason } of [one, other].filter((result) => result.status === 'rejected')) {
      console.warn('One of the two could not be loaded', reason)
    }
    const pair: Pair = {
      subjects: [a, b],
      figures: [
        one.status === 'fulfilled' ? one.value : null,
        other.status === 'fulfilled' ? other.value : null,
      ],
    }
    const figure = pair.figures[0] ?? pair.figures[1]
    if (!figure) throw new Error('None of the two could be loaded')
    return { ...shownAs(a, figure, false), pair, keys: [first, second] }
  }

  /** In some of the scenes they are holograms too, which are different programs */
  function compileIn(
    bodies: Figure[],
    scenes: readonly Scene[],
    holograms: readonly Scene[] = scenes,
  ): Promise<void>[] {
    const jobs: Promise<void>[] = []
    for (const scene of scenes) {
      for (const hologram of holograms.includes(scene) ? [true, false] : [false]) {
        for (const figure of bodies) {
          setTransparent(figure, hologram)
          scene.add(figure.root)
        }
        jobs.push(pipeline.compile(scene, rig.camera))
      }
    }
    for (const { root } of bodies) root.removeFromParent()
    return jobs
  }

  async function prepare(shown: Shown, place: Place | null): Promise<void> {
    const keys = [...shown.keys, place?.key ?? '']
    for (const key of keys) preparing.set(key, (preparing.get(key) ?? 0) + 1)
    try {
      const bodies = figuresOf(shown)
      const { camera } = rig
      const scenes = place ? [projector.scene, place.world.scene] : [projector.scene]
      await Promise.all(compileIn(bodies, scenes, [projector.scene]))
      // Whoever joins later has to be ready for its world, too
      if (shown.team) await squad.prepare(scenes)
      if (disposed) return
      for (const scene of scenes) {
        if (shown.team) squad.enter(scene)
        for (const { root } of bodies) scene.add(root)
        pipeline.warm(scene, camera)
      }
      if (shown.team) squad.leave()
      for (const { root } of bodies) root.removeFromParent()
    } finally {
      for (const key of keys) preparing.set(key, (preparing.get(key) ?? 1) - 1)
    }
  }

  let disposed = false
  let paused = false
  let last = 0
  let resting = 0
  let width = 0
  let height = 0
  let resized = true
  const sizes = new ResizeObserver(() => (resized = true))
  sizes.observe(canvas)

  // Clearing the canvas and drawing have to happen in the same frame, or it blinks
  function applySize(): void {
    if (!resized) return
    resized = false
    width = Math.max(1, canvas.clientWidth)
    height = Math.max(1, canvas.clientHeight)
    const ratio = Math.min(devicePixelRatio, TOP_RATIO[quality]) * budget.scale
    pixels.value = ratio
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    pipeline.setSize(canvas.width, canvas.height)
  }

  let onScreen: Shown | null = null
  /** Seconds that the one in disguise has been turning */
  let turning = 0
  const feet = new Vector3()

  function loop(now: number): void {
    const real = last ? (now - last) / 1000 : 0
    last = now
    // A slow frame makes everything slower instead of jumping
    const delta = Math.min(real, 0.05)
    const calm = motion.matches
    applySize()
    if (!calm) time.value += delta
    sequence.tick(delta, calm)

    // From here on, only what the sequence says is on screen counts
    const shown = sequence.figure
    const world = sequence.world?.world ?? null
    const { track } = sequence
    const open = world ? ease(track.open) : 0
    if (shown !== onScreen) {
      leave()
      onScreen = shown
      turning = 0
      if (!shown) {
        rig.reset()
        trim()
      }
    }

    if (shown?.pair) {
      drawPair(shown, shown.pair, world, open, delta, calm)
      rest(real)
      return
    }
    if (shown?.team) {
      squad.update({ world, track, width, height, delta, calm })
      const { feet, focus, giant, sweep } = squad
      const join = (scene: Scene) => squad.enter(scene)
      const together = { enter: join, feet, spread: 1, focus, giant, sweep }
      drawTogether(shown, together, world, open, delta, calm)
      for (const watcher of teamWatchers) watcher(squad.sight)
      rest(real)
      return
    }

    const { lift, float } = standing(shown, world)
    const base = lerp(PROJECTOR_LIFT, lift, open)
    // The camera comes closer while a secret is told, and its light swells
    const drama = shown?.disguised && !calm ? track.colour : 0
    rig.update(shotFor(shown, world, lift, open, ease(drama) * 0.15), width, height, delta, calm)
    if (shown) pose(shown, base, float, open, delta, calm)
    if (world) spreadLights(world.scene, shown?.giant ? GIANT_LIGHT : 1)

    const scanning = shown !== null && track.colour > 0 && track.colour < 1
    projector.update(
      calm ? 0 : delta,
      shown ? track.presence : 0,
      scanning ? shown.figure.hologram.uSweep.value : null,
    )
    if (world && open > 0 && !calm) world.tick?.(time.value, delta)

    const { camera } = rig
    if (shown?.disguised && track.colour < 1) disguise(shown.figure)
    const bloom =
      lerp(PROJECTOR_BLOOM, (world?.bloom ?? 0) * (shown?.giant ? GIANT_BLOOM : 1), open) +
      Math.sin(Math.PI * drama ** 2) * 0.8
    if (shown && world && open > 0 && open < 1) {
      feet.set(0, base, 0)
      pipeline.drawOpening(
        {
          projector: projector.scene,
          world: world.scene,
          enter: (scene) => enter(scene, shown.figure),
          open,
          color: shown.color,
          feet,
        },
        camera,
        bloom + Math.sin(open * Math.PI) * 0.15,
      )
    } else {
      const scene = world && open === 1 ? world.scene : projector.scene
      if (shown) enter(scene, shown.figure)
      pipeline.draw(scene, camera, bloom)
    }
    rest(real)
  }

  /** The same steps for two of them, each at its own size and with a camera that travels */
  function drawPair(
    shown: Shown,
    pair: Pair,
    world: World | null,
    open: number,
    delta: number,
    calm: boolean,
  ): void {
    const { track } = sequence
    duet.update({ pair, world, track, width, height, delta, calm })
    const { feet, spread, focus } = duet
    const together: Together = {
      enter: (scene, isWorld) => duet.enter(scene, pair, isWorld),
      feet,
      spread,
      focus,
      giant: pair.subjects.some((one) => one.giant),
      sweep: shown.figure.hologram.uSweep.value,
    }
    drawTogether(shown, together, world, open, delta, calm)
    for (const watcher of watchers) watcher(duet.sight)
  }

  function drawTogether(
    { color }: Shown,
    { enter, feet, spread, focus, giant, sweep }: Together,
    world: World | null,
    open: number,
    delta: number,
    calm: boolean,
  ): void {
    const { track } = sequence
    const { camera } = rig
    if (world) spreadLights(world.scene, spread, focus)
    const scanning = track.colour > 0 && track.colour < 1
    projector.update(calm ? 0 : delta, track.presence, scanning ? sweep : null)
    if (world && open > 0 && !calm) world.tick?.(time.value, delta)
    const bloom = lerp(PROJECTOR_BLOOM, (world?.bloom ?? 0) * (giant ? GIANT_BLOOM : 1), open)
    if (world && open > 0 && open < 1) {
      pipeline.drawOpening(
        {
          projector: projector.scene,
          world: world.scene,
          enter: (scene) => enter(scene, scene === world.scene),
          open,
          color,
          feet,
        },
        camera,
        bloom + Math.sin(open * Math.PI) * 0.15,
      )
    } else {
      const scene = world && open === 1 ? world.scene : projector.scene
      enter(scene, scene === world?.scene)
      pipeline.draw(scene, camera, bloom)
    }
  }

  function leave(): void {
    if (onScreen?.pair) {
      duet.leave(onScreen.pair)
      duet.reset()
    }
    if (onScreen?.team) {
      squad.leave()
      if (!teamWanted) squad.clear()
    }
    onScreen?.figure.root.removeFromParent()
  }

  function rest(real: number): void {
    if (sequence.still && !(onScreen?.team && squad.moving)) {
      resting += real
      if (resting > 2) pipeline.rest()
      // Openings draw twice and loads block: only steady frames say how fast this device is
      if (resting > 0.5 && budget.sample(real)) resized = true
    } else resting = 0
  }

  /** Draws its shape first, so that its shader can find the outline */
  function disguise(figure: Figure): void {
    const { camera } = rig
    const { hologram, root } = figure
    enter(projector.scene, figure)
    const pixel = (y: number) => ((edge.set(0, y, 0).project(camera).y + 1) / 2) * canvas.height
    hologram.uSpan.value.set(
      pixel(root.position.y),
      pixel(root.position.y + figure.height * root.scale.y),
    )
    hologram.uScreen.value.set(canvas.width, canvas.height)
    hologram.uVeil.value = 2
    hologram.uMask.value = null
    root.traverse((o) => o.layers.enable(MASKED))
    hologram.uMask.value = pipeline.drawMask(projector.scene, camera)
    hologram.uVeil.value = 1
  }

  function pose(
    { figure, disguised, giant }: Shown,
    base: number,
    float: number,
    open: number,
    delta: number,
    calm: boolean,
  ): void {
    const { root, hologram, height: tall, turn, mixer } = figure
    const { track } = sequence
    const t = time.value
    const scale = lerp(projectorScale(figure), 1, open)
    root.position.y = base + (calm ? 0 : Math.sin(t * 1.3) * lerp(0.05, float, open))
    root.rotation.y = turn === null ? rig.azimuth : turn
    if (disguised) {
      if (track.colour === 0 && !calm) turning += delta
      // First by its front, which says more than its side
      const around = -Math.sin((turning / TURNS_IN) * Math.PI * 2)
      // A picture is thin: it turns less. Both face the visitor as they get their colours.
      root.rotation.y += around * (turn === null ? 0.45 : TURNS) * (1 - ease(track.colour))
    } else if (turn !== null && !calm) {
      root.rotation.y += Math.sin(t * 0.35) * 0.3 * (1 - open)
    }
    root.scale.setScalar(scale)
    if (!calm) {
      // Somebody so heavy moves slowly
      const pace = giant ? lerp(1, 0.55, open) : 1
      if (mixer) mixer.update(delta * pace)
      else {
        const breath = Math.sin(t * (giant ? 1.1 : 2))
        root.scale.multiply(
          breathing.set(1 + breath * 0.004, 1 + breath * 0.012, 1 + breath * 0.004),
        )
      }
    }
    figure.clouds?.gather(ease(Math.min(1, Math.max(0, open * 1.5 - 0.5))))
    const hologramOn = track.colour < 1
    hologram.uOn.value = hologramOn ? 1 : 0
    hologram.uShow.value = track.presence
    hologram.uVeil.value = disguised ? 1 : 0
    // Starts and ends just out of the subject, whatever its height
    const reach = tall * scale + 0.3
    hologram.uSweep.value = root.position.y - 0.12 + ease(track.colour) * reach
    setTransparent(figure, hologramOn)
    // All after the light of the cone, or it would fall on some of its parts and not on others
    const order = disguised && hologramOn ? 1 : 0
    if (root.renderOrder !== order) root.traverse((o) => (o.renderOrder = order))
  }

  function trim(): void {
    const busy = new Set([...preparing].filter(([, n]) => n > 0).map(([key]) => key))
    figures.trim(busy)
    worlds.trim(busy)
  }

  const restore = () => {
    environment = createEnvironment(renderer)
    projector.scene.environment = environment.texture
    const world = sequence.world?.world
    if (world) world.scene.environment = environment.texture
  }
  canvas.addEventListener('webglcontextrestored', restore)
  renderer.setAnimationLoop(loop)

  return {
    show(subject, { stopAt, lead, disguised = false, beside, team: mates } = {}) {
      if (disposed) return Promise.resolve()
      teamWanted = mates !== undefined
      if (mates) squad.set(mates)
      // Those on screen go when they have left it
      else if (!onScreen?.team) squad.clear()
      const team = mates && worldFor(subject.types[0] ?? 'normal')
      return sequence.show({ subject, disguised, beside, team }, stopAt, lead, disguised)
    },
    async preload(subject) {
      if (disposed) return
      const key = figureKey(subject)
      // The code of its world comes along. The world itself is only built when it is needed.
      void loadWorld(worldFor(subject.types[0] ?? 'normal')).catch(() => {})
      const figure = await figures.get(key, () => loadFigure(subject))
      if (disposed) return
      await prepare(shownAs(subject, figure, false), null)
    },
    go: (phase) => sequence.go(phase),
    scroll: (progress) => {
      rig.scroll = progress
    },
    frame: (offset) => rig.frame(offset),
    pause(value) {
      if (disposed || value === paused) return
      paused = value
      last = 0
      renderer.setAnimationLoop(value ? null : loop)
    },
    onPhase: (listener) => sequence.onPhase(listener),
    look: (at) => duet.travel.go(at === 'small' ? 0 : 1),
    child: (shown) => {
      duet.childWanted = shown
    },
    onSight(listener) {
      watchers.add(listener)
      return () => watchers.delete(listener)
    },
    onTeam(listener) {
      teamWatchers.add(listener)
      return () => teamWatchers.delete(listener)
    },
    dispose() {
      if (disposed) return
      disposed = true
      renderer.setAnimationLoop(null)
      sizes.disconnect()
      canvas.removeEventListener('webglcontextrestored', restore)
      sequence.dispose()
      leave()
      watchers.clear()
      teamWatchers.clear()
      duet.dispose()
      squad.clear()
      // It is shared with whoever comes next
      closeness.value = 1
      figures.clear()
      worlds.clear()
      rig.dispose()
      projector.dispose()
      models.dispose()
      pipeline.dispose()
      environment.dispose()
      // The canvas may get another stage, with the same context: leave it as new
      renderer.resetState()
      renderer.dispose()
    },
  }
}

/** What a team has in the place of its only figure */
const nobody: Figure = {
  root: new Group(),
  height: 1,
  wide: 1,
  x: 1,
  z: 1,
  turn: 0,
  hologram: hologramUniforms(),
  materials: [],
}
const breathing = new Vector3()
const edge = new Vector3()

function enter(scene: Scene, { root }: Figure): void {
  if (root.parent !== scene) scene.add(root)
}

/** closer: how much of the distance to the projector the camera leaves out */
function shotFor(
  shown: Shown | null,
  world: World | null,
  lift: number,
  open: number,
  closer: number,
): Shot {
  // It has to fit the projector (radius 1.8), not only the subject
  const projected: Shot = {
    y: 0.95,
    distance: 8.25 * (1 - closer),
    elevation: 0.103,
    azimuth: 0.061,
    wide: 3.5 * (1 - closer),
    high: 0,
    rise: 0,
    top: { y: 0, z: 0 },
    eye: 0,
    lens: 0,
  }
  if (!shown || !world || open === 0) return projected
  const { figure, giant, floats } = shown
  // Whoever floats is shown with the ground and the shadow under it
  const under = floats ? lift * 0.8 : 0
  const usual: Shot = {
    y: Math.max(0.9, lift + figure.height / 2 - under / 2),
    distance: 6.4,
    elevation: 0.055,
    azimuth: 0.078,
    wide: figure.wide,
    high: figure.height + under,
    rise: 0,
    top: projected.top,
    eye: 0,
    lens: 0,
  }
  if (!giant) return mixShots(projected, usual, open)
  // From near the ground, over its grass, looking up. Its clouds are part of the picture.
  const { x, y, z, radius } = figure.crown ?? { x: 0, y: figure.height, z: 0, radius: 0 }
  const turn = figure.turn ?? 0
  const near = z * Math.cos(turn) - x * Math.sin(turn)
  const top = { y: lift + y + radius * 0.1, z: near + radius * 0.6 }
  return mixShots(
    projected,
    { ...usual, distance: 7, rise: 1, top, eye: GIANT_EYE, lens: 10 },
    open,
  )
}

/** Where the feet are in its world, and how much it goes up and down */
function standing(shown: Shown | null, world: World | null): Pick<World, 'lift' | 'float'> {
  const { lift, float } = world ?? { lift: 0, float: 0 }
  if (!shown) return { lift, float }
  if (!shown.floats) {
    const { figure, draught } = shown
    return { lift: lift < 0 ? -sunk(-lift, figure.height, draught) : lift, float }
  }
  const hover = shown.giant ? HOVER.giant : HOVER.lift
  return { lift: Math.max(0, lift) + hover, float: Math.max(float, HOVER.float) }
}

const figuresOf = ({ figure, pair, team }: Shown): Figure[] =>
  pair ? pair.figures.filter((one) => one !== null) : team ? [] : [figure]

/** Who is wanted. In pairs their measure counts too: it is what they are seen for. */
function nameOf({ subject, beside, team }: Wanted): string {
  if (team !== undefined) return `team ${team}`
  if (!beside) return figureKey(subject)
  const name = (one: Subject) => `${figureKey(one)} ${one.height} ${one.long === true}`
  return `${name(subject)} & ${name(beside)}`
}

const shownAs = (subject: Subject, figure: Figure, disguised: boolean): Shown => ({
  keys: [figureKey(subject)],
  figure,
  color: glow(subject),
  disguised,
  giant: subject.giant === true,
  floats: subject.floats === true,
  draught: subject.draught,
})

/** The colour of its type, saturated: it is light, not paint */
function glow({ types }: Subject): Color {
  const color = new Color(TYPE_THEME[types[0] ?? 'normal'].color)
  const hsl = { h: 0, s: 0, l: 0 }
  color.getHSL(hsl)
  return color.setHSL(hsl.h, Math.min(1, hsl.s * 1.5), Math.min(0.58, hsl.l))
}

function createRenderer(canvas: HTMLCanvasElement): WebGLRenderer {
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  } catch (cause) {
    throw new StageUnavailable('WebGL 2 is not available', { cause })
  }
  renderer.toneMapping = NeutralToneMapping
  renderer.shadowMap.enabled = true
  return renderer
}

function gpuName(renderer: WebGLRenderer): string {
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
}

/** Neutral studio reflections */
function createEnvironment(renderer: WebGLRenderer): WebGLRenderTarget {
  const generator = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const target = generator.fromScene(room, 0.04)
  disposeTree(room)
  generator.dispose()
  return target
}
