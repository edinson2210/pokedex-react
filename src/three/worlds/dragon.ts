import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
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
  smooth,
  terrain,
  time,
} from './kit'
import type { Height, Triple } from './kit'

/** A paved peak that breaks off behind the temple */
const height: Height = (x, z) => {
  const r = Math.hypot(x, z * 0.62 - 1.5)
  const rim = 14.5 + (fbm(x * 0.14 + 4, z * 0.14) - 0.5) * 7
  const drop = smooth(rim, rim + 9, r)
  const crag = (fbm(x * 0.32, z * 0.32) - 0.45) * 2.2 * smooth(rim - 5, rim + 1, r)
  return camera(z, crag * (1 - drop * 0.3) - drop * 9)
}

/** The eye of the storm: right behind the head of the statue */
const EYE = new Vector3(0.175, 0.15, -1).normalize()

function vortex(): Mesh {
  const side = new Vector3(0, 1, 0).cross(EYE).normalize()
  const up = EYE.clone().cross(side)
  const mesh = new Mesh(
    new SphereGeometry(92, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { time, eye: { value: EYE }, side: { value: side }, up: { value: up } },
      vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float time;uniform vec3 eye,side,up;${NOISE}
      void main(){vec3 v=normalize(d);float h=max(v.y,0.);
        float q=acos(clamp(dot(v,eye),-1.,1.));vec2 p=normalize(vec2(dot(v,side),dot(v,up))+1e-5)*q;
        // Turns more the closer it is to the eye
        float turn=2.6/(q+.16)-time*.035;float c=cos(turn),s=sin(turn);vec2 w=mat2(c,s,-s,c)*p;
        float big=fbm(w*4.2+3.);float fine=fbm(w*11.+big*2.4);float n=big*.68+fine*.42;
        vec3 sky=mix(vec3(.40,.20,.30),vec3(.085,.045,.19),smoothstep(0.,.20,h));sky=mix(sky,vec3(.022,.014,.07),smoothstep(.15,.7,h));
        vec3 dark=vec3(.035,.018,.085);vec3 lit=mix(vec3(1.,.44,.10),vec3(.36,.13,.50),smoothstep(.10,.58,q));
        lit*=.75+.6*(1.-smoothstep(.2,.5,n));vec3 k=mix(lit,dark,smoothstep(.36,.58,n));
        vec3 a=mix(sky,k,smoothstep(.0,.08,h+n*.05)*.94);
        a+=vec3(1.,.60,.22)*exp(-q*9.)*.62*(.4+.9*(1.-n));
        a+=vec3(1.,.86,.55)*(1.-smoothstep(.015,.085,q))*.95;
        a+=vec3(.55,.24,.12)*exp(-h*13.)*.55*exp(-q*.8);
        gl_FragColor=vec4(a,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  // After the stone, so that what is hidden costs nothing
  mesh.renderOrder = 2
  return mesh
}

/** Clouds below the peak */
function abyss(): Mesh {
  const mesh = new Mesh(
    new PlaneGeometry(190, 190).rotateX(-Math.PI / 2).translate(0, -3.2, 0),
    new ShaderMaterial({
      uniforms: { time },
      vertexShader: `varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 wp;uniform float time;${NOISE}void main(){vec2 p=wp.xz*.11+vec2(time*.02,0.);
        float n=fbm(p+fbm(p*1.7-time*.01)*.9);float lit=fbm(p+fbm(p*1.7-time*.01)*.9+vec2(-.05,.22));
        vec3 c=mix(vec3(.05,.028,.13),vec3(.36,.20,.44),smoothstep(.25,.75,n));
        c+=vec3(1.,.52,.20)*clamp((n-lit)*2.2,0.,1.)*.55;
        float far=length(cameraPosition-wp);c=mix(c,vec3(.36,.19,.32),1.-exp(-pow(far*.014,2.)));gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.renderOrder = 1
  return mesh
}

/** Old stone: blocks, cracks, gold light on the edges that see the eye of the storm */
const STONE = `
  vec3 wn=inverseTransformDirection(normal,viewMatrix);
  float n=fbm(vec2(wp.x+wp.z*.8,wp.y)*.9);float fine=noise(vec2(wp.x*3.+wp.z*2.4,wp.y*3.)*2.);
  float split=cracks(vec2(wp.x+wp.z*.9,wp.y*.8)*.75+n);
  vec3 stone=mix(vec3(.065,.052,.095),vec3(.27,.225,.255),n*.75+fine*.25);
  stone*=mix(.5,1.,smoothstep(0.,.05,split));
  stone=mix(stone,vec3(.22,.185,.18)*(.7+.6*fine),smoothstep(.6,.95,wn.y)*.6);
  diffuseColor.rgb=stone*mix(.62,1.,smoothstep(-.2,2.6,wp.y));
  vec3 dent=vec3(noise(wp.yz*3.1),noise(wp.xz*3.1),noise(wp.xy*3.1))-.5;
  normal=normalize(normal+(viewMatrix*vec4(dent,0.)).xyz*.4);
  float rim=pow(max(1.-abs(dot(normal,normalize(vViewPosition))),0.),2.5);
  float eye=max(dot(wn,normalize(vec3(.3,.55,-1.))),0.);
  totalEmissiveRadiance+=vec3(1.,.50,.18)*(rim*.42*(.3+eye*1.8)+eye*.09);`

function dress(material: MeshStandardMaterial, patch: string, move = ''): MeshStandardMaterial {
  material.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 wp;uniform float time;')
      .replace(
        '#include <project_vertex>',
        `${move}
        vec4 at=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        at=instanceMatrix*at;
        #endif
        wp=(modelMatrix*at).xyz;
        #include <project_vertex>`,
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 wp;uniform float time;${NOISE}`,
      )
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${patch}`)
  }
  material.customProgramCacheKey = () => `dragon ${patch} ${move}`
  return material
}

/** A skin over rings of points. The first and last ring should be closed by being small. */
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

/** Joins and frees. Only positions and normals: that is all the stone needs. */
function join(parts: BufferGeometry[]): BufferGeometry {
  const plain = parts.map((part) => {
    part.deleteAttribute('uv')
    const loose = part.index ? part.toNonIndexed() : part
    if (loose !== part) part.dispose()
    return loose
  })
  const whole = mergeGeometries(plain)
  for (const part of plain) part.dispose()
  return whole
}

/** A fluted column on its plinth. Broken ones end in a slope, whole ones in a capital. */
function column(x: number, z: number, radius: number, tall: number, broken: boolean, seed: number) {
  const ground = height(x, z) - 0.15
  const rows = 9
  const sides = 48
  const shaft = skin(rows + 1, sides, (i, j) => {
    const a = (j / sides) * Math.PI * 2
    const t = Math.min(1, i / rows)
    const flute = 1 - 0.07 * Math.abs(Math.sin(a * 6))
    const taper = 1 - 0.14 * t + 0.03 * Math.sin(t * Math.PI)
    const slope = broken
      ? (Math.cos(a - seed) * 0.5 + fbm(Math.cos(a) * 2 + seed, Math.sin(a) * 2) * 1.5) * radius
      : 0
    const top = i > rows
    const r = top ? 0.01 : radius * flute * taper
    const y = 0.75 * radius + t * tall + (i >= rows ? slope * (top ? 0.4 : 1) : 0)
    return [x + Math.cos(a) * r, ground + y, z + Math.sin(a) * r]
  })
  const parts: BufferGeometry[] = [
    shaft,
    new BoxGeometry(radius * 2.9, radius * 0.5, radius * 2.9).translate(
      x,
      ground + radius * 0.25,
      z,
    ),
    new CylinderGeometry(radius * 1.12, radius * 1.3, radius * 0.34, 28).translate(
      x,
      ground + radius * 0.66,
      z,
    ),
  ]
  if (!broken) {
    const top = ground + 0.75 * radius + tall
    parts.push(
      new CylinderGeometry(radius * 1.4, radius * 0.9, radius * 0.6, 28).translate(
        x,
        top + radius * 0.25,
        z,
      ),
      new BoxGeometry(radius * 3, radius * 0.45, radius * 3).translate(x, top + radius * 0.75, z),
    )
  }
  return parts
}

const STATUE = { x: 3.5, z: -21.5, size: 0.8 }

/** Tapered tube along points, `thick` from 0 (first) to 1 (last) */
function limb(points: Triple[], steps: number, sides: number, thick: (t: number) => number) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)))
  const frames = curve.computeFrenetFrames(steps, false)
  const at = curve.getSpacedPoints(steps)
  const v = new Vector3()
  return skin(steps, sides, (i, j) => {
    const a = (j / sides) * Math.PI * 2
    const r = thick(i / steps)
    v.copy(at[i])
      .addScaledVector(frames.normals[i], Math.cos(a) * r)
      .addScaledVector(frames.binormals[i], Math.sin(a) * r)
    return [v.x, v.y, v.z]
  })
}

/** The statue is made at its full height and then fitted in the picture */
function resize(part: BufferGeometry): BufferGeometry {
  const { x, z, size } = STATUE
  const y = height(x, z)
  return part.translate(-x, -y, -z).scale(size, size, size).translate(x, y, z)
}

/** A stone dragon wrapped around a broken column, wings open, its head over the temple */
function statue(): BufferGeometry[] {
  const { x, z } = STATUE
  const y = height(x, z)
  const parts: BufferGeometry[] = [
    new CylinderGeometry(3.3, 3.6, 0.5, 8).rotateY(0.39).translate(x, y + 0.2, z),
    new CylinderGeometry(2.8, 3, 0.45, 8).rotateY(0.39).translate(x, y + 0.65, z),
    ...column(x, z, 1.15, 4.1, true, 2.2),
  ]
  // The body climbs around the column. Angle 0 looks at the camera.
  const turns = 2.05
  const path: Triple[] = [
    [x - 4.6, y + 0.25, z + 2.9],
    [x - 3.1, y + 0.55, z + 3.2],
  ]
  for (let i = 0; i <= 22; i++) {
    const t = i / 22
    const a = -0.75 + t * turns * Math.PI * 2
    const far = 1.78 + (1 - t) * 0.35
    path.push([x + Math.sin(a) * far, y + 1.15 + t * 3.75, z + Math.cos(a) * far])
  }
  path.push(
    [x - 1.15, y + 5.5, z + 2.1],
    [x - 1.2, y + 6.15, z + 2.5],
    [x - 1.15, y + 6.4, z + 3.1],
  )
  const girth = (t: number) =>
    (0.1 + 0.56 * smooth(0, 0.42, t) - 0.24 * smooth(0.72, 1, t)) * (1 + 0.07 * Math.sin(t * 190))
  parts.push(limb(path, 190, 12, girth))
  // Plates along the back, on the side that looks away from the column
  const back = new CatmullRomCurve3(path.map((p) => new Vector3(...p)))
  for (let i = 0; i < 46; i++) {
    const t = 0.06 + (i / 46) * 0.9
    const p = back.getPointAt(t)
    const out = new Vector3(p.x - x, 0.9, p.z - z).normalize()
    const size = 0.22 + 0.42 * Math.sin(t * Math.PI)
    const fin = new ConeGeometry(0.24 * size + 0.05, size * 1.25, 4).scale(1, 1, 0.55)
    const place = new Object3D()
    place.position.copy(p).addScaledVector(out, girth(t) + size * 0.3)
    place.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), out)
    place.updateMatrix()
    parts.push(fin.applyMatrix4(place.matrix))
  }
  // The head, made at the origin looking at +z
  const head: BufferGeometry[] = [
    new SphereGeometry(0.5, 12, 9).scale(1, 0.82, 1.15),
    new CylinderGeometry(0.2, 0.42, 1.15, 6)
      .rotateX(Math.PI / 2)
      .scale(1, 0.62, 1)
      .translate(0, 0.02, 0.85),
    new CylinderGeometry(0.13, 0.32, 1, 6)
      .rotateX(Math.PI / 2)
      .scale(1, 0.42, 1)
      .rotateX(0.42)
      .translate(0, -0.42, 0.68),
    new SphereGeometry(0.16, 8, 6).translate(0.12, 0.16, 1.32),
    new SphereGeometry(0.16, 8, 6).translate(-0.12, 0.16, 1.32),
  ]
  for (const side of [-1, 1]) {
    head.push(
      limb(
        [
          [side * 0.26, 0.25, -0.15],
          [side * 0.5, 0.62, -0.6],
          [side * 0.62, 0.8, -1.2],
          [side * 0.5, 1.15, -1.75],
        ],
        14,
        7,
        (t) => 0.17 * (1 - t) + 0.012,
      ),
      new ConeGeometry(0.13, 0.75, 5)
        .rotateX(-1.9)
        .rotateY(side * 0.7)
        .translate(side * 0.52, -0.05, -0.35),
      new ConeGeometry(0.11, 0.55, 5)
        .rotateX(-1.7)
        .rotateY(side * 0.9)
        .translate(side * 0.46, -0.32, -0.2),
      new BoxGeometry(0.3, 0.1, 0.42).rotateZ(side * -0.35).translate(side * 0.3, 0.33, 0.35),
    )
    for (let k = 0; k < 4; k++) {
      head.push(
        new ConeGeometry(0.045, 0.2, 4)
          .rotateX(Math.PI)
          .translate(side * (0.27 - k * 0.035), -0.2, 0.62 + k * 0.2),
      )
    }
  }
  const face = join(head)
  parts.push(
    face
      .scale(1.15, 1.15, 1.15)
      .rotateX(0.22)
      .rotateY(-0.28)
      .translate(x - 1.1, y + 6.55, z + 3.3),
  )
  for (const side of [-1, 1]) parts.push(...wing(side, [x + side * 0.7, y + 4.6, z - 0.9]))
  return parts
}

/** Arm, four fingers and the skin between them, with holes left by time */
function wing(side: number, at: Triple): BufferGeometry[] {
  const place = ([px, py, pz]: Triple): Triple => [at[0] + side * px, at[1] + py, at[2] + pz]
  const wrist: Triple = [2.5, 2.1, -0.5]
  const tips: Triple[] = [
    [6.6, 2.9, -1.4],
    [6.2, 0.2, -1.1],
    [4.4, -1.5, -0.8],
    [2.2, -2.1, -0.5],
  ]
  const root: Triple = [0, -1.3, 0]
  const parts = [
    limb([place([0, 0, 0]), place([1.2, 1.5, -0.2]), place(wrist)], 10, 7, (t) => 0.3 - t * 0.12),
    new ConeGeometry(0.13, 0.7, 5).translate(...place([2.5, 2.5, -0.5])),
  ]
  for (const tip of tips) {
    const middle: Triple = [
      (wrist[0] + tip[0]) / 2 + 0.25,
      (wrist[1] + tip[1]) / 2 + 0.35,
      tip[2] * 0.6 - 0.35,
    ]
    parts.push(
      limb([place(wrist), place(middle), place(tip)], 10, 6, (t) => 0.14 * (1 - t) + 0.025),
    )
  }
  // Each piece of skin hangs between two fingers and is shorter in the middle
  const ribs = [...tips, root]
  const position: number[] = []
  for (let f = 0; f < ribs.length - 1; f++) {
    const [a, b] = [ribs[f], ribs[f + 1]]
    const point = (u: number, v: number): Triple => {
      const sag = 1 - 0.34 * Math.sin(v * Math.PI) * u - 0.08 * rnd(f + v * 5, side + 2) * u
      const mix = (k: 0 | 1 | 2) => wrist[k] + (a[k] + (b[k] - a[k]) * v - wrist[k]) * u * sag
      return place([
        mix(0),
        mix(1) + Math.sin(u * Math.PI) * 0.3 * (1 - v * 0.4),
        mix(2) + Math.sin(v * Math.PI) * u * 0.25,
      ])
    }
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        const corners = [
          point(i / 6, j / 6),
          point((i + 1) / 6, j / 6),
          point((i + 1) / 6, (j + 1) / 6),
          point(i / 6, (j + 1) / 6),
        ]
        for (const k of [0, 1, 2, 0, 2, 3]) position.push(...corners[k])
      }
    }
  }
  const membrane = new BufferGeometry()
  membrane.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  membrane.computeVertexNormals()
  parts.push(membrane)
  return parts
}

/** x, z, radius, height, broken */
const COLUMNS: [number, number, number, number, boolean][] = [
  [-4.9, -5.6, 0.62, 2.1, true],
  [-5.6, -10.4, 0.7, 6.4, false],
  [-5.4, -15.6, 0.72, 4.4, true],
  [-4.9, -21, 0.74, 7, false],
  [7, -5.4, 0.66, 4.3, true],
  [8, -10.6, 0.7, 6.4, false],
  [9.2, -16, 0.74, 3, true],
  [10.2, -21.5, 0.76, 6.8, false],
  [-10.6, -3.6, 0.72, 6.2, false],
  [-10.9, -9.4, 0.72, 3.4, true],
  [-11.6, 1.4, 0.72, 4.2, true],
  [12.6, -3.2, 0.72, 5, true],
  [13.2, -9, 0.74, 6.6, false],
  [12.8, 2, 0.72, 2.6, true],
]

function temple(): BufferGeometry {
  const parts = COLUMNS.flatMap(([x, z, radius, tall, broken], i) =>
    column(x, z, radius, tall, broken, i * 1.9),
  )
  // Beams that still hold between whole columns
  parts.push(
    new BoxGeometry(1.7, 1, 6.6).translate(-10.7, height(-10.6, -3.6) + 7.8, -4.6),
    new BoxGeometry(6.4, 1, 1.7).translate(11, height(13.2, -9) + 7.9, -9.8),
  )
  // Pieces of a fallen column
  for (const [k, x, z, turn] of [
    [0, -2.6, -8.4, 0.5],
    [1, -7.8, -6.6, 1.9],
    [2, 5, -9.2, 2.5],
    [3, 9.6, -6.2, 0.9],
    [4, -8.6, -13, 0.2],
  ]) {
    const drum = new CylinderGeometry(0.62, 0.64, 1.3 + rnd(k, 3) * 0.9, 24)
    const at = drum.attributes.position
    for (let i = 0; i < at.count; i++) {
      const a = Math.atan2(at.getZ(i), at.getX(i))
      const flute = 1 - 0.07 * Math.abs(Math.sin(a * 6))
      at.setX(i, at.getX(i) * flute)
      at.setZ(i, at.getZ(i) * flute)
    }
    drum.computeVertexNormals()
    parts.push(
      drum
        .rotateZ(Math.PI / 2)
        .rotateY(turn)
        .translate(x, height(x, z) + 0.52, z),
    )
  }
  // Steps up to the statue
  for (let i = 0; i < 4; i++) {
    parts.push(
      new BoxGeometry(9 - i * 0.7, 0.24, 1.2).translate(
        STATUE.x,
        height(STATUE.x, -16) + 0.05 + i * 0.16,
        -15.4 - i * 0.75,
      ),
    )
  }
  parts.push(...statue().map(resize))
  return join(parts)
}

/** Sharp mountains that come out of the clouds */
function spires(): BufferGeometry {
  const parts: BufferGeometry[] = []
  for (let i = 0; i < 26; i++) {
    const a = (i / 25 - 0.5) * 4.5
    const far = 38 + rnd(i, 3) * 24
    // Lower in front of the eye of the storm
    const tall = (6 + rnd(i, 5) * 9) * (0.55 + 0.6 * smooth(0.1, 0.8, Math.abs(a - 0.1)))
    const wide = 3.4 + rnd(i, 7) * 3.4
    parts.push(
      skin(9, 11, (row, side) => {
        const t = row / 9
        const b = (side / 11) * Math.PI * 2
        const r = wide * (1 - t) ** 1.25 * (0.65 + rnd(side + i * 13, row) * 0.6)
        const lean = Math.sin(t * 2 + i) * 0.9
        return [
          Math.sin(a) * far + Math.cos(b) * r + lean,
          -5 + t * (tall + 5) + (row < 9 ? rnd(side, row + i) * 0.7 : 0),
          -Math.cos(a) * far + Math.sin(b) * r,
        ]
      }),
    )
  }
  return join(parts)
}

/** Pieces of the temple that never came down */
function floating(): InstancedMesh {
  const material = dress(
    new MeshStandardMaterial({ roughness: 0.92, flatShading: true }),
    STONE,
    'transformed.y+=sin(time*.45+float(gl_InstanceID)*1.7)*.35;',
  )
  const shard = new DodecahedronGeometry(1, 0)
  const at = shard.attributes.position
  for (let i = 0; i < at.count; i++) {
    const [px, py, pz] = [at.getX(i), at.getY(i), at.getZ(i)].map((n) => Math.round(n * 100))
    const k = 0.62 + rnd(px + pz * 3, py) * 0.7
    at.setXYZ(i, at.getX(i) * k, at.getY(i) * k, at.getZ(i) * k)
  }
  shard.computeVertexNormals()
  const mesh = new InstancedMesh(shard, material, 40)
  const place = new Object3D()
  for (let i = 0; i < mesh.count; i++) {
    const a = (rnd(i, 1) - 0.5) * 4.2
    const r = 9 + rnd(i, 2) * 19
    const size = 0.16 + rnd(i, 4) ** 2 * 0.72
    place.position.set(Math.sin(a) * r, 2.4 + rnd(i, 6) * 6.5, -Math.cos(a) * r)
    place.rotation.set(i, i * 2.3, i * 0.7)
    place.scale.set(size * (1 + rnd(i, 8)), size * (0.7 + rnd(i, 9) * 0.6), size)
    place.updateMatrix()
    mesh.setMatrixAt(i, place.matrix)
  }
  return mesh
}

/** Eyes of the statue: they breathe slowly */
function eyes(): Mesh {
  const { x, z } = STATUE
  const y = height(x, z)
  const parts = [-1, 1].map((side) =>
    new SphereGeometry(0.11, 10, 8)
      .scale(1, 0.62, 1)
      .translate(side * 0.31, 0.2, 0.46)
      .scale(1.15, 1.15, 1.15)
      .rotateX(0.22)
      .rotateY(-0.28)
      .translate(x - 1.1, y + 6.55, z + 3.3),
  )
  return new Mesh(
    resize(join(parts)),
    new ShaderMaterial({
      uniforms: { time },
      vertexShader: `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float time;void main(){gl_FragColor=vec4(vec3(2.6,1.35,.35)*(.8+.35*sin(time*.8)),1.);}`,
    }),
  )
}

/** A ruined temple on a peak, a stone dragon and the eye of a violet and gold storm behind it */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#6a4468',
    density: 0.0165,
    hemi: ['#cdbcf2', '#4a3236', 0.95],
    key: ['#fff1dc', 2.2, [-3.2, 5, 4.6]],
    env: 0.3,
    points: [
      ['#9a5cff', 8, [-3, 1.4, -2.2]],
      ['#ffa648', 13, [3, 1.8, -2.4]],
    ],
  })
  const stone = dress(
    new MeshStandardMaterial({ roughness: 0.92, flatShading: false, side: DoubleSide }),
    STONE,
  )
  const crag = dress(new MeshStandardMaterial({ roughness: 0.95, flatShading: true }), STONE)
  const rubble = rocks({ count: 60, color: '#fff', min: 4, max: 17, size: 0.36, height })
  rubble.material.dispose()
  rubble.material = crag
  scene.add(
    vortex(),
    abyss(),
    terrain(
      quality,
      height,
      '#5a5064',
      `
      vec2 p=wp.xz;float r=length(p),an=atan(p.x,p.y);float far=length(cameraPosition-wp);float close=1.-smoothstep(8.,26.,far);
      // Paving in rings around the middle of the plaza
      float ring=r/1.25;float row=floor(ring);float around=an/6.28318*floor(6.+row*5.);
      vec2 f=vec2(fract(ring),fract(around+hash(vec2(row,2.))));float id=hash(vec2(row,floor(around+hash(vec2(row,2.)))));
      float wide=6.28318*max(r,.2)/floor(6.+row*5.);
      float seam=min(min(f.x,1.-f.x)*1.25,min(f.y,1.-f.y)*wide);
      float n=fbm(p*1.3);float fine=noise(p*9.);
      vec3 slab=mix(vec3(.075,.06,.105),vec3(.235,.195,.235),id*.45+n*.6)*(.82+.3*fine);
      slab*=mix(.32,1.,smoothstep(.01,.035+far*.002,seam));
      slab*=mix(.6,1.,smoothstep(0.,.03,cracks(p*.5+n*.8)+(1.-step(.45,noise(p*.4)))));
      vec3 wild=mix(vec3(.065,.05,.085),vec3(.21,.17,.195),n)*(.7+.5*fine);
      float worn=smoothstep(8.5,13.,r+n*4.);
      diffuseColor.rgb=mix(slab,wild,worn)*mix(.45,1.,smoothstep(.3,1.7,r))*mix(.55,1.,smoothstep(1.5,7.5,length(cameraPosition.xz-p)));
      vec2 e=vec2(.06,0.);vec3 tilt=vec3(hash(vec2(id,1.))-.5,0.,hash(vec2(id,5.))-.5)*.16*(1.-worn);
      float b=noise(p*2.7);tilt+=vec3(b-noise((p+e.xy)*2.7),0.,b-noise((p+e.yx)*2.7))*1.3;
      normal=normalize(normal+(viewMatrix*vec4(tilt,0.)).xyz);
      // Engraved circle with signs, still alive
      float line=1.-smoothstep(.006,.02,min(abs(r-2.32),abs(r-2.92)));
      float cell=an/6.28318*28.;vec2 g=vec2(fract(cell)-.5,(r-2.62)/.6);float kind=hash(vec2(floor(cell),7.));
      float sign=1.-smoothstep(.02,.05,abs(length((g-vec2(0.,(kind-.5)*.3))*vec2(.9,1.))-.13-.1*kind));
      sign=max(sign,(1.-smoothstep(.02,.05,abs(g.x+(kind-.5)*g.y)))*step(abs(g.y),.32)*step(.4,fract(kind*7.)));
      float live=.35+.65*smoothstep(.25,.8,noise(vec2(cell*.18-time*.12,time*.10)));
      totalEmissiveRadiance+=vec3(1.,.42,.09)*(line*.75+sign*.7*step(abs(g.y),.42))*live*(.45+.55*fine)*.85*mix(.25,1.,smoothstep(2.5,7.,length(cameraPosition.xz-p)));`,
    ),
    new Mesh(temple(), stone),
    new Mesh(spires(), crag),
    rubble,
    floating(),
    eyes(),
    particles(quality, {
      count: 260,
      color: '#ffb050',
      color2: '#b080ff',
      size: 4,
      spread: 9,
      inner: 0.9,
      height: 5.5,
      speed: 0.4,
      sway: 0.5,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.3 })
}

export default create
