// A Pokemon on the floor of a house, through the camera of an Android phone, with WebXR. It has its
// own renderer, small and without the effects of the stage: nothing of the stage is touched, and
// when it ends the graphics card gets back everything. Our code never gets to see the camera: the
// browser draws under us, and only tells where the floor is and how much light there is.
import {
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  RingGeometry,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three'
import { patiently } from '../../data/patience'
import { disposeFigure, setTransparent } from '../figure'
import type { Figure } from '../figure'
import { createModelLoader, POSE } from '../models'
import type { Subject } from '../types'
import { disposeTree, time } from '../worlds/kit'
import { isFloor, lightOf, Touches, Visit } from './visit'
import type { Ray, VisitPhase, Visitor } from './visit'

/** The part of WebXR about the light of the room, which its types do not have yet */
type Probe = EventTarget
interface Lit {
  requestLightProbe?(): Promise<Probe>
}
interface LitFrame {
  getLightEstimate?(probe: Probe): {
    primaryLightIntensity: DOMPointReadOnly
    primaryLightDirection: DOMPointReadOnly
    sphericalHarmonicsCoefficients: Float32Array
  } | null
}

export interface ArState {
  phase: VisitPhase
  /** The floor is taking long */
  slow: boolean
  /** It does not fit in a room at its real size */
  huge: boolean
  /** Of its real size, where it is going to */
  ratio: number
}

export interface ArHooks {
  onState(state: ArState): void
  /** It starts to appear */
  onArrive(): void
  /** `asked`: somebody pressed our way out, and it was not the phone */
  onEnd(asked: boolean): void
  /** The same words of the page, for phones that cannot draw it over the camera */
  say(state: ArState): string[]
}

export interface Ar {
  /** It starts as a miniature */
  readonly huge: boolean
  /** Call it in a press: the browser asks for the camera. Rejects if it says no. */
  start(overlay: HTMLElement): Promise<void>
  resize(to: 'real' | 'miniature'): void
  leave(): void
  dispose(): void
}

/** From a shoe to the end of a square. The eye of the phone is never nearer than its own hand. */
const SEEN = { near: 0.05, far: 500 }
/** Seconds without seeing the floor before saying it: guesses come and go */
const LOST_IN = 0.5
/** Shares of its height that somebody without feet hangs over the floor, and goes up and down */
const HANGS = 0.12
const SWAYS = 0.03
/** Pixels of the drawing of its shadow */
const SHADOW = 1024
const SHADE = 0.36

const ease = (t: number) => t * t * (3 - 2 * t)

export async function prepareAr(subject: Subject, hooks: ArHooks): Promise<Ar> {
  if (!subject.model) throw new Error(`${subject.id} has no model`)
  const loader = createModelLoader('low')
  let figure: Figure
  try {
    figure = await loader.load(subject, subject.model)
  } finally {
    loader.dispose()
  }
  let show: Show
  try {
    show = new Show(subject, figure, hooks)
  } catch (error) {
    disposeFigure(figure)
    throw error
  }
  // Compiling in the first picture would be a black blink. It is only to save time.
  await patiently(() => show.compile()).catch(() => {})
  return show
}

class Show implements Ar {
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(60, 1, SEEN.near, SEEN.far)
  private readonly stand = new Group()
  private readonly sun = new DirectionalLight('#ffffff', 2.4)
  private readonly sky = new HemisphereLight('#ffffff', '#b9ab98', 1.7)
  private readonly shade: Mesh<PlaneGeometry, ShadowMaterial>
  private readonly reticle = createReticle()
  private readonly board = createBoard()
  private readonly from = new Vector3(0.35, 1, 0.45).normalize()
  private readonly visit: Visit
  private readonly touches = new Touches()
  private readonly fingers = new Map<XRInputSource, Ray>()
  private readonly subject: Subject
  private readonly figure: Figure
  private readonly hooks: ArHooks
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)')
  /** The clock of the shaders is that of the stage, which has to find it as it was */
  private readonly clock = time.value
  private session: XRSession | null = null
  private floor: XRHitTestSource | undefined
  private probe: Probe | undefined
  private last = 0
  private unseen = 0
  private told = ''
  private asked = false
  private overlaid = false
  private gone = false

  constructor(subject: Subject, figure: Figure, hooks: ArHooks) {
    this.subject = subject
    this.figure = figure
    this.hooks = hooks
    const { height, wide, x, z } = figure
    const body: Visitor = {
      metres: subject.height,
      long: subject.long === true,
      height,
      wide,
      deep: Math.min(x, z),
    }
    this.visit = new Visit(body)

    const canvas = document.createElement('canvas')
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
    this.renderer = renderer
    renderer.toneMapping = NeutralToneMapping
    renderer.shadowMap.enabled = true
    renderer.setSize(1, 1, false)
    renderer.xr.enabled = true
    renderer.xr.setReferenceSpaceType('local')
    // The phone took the memory back: better to say it than a camera with nobody
    canvas.addEventListener('webglcontextlost', () => void this.session?.end().catch(() => {}))

    const { sun, sky, scene, stand, reticle, board } = this
    this.shade = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0 }))
    this.shade.rotation.x = -Math.PI / 2
    this.shade.receiveShadow = true
    // Under everything that can be seen through
    this.shade.renderOrder = -1
    sun.castShadow = true
    sun.shadow.mapSize.setScalar(SHADOW)
    sun.shadow.radius = 4
    if (figure.clouds) litByHand(figure.clouds.mesh.material as ShaderMaterial)
    figure.clouds?.gather(0)
    stand.add(figure.root)
    stand.visible = false
    board.visible = false
    scene.add(sky, sun, sun.target, this.shade, reticle, stand, board, this.camera)
  }

  get huge(): boolean {
    return this.visit.huge
  }

  async compile(): Promise<void> {
    const { renderer, scene, camera, stand, figure } = this
    stand.visible = true
    for (const hologram of [false, true]) {
      setTransparent(figure, hologram)
      await renderer.compileAsync(scene, camera)
      if (this.gone) return
    }
    stand.visible = false
  }

  async start(overlay: HTMLElement): Promise<void> {
    const { xr } = navigator
    if (!xr || this.session || this.gone) throw new Error('It cannot start now')
    const session = await xr.requestSession('immersive-ar', {
      requiredFeatures: ['hit-test'],
      optionalFeatures: ['dom-overlay', 'light-estimation'],
      domOverlay: { root: overlay },
    })
    if (this.gone) {
      await session.end()
      return
    }
    this.session = session
    session.addEventListener('end', this.onEnd)
    session.addEventListener('selectstart', this.onDown)
    session.addEventListener('selectend', this.onUp)
    this.overlaid = Boolean(session.domOverlayState)
    try {
      await this.renderer.xr.setSession(session)
      const eye = await session.requestReferenceSpace('viewer')
      this.floor = await session.requestHitTestSource?.({ space: eye })
      if (!this.floor) throw new DOMException('There is no hit test', 'NotSupportedError')
    } catch (error) {
      // It is already told as a failure, and not as an end
      session.removeEventListener('end', this.onEnd)
      this.session = null
      await session.end().catch(() => {})
      throw error
    }
    if (this.gone) return
    // Not every phone can guess it
    void (session as Lit).requestLightProbe?.().then(
      (probe) => (this.probe = probe),
      () => {},
    )
    this.renderer.setAnimationLoop(this.draw)
    this.tell()
  }

  resize(to: 'real' | 'miniature'): void {
    this.visit.resize(to, this.camera.position)
    this.tell()
  }

  leave(): void {
    this.asked = true
    void this.session?.end().catch(() => {})
  }

  dispose(): void {
    if (this.gone) return
    this.gone = true
    const { session, renderer, figure, scene } = this
    this.session = null
    renderer.setAnimationLoop(null)
    this.floor?.cancel()
    this.floor = this.probe = undefined
    this.fingers.clear()
    if (session) {
      session.removeEventListener('end', this.onEnd)
      session.removeEventListener('selectstart', this.onDown)
      session.removeEventListener('selectend', this.onUp)
      void session.end().catch(() => {})
    }
    disposeFigure(figure)
    this.board.material.map?.dispose()
    this.board.material.dispose()
    disposeTree(scene)
    renderer.dispose()
    renderer.forceContextLoss()
    time.value = this.clock
  }

  private readonly onEnd = () => {
    const { asked } = this
    this.session = null
    // The renderer hears the same event, and has to let the session go before it is thrown away
    window.setTimeout(() => {
      this.dispose()
      this.hooks.onEnd(asked)
    })
  }

  private readonly onDown = ({ inputSource, frame, timeStamp }: XRInputSourceEvent) => {
    const ray = this.rayOf(inputSource, frame)
    if (!ray) return
    this.fingers.set(inputSource, ray)
    const { x, y } = this.onScreen(ray)
    this.touches.down(inputSource, x, y, timeStamp)
  }

  private readonly onUp = ({ inputSource, timeStamp }: XRInputSourceEvent) => {
    const ray = this.fingers.get(inputSource)
    this.fingers.delete(inputSource)
    const { touches, visit, camera } = this
    const tapped = touches.up(inputSource, timeStamp)
    if (touches.fingers === 0) visit.settle()
    if (tapped && ray && visit.tap(ray, camera.position)) this.hooks.onArrive()
    this.tell()
  }

  private rayOf(source: XRInputSource, frame: XRFrame): Ray | null {
    const space = this.renderer.xr.getReferenceSpace()
    const matrix = space && frame.getPose(source.targetRaySpace, space)?.transform.matrix
    if (!matrix) return null
    return {
      origin: { x: matrix[12], y: matrix[13], z: matrix[14] },
      way: { x: -matrix[8], y: -matrix[9], z: -matrix[10] },
    }
  }

  /** Where a finger is, in halves of the height of the screen */
  private onScreen({ way }: Ray): { x: number; y: number } {
    const { camera } = this
    // Only its way: the lens is where it starts
    at.set(way.x, way.y, way.z).transformDirection(camera.matrixWorldInverse)
    const depth = Math.max(0.01, -at.z)
    const lens = camera.projectionMatrix.elements[5]
    return { x: (at.x / depth) * lens, y: (at.y / depth) * lens }
  }

  private readonly draw = (now: number, frame?: XRFrame) => {
    if (!frame || !this.session || this.gone) return
    const delta = this.last ? Math.min((now - this.last) / 1000, 0.05) : 0
    this.last = now
    const calm = this.calm.matches
    const { visit, camera, renderer, scene } = this
    if (!calm) time.value += delta
    const space = renderer.xr.getReferenceSpace()
    const eye = space && frame.getViewerPose(space)?.transform.position
    // It lost its place, as when a hand covers the lens: everything waits
    if (!space || !eye) return
    camera.position.set(eye.x, eye.y, eye.z)

    this.look(frame, space, eye.y, delta)
    this.feel(frame)
    this.lightUp(frame)
    visit.tick(delta, calm)
    this.pose(delta, calm)
    this.tell()
    renderer.render(scene, camera)
  }

  /** Where the floor is, in the middle of the screen */
  private look(frame: XRFrame, space: XRReferenceSpace, eye: number, delta: number): void {
    const { visit, floor, reticle } = this
    const looking = visit.phase === 'searching' || visit.phase === 'aiming'
    if (looking && floor) {
      const found = frame
        .getHitTestResults(floor)
        .map((result) => result.getPose(space)?.transform.matrix)
        .find((matrix) => matrix && isFloor(matrix, eye))
      this.unseen = found ? 0 : this.unseen + delta
      if (found) visit.see({ x: found[12], y: found[13], z: found[14] })
      else if (this.unseen > LOST_IN) visit.see(null)
    }
    const aim = visit.phase === 'aiming' ? visit.aim : null
    reticle.visible = aim !== null
    if (aim) {
      reticle.position.set(aim.x, aim.y + 0.002, aim.z)
      // The same on screen from near and from far
      reticle.scale.setScalar(Math.min(1.6, 0.5 + 0.35 * this.camera.position.distanceTo(aim)))
    }
  }

  private feel(frame: XRFrame): void {
    const { touches, visit, camera } = this
    for (const source of this.fingers.keys()) {
      const ray = this.rayOf(source, frame)
      if (!ray) continue
      this.fingers.set(source, ray)
      const { x, y } = this.onScreen(ray)
      visit.touch(touches.move(source, x, y), camera.position)
    }
  }

  private lightUp(frame: XRFrame): void {
    const guess = this.probe && (frame as LitFrame).getLightEstimate?.(this.probe)
    if (!guess) return
    const { color, intensity, from } = lightOf(
      guess.primaryLightIntensity,
      guess.primaryLightDirection,
    )
    const { sun, sky } = this
    // Little by little: a guess that jumps would make its shadow jump
    sun.color.lerp(mixed.setRGB(...color), 0.05)
    sun.intensity += (intensity + 0.6 - sun.intensity) * 0.05
    this.from.lerp(at.set(from.x, from.y, from.z), 0.03).normalize()
    const [r, g, b] = guess.sphericalHarmonicsCoefficients
    const around = Math.min(2.6, Math.max(0.8, ((r + g + b) / 3) * 0.282 * Math.PI + 0.7))
    sky.intensity += (around - sky.intensity) * 0.05
  }

  private pose(delta: number, calm: boolean): void {
    const { visit, figure, stand, subject, shade, sun } = this
    const { root, hologram, mixer, clouds, height, wide } = figure
    const { phase, place, scale, yaw, presence, colour } = visit
    const here = phase === 'arriving' || phase === 'there'
    stand.visible = shade.visible = here
    if (!here) return
    stand.position.set(place.x, place.y, place.z)
    stand.scale.setScalar(scale)
    root.rotation.y = yaw + (figure.turn ?? POSE) - POSE
    const t = time.value
    root.position.y = subject.floats ? height * (HANGS + (calm ? 0 : Math.sin(t * 1.3) * SWAYS)) : 0
    root.scale.setScalar(1)
    if (!calm) {
      const giant = subject.giant === true
      if (mixer) mixer.update(delta * (giant ? 0.55 : 1))
      else {
        const breath = Math.sin(t * (giant ? 1.1 : 2))
        root.scale.set(1 + breath * 0.004, 1 + breath * 0.012, 1 + breath * 0.004)
      }
    }
    clouds?.gather(ease(colour))
    const scanning = colour < 1
    const tall = height * scale
    hologram.uOn.value = scanning ? 1 : 0
    hologram.uShow.value = presence
    // From just under its feet to just over its head, or over its head whatever it hangs
    hologram.uSweep.value = place.y - tall * 0.05 - 0.02 + ease(colour) * (tall * 1.35 + 0.08)
    setTransparent(figure, scanning)

    // Its shadow, drawn only where it is
    const reach = Math.max(height * 1.2, wide) * scale
    shade.position.set(place.x, place.y + Math.min(0.004, tall * 0.004), place.z)
    shade.scale.setScalar(reach * 5)
    shade.material.opacity = SHADE * ease(colour)
    sun.target.position.set(place.x, place.y + tall / 2, place.z)
    sun.position
      .copy(this.from)
      .multiplyScalar(reach * 3)
      .add(sun.target.position)
    const { camera } = sun.shadow
    if (camera.right !== reach) {
      Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach })
      Object.assign(camera, { near: reach * 0.5, far: reach * 6 })
      camera.updateProjectionMatrix()
      sun.shadow.normalBias = reach * 0.008
    }
  }

  /** Only what changes: the page writes it again each time */
  private tell(): void {
    const { phase, slow, huge, ratioTo: ratio } = this.visit
    const state: ArState = { phase, slow, huge, ratio }
    const words = `${phase} ${slow} ${ratio.toFixed(3)}`
    if (words !== this.told) {
      this.told = words
      this.hooks.onState(state)
      if (!this.overlaid) writeOn(this.board, this.hooks.say(state))
    }
    const { board, camera } = this
    board.visible = !this.overlaid && this.session !== null
    if (!board.visible) return
    // Under the middle of the screen, wherever the phone looks
    const lens = camera.projectionMatrix.elements
    board.position.set(0, -0.62 / lens[5], -1).applyMatrix4(camera.matrixWorld)
    const across = Math.min(1.7 / lens[0], 0.9)
    board.scale.set(across, across / BOARD.ratio, 1)
  }
}

const at = new Vector3()
const mixed = new Color()

/** The stage gives its shaders their final colours at the end. Here nobody does. */
function litByHand(material: ShaderMaterial): void {
  material.fragmentShader = material.fragmentShader.replace(
    /\}\s*$/,
    '\n#include <colorspace_fragment>\n}',
  )
}

/** The rings of the projector, on the floor of the house. Dark edges, or a white floor hides them. */
function createReticle(): Mesh {
  const geometry = new RingGeometry(0.001, 0.24, 64, 1).rotateX(-Math.PI / 2)
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { time },
      vertexShader: `varying vec2 p;void main(){p=position.xz/.24;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform float time;
        float ring(float r,float at,float wide){return 1.-smoothstep(wide*.6,wide,abs(r-at));}
        void main(){
          float r=length(p),a=atan(p.y,p.x)/6.2832+.5;
          float outer=ring(r,.86,.06)*step(.1,fract(a*3.+time*.05));
          float marks=ring(r,.68,.05)*step(.5,fract(a*40.-time*.4));
          float dot_=1.-smoothstep(.07,.1,r);
          float pulse=ring(r,fract(time*.5),.09)*(1.-fract(time*.5))*.7;
          float light=max(max(outer,marks),max(dot_,pulse));
          float dark=max(ring(r,.86,.13),1.-smoothstep(.1,.16,r))*.45;
          float glow=(1.-smoothstep(0.,1.,r))*.22;
          float alpha=max(max(light,dark),glow);
          vec3 c=mix(vec3(.0,.09,.16),mix(vec3(.05,.5,.95),vec3(.6,.93,1.),light),max(light,glow*2.));
          gl_FragColor=vec4(c,alpha);
          #include <colorspace_fragment>
        }`,
    }),
  )
  mesh.visible = false
  mesh.frustumCulled = false
  return mesh
}

const BOARD = { width: 1024, height: 288, ratio: 1024 / 288 }

/** Words in front of the phone. Its picture is only made if it is needed. */
function createBoard(): Sprite {
  const board = new Sprite(
    new SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, opacity: 0 }),
  )
  board.renderOrder = 10
  board.material.toneMapped = false
  return board
}

function writeOn({ material }: Sprite, lines: string[]): void {
  const canvas = (material.map?.image as HTMLCanvasElement) ?? document.createElement('canvas')
  const { width, height } = BOARD
  Object.assign(canvas, { width, height })
  const context = canvas.getContext('2d')
  if (!context) return
  const rows = lines.filter(Boolean).flatMap((line) => wrap(line, 44))
  const step = 58
  const top = (height - rows.length * step) / 2
  context.fillStyle = 'rgb(10 14 24 / 0.86)'
  context.beginPath()
  context.roundRect(0, Math.max(0, top - 16), width, Math.min(height, rows.length * step + 32), 36)
  context.fill()
  context.fillStyle = '#fff'
  context.font = '600 42px system-ui, sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  rows.forEach((row, i) => context.fillText(row, width / 2, top + (i + 0.5) * step, width - 60))
  if (!material.map) {
    material.map = new CanvasTexture(canvas)
    material.map.colorSpace = SRGBColorSpace
    material.opacity = 1
    material.needsUpdate = true
  }
  material.map.needsUpdate = true
}

function wrap(text: string, most: number): string[] {
  const rows = ['']
  for (const word of text.split(' ')) {
    const row = rows[rows.length - 1]
    if (row && row.length + word.length >= most) rows.push(word)
    else rows[rows.length - 1] = row ? `${row} ${word}` : word
  }
  return rows
}
