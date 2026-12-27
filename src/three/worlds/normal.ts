import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { CreateWorld, Quality } from '../types'
import {
  NOISE,
  PARTING,
  base,
  camera,
  closeness,
  fbm,
  finish,
  particles,
  pick,
  rnd,
  rocks,
  smooth,
  terrain,
  time,
} from './kit'
import type { Height, Triple } from './kit'

const MILL = { x: 5.9, z: -25 }
const FARM = { x: -15.5, z: -23 }

/** Where the path is at each depth: past the subject and on to the windmill, in slow curves */
const path = (z: number) => {
  if (z > 0) return -0.13 * z * z
  const far = smooth(0, MILL.z, z)
  return far * MILL.x + Math.sin(z * 0.34) * 1.5 * smooth(0, -5, z) * (1 - far * 0.8)
}

const height: Height = (x, z) => {
  const r = Math.hypot(x, z)
  const waves = (fbm(x * 0.075 + 2, z * 0.075 + 6) - 0.4) * 5.5 * smooth(3, 20, r)
  const hill = 1.7 * Math.exp(-((x - MILL.x) ** 2 + (z - MILL.z) ** 2) / 60)
  // The path is a little sunken and level
  const road = 1 - smooth(0.5, 1.5, Math.abs(x - path(z)))
  return camera(z, waves * 0.8 + hill - road * 0.06 * smooth(1, 4, r))
}

/** Direction of the sun, low and to the right */
const SUN = 'vec3(.565,.176,-.806)'
/** Linear colour of the air at the horizon, warmer near the sun */
const AIR = /* glsl */ `
vec3 air(vec3 v){float g=max(dot(normalize(vec3(v.x,.12,v.z)),${SUN}),0.);return mix(vec3(.5,.56,.62),vec3(1.,.72,.38),pow(g,3.)*.85);}
`

/** Afternoon sky with heaped clouds lit from one side, and blue hills far away */
function afternoon(): Mesh {
  const mesh = new Mesh(
    new SphereGeometry(90, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float time;${NOISE}${AIR}
      // Rows of clouds with a flat base: how dense at this angle and height
      float heap(vec2 p,float k){float b=.035+k*.055;float y=(p.y-b)/(.055+k*.03);
        float n=fbm(vec2(p.x*(5.4-k*1.4)+k*9.+time*.006,p.y*(13.-k*3.)));
        return n*1.25-.45-max(y,0.)*.3-(1.-smoothstep(-.22,0.,y))*2.;}
      void main(){vec3 v=normalize(d);float h=v.y;vec2 p=vec2(atan(v.x,-v.z),h);vec3 low=air(v);
        vec3 c=mix(low,vec3(.2,.42,.68),smoothstep(0.,.2,h));c=mix(c,vec3(.075,.22,.55),smoothstep(.15,.6,h));
        float a=acos(clamp(dot(v,${SUN}),-1.,1.));
        c+=vec3(1.,.62,.25)*exp(-a*5.)*.75;c=mix(c,vec3(2.,1.6,1.),1.-smoothstep(.042,.05,a));
        for(int i=0;i<2;i++){float k=1.-float(i);float q=heap(p,k);
          float shade=smoothstep(-.12,.3,q-heap(p+vec2(.035,.018),k));
          vec3 cloud=mix(vec3(.5,.5,.62),vec3(1.05,.93,.78),shade);cloud+=vec3(.5,.26,.08)*exp(-a*2.6);
          c=mix(c,mix(cloud,low,.25-k*.1),smoothstep(0.,.13,q)*.94);}
        float px=fwidth(h)*1.2;
        for(int i=0;i<3;i++){float k=float(i);
          float top=.052-k*.015+(noise(vec2(p.x*(3.4+k*1.3)+k*7.,k))-.5)*.05+(noise(vec2(p.x*(11.+k*4.),k+3.))-.5)*.012;
          vec3 hill=mix(vec3(.3,.42,.56),vec3(.24,.33,.2),k/2.);
          c=mix(c,mix(hill,low,.42-k*.1),(1.-smoothstep(-px,px,h-top)));}
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Wheat: a stem, a leaf and an ear. Low around the subject and along the path. */
function wheat(quality: Quality): Mesh {
  const wide = pick(quality, 1.5, 1)
  const stem = new PlaneGeometry(0.012 * wide, 0.62, 1, 2).translate(0, 0.31, 0)
  const leaf = new BufferGeometry()
  leaf.setAttribute(
    'position',
    new Float32BufferAttribute([0, 0.12, 0, 0.02 * wide, 0.27, 0, 0.13, 0.4, 0.03], 3),
  )
  leaf.setIndex([0, 1, 2])
  const ear = new BufferGeometry()
  const w = 0.03 * wide
  ear.setAttribute(
    'position',
    new Float32BufferAttribute(
      [0, 0.58, 0, w, 0.67, 0.01, -w, 0.67, 0.01, w * 0.8, 0.76, 0, -w * 0.8, 0.76, 0, 0, 0.88, 0],
      3,
    ),
  )
  ear.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5])
  for (const g of [stem, leaf, ear]) for (const n of ['uv', 'normal']) g.deleteAttribute(n)
  const plant = mergeGeometries([stem, leaf, ear])
  for (const g of [stem, leaf, ear]) g.dispose()

  const count = pick(quality, 13500, 29000)
  const geometry = new InstancedBufferGeometry()
  geometry.setIndex(plant.index)
  geometry.setAttribute('position', plant.attributes.position)
  const off = new Float32Array(count * 4)
  const tall = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    let x: number
    let z: number
    let room: number
    // Not on the path, nor under the subject
    do {
      const angle = Math.random() * Math.PI * 2
      const r = 1.05 + Math.pow(Math.random(), 1.35) * 21
      x = Math.cos(angle) * r
      z = Math.sin(angle) * r
      const ragged = fbm(x * 1.9 + 4, z * 1.9) - 0.5
      room = Math.min(Math.abs(x - path(z)) - 0.72, r - 1.35) + ragged * 0.8
    } while (room < 0)
    const r = Math.hypot(x, z)
    tall[i] = (0.2 + 0.56 * smooth(1.6, 5.6, r)) * (0.45 + 0.55 * smooth(0, 1.2, room))
    // On the side of the camera it would hide the subject
    tall[i] *= 1 - 0.5 * smooth(0.5, 3, z) * (1 - smooth(1.2, 4, Math.abs(x) - z * 0.6))
    if (z > 2 && Math.abs(x) < z * 0.9) tall[i] = Math.min(tall[i], 0.24 + 0.08 * rnd(i, 9))
    off.set([x, height(x, z) - 0.03, z, Math.random()], i * 4)
  }
  geometry.setAttribute('off', new InstancedBufferAttribute(off, 4))
  geometry.setAttribute('tall', new InstancedBufferAttribute(tall, 1))
  geometry.instanceCount = count
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { time, closeness },
      vertexShader: `attribute vec4 off;attribute float tall;uniform float time;varying float y,k,wave,sh,grown;varying vec3 wp;${NOISE}${PARTING}
      void main(){y=position.y/.88;k=off.w;grown=smoothstep(.2,.42,tall);float a=(off.w-.5)*2.4;vec3 p=position*vec3(1.,tall*(.8+off.w*.4),1.);
        p.x*=mix(1.,mix(.4,1.,grown),step(.6,y))*mix(.42,1.,smoothstep(2.5,8.,length(off.xz)))*(1.+smoothstep(7.,20.,length(off.xz))*1.5);p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
        // Gusts that cross the whole field
        float gust=noise(off.xz*vec2(.2,.32)-time*vec2(.62,.2));wave=smoothstep(.3,.85,gust);
        float b=y*y*tall;p.x+=b*(.05+wave*.34+sin(time*2.6+off.w*20.)*.025);p.y-=b*wave*.1;p.z+=b*(off.w-.5)*.16;
        sh=smoothstep(.6,1.9,length(off.xz-vec2(.4,-.3)));wp=p*parting(off.xz)+off.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `uniform float time;varying float y,k,wave,sh,grown;varying vec3 wp;${NOISE}${AIR}void main(){vec3 e=wp-cameraPosition;float d=length(e);vec3 v=e/d;
        vec3 straw=mix(vec3(.55,.3,.06),vec3(.78,.5,.13),k);vec3 c=mix(vec3(.1,.085,.018),straw,smoothstep(.05,.75,y));
        // What has not grown into wheat is dry grass
        c=mix(c,mix(vec3(.09,.09,.018),vec3(.36,.31,.07),y),1.-grown);
        c=mix(c,vec3(.2,.25,.05),step(k,.16)*.75);
        c*=mix(.72,1.14,wave*y);c*=mix(.42,1.,sh);
        // The shadow of a cloud rests on the left, where the page writes
        float shadow=smoothstep(.0,.5,noise(wp.xz*.09+vec2(time*.012,3.))-.25+(1.-smoothstep(-7.,-1.,wp.x))*.45);c*=1.-.5*shadow;
        // The sun shines through the ears
        c+=vec3(.9,.5,.13)*pow(max(dot(v,${SUN}),0.),5.)*smoothstep(.5,.9,y)*.75;
        gl_FragColor=vec4(mix(c,air(v),1.-exp(-pow(d*.019,2.))),1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

function place(mesh: InstancedMesh, count: number, put: (o: Object3D, i: number) => void): void {
  const o = new Object3D()
  o.rotation.order = 'YXZ'
  for (let i = 0; i < count; i++) {
    o.rotation.set(0, 0, 0)
    put(o, i)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  }
  mesh.frustumCulled = false
}

/** Paints a geometry with one colour, so that things of several colours are one mesh */
function paint(geometry: BufferGeometry, color: string): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  if (flat !== geometry) geometry.dispose()
  const c = new Color(color)
  const at = flat.attributes.position.count
  const colors = new Float32Array(at * 3)
  for (let i = 0; i < at; i++) c.toArray(colors, i * 3)
  flat.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return flat
}

function merge(parts: BufferGeometry[]): BufferGeometry {
  const geometry = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return geometry
}

const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  new BoxGeometry(w, h, d).translate(x, y, z)
const matte = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })

/** The windmill. Its sails are the only thing here that turns by itself. */
function windmill(): { group: Group; sails: Object3D } {
  const white = '#efe2c8'
  const wood = '#7a4e30'
  const red = '#b2452c'
  const tower = [
    paint(new CylinderGeometry(0.95, 1.5, 4.4, 8).translate(0, 2.2, 0), white),
    paint(new CylinderGeometry(1.54, 1.62, 0.5, 8).translate(0, 0.2, 0), '#a89880'),
    paint(new CylinderGeometry(1.32, 1.32, 0.1, 8).translate(0, 2.05, 0), wood),
    paint(new CylinderGeometry(1.05, 1.02, 0.16, 8).translate(0, 4.42, 0), wood),
    paint(new ConeGeometry(1.14, 1.15, 8).translate(0, 5.05, 0), red),
    paint(box(0.62, 1.15, 0.2, 0, 0.72, 1.32), wood),
    paint(box(0.42, 0.5, 0.2, 0, 2.75, 1.14), '#4a5a68'),
    paint(
      new CylinderGeometry(0.1, 0.1, 1.2, 8).rotateX(Math.PI / 2).translate(0, 4.5, 1.05),
      wood,
    ),
  ]
  // Railing of the gallery
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    tower.push(paint(box(0.04, 0.34, 0.04, Math.cos(a) * 1.28, 2.24, Math.sin(a) * 1.28), wood))
  }
  const arms: BufferGeometry[] = [
    paint(new CylinderGeometry(0.2, 0.2, 0.3, 10).rotateX(Math.PI / 2), wood),
  ]
  for (let i = 0; i < 4; i++) {
    const arm = [
      paint(box(0.09, 3.3, 0.08, 0, 1.65, 0), wood),
      paint(box(0.62, 2.3, 0.02, 0.36, 2.05, -0.03), '#f6ead0'),
      paint(box(0.04, 2.36, 0.05, 0.68, 2.05, 0), wood),
    ]
    for (let k = 0; k < 7; k++)
      arm.push(paint(box(0.7, 0.035, 0.05, 0.34, 0.9 + k * 0.383, 0), wood))
    arm.forEach((g) => g.rotateZ((i * Math.PI) / 2))
    arms.push(...arm)
  }
  const material = matte()
  const sails = new Mesh(merge(arms), material)
  sails.position.set(0, 4.5, 1.7)
  const group = new Group()
  group.add(new Mesh(merge(tower), material), sails)
  group.position.set(MILL.x, height(MILL.x, MILL.z) - 0.15, MILL.z)
  group.rotation.y = -0.42
  group.scale.setScalar(0.92)
  return { group, sails }
}

/** A farm in the distance: house, barn and silo */
function farm(): Mesh {
  const gable = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) =>
    paint(
      new CylinderGeometry(0.02, w * 0.72, h, 4, 1)
        .rotateY(Math.PI / 4)
        .scale(1.08, 1, (d / w) * 1.08)
        .translate(x, y + h / 2, z),
      c,
    )
  const parts = [
    paint(box(3, 1.7, 2.2, 0, 0.85, 0), '#f0e0c0'),
    gable(3, 1.3, 2.2, 0, 1.7, 0, '#a84a32'),
    paint(box(0.4, 0.9, 0.4, 0.9, 2.4, 0), '#8a5a48'),
    paint(box(0.5, 1, 0.1, 0, 0.5, 1.1), '#6a4630'),
    paint(box(0.45, 0.45, 0.1, -0.9, 1, 1.1), '#56707c'),
    paint(box(0.45, 0.45, 0.1, 0.9, 1, 1.1), '#56707c'),
    paint(box(2.6, 2, 3, 4.2, 1, -1), '#9c3f30'),
    gable(2.6, 1.4, 3, 4.2, 2, -1, '#5c4a48'),
    paint(box(1.1, 1.3, 0.1, 4.2, 0.65, 0.5), '#e8d8b8'),
  ]
  const mesh = new Mesh(merge(parts), matte())
  mesh.position.set(FARM.x, height(FARM.x, FARM.z) - 0.1, FARM.z)
  mesh.rotation.y = 0.5
  return mesh
}

/** Fence along the path and around the field on the left */
function fences(): InstancedMesh {
  const long = 1.5
  const parts = [paint(box(0.1, 0.86, 0.1, -long / 2, 0.36, 0), '#8f6a48')]
  for (const [y, tilt] of [
    [0.36, 0.02],
    [0.64, -0.025],
  ]) {
    parts.push(
      paint(
        box(long * 1.04, 0.075, 0.045, 0, 0, 0.06)
          .rotateZ(tilt)
          .translate(0, y, 0),
        '#a67e56',
      ),
    )
  }
  const line: Triple[] = []
  const run = (points: [number, number][]) => {
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1]
      const [bx, bz] = points[i]
      const steps = Math.round(Math.hypot(bx - ax, bz - az) / long)
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps
        line.push([ax + (bx - ax) * t, az + (bz - az) * t, Math.atan2(-(bz - az), bx - ax)])
      }
    }
  }
  const along = (side: number, from: number, to: number) => {
    const points: [number, number][] = []
    for (let z = from; z >= to; z -= 1.5) points.push([path(z) + side, z])
    run(points)
  }
  along(1.8, -4.4, -20)
  along(-1.8, -6.5, -20)
  run([
    [-4.6, -4.2],
    [-9.4, -6.8],
    [-14.5, -5.6],
    [-18, -1],
  ])
  run([
    [6, -3.4],
    [11, -4.2],
    [16, -1.5],
  ])
  const mesh = new InstancedMesh(merge(parts), matte(), line.length)
  place(mesh, line.length, (o, i) => {
    const [x, z, turn] = line[i]
    o.position.set(x, height(x, z), z)
    o.rotation.set((rnd(i, 3) - 0.5) * 0.12, turn, (rnd(i, 4) - 0.5) * 0.06)
  })
  mesh.castShadow = true
  return mesh
}

/** Rolls of straw left in the field */
function bales(): InstancedMesh {
  const spots: Triple[] = [
    [-6.4, -9, -0.75],
    [-10.8, -11.4, 1.1],
    [9.8, -11, 2.2],
    [-4.6, -15.5, -1],
    [12.5, -6.5, 2.2],
    [-13, -2.6, 1.3],
    [13.6, -17, 0.7],
  ]
  const material = new MeshStandardMaterial({ color: '#d9ac58', roughness: 1 })
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 op;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nop=position;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 op;${NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {float r=length(op.yz),a=atan(op.y,op.z);float end=step(.49,abs(op.x));
        float turns=.5+.5*sin(r*62.+a+noise(vec2(a*3.,r*9.))*2.);float straw=noise(vec2(op.x*50.,a*8.));
        diffuseColor.rgb*=mix(.62+.6*straw,.5+.55*turns,end);}`,
      )
  }
  material.customProgramCacheKey = () => 'normal bales'
  const mesh = new InstancedMesh(
    new CylinderGeometry(0.72, 0.72, 1, 26).rotateZ(Math.PI / 2),
    material,
    spots.length,
  )
  place(mesh, spots.length, (o, i) => {
    const [x, z, turn] = spots[i]
    o.position.set(x, height(x, z) + 0.66, z)
    o.rotation.y = turn
  })
  return mesh
}

/** Poppies and cornflowers beside the path */
function flowers(quality: Quality): InstancedMesh {
  const count = pick(quality, 170, 320)
  const parts: BufferGeometry[] = []
  const kinds: number[] = []
  const add = (g: BufferGeometry, kind: number) => {
    parts.push(g.index ? g.toNonIndexed() : g)
    if (g.index) g.dispose()
    kinds.push(...new Array<number>(parts[parts.length - 1].attributes.position.count).fill(kind))
  }
  for (let i = 0; i < 5; i++) {
    const petal = new PlaneGeometry(0.075, 0.075, 1, 2).translate(0, 0.042, 0)
    const at = petal.attributes.position
    for (let k = 0; k < at.count; k++) at.setZ(k, at.getY(k) * at.getY(k) * 5)
    add(
      petal
        .rotateX(-0.95)
        .rotateY((i / 5) * Math.PI * 2)
        .translate(0, 0.42, 0),
      1,
    )
  }
  add(new SphereGeometry(0.018, 6, 4).translate(0, 0.43, 0), 2)
  add(new PlaneGeometry(0.01, 0.42).translate(0, 0.21, 0), 0)
  const geometry = merge(parts)
  geometry.setAttribute('kind', new Float32BufferAttribute(kinds, 1))
  const mesh = new InstancedMesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { time },
      vertexShader: `attribute float kind;uniform float time;varying float k,id,y;varying vec3 wp;void main(){k=kind;id=fract(float(gl_InstanceID)*.618);y=uv.y;
        vec4 w=instanceMatrix*vec4(position,1.);w.x+=position.y*position.y*(.25+.25*sin(time*1.7+w.x*.8+w.z));wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying float k,id,y;varying vec3 wp;${AIR}void main(){vec3 e=wp-cameraPosition;float d=length(e);
        vec3 petal=id<.68?mix(vec3(.5,.02,.01),vec3(.95,.09,.03),y):mix(vec3(.06,.08,.4),vec3(.16,.27,.85),y);
        vec3 c=k<.5?vec3(.12,.17,.03):k<1.5?petal:vec3(.03,.025,.02);
        gl_FragColor=vec4(mix(c,air(e/d),1.-exp(-pow(d*.019,2.))),1.);}`,
    }),
    count,
  )
  place(mesh, count, (o, i) => {
    let x: number
    let z: number
    if (i % 3) {
      z = -1.6 - Math.pow(rnd(i, 51), 1.3) * 13
      x = path(z) + (rnd(i, 52) < 0.5 ? -1 : 1) * (0.62 + rnd(i, 53) * 0.8)
    } else {
      const a = Math.PI * (0.85 + rnd(i, 54) * 1.3)
      const r = 1.7 + rnd(i, 55) * 4
      x = Math.cos(a) * r
      z = Math.sin(a) * r
    }
    o.position.set(x, height(x, z) - 0.02, z)
    o.rotation.set((rnd(i, 56) - 0.5) * 0.4, rnd(i, 57) * 6, 0)
    o.scale.setScalar((0.6 + rnd(i, 58) * 0.6) * (0.6 + 0.6 * smooth(1.5, 6, Math.hypot(x, z))))
  })
  return mesh
}

/** Three kites with their tails and strings */
function kites(): InstancedMesh {
  const parts: BufferGeometry[] = []
  const kinds: number[] = []
  const add = (g: BufferGeometry, kind: number) => {
    parts.push(g.index ? g.toNonIndexed() : g)
    if (g.index) g.dispose()
    kinds.push(...new Array<number>(parts[parts.length - 1].attributes.position.count).fill(kind))
  }
  const flat = (points: number[], index: number[]) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(points, 3))
    g.setAttribute(
      'uv',
      new Float32BufferAttribute(new Array<number>((points.length / 3) * 2).fill(0), 2),
    )
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
  // Four panels folded along the spine
  add(flat([0, 0.62, 0, 0.46, 0.12, -0.1, 0, 0.12, 0], [0, 2, 1]), 0)
  add(flat([0, 0.62, 0, -0.46, 0.12, -0.1, 0, 0.12, 0], [0, 1, 2]), 1)
  add(flat([0, -0.75, 0, 0.46, 0.12, -0.1, 0, 0.12, 0], [0, 1, 2]), 1)
  add(flat([0, -0.75, 0, -0.46, 0.12, -0.1, 0, 0.12, 0], [0, 2, 1]), 0)
  // Ribbon of the tail: its waves come from the shader
  add(new PlaneGeometry(0.07, 2.4, 1, 24).translate(0, -1.95, 0), 2)
  const geometry = merge(parts)
  geometry.setAttribute('kind', new Float32BufferAttribute(kinds, 1))
  const spots: [number, number, number, number][] = [
    [-7.4, 4.9, -17, 1.15],
    [-2.6, 5.6, -22, 1.1],
    [13.5, 5, -13, 1.1],
    [-17, 5, -6, 1.2],
  ]
  const mesh = new InstancedMesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: {
        time,
        inks: {
          value: [
            '#d8402c',
            '#f0b030',
            '#2f78b8',
            '#f4ead0',
            '#3f9a78',
            '#f0b030',
            '#c8487a',
            '#f4ead0',
          ].map((c) => new Color(c)),
        },
      },
      vertexShader: `attribute float kind;uniform float time;varying float k;varying float i;varying float y;void main(){k=kind;i=float(gl_InstanceID);y=position.y;
        vec3 p=position;float t=time*.8+i*2.3;
        if(kind>1.5){float g=(-.75-p.y);p.x+=sin(p.y*3.4+time*2.6+i)*.17*min(g,1.)+g*g*.1;p.z+=cos(p.y*2.6+time*2.1)*.13*min(g,1.);}
        float a=.35+sin(t)*.16;p.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xy;
        vec4 w=instanceMatrix*vec4(p,1.);w.x+=sin(t*.6)*.5;w.y+=sin(t*.9+1.)*.28;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform vec3 inks[8];varying float k,i,y;void main(){int n=int(i+.5)*2;vec3 c=k<.5?inks[n]:k<1.5?inks[n+1]:mix(inks[n],inks[n+1],step(.5,fract(y*2.2)));
        gl_FragColor=vec4(c*1.02+.02,1.);}`,
    }),
    spots.length,
  )
  place(mesh, spots.length, (o, i) => {
    const [x, y, z, s] = spots[i]
    o.position.set(x, y, z)
    o.rotation.set(-0.2, Math.atan2(-x, 6 - z), 0)
    o.scale.setScalar(s)
  })
  return mesh
}

/** Rows of poplars and a few round trees, small in the distance */
function trees(): InstancedMesh {
  const spots: Triple[] = []
  for (let i = 0; i < 9; i++) spots.push([FARM.x - 7 + i * 1.5, FARM.z - 5 - i * 0.3, 0])
  for (let i = 0; i < 7; i++) spots.push([15 + i * 1.7, -25 + i * 2.1, 0])
  spots.push(
    [FARM.x - 3.5, FARM.z + 1, 1],
    [FARM.x + 8, FARM.z - 1, 1],
    [MILL.x + 5.5, MILL.z - 4, 1],
  )
  spots.push([-24, -8, 1], [-22, 0, 1], [23, -4, 1], [21, 3, 1])
  const mesh = rocks({
    count: spots.length,
    color: '#50692c',
    min: 0,
    max: 0,
    size: 1,
    detail: 4,
    flat: false,
  })
  place(mesh, spots.length, (o, i) => {
    const [x, z, round] = spots[i]
    const s = 0.85 + rnd(i, 71) * 0.4
    const tall = round ? 1.7 * s : 2.9 * s
    o.position.set(x, height(x, z) + tall * 0.85, z)
    o.rotation.y = rnd(i, 72) * 6
    o.scale.set(round ? 2 * s : 0.72 * s, tall, round ? 2 * s : 0.72 * s)
  })
  mesh.castShadow = false
  return mesh
}

/** Fields of wheat on a late afternoon, with a windmill at the end of the path */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#e0cfa8',
    density: 0.0165,
    hemi: ['#eef4ff', '#8a6a34', 0.85],
    key: ['#fff0d2', 2.35, [4, 4.4, 4]],
    env: 0.28,
  })
  const mill = windmill()
  scene.add(
    afternoon(),
    terrain(
      quality,
      height,
      '#9a7a36',
      `float far=smoothstep(0.,1.,clamp(wp.z/${MILL.z.toFixed(1)},0.,1.));
      float way=wp.z>0.?-.13*wp.z*wp.z:far*${MILL.x.toFixed(1)}+sin(wp.z*.34)*1.5*smoothstep(0.,1.,clamp(wp.z/-5.,0.,1.))*(1.-far*.8);
      float ragged=(fbm(wp.xz*2.2)-.5)*.6;
      float road=1.-smoothstep(.55,.95,abs(wp.x-way)+ragged);
      road=max(road,1.-smoothstep(1.1,1.7,length(wp.xz)+ragged));
      float grain=fbm(wp.xz*7.);
      vec3 field=mix(vec3(.3,.19,.04),vec3(.17,.17,.035),smoothstep(.35,.7,fbm(wp.xz*.5)));
      float gust=smoothstep(.3,.85,noise(wp.xz*vec2(.2,.32)-time*vec2(.62,.2)));
      float open=smoothstep(12.,20.,length(wp.xz));
      field=mix(field,mix(vec3(.5,.29,.06),vec3(.72,.46,.12),gust)*(.8+.4*noise(wp.xz*vec2(9.,3.))),open);
      vec3 dust=vec3(.42,.27,.13)*(.75+.5*grain);
      // Two tracks of wheels
      dust*=1.-.22*(1.-smoothstep(.0,.13,abs(abs(wp.x-way)-.34)))*smoothstep(1.,1.8,length(wp.xz));
      diffuseColor.rgb=mix(field*(.6+.8*grain),dust,road);
      diffuseColor.rgb*=mix(1.,.62,smoothstep(1.5,5.,wp.z));`,
    ),
    wheat(quality),
    flowers(quality),
    fences(),
    bales(),
    mill.group,
    farm(),
    trees(),
    kites(),
    particles(quality, {
      count: 130,
      color: '#ffe6a0',
      color2: '#fff6d8',
      size: 4,
      spread: 8,
      height: 3.4,
      speed: 0.1,
      sway: 0.8,
      inner: 0.8,
    }),
  )
  const turn = (t: number) => {
    mill.sails.rotation.z = -t * 0.42
  }
  turn(time.value)
  return finish(scene, { lift: 0, float: 0, bloom: 0.26, tick: turn })
}

export default create
