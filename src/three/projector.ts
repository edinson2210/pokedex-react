import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three'
import type { BufferGeometry, MeshPhysicalMaterialParameters, Scene } from 'three'
import type { Quality } from './types'
import { NOISE, base, disposeTree, particles, time } from './worlds/kit'

/** Where a hologram floats */
export const PROJECTOR_LIFT = 0.12
export const PROJECTOR_BLOOM = 0.42

export interface Projector {
  scene: Scene
  /** `power`: 0 idle to 1 projecting. `scan`: height of the scan line, or null. */
  update(delta: number, power: number, scan: number | null): void
  dispose(): void
}

/** The Pokedex itself, seen as a projector: red lacquer, dark band, blue lens, three lamps */
export function createProjector(quality: Quality): Projector {
  const scene = base(quality, {
    fog: '#05080f',
    density: 0.05,
    hemi: ['#6ab8ff', '#0a0a14', 0.2],
    key: ['#fff4ea', 1.5, [2, 4, 6]],
    env: 0.3,
    points: [['#30c0ff', 2.2, [0, 0.7, 0]]],
  })
  scene.background = new Color('#05080f')
  const cyan = { value: new Color('#3cc8ff') }
  const power = { value: 0 }

  const light = (geometry: BufferGeometry, y: number, glsl: string) => {
    const mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        uniforms: { time, power, c: cyan },
        vertexShader: `varying vec3 p;varying vec2 u;varying float dz;void main(){p=position;u=uv;vec4 v=modelViewMatrix*vec4(position,1.);dz=-v.z;gl_Position=projectionMatrix*v;}`,
        fragmentShader: `varying vec3 p;varying vec2 u;varying float dz;uniform float time,power;uniform vec3 c;${NOISE}void main(){${glsl}}`,
      }),
    )
    mesh.position.y = y
    scene.add(mesh)
    return mesh
  }
  const disc = (inner: number, outer: number) =>
    new RingGeometry(inner, outer, 128, 1).rotateX(-Math.PI / 2)
  const solid = (
    color: string,
    roughness: number,
    metalness = 0,
    more: MeshPhysicalMaterialParameters = {},
  ) => new MeshPhysicalMaterial({ color, roughness, metalness, ...more })
  const lathe = (profile: [number, number][], material: MeshPhysicalMaterial) => {
    const points = profile.map(([x, y]) => new Vector2(x, y))
    const mesh = new Mesh(new LatheGeometry(points, 128), material)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }

  light(
    disc(1.5, 26),
    -0.55,
    `float r=length(p.xz);vec2 g=abs(fract(p.xz*.8)-.5);float l=smoothstep(.5-.02*(1.+dz*.12),.5,max(g.x,g.y));
    float pulse=1.-smoothstep(0.,.5,abs(r-mod(time*2.4,22.)));gl_FragColor=vec4(c,l*exp(-r*.17)*(.2+pulse*.9));`,
  )
  const floor = new Mesh(
    new CircleGeometry(40, 64).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: '#0a0f1a', roughness: 0.45, metalness: 0.5 }),
  )
  floor.position.y = -0.56
  floor.receiveShadow = true
  scene.add(floor)

  lathe(
    [
      [0, -0.56],
      [1.72, -0.56],
      [1.8, -0.5],
      [1.8, -0.36],
      [1.74, -0.3],
      [1.66, -0.29],
    ],
    solid('#b80010', 0.32, 0.1, { clearcoat: 1, clearcoatRoughness: 0.12 }),
  )
  lathe(
    [
      [1.67, -0.31],
      [1.64, -0.29],
      [1.64, -0.22],
      [1.67, -0.2],
    ],
    solid('#0b0d12', 0.5, 0.4),
  )
  lathe(
    [
      [1.67, -0.21],
      [1.72, -0.2],
      [1.68, -0.1],
      [1.52, -0.03],
      [1.32, -0.01],
      [1.3, -0.05],
    ],
    solid('#aeb8c4', 0.34, 0.2, { clearcoat: 1 }),
  )
  lathe(
    [
      [1.31, -0.05],
      [1.12, -0.09],
      [0, -0.09],
    ],
    solid('#0c1a28', 0.14, 0.6, { emissive: '#0a4a78', emissiveIntensity: 0.45 }),
  )
  for (const [i, color] of ['#ff3a3a', '#ffd23a', '#3aff7a'].entries()) {
    const lamp = new Mesh(
      new SphereGeometry(0.045, 20, 14),
      new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6 }),
    )
    const angle = Math.PI / 2 - 0.62 - i * 0.09
    lamp.position.set(Math.cos(angle) * 1.8, -0.42, Math.sin(angle) * 1.8)
    scene.add(lamp)
  }
  const lens = new Mesh(
    new SphereGeometry(0.15, 32, 20),
    solid('#2aa8ff', 0.08, 0, { emissive: '#0a78ff', emissiveIntensity: 0.9, clearcoat: 1 }),
  )
  lens.position.set(0, -0.36, 1.72)
  lens.scale.set(1, 1, 0.5)
  const rim = new Mesh(new TorusGeometry(0.17, 0.03, 16, 48), solid('#f2f5f8', 0.25, 0.2))
  rim.position.set(0, -0.36, 1.76)
  scene.add(lens, rim)

  light(
    disc(0.1, 1.12),
    -0.07,
    `float r=length(p.xz);gl_FragColor=vec4(c,(.07+.3*(1.-smoothstep(0.,.06,abs(fract(r*4.-time*.5)-.5))))*(1.-smoothstep(.9,1.12,r)));`,
  )
  // The cone. Smoothed edges can read a little out of the surface: never a negative to `pow`.
  light(
    new CylinderGeometry(1.75, 1.12, 3.4, 96, 1, true),
    1.63,
    `float l=.5+.5*sin(u.y*150.-time*5.);float n=noise(vec2(u.x*70.,time*.5));
    gl_FragColor=vec4(c,pow(max(1.-u.y,0.),1.7)*(.085+.05*l+.1*n*n)*(.35+.65*power));`,
  )
  const ring = (r: number, width: number, marks: number, y: number, spin: number) => ({
    spin,
    mesh: light(
      disc(r, r + width),
      y,
      `float a=atan(p.z,p.x)/6.2832+.5;float t=step(.5,fract(a*${marks}.));float gap=step(.12,fract(a*3.));gl_FragColor=vec4(c*1.4,t*gap*.75);`,
    ),
  })
  const rings = [
    ring(1.42, 0.05, 120, 0.02, 0.12),
    ring(1.56, 0.02, 48, 0.02, -0.2),
    ring(1.62, 0.035, 90, 2.5, -0.1),
  ]
  // The light of the scan line, around the subject
  const scanner = light(
    disc(0.2, 1.5),
    0,
    `float r=length(p.xz);gl_FragColor=vec4(c*1.6,(.05+.55*smoothstep(1.44,1.47,r)*(1.-smoothstep(1.48,1.5,r))+.12*smoothstep(.4,1.5,r))*(1.-smoothstep(1.49,1.5,r)));`,
  )
  scanner.visible = false
  scene.add(
    particles(quality, {
      count: 240,
      color: '#5ad4ff',
      size: 3,
      spread: 1.3,
      height: 3,
      speed: 0.3,
      sway: 0.05,
    }),
  )

  return {
    scene,
    update(delta, value, scan) {
      power.value = value
      for (const { mesh, spin } of rings) mesh.rotation.y += spin * delta
      scanner.visible = scan !== null
      scanner.position.y = scan ?? 0
    },
    dispose: () => disposeTree(scene),
  }
}
