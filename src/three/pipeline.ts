import {
  Color,
  DepthTexture,
  HalfFloatType,
  Matrix4,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three'
import type { PerspectiveCamera, Scene, Texture, WebGLRenderer } from 'three'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import type { Quality } from './types'
import { NOISE, time } from './worlds/kit'

/** Layer of what `drawMask` draws */
export const MASKED = 1
const half = (width: number, height: number): [number, number] => [
  Math.max(1, Math.ceil(width / 2)),
  Math.max(1, Math.ceil(height / 2)),
]

export interface Opening {
  projector: Scene
  world: Scene
  /** Puts the subject in a scene: both show the same one, in the same place */
  enter(scene: Scene): void
  /** 0 to 1 */
  open: number
  color: Color
  feet: Vector3
}

/**
 * Draws one scene with bloom. While a world opens it draws two and mixes them: each pixel shows
 * the world once the front, growing from the feet of the subject, has passed over it.
 */
export class Pipeline {
  private readonly renderer: WebGLRenderer
  private readonly samples: number
  private readonly main: WebGLRenderTarget
  private second: WebGLRenderTarget | null = null
  private mixed: WebGLRenderTarget | null = null
  private mask: WebGLRenderTarget | null = null
  private readonly bloom = new UnrealBloomPass(new Vector2(1, 1), 0.3, 0.5, 1)
  private readonly output = new OutputPass()
  private readonly quad: FullScreenQuad
  private readonly mix = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      time,
      tFrom: { value: null },
      tTo: { value: null },
      tDepth: { value: null },
      unproject: { value: new Matrix4() },
      feet: { value: new Vector3() },
      feetUv: { value: new Vector2() },
      aspect: { value: 1 },
      open: { value: 0 },
      color: { value: new Color() },
    },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 vUv;uniform sampler2D tFrom,tTo,tDepth;uniform mat4 unproject;
      uniform vec3 feet,color;uniform vec2 feetUv;uniform float aspect,open,time;${NOISE}
      // One broken pixel (not a number) would show through even where its scene is hidden
      vec3 safe(sampler2D t,vec2 at){return clamp(texture2D(t,at).rgb,0.,200.);}
      void main(){
        vec4 far=unproject*vec4(vec3(vUv,texture2D(tDepth,vUv).r)*2.-1.,1.);
        vec3 p=far.xyz/far.w-feet;
        // Distances are squeezed, so that the sky is not a hundred times farther than the ground
        float d=length(p),s=d*9./(d+9.);p*=s/max(d,.001);
        vec2 q=(vUv-feetUv)*vec2(aspect,1.);
        float n=fbm(p.xz*1.1+vec2(p.y*.7,-p.y*.9)+time*.12);
        float fine=noise(p.xz*7.+p.y*6.+time*.8);
        float m=s*.062+length(q)*.34+(n-.5)*.42+(fine-.5)*.035;
        float edge=mix(-.24,1.36,open)-m;
        float show=smoothstep(0.,.03,edge);
        vec2 pull=normalize(q+1e-4)*exp(-abs(edge)*20.)*.012/vec2(aspect,1.);
        vec3 c=mix(safe(tFrom,vUv-pull),safe(tTo,vUv-pull),show);
        float life=smoothstep(0.,.06,open)*(1.-smoothstep(.86,1.,open));
        float line=exp(-abs(edge)*80.),halo=exp(-abs(edge)*15.);
        float embers=smoothstep(.72,.95,noise(p.xz*13.+p.y*11.-time*1.5))*smoothstep(-.02,.03,edge)*exp(-max(edge,0.)*9.);
        c+=(color*(halo*.32+line*1.9+embers*1.6)+vec3(1.)*line*line*.5)*life;
        gl_FragColor=vec4(c,1.);}`,
  })

  constructor(renderer: WebGLRenderer, quality: Quality) {
    this.renderer = renderer
    this.samples = quality === 'low' ? 2 : 4
    this.main = this.target(1, 1)
    this.quad = new FullScreenQuad(this.mix)
    this.bloom.renderToScreen = false
    this.output.renderToScreen = true
  }

  /** Device pixels */
  setSize(width: number, height: number): void {
    if (this.main.width === width && this.main.height === height) return
    this.main.setSize(width, height)
    this.second?.setSize(width, height)
    this.mixed?.setSize(width, height)
    this.mask?.setSize(...half(width, height))
    this.bloom.setSize(width, height)
  }

  /** Compiles for the kind of target that will be used: programs for the screen are different */
  async compile(content: Scene, camera: PerspectiveCamera): Promise<void> {
    const { renderer } = this
    renderer.setRenderTarget(this.main)
    const ready = renderer.compileAsync(content, camera)
    renderer.setRenderTarget(null)
    await ready
  }

  /** Draws where nobody sees it, to upload geometries and textures and compile shadows */
  warm(scene: Scene, camera: PerspectiveCamera): void {
    this.render(scene, camera, this.pair().second)
    this.renderer.setRenderTarget(null)
  }

  draw(scene: Scene, camera: PerspectiveCamera, bloom: number): void {
    this.render(scene, camera, this.main)
    this.finish(this.main, bloom)
  }

  drawOpening(o: Opening, camera: PerspectiveCamera, bloom: number): void {
    const { second, mixed } = this.pair()
    o.enter(o.projector)
    this.render(o.projector, camera, this.main)
    o.enter(o.world)
    this.render(o.world, camera, second)
    const u = this.mix.uniforms
    u.tFrom.value = this.main.texture
    u.tTo.value = second.texture
    u.tDepth.value = second.depthTexture
    u.unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
    u.feet.value.copy(o.feet)
    const feet = o.feet.clone().project(camera)
    u.feetUv.value.set(feet.x / 2 + 0.5, feet.y / 2 + 0.5)
    u.aspect.value = this.main.width / this.main.height
    u.open.value = o.open
    u.color.value.copy(o.color)
    this.renderer.setRenderTarget(mixed)
    this.quad.render(this.renderer)
    this.finish(mixed, bloom)
  }

  /**
   * Draws only what is in the layer MASKED, smaller, for its own shader to read. The lights of the
   * scene have to be in that layer too, or every material would need another program.
   */
  drawMask(scene: Scene, camera: PerspectiveCamera): Texture {
    const { renderer, main } = this
    this.mask ??= new WebGLRenderTarget(...half(main.width, main.height))
    const { mask: layers } = camera.layers
    const { autoUpdate } = renderer.shadowMap
    camera.layers.set(MASKED)
    renderer.shadowMap.autoUpdate = false
    this.render(scene, camera, this.mask)
    renderer.shadowMap.autoUpdate = autoUpdate
    camera.layers.mask = layers
    return this.mask.texture
  }

  /** Gives back the memory that only an opening needs */
  rest(): void {
    this.second?.dispose()
    this.mixed?.dispose()
    this.second = this.mixed = null
  }

  dispose(): void {
    this.rest()
    this.mask?.dispose()
    this.main.dispose()
    this.bloom.dispose()
    this.output.dispose()
    this.mix.dispose()
    this.quad.dispose()
  }

  private render(scene: Scene, camera: PerspectiveCamera, target: WebGLRenderTarget): void {
    this.renderer.setRenderTarget(target)
    this.renderer.render(scene, camera)
  }

  private finish(target: WebGLRenderTarget, bloom: number): void {
    this.bloom.strength = bloom
    this.bloom.render(this.renderer, target, target, 0, false)
    this.output.render(this.renderer, target, target, 0, false)
  }

  private pair() {
    const { width, height } = this.main
    if (!this.second) {
      this.second = this.target(width, height)
      this.second.depthTexture = new DepthTexture(width, height)
    }
    this.mixed ??= new WebGLRenderTarget(width, height, { type: HalfFloatType, depthBuffer: false })
    return { second: this.second, mixed: this.mixed }
  }

  private target(width: number, height: number): WebGLRenderTarget {
    return new WebGLRenderTarget(width, height, { type: HalfFloatType, samples: this.samples })
  }
}
