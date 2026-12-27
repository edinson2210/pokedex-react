import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { CreateWorld, Quality } from '../types'
import {
  NOISE,
  base,
  camera,
  fbm,
  finish,
  particles,
  pick,
  rnd,
  rocks,
  sky,
  smooth,
  terrain,
  time,
} from './kit'
import type { Height, Triple } from './kit'

const SUN: Triple = [0.118, 0.085, -1]

/** Dunes: a long climb facing the wind and a sharp crest */
const height: Height = (x, z) => {
  const r = Math.hypot(x, z)
  const bend = fbm(x * 0.07 + 3, z * 0.07) * 9
  const row = (z * 0.115 + x * 0.045 + bend * 0.28) % 1
  const t = row < 0 ? row + 1 : row
  const crest = t < 0.68 ? smooth(0, 0.72, t) : 1 - smooth(0.68, 1, t)
  const tall = 0.6 + 2.6 * fbm(x * 0.05 + 9, z * 0.05 + 2)
  return camera(z, smooth(2.6, 11, r) * (crest * tall * 0.85 - 0.25))
}

/** Sandstone: bands that bend, a dark varnish that runs down, sand at the foot */
const SANDSTONE = `
  float fade=exp(-length(cameraPosition-wp)*.012);
  float bend=noise(wp.xz*.16+3.)*2.4;float s=wp.y*1.15+bend;
  float wide=noise(vec2(s*.9,2.));float thin=noise(vec2(s*6.,11.));
  vec3 stone=mix(vec3(.34,.10,.05),vec3(.62,.25,.10),smoothstep(.25,.75,wide));
  stone=mix(stone,vec3(.80,.47,.24),smoothstep(.55,.9,thin)*.5);
  float run=noise(vec2((wp.x+wp.z*.8)*1.5,wp.y*.18+7.));stone*=mix(1.,.5,smoothstep(.55,.85,run)*smoothstep(.3,3.,wp.y));
  vec3 dent=vec3(noise(wp.yz*vec2(4.,2.)),noise(wp.xz*2.4),noise(wp.xy*vec2(2.,4.)))-.5;
  normal=normalize(normal+(viewMatrix*vec4(dent,0.)).xyz*.55*fade);
  vec3 wn=inverseTransformDirection(normal,viewMatrix);
  diffuseColor.rgb=mix(stone,vec3(.70,.34,.15),smoothstep(.5,.85,wn.y)*.75);
  // Dusk comes from below, and the sun behind lights the edges
  diffuseColor.rgb*=mix(vec3(.42,.32,.55),vec3(1.10,1.02,.94),smoothstep(-.5,6.,wp.y+noise(wp.xz*.3)*2.-1.));
  float rim=pow(max(1.-abs(dot(normal,normalize(vViewPosition))),0.),3.);
  totalEmissiveRadiance+=vec3(1.,.42,.14)*rim*.42*fade;`

function sandstone(shimmer: boolean): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.95, side: DoubleSide })
  material.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 wp;uniform float time;')
      .replace(
        '#include <project_vertex>',
        `wp=(modelMatrix*vec4(transformed,1.)).xyz;
        ${shimmer ? 'transformed.x+=(sin(wp.y*5.+time*2.6)+sin(wp.y*9.-time*3.7))*.07*exp(-max(wp.y,0.)*.45);' : ''}
        #include <project_vertex>`,
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 wp;${NOISE}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${SANDSTONE}`)
  }
  material.customProgramCacheKey = () => `ground sandstone ${shimmer}`
  return material
}

/** A closed skin over rings of points */
function skin(rings: number, sides: number, point: (ring: number, side: number) => Triple) {
  const at = new Float32Array((rings + 1) * sides * 3)
  const index: number[] = []
  for (let i = 0; i <= rings; i++) {
    for (let j = 0; j < sides; j++) {
      at.set(point(i, j), (i * sides + j) * 3)
      const k = i * sides
      const next = (j + 1) % sides
      if (i < rings)
        index.push(k + j, k + sides + j, k + next, k + next, k + sides + j, k + sides + next)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(at, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

const ARCH = { x: 3.9, z: -23, half: 5, tall: 5.4 }

/** Worn by the wind: thin in the middle of the span, fat on the side of the cliff */
function arch(): BufferGeometry {
  return skin(64, 26, (i, j) => {
    const t = i / 64
    const a = Math.PI * (1.08 - t * 1.16)
    const b = (j / 26) * Math.PI * 2
    const c = Math.cos(a)
    const x = ARCH.x + c * ARCH.half * (1 + 0.1 * Math.sin(t * 7))
    const y = Math.sin(a) * ARCH.tall * (1 + 0.12 * smooth(0.4, 0.9, t)) + 0.2
    const foot = 1 - Math.max(0, Math.sin(a))
    const thick = 0.72 + foot * foot * 0.9 + smooth(0.45, 1, t) * 1.5
    const lumps = 0.72 + 0.6 * fbm(t * 9 + Math.cos(b) * 0.9, Math.sin(b) * 0.9 + 4)
    // Layers stick out in steps
    const step = 1 + 0.09 * Math.sin((y + Math.sin(a) * Math.cos(b) * thick) * 5.5)
    const r = thick * lumps * step
    return [
      x + c * Math.cos(b) * r,
      y + Math.sin(a) * Math.cos(b) * r,
      ARCH.z + c * 1.2 + Math.sin(b) * r * 1.5,
    ]
  })
}

/** A rounded tower or wall. `long` stretches it along x. */
function butte(x: number, z: number, radius: number, tall: number, long: number, seed: number) {
  const rings = 46
  const sides = 36
  const ground = height(x, z) - 0.8
  return skin(rings + 3, sides, (i, j) => {
    const v = Math.min(1, i / rings)
    const top = Math.max(0, i - rings) / 3
    const a = (j / sides) * Math.PI * 2
    const flute = fbm(Math.cos(a) * 2.6 + seed, Math.sin(a) * 2.6 + seed)
    const step = 0.05 * Math.sin(v * tall * 2.3 + seed) + 0.022 * Math.sin(v * tall * 6.1)
    const talus = (1 - smooth(0, 0.3, v)) * 0.55
    const profile = 0.72 + talus + step - 0.14 * v
    const r = radius * profile * (0.66 + 0.68 * flute) * Math.sqrt(1 - top * top)
    const y = ground + v * tall * (0.88 + 0.24 * fbm(Math.cos(a) + seed, Math.sin(a))) + top * 0.35
    return [x + Math.cos(a) * r * long, y, z + Math.sin(a) * r]
  })
}

/** x, z, radius, height, stretch */
const NEAR = [
  [13.6, -24, 4.6, 8.6, 1.3],
  [-17, -14, 4.6, 7.4, 1],
  [-22.5, -5, 5, 10.5, 1],
  [19.5, -4, 4.4, 8, 1],
  [24, -14, 5, 11, 1.1],
]
const FAR = [
  [-16, -44, 5, 9.5, 1.5],
  [-7.5, -51, 2.6, 8, 1],
  [-33, -34, 7, 13, 1.4],
  [31, -38, 7, 14, 1.4],
  [18, -52, 4, 8, 1.5],
  [-46, -14, 7, 13, 1.2],
  [46, -12, 7, 14, 1.2],
]

function saguaros(): InstancedMesh {
  const limb = (radius: number, long: number, x: number, y: number, turn = 0) =>
    new CapsuleGeometry(radius, long, 5, 10).rotateZ(turn).translate(x, y, 0)
  const parts = [
    limb(0.2, 2.5, 0, 1.3),
    limb(0.125, 0.42, 0.36, 1.25, Math.PI / 2),
    limb(0.13, 0.72, 0.64, 1.62),
    limb(0.115, 0.34, -0.33, 1.62, Math.PI / 2),
    limb(0.12, 0.5, -0.56, 1.88),
  ]
  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  const material = new MeshStandardMaterial({ color: '#5d6b3c', roughness: 0.9 })
  // Ribs
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 rib;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nrib=uv;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 rib;')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb*=.55+.6*abs(sin(rib.x*31.4));',
      )
  }
  material.customProgramCacheKey = () => 'ground saguaro'
  const spots = [
    [-6.6, -7.5, 1.05],
    [-10.5, -12, 1.25],
    [9.6, -9, 1.15],
    [-11.5, -2.5, 1.2],
    [12.5, -2.8, 1.1],
    [-4.5, -21, 1.2],
    [14.5, -11, 1.3],
    [-15.5, -7.6, 0.9],
  ]
  const mesh = new InstancedMesh(geometry, material, spots.length)
  const place = new Object3D()
  spots.forEach(([x, z, size], i) => {
    place.position.set(x, height(x, z) - 0.15, z)
    place.rotation.set(0, rnd(i, 2) * 1.6 - 0.8, (rnd(i, 4) - 0.5) * 0.1)
    place.scale.setScalar(size)
    place.updateMatrix()
    mesh.setMatrixAt(i, place.matrix)
  })
  return mesh
}

/** Dry tufts of grass */
function tufts(quality: Quality): InstancedMesh {
  const straws = Array.from({ length: 9 }, (_, i) =>
    new CylinderGeometry(0.002, 0.009, 0.42, 3)
      .translate(0, 0.21, 0)
      .rotateX(0.2 + rnd(i, 1) * 0.65)
      .rotateY(i * 2.4),
  )
  const geometry = mergeGeometries(straws)
  for (const straw of straws) straw.dispose()
  const material = new MeshStandardMaterial({ color: '#a8814a', roughness: 1 })
  const mesh = new InstancedMesh(geometry, material, pick(quality, 90, 150))
  const place = new Object3D()
  for (let i = 0; i < mesh.count; i++) {
    const bush = Math.floor(i / 4)
    const a = rnd(bush, 3) * Math.PI * 2
    const r = 2.6 + rnd(bush, 5) * 12
    const x = Math.cos(a) * r + (rnd(i, 1) - 0.5) * 0.7
    // Never between the subject and the camera
    const z = -Math.abs(Math.sin(a)) * r * 0.9 - 1 + (rnd(i, 2) - 0.5) * 0.7
    place.position.set(x, height(x, z) - 0.03, z)
    place.rotation.y = i
    place.scale.setScalar(0.7 + rnd(i, 7) * 0.9)
    place.updateMatrix()
    mesh.setMatrixAt(i, place.matrix)
  }
  mesh.castShadow = true
  return mesh
}

/** Sand that the wind carries close to the ground, in three sheets */
function drift(): Mesh {
  const sheets = [0.1, 0.24, 0.42].map((y) => {
    const sheet = new PlaneGeometry(44, 40, 44, 40).rotateX(-Math.PI / 2).translate(0, 0, -8)
    const at = sheet.attributes.position
    for (let i = 0; i < at.count; i++) at.setY(i, height(at.getX(i), at.getZ(i)) + y)
    return sheet
  })
  const geometry = mergeGeometries(sheets)
  for (const sheet of sheets) sheet.dispose()
  return new Mesh(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { time },
      vertexShader: `varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 wp;uniform float time;${NOISE}void main(){
        vec2 p=vec2(wp.x-time*1.5-wp.z*.3,wp.z);
        float gust=smoothstep(.42,.75,noise(vec2(wp.x*.16-time*.22,wp.z*.22+wp.y*2.)));
        float n=noise(p*vec2(.5,2.6))*.6+noise(p*vec2(1.6,9.))*.4;
        float a=smoothstep(.5,.85,n)*gust*smoothstep(1.2,3.6,length(wp.xz));
        a*=(1.-smoothstep(12.,21.,abs(wp.x)))*(1.-smoothstep(10.,19.,abs(wp.z+8.)))*smoothstep(1.,4.,length(cameraPosition-wp));
        gl_FragColor=vec4(1.,.62,.34,a*.34);}`,
    }),
  )
}

/** A desert canyon at the golden hour, with the sun behind a stone arch */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#d79a78',
    density: 0.0155,
    hemi: ['#e6dcf0', '#7a3a2c', 0.85],
    key: ['#fff0d8', 2.5, [-3.4, 4.4, 5]],
    env: 0.28,
  })
  const near = [arch(), ...NEAR.map(([x, z, r, h, l], i) => butte(x, z, r, h, l, i * 5 + 1))]
  const far = FAR.map(([x, z, r, h, l], i) => butte(x, z, r, h, l, i * 7 + 3))
  const walls = new Mesh(mergeGeometries(near), sandstone(false))
  const mirage = new Mesh(mergeGeometries(far), sandstone(true))
  for (const part of [...near, ...far]) part.dispose()
  const stones = rocks({ count: 26, color: '#fff', min: 3.6, max: 15, size: 0.3, height })
  stones.material.color.set('#9a4a26')
  const heaven = sky({
    top: '#1f4a70',
    mid: '#4f93a6',
    low: '#ffbf80',
    sun: SUN,
    sunColor: '#ffd9a0',
    sunSize: 0.052,
    halo: 0.75,
    clouds: 0.55,
    cloudColor: '#ffb88a',
  })
  // After the ground, so that what is hidden costs nothing
  heaven.renderOrder = 1
  scene.add(
    heaven,
    terrain(
      quality,
      height,
      '#c8703a',
      `
      vec2 p=wp.xz;float far=length(cameraPosition-wp);
      float turn=noise(p*.22)*3.2;float across=p.y*.95+p.x*.32+turn+noise(p*1.1)*.34;
      float sharp=1.-smoothstep(5.,24.,far);
      float phase=across*17.;float ripple=sin(phase)+.35*sin(phase*2.+.8);
      vec2 way=normalize(vec2(.32,.95));
      vec3 lean=vec3(way.x,0.,way.y)*cos(phase)*.25*sharp*(.35+.9*noise(p*.45+8.));
      normal=normalize(normal-(viewMatrix*vec4(lean,0.)).xyz);
      vec3 wn=inverseTransformDirection(normal,viewMatrix);
      float grain=hash(floor(p*190.));
      vec3 sand=mix(vec3(.40,.145,.055),vec3(.74,.345,.135),noise(p*.35+4.)*.6+.4*noise(p*2.1));
      sand*=1.+ripple*.09*sharp+(grain-.5)*.16*(1.-smoothstep(2.,9.,far));
      // Slopes that do not see the sky glow are violet
      sand*=mix(vec3(.38,.27,.50),vec3(1.05,1.,.95),smoothstep(.56,.92,dot(wn,normalize(vec3(-.35,.85,-.40)))));
      float blown=noise(vec2(p.x*.7-time*1.4-p.y*.25,p.y*3.4))*smoothstep(.45,.8,noise(vec2(p.x*.15-time*.2,p.y*.22)));
      sand+=vec3(.30,.16,.07)*smoothstep(.45,.9,blown)*smoothstep(1.5,4.,length(p));
      sand*=mix(.36,1.,smoothstep(.1,1.7,length(p)))*mix(.52,1.,smoothstep(1.5,8.,length(cameraPosition.xz-p)));
      diffuseColor.rgb=sand;
      vec3 glint=normalize(cameraPosition-wp);
      totalEmissiveRadiance+=vec3(1.,.45,.15)*pow(max(dot(reflect(-glint,wn),normalize(vec3(${SUN.join(',')}))),0.),7.)*.30;`,
    ),
    walls,
    mirage,
    saguaros(),
    tufts(quality),
    stones,
    drift(),
    particles(quality, {
      count: 240,
      color: '#ffb070',
      color2: '#ffe0b0',
      size: 3,
      spread: 9,
      inner: 0.8,
      height: 3,
      speed: 0.22,
      sway: 1.1,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.28 })
}

export default create
