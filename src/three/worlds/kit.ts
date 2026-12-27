/**
 * Pieces shared by the worlds.
 *
 * How to add a world
 * ------------------
 * 1. Create `src/three/worlds/<type>.ts`, named exactly like the type. Nothing else to register:
 *    `index.ts` finds the file, makes it a separate chunk, and stops using the stand-in.
 * 2. Export a `CreateWorld` as default. `grass.ts` is a good one to start from:
 *
 *      const create: CreateWorld = (quality) => {
 *        const scene = base(quality, { fog: '#...', density: 0.02, hemi: [...], key: [...] })
 *        const height = hills(4, 0.2, 0.3)
 *        scene.add(sky({ ... }), terrain(quality, height, '#...', `glsl`), rocks({ ... }))
 *        return finish(scene, { lift: 0, float: 0, bloom: 0.3 })
 *      }
 *      export default create
 *
 * 3. Look at it in `/prototypes/stage/` (see the notes in its `shoot.mjs` for screenshots).
 *
 * Rules
 * - The subject stands at the origin, facing +z, 1.4 to 3.3 metres on its longest side. The camera
 *   is at +z, about 6.4 metres away and up to 11 on phones, and moves up to 65 degrees to each side.
 *   Keep the ground flat near the origin and nothing tall on the camera's side: `rocks` and `hills`
 *   already do it.
 * - Everything that moves uses the shared `time` uniform, so that it stays still with reduced
 *   motion. Prefer it to `tick`, which is not called in that case.
 * - `low` is for phones: fewer instances and vertices, same look. `pick(quality, low, high)`.
 * - Colours over 1 in a shader glow (bloom). Shaders write linear colour: no tone mapping or
 *   colour space includes, the stage does that at the end.
 * - A material patched with `onBeforeCompile` needs a `customProgramCacheKey` that includes the
 *   patch. three compares the source of the function, which is the same text for every patch, and
 *   would reuse the program of another world.
 * - `finish` disposes geometries, materials and textures found in the scene, uniforms included.
 *   Anything else you create (render targets) is yours to dispose, through its `dispose` option.
 */
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Light,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Points,
  Scene,
  ShaderMaterial,
  SkinnedMesh,
  SphereGeometry,
  Texture,
  Vector2,
  Vector3,
  Vector4,
} from 'three'
import type { ColorRepresentation } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Quality, World } from '../types'

/** Seconds, shared by every shader. The stage moves it, and does not with reduced motion. */
export const time = { value: 8 }
/**
 * How near the camera is, 1 at the usual distance and less when somebody tiny is looked at. What
 * hangs in the air gets smaller with it, or a mote of dust would cover the picture.
 */
export const closeness = { value: 1 }
/**
 * GLSL for whatever covers the ground, with the uniform `closeness`: multiply the blade by
 * `parting(place)` before moving it there. It opens the grass around somebody tiny and in front of
 * the lens that comes to look, and at the usual distance it is exactly 1.
 */
export const PARTING = /* glsl */ `uniform float closeness;
float parting(vec2 at){float d=closeness*6.4;
  float open=smoothstep(d*.45,d*.9,length(cameraPosition.xz-at))*smoothstep(d*.3,d*.7,length(at));
  return mix(open,1.,smoothstep(.5,1.,closeness));}
`
/** Device pixels per CSS pixel right now, for the size of points */
export const pixels = { value: 1 }

export type Triple = [number, number, number]
export type Height = (x: number, z: number) => number

export const pick = (quality: Quality, low: number, high: number): number =>
  quality === 'low' ? low : high

/** GLSL: hash, hash2, noise, fbm (0 to 1) and cracks (distance to the edge of a cell) */
export const NOISE = /* glsl */ `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 hash2(vec2 p){return vec2(hash(p),hash(p+19.7));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
float cracks(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float d=length(g+hash2(i+g)-f);
    if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
`

/** The same number for the same input, 0 to 1. Use it instead of Math.random for layout. */
export function rnd(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function valueNoise(x: number, y: number): number {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = x - i
  const v = y - j
  const f = u * u * (3 - 2 * u)
  const g = v * v * (3 - 2 * v)
  const a = rnd(i, j)
  const b = rnd(i + 1, j)
  const c = rnd(i, j + 1)
  const d = rnd(i + 1, j + 1)
  return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g
}

/** Noise on the processor, 0 to 1, for terrain heights */
export const fbm: Height = (x, y) =>
  valueNoise(x, y) * 0.55 +
  valueNoise(x * 2.1, y * 2.1) * 0.28 +
  valueNoise(x * 4.3, y * 4.3) * 0.17

export function smooth(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/**
 * Rolling ground, flat around the subject and low where the camera moves.
 * `level` is the noise value left at height 0: higher means more valleys.
 */
export function hills(tall: number, scale: number, level: number, near = 2.4, far = 14): Height {
  return (x, z) =>
    camera(z, smooth(near, far, Math.hypot(x, z)) * (fbm(x * scale, z * scale) - level) * tall)
}

/** Keeps a height under the camera on the ring where it moves */
export function camera(z: number, height: number): number {
  const side = smooth(1.5, 4.5, z)
  return height + (Math.min(height, 0.12) - height) * side
}

export interface SkyOptions {
  top: ColorRepresentation
  mid: ColorRepresentation
  low: ColorRepresentation
  /** Direction */
  sun: Triple
  sunColor: ColorRepresentation
  /** Radius in radians */
  sunSize?: number
  halo?: number
  clouds?: number
  cloudColor?: ColorRepresentation
  stars?: number
}

export function sky(o: SkyOptions): Mesh {
  const color = (value: ColorRepresentation) => ({ value: new Color(value) })
  const mesh = new Mesh(
    new SphereGeometry(90, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        time,
        top: color(o.top),
        mid: color(o.mid),
        low: color(o.low),
        sun: { value: new Vector3(...o.sun).normalize() },
        sunColor: color(o.sunColor),
        cloudColor: color(o.cloudColor ?? o.sunColor),
        k: {
          value: new Vector4(o.sunSize ?? 0.03, o.halo ?? 0.4, o.clouds ?? 0.5, o.stars ?? 0),
        },
      },
      vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float time;uniform vec3 top,mid,low,sun,sunColor,cloudColor;uniform vec4 k;${NOISE}
      void main(){vec3 v=normalize(d);float h=max(v.y,0.);
        vec3 c=mix(low,mid,smoothstep(0.,.22,h));c=mix(c,top,smoothstep(.16,.75,h));
        vec2 uv=v.xz/(h+.22);
        vec2 sc=v.xy*85.;float s=step(.982,hash(floor(sc)))*(1.-smoothstep(.0,.16,length(fract(sc)-.5)))*k.w*smoothstep(.04,.3,h);c+=s*2.;
        float a=acos(clamp(dot(v,sun),-1.,1.));
        c+=sunColor*((1.-smoothstep(k.x*.86,k.x,a))*1.5+exp(-a*5.)*k.y);
        float n=fbm(uv*1.5+vec2(time*.012,0.)+fbm(uv*2.4-time*.008)*.7);
        float m=smoothstep(.42,.86,n)*k.z*smoothstep(.0,.16,h);
        c=mix(c,cloudColor*(.35+.65*exp(-a*1.6)),m);
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

export interface ParticleOptions {
  count: number
  color: ColorRepresentation
  color2?: ColorRepresentation
  size: number
  /** Radius of the column they fill, and the empty radius inside it */
  spread: number
  inner?: number
  height: number
  /** Metres per second going up. Negative falls. */
  speed: number
  sway?: number
}

/** Glowing dots, moved entirely by the vertex shader */
export function particles(quality: Quality, o: ParticleOptions): Points {
  const count = pick(quality, o.count >> 1, o.count)
  const seed = new Float32Array(count * 4)
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random()
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3))
  geometry.setAttribute('seed', new BufferAttribute(seed, 4))
  const points = new Points(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        time,
        pixels,
        closeness,
        c1: { value: new Color(o.color) },
        c2: { value: new Color(o.color2 ?? o.color) },
        k: { value: new Vector4(o.spread, o.height, o.speed, o.sway ?? 0.4) },
        s: { value: new Vector2(o.size, o.inner ?? 0) },
      },
      vertexShader: `attribute vec4 seed;uniform float time,pixels,closeness;uniform vec4 k;uniform vec2 s;varying float a;varying float m;
      void main(){float t=fract(seed.x+time*k.z*(.5+seed.w)/k.y);float r=s.y+sqrt(seed.y)*(k.x-s.y);float an=seed.z*6.2832+time*.05;
        vec3 p=vec3(cos(an)*r,t*k.y,sin(an)*r);
        p.x+=sin(time*(.6+seed.w)+seed.x*40.)*k.w;p.z+=cos(time*(.5+seed.y)+seed.z*40.)*k.w;
        a=smoothstep(0.,.12,t)*(1.-smoothstep(.55,1.,t))*(.55+.45*sin(time*(2.+seed.w*4.)+seed.y*30.));m=seed.w;
        vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=s.x*pixels*closeness*(.4+seed.w)*9./-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform vec3 c1,c2;varying float a;varying float m;void main(){float d=length(gl_PointCoord-.5);float g=1.-smoothstep(.0,.5,d);gl_FragColor=vec4(mix(c1,c2,m)*2.,g*g*a);}`,
    }),
  )
  points.frustumCulled = false
  return points
}

/**
 * 110 x 110 metres of ground, with more vertices near the subject. `patch` is GLSL that can change
 * `diffuseColor.rgb` and add to `totalEmissiveRadiance`, with `wp` (world position), `time` and
 * the NOISE functions at hand.
 */
export function terrain(
  quality: Quality,
  height: Height,
  color: ColorRepresentation,
  patch: string,
): Mesh<PlaneGeometry, MeshStandardMaterial> {
  const segments = pick(quality, 140, 220)
  const geometry = new PlaneGeometry(110, 110, segments, segments).rotateX(-Math.PI / 2)
  const at = geometry.attributes.position
  const spread = (v: number) => Math.sign(v) * 55 * Math.pow(Math.abs(v) / 55, 1.6)
  for (let i = 0; i < at.count; i++) {
    const x = spread(at.getX(i))
    const z = spread(at.getZ(i))
    at.setXYZ(i, x, height(x, z), z)
  }
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const material = new MeshStandardMaterial({ color, roughness: 0.92 })
  material.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 wp;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;',
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 wp;uniform float time;${NOISE}`,
      )
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${patch}`)
  }
  material.customProgramCacheKey = () => `terrain ${patch}`
  const mesh = new Mesh(geometry, material)
  mesh.receiveShadow = true
  return mesh
}

export interface RockOptions {
  count: number
  color: ColorRepresentation
  /** Nearest and farthest distance to the subject */
  min: number
  max: number
  size: number
  height?: Height
  /** 2 for rocks, 4 with `flat: false` for tree crowns */
  detail?: number
  flat?: boolean
}

/** Uneven boulders behind and beside the subject, never between it and the camera */
export function rocks(o: RockOptions): InstancedMesh<BufferGeometry, MeshStandardMaterial> {
  const { count, min, max, size, height = () => 0, detail = 2, flat = true } = o
  const ball = new IcosahedronGeometry(1, detail)
  ball.deleteAttribute('normal')
  ball.deleteAttribute('uv')
  const geometry = mergeVertices(ball)
  const at = geometry.attributes.position
  const v = new Vector3()
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i)
    v.multiplyScalar(0.62 + 0.7 * fbm(v.x * 1.7 + 9, v.y * 1.7 + v.z * 2.1))
    at.setXYZ(i, v.x, v.y, v.z)
  }
  geometry.computeVertexNormals()
  const material = new MeshStandardMaterial({ color: o.color, roughness: 0.88, flatShading: flat })
  const mesh = new InstancedMesh(geometry, material, count)
  const place = new Object3D()
  for (let i = 0; i < count; i++) {
    const angle = Math.PI * (0.92 + rnd(i, 3) * 1.16)
    const r = min + rnd(i, 7) * (max - min)
    const s = size * (0.4 + rnd(i, 11) * 1.3)
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    place.position.set(x, height(x, z), z)
    place.rotation.set(rnd(i, 1) * 6, rnd(i, 2) * 6, 0)
    place.scale.set(s, s * (0.7 + rnd(i, 5) * 0.9), s)
    place.updateMatrix()
    mesh.setMatrixAt(i, place.matrix)
  }
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export interface BaseOptions {
  fog: ColorRepresentation
  density: number
  /** Sky colour, ground colour, intensity */
  hemi: [ColorRepresentation, ColorRepresentation, number]
  /** Colour, intensity, direction it comes from. The only light with shadows. */
  key: [ColorRepresentation, number, Triple]
  /** How much the neutral studio reflections count */
  env?: number
  /** Colour, intensity, position. They are expensive: two at most. */
  points?: [ColorRepresentation, number, Triple][]
}

/** A scene with fog and lights */
export function base(quality: Quality, o: BaseOptions): Scene {
  const scene = new Scene()
  scene.fog = new FogExp2(o.fog, o.density)
  scene.environmentIntensity = o.env ?? 0.35
  const key = new DirectionalLight(o.key[0], o.key[1])
  key.position
    .set(...o.key[2])
    .normalize()
    .multiplyScalar(12)
  key.castShadow = true
  key.shadow.mapSize.setScalar(pick(quality, 1024, 2048))
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 })
  key.shadow.normalBias = 0.03
  key.shadow.radius = 5
  scene.add(new HemisphereLight(...o.hemi), key)
  for (const [color, intensity, at] of o.points ?? []) {
    const light = new PointLight(color, intensity, 14, 1.6)
    light.position.set(...at)
    scene.add(light)
  }
  return scene
}

export type FinishOptions = Pick<World, 'lift' | 'float' | 'bloom' | 'tick' | 'surface'> & {
  dispose?: () => void
}

/** Turns a scene into what the stage expects */
export function finish(scene: Scene, { dispose, ...rest }: FinishOptions): World {
  return {
    scene,
    ...rest,
    dispose() {
      dispose?.()
      disposeTree(scene)
    },
  }
}

/** Frees the graphics memory of everything under an object, textures of uniforms included */
export function disposeTree(root: Object3D): void {
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  root.traverse((o) => {
    if (o instanceof Mesh || o instanceof Points) {
      const { geometry, material } = o as Mesh | Points
      geometry.dispose()
      for (const m of [material].flat()) materials.add(m)
    }
    if (o instanceof InstancedMesh || o instanceof Light) o.dispose()
    if (o instanceof SkinnedMesh) o.skeleton.dispose()
  })
  for (const material of materials) {
    const values: unknown[] = Object.values(material)
    if (material instanceof ShaderMaterial) {
      values.push(...Object.values(material.uniforms).map((u): unknown => u.value))
    }
    for (const value of values) if (value instanceof Texture) textures.add(value)
    material.dispose()
  }
  for (const texture of textures) {
    texture.dispose()
    const image: unknown = texture.image
    if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) image.close()
  }
}
