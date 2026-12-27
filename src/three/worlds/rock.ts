import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  NormalBlending,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { CreateWorld } from '../types'
import {
  NOISE,
  base,
  camera,
  fbm,
  finish,
  particles,
  rnd,
  rocks,
  sky,
  smooth,
  terrain,
  time,
} from './kit'
import type { Height, Triple } from './kit'

/** A valley that climbs towards both cliffs */
const height: Height = (x, z) => {
  const r = Math.hypot(x, z)
  const rough = (fbm(x * 0.24, z * 0.24) - 0.4) * 2.6 * smooth(2.6, 12, r)
  const sides = smooth(5, 17, Math.abs(x + 0.8)) * 2.4 * smooth(3, 10, r)
  return camera(z, rough + sides)
}

/** Where the sun gets past the left cliff: high on the walls, and a pool of it on the ground */
const SUN = `float line=wp.y-3.4+wp.x*.17+(fbm(vec2(wp.x-wp.z,wp.y*.4)*.35)-.5)*3.;
  vec2 pool=vec2(wp.x*.86+wp.z*.5-.3,wp.z*.86-wp.x*.5+2.4);
  float lit=max(smoothstep(-.5,.7,line),1.-smoothstep(.75,1.,length(pool*vec2(.17,.135))+(fbm(wp.xz*.5)-.5)*.5));`

/** Layers of stone: colours by height, dust on the ledges, cracks on the walls */
const STRATA = `
  vec3 wn=inverseTransformDirection(normal,viewMatrix);
  float wave=fbm(wp.xz*.22+7.);
  float s=wp.y*.95+wave*2.2;
  float wide=noise(vec2(s*1.1,4.));float thin=noise(vec2(s*5.5,9.));
  vec3 stone=mix(vec3(.15,.10,.13),vec3(.46,.27,.18),smoothstep(.3,.7,wide));
  stone=mix(stone,vec3(.66,.50,.36),smoothstep(.6,.85,thin)*.6);
  stone*=.75+.42*noise(vec2(wp.x*1.3+wp.z*1.1,wp.y*.5)*2.2);
  float split=cracks(vec2(wp.x*.75+wp.z*.8,wp.y*.42)*.9+wave*2.);
  stone*=mix(.5,1.,smoothstep(.0,.055,split+smoothstep(.4,.8,abs(wn.y))));
  float top=smoothstep(.55,.85,wn.y);
  float moss=smoothstep(.35,.65,noise(wp.xz*.9+3.));
  diffuseColor.rgb=mix(stone,mix(vec3(.55,.41,.30),vec3(.20,.24,.075),moss)*(.7+.5*noise(wp.xz*3.)),top*.85);
  vec3 dent=vec3(noise(wp.yz*3.3),noise(wp.xz*3.3),noise(wp.xy*3.3))-.5;
  normal=normalize(normal+(viewMatrix*vec4(dent,0.)).xyz*.42);
  ${SUN}diffuseColor.rgb*=mix(vec3(.27,.33,.52),vec3(1.18,1.06,.94),lit);`

function layered(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.93, flatShading: true })
  material.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 wp;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 at=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        at=instanceMatrix*at;
        #endif
        wp=(modelMatrix*at).xyz;`,
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 wp;${NOISE}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${STRATA}`)
  }
  material.customProgramCacheKey = () => 'rock strata'
  return material
}

/**
 * Slabs on top of each other, each one with its own outline. `waist` is how much of the width is
 * left at the top.
 */
function stack(
  at: Triple,
  radius: number,
  tall: number,
  layers: number,
  waist: number,
  seed: number,
) {
  const [x, y, z] = at
  const sides = Math.round(16 + radius * 1.6)
  const position: number[] = []
  const index: number[] = []
  let floor = y
  for (let layer = 0; layer < layers; layer++) {
    const thick = (tall / layers) * (0.55 + rnd(layer, seed) * 0.9)
    const t = layer / Math.max(1, layers - 1)
    const inset = 1 - (1 - waist) * t + (rnd(layer, seed + 3) - 0.5) * 0.16
    const first = position.length / 3
    // Middle of the underside, lower edge, upper edge, middle of the ledge
    for (let ring = 0; ring < 4; ring++) {
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2
        const shape = 0.72 + 0.56 * fbm(Math.cos(a) * 1.5 + seed, Math.sin(a) * 1.5 + seed * 2)
        const chip = (rnd(i + layer * 31, seed) - 0.5) * 0.09
        const edge = radius * (shape * inset + chip) * (ring === 1 ? 1.02 : 0.96)
        const r = ring % 3 === 0 ? 0 : edge
        position.push(
          x + Math.cos(a) * r,
          floor + (ring < 2 ? -0.25 : thick) + (ring === 2 ? (rnd(i, layer) - 0.5) * 0.14 : 0),
          z + Math.sin(a) * r,
        )
        const next = (i + 1) % sides
        if (ring < 3) {
          const k = first + ring * sides
          index.push(k + i, k + sides + i, k + next, k + next, k + sides + i, k + sides + next)
        }
      }
    }
    floor += thick
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** x, z, radius, height */
const MESAS = [
  [-14, -10, 6, 8.5],
  [-22, -21, 8.5, 13.5],
  [-21, 2, 7.5, 11],
  [-12.5, -33, 6.5, 8.5],
  [16.5, -9.5, 6, 7.6],
  [24, -21, 8.5, 12.5],
  [22, 3, 7.5, 11.5],
  [14, -35, 6.5, 9.5],
  [-3, -52, 6, 7.5],
  [5.5, -50, 4, 10],
  [27, -45, 10, 16],
  [-29, -44, 10, 15],
]

const PILLAR = { x: 2.9, z: -17, tall: 3.3 }

function boulder(material: MeshStandardMaterial): Mesh {
  const geometry = new IcosahedronGeometry(1, 3)
  const at = geometry.attributes.position
  const v = new Vector3()
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i)
    const lump = 0.62 + 0.72 * fbm(v.x * 1.4 + 4, v.y * 1.2 + v.z * 1.5 + 3)
    // Worn layers, like the cliffs it fell from
    const groove = 1 - 0.045 * smooth(0.55, 1, Math.abs(Math.sin(v.y * 9 + v.x * 1.4)))
    v.multiplyScalar(lump * groove)
    at.setXYZ(i, v.x * 2.75, v.y * 1.75, v.z * 2.3)
  }
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, material)
  mesh.position.set(0, 1.42, 0)
  return mesh
}

/** Loose stones, also in front of the subject: too small to cover it */
function pebbles(): InstancedMesh {
  const mesh = new InstancedMesh(
    new IcosahedronGeometry(1, 0),
    new MeshStandardMaterial({ color: '#fff', roughness: 0.95, flatShading: true }),
    460,
  )
  const place = new Object3D()
  const color = new Color()
  for (let i = 0; i < mesh.count; i++) {
    const a = rnd(i, 1) * Math.PI * 2
    const r = 1.3 + rnd(i, 2) * 8.5
    // In small heaps
    const heap = Math.floor(i / 5)
    const x = Math.cos(a) * r * 0.25 + (rnd(heap, 6) - 0.5) * 15
    const z = Math.sin(a) * r * 0.25 + (rnd(heap, 8) - 0.45) * 15
    const size = Math.hypot(x, z) < 1.2 ? 0.012 : 0.018 + rnd(i, 4) ** 4 * 0.09
    place.position.set(x, height(x, z) + size * 0.25, z)
    place.rotation.set(i, i * 2, 0)
    place.scale.set(size * 1.3, size * 0.8, size)
    place.updateMatrix()
    mesh.setMatrixAt(i, place.matrix)
    mesh.setColorAt(i, color.setHSL(0.06, 0.12 + rnd(i, 5) * 0.14, 0.15 + rnd(i, 9) * 0.2))
  }
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** A few firs on the slopes: they say how big the cliffs are */
function firs(): InstancedMesh {
  const tiers: BufferGeometry[] = [0, 1, 2].map((i) =>
    new ConeGeometry(0.42 - i * 0.1, 0.8 - i * 0.1, 7).translate(0, 0.55 + i * 0.4, 0),
  )
  tiers.push(new CylinderGeometry(0.05, 0.08, 0.4, 5).translate(0, 0.1, 0))
  const geometry = mergeGeometries(tiers)
  for (const tier of tiers) tier.dispose()
  const material = new MeshStandardMaterial({ color: '#2f4a34', roughness: 1, flatShading: true })
  const mesh = new InstancedMesh(geometry, material, 46)
  const place = new Object3D()
  for (let i = 0; i < mesh.count; i++) {
    const side = i % 2 ? 1 : -1
    // In groups, on both slopes
    const group = Math.floor(i / 6)
    const x = side * (7.4 + rnd(group, side) * 6 + rnd(i, 3) * 2.6)
    const z = -5 - rnd(group, side + 4) * 26 + rnd(i, 5) * 3
    const size = 1.1 + rnd(i, 7) * 1.5
    place.position.set(x, height(x, z) - 0.08, z)
    place.rotation.y = i
    place.scale.set(size, size * (1 + rnd(i, 9) * 0.35), size)
    place.updateMatrix()
    mesh.setMatrixAt(i, place.matrix)
  }
  return mesh
}

/** Slanted light entering over the left cliff. The strips turn to face the camera. */
function shafts(): Mesh {
  const strips: BufferGeometry[] = []
  for (let i = 0; i < 6; i++) {
    const strip = new PlaneGeometry(1, 1, 1, 1)
    const data = new Float32Array(16)
    for (let k = 0; k < 4; k++) {
      data.set(
        [-13 + i * 4.3 + rnd(i, 2) * 2, -9 - rnd(i, 4) * 22, 1.6 + rnd(i, 6) * 2.6, i],
        k * 4,
      )
    }
    strip.setAttribute('ray', new BufferAttribute(data, 4))
    strips.push(strip)
  }
  const geometry = mergeGeometries(strips)
  for (const strip of strips) strip.dispose()
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { time, color: { value: new Color('#ffdcae') } },
      vertexShader: `attribute vec4 ray;varying vec3 q;void main(){q=vec3(uv,ray.w);
        vec3 side=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
        vec3 p=vec3(ray.x,0.,ray.y)+side*position.x*ray.z*(1.4-uv.y*.5)+mix(vec3(6.,-1.,1.5),vec3(-3.5,15.,-1.),uv.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float time;uniform vec3 color;varying vec3 q;${NOISE}void main(){
        float across=sin(q.x*3.1416);float along=smoothstep(0.,.3,q.y)*(1.-smoothstep(.75,1.,q.y));
        float dust=.55+.7*noise(vec2(q.x*5.+q.z*9.+time*.05,q.y*3.+time*.09));
        gl_FragColor=vec4(color,across*across*along*dust*(.13+.05*sin(time*.25+q.z*2.)));}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Dust pouring from three ledges. x, top, z, width */
function falls(): Mesh {
  const strips = [
    [-9.4, 5.2, -7.4, 0.9],
    [11.6, 5.6, -8.4, 0.8],
    [-7.6, 6.2, -30, 1.6],
    [9.4, 6.6, -31.5, 1.4],
  ].map(([x, top, z, wide], i) => {
    const strip = new PlaneGeometry(1, 1, 1, 6)
    const data = new Float32Array(strip.attributes.position.count * 4)
    const id = new Float32Array(strip.attributes.position.count).fill(i)
    for (let k = 0; k < id.length; k++) data.set([x, top, z, wide], k * 4)
    strip.setAttribute('fall', new BufferAttribute(data, 4))
    strip.setAttribute('id', new BufferAttribute(id, 1))
    return strip
  })
  const geometry = mergeGeometries(strips)
  for (const strip of strips) strip.dispose()
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: NormalBlending,
      uniforms: { time },
      vertexShader: `attribute vec4 fall;attribute float id;varying vec3 q;void main(){q=vec3(uv,id);float down=1.-uv.y;
        vec3 side=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
        vec3 p=fall.xyz+side*position.x*fall.w*(.35+down*1.9);p.y-=down*(fall.y+.6);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float time;varying vec3 q;${NOISE}void main(){float down=clamp(1.-q.y,0.,1.);
        float across=sin(q.x*3.1416);float flow=sqrt(down)*3.6-time*.62;
        float n=noise(vec2(q.x*9.+q.z*5.,flow*2.2))*.6+noise(vec2(q.x*22.+q.z*3.,flow*5.))*.4;
        float a=across*smoothstep(0.,.05,down)*(1.-smoothstep(.55,1.,down))*smoothstep(.25,.75,n+across*.25);
        gl_FragColor=vec4(mix(vec3(.62,.48,.36),vec3(.80,.66,.52),n),a*mix(.75,.35,down));}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** A mountain pass between layered cliffs, and a boulder that has not fallen yet */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#b3b2c0',
    density: 0.0165,
    hemi: ['#c9dcf5', '#6a5048', 1.0],
    key: ['#ffe6c4', 2.9, [-3.4, 5, 4.4]],
    env: 0.3,
  })
  const stone = layered()
  const cliffs = MESAS.map(([x, z, radius, tall], i) =>
    stack([x, height(x, z) - 1.6, z], radius, tall + 1.2, Math.round(tall * 0.75), 0.68, i * 3 + 2),
  )
  const ground = height(PILLAR.x, PILLAR.z) - 0.3
  cliffs.push(stack([PILLAR.x, ground, PILLAR.z], 1.75, PILLAR.tall, 6, 0.42, 71))
  const walls = new Mesh(mergeGeometries(cliffs), stone)
  for (const cliff of cliffs) cliff.dispose()
  const balance = new Group()
  balance.position.set(PILLAR.x, ground + PILLAR.tall - 0.3, PILLAR.z)
  balance.add(boulder(stone))
  const rubble = rocks({ count: 80, color: '#fff', min: 3.8, max: 22, size: 0.42, height })
  rubble.material.dispose()
  rubble.material = stone
  const heaven = sky({
    top: '#3f7299',
    mid: '#8fb2c4',
    low: '#ead7bd',
    sun: [-0.85, 0.5, -1],
    sunColor: '#ffe3b4',
    sunSize: 0.03,
    halo: 0.5,
    clouds: 0.6,
    cloudColor: '#fff2e2',
  })
  // After the ground, so that what is hidden costs nothing
  heaven.renderOrder = 1
  scene.add(
    heaven,
    terrain(
      quality,
      height,
      '#8a6f60',
      `float g=fbm(wp.xz*1.5);float slab=cracks(wp.xz*.5+g*.9);float close=1.-smoothstep(4.,13.,length(cameraPosition-wp));
      float gravel=mix(.25,noise(wp.xz*31.)*.55+smoothstep(.1,.5,cracks(wp.xz*13.))*.3-.12,close)+noise(wp.xz*9.)*.2;
      vec3 dry=mix(vec3(.17,.13,.125),vec3(.44,.34,.27),smoothstep(.2,.75,g));
      dry*=mix(.55,1.,smoothstep(.0,.045,slab))*(.78+.75*gravel);
      float moss=smoothstep(.5,.66,fbm(wp.xz*.55+31.)+.16*(noise(wp.xz*9.)-.5))*smoothstep(1.3,3.,length(wp.xz));
      dry=mix(dry,vec3(.17,.215,.07)*(.45+mix(.5,noise(wp.xz*vec2(70.,38.)+g*9.)*1.3,close)),moss*.9);
      ${SUN}dry*=mix(vec3(.30,.36,.55),vec3(1.12,1.03,.92),lit);
      diffuseColor.rgb=dry*mix(.55,1.,smoothstep(.3,1.7,length(wp.xz)));
      vec2 e=vec2(.05,0.),q=wp.xz*3.6;float b=noise(q);
      // Darker next to the camera, where phones have text over it
      diffuseColor.rgb*=mix(.5,1.,smoothstep(1.5,7.5,length(cameraPosition.xz-wp.xz)));
      normal=normalize(normal+(viewMatrix*vec4(b-noise(q+e.xy*3.6),0.,b-noise(q+e.yx*3.6),0.)).xyz*1.5);`,
    ),
    walls,
    balance,
    rubble,
    firs(),
    pebbles(),
    falls(),
    shafts(),
    particles(quality, {
      count: 300,
      color: '#ffdca8',
      color2: '#fff4e0',
      size: 3.4,
      spread: 9,
      inner: 0.8,
      height: 5.5,
      speed: -0.32,
      sway: 0.4,
    }),
  )
  return finish(scene, {
    lift: 0,
    float: 0,
    bloom: 0.25,
    // It rocks a little, and never falls
    tick: (seconds) =>
      balance.rotation.set(Math.sin(seconds * 0.43) * 0.008, 0, Math.sin(seconds * 0.6) * 0.016),
  })
}

export default create
