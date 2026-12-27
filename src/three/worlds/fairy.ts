import {
  BackSide,
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { CreateWorld, Quality } from '../types'
import {
  NOISE,
  PARTING,
  base,
  closeness,
  finish,
  hills,
  particles,
  pick,
  rnd,
  smooth,
  terrain,
  time,
} from './kit'
import type { Height, Triple } from './kit'

/** The pond: centre, radius and level of its water */
const POND = { x: 2.6, z: -7.2, radius: 4.7, level: -0.16 }

const slopes = hills(3.4, 0.17, 0.34, 2.6, 15)
const height: Height = (x, z) => {
  const d = Math.hypot((x - POND.x) * 0.86, z - POND.z)
  const around = slopes(x, z) * smooth(POND.radius, POND.radius + 6, d)
  return around - 0.75 * (1 - smooth(POND.radius - 1.7, POND.radius + 0.35, d))
}

/** Linear colour of the evening air, by height of the direction */
const AIR = /* glsl */ `
vec3 air(float h){vec3 c=mix(vec3(.5,.15,.3),vec3(.17,.07,.31),smoothstep(-.02,.17,h));
  return mix(c,vec3(.03,.025,.14),smoothstep(.12,.6,h));}
`

/** Evening sky with a crescent moon, stars of two sizes and long clouds */
function dusk(): Mesh {
  const mesh = new Mesh(
    new SphereGeometry(90, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { time, moon: { value: new Vector3(0.27, 0.165, -1).normalize() } },
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float time;uniform vec3 moon;${NOISE}${AIR}
      float stars(vec2 p,float s,float keep){vec2 q=p*s,i=floor(q);float r=hash(i);vec2 f=fract(q)-.5-(hash2(i+3.)-.5)*.6;
        float four=max(0.,1.-abs(f.x*f.y)*420.)*exp(-length(f)*9.);
        return step(keep,r)*((1.-smoothstep(.0,.09,length(f)))+four*.7)*(.6+.4*sin(time*(.4+fract(r*77.))+r*200.));}
      void main(){vec3 v=normalize(d);float h=v.y;vec3 c=air(h);vec2 p=vec2(atan(v.x,-v.z),v.y);
        c+=(stars(p,24.,.8)*1.5*vec3(1.,.9,.8)+stars(p+5.,60.,.88)*.8*vec3(.8,.85,1.))*smoothstep(.03,.14,h)*smoothstep(.06,.075,distance(v,moon));
        vec3 side=normalize(cross(moon,vec3(0.,1.,0.))),up=cross(side,moon);
        vec2 m=vec2(dot(v,side),dot(v,up))/.052;float front=step(0.,dot(v,moon));
        float disc=(1.-smoothstep(.98,1.02,length(m))),bite=smoothstep(.86,.9,length(m-vec2(.42,.2)));
        float n=fbm(vec2(p.x*3.+time*.004,p.y*16.)+fbm(p*5.)*.8);
        float cloud=smoothstep(.48,.8,n)*smoothstep(.0,.05,h)*(1.-smoothstep(.2,.42,h));
        c=mix(c,mix(vec3(.75,.3,.42),vec3(.33,.16,.44),smoothstep(.02,.2,h)),cloud*.6);
        float far=acos(clamp(dot(v,moon),-1.,1.));
        c+=vec3(1.,.72,.62)*exp(-far*13.)*.42;
        c=mix(c,vec3(.24,.13,.32),disc*(1.-bite)*front*.55);
        c+=vec3(1.45,1.2,.9)*disc*bite*front*(1.-cloud*.3);
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/**
 * Still water that reflects the sky, the flowers and the subject. What is in `unseen` is not drawn
 * again for the reflection: it is most of the triangles and nobody would miss it.
 */
function pond(quality: Quality, unseen: Object3D[]): Reflector {
  const water = new Reflector(new CircleGeometry(POND.radius * 1.22, 48), {
    textureWidth: pick(quality, 384, 960),
    textureHeight: pick(quality, 384, 600),
    multisample: pick(quality, 0, 4),
    clipBias: 0.001,
    shader: {
      name: 'FairyPond',
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        time: { value: 0 },
      },
      vertexShader: `uniform mat4 textureMatrix;varying vec4 at;varying vec3 wp;
      void main(){at=textureMatrix*vec4(position,1.);wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `uniform sampler2D tDiffuse;uniform float time;varying vec4 at;varying vec3 wp;${NOISE}
      void main(){vec2 p=wp.xz,c0=vec2(${POND.x.toFixed(1)},${POND.z.toFixed(1)});float far=length(cameraPosition-wp);
        vec2 n=vec2(noise(p*vec2(1.6,3.)+time*.16),noise(p*vec2(1.6,3.)+9.-time*.13))-.5;
        float ring=0.;
        // Drops that fall now and then
        for(int i=0;i<3;i++){float k=float(i),t=time*.17+k*.37,s=floor(t);t=fract(t);vec2 o=c0+(hash2(vec2(s,k))-.5)*vec2(6.,4.);
          float l=length(p-o);ring+=sin((l-t*2.6)*16.)*exp(-abs(l-t*2.6)*5.)*(1.-t);}
        vec2 uv=at.xy/at.w+n*vec2(.022,.05)+ring*.006;
        vec3 seen=clamp(texture2D(tDiffuse,uv).rgb,0.,6.);
        float f=pow(1.-clamp((cameraPosition.y-wp.y)/far,0.,1.),2.);
        vec3 c=mix(vec3(.05,.12,.24),seen*vec3(.92,.95,1.08),mix(.4,.92,f));
        c+=vec3(.8,.75,1.)*pow(max(ring,0.),2.)*.12;
        // Light of the crystals on the bottom, near the shore
        float shore=length((p-c0)*vec2(.86,1.));
        c+=vec3(.12,.42,.5)*smoothstep(3.2,4.9,shore)*(.35+.3*cracks(p*1.7+n*.8));
        gl_FragColor=vec4(c,1.);}`,
    },
  })
  water.rotateX(-Math.PI / 2)
  water.scale.set(1 / 0.86, 1, 1)
  water.position.set(POND.x, POND.level, POND.z)
  const { uniforms } = water.material as ShaderMaterial
  uniforms.time = time
  const reflect = water.onBeforeRender.bind(water)
  water.onBeforeRender = (...args) => {
    for (const o of unseen) o.visible = false
    reflect(...args)
    for (const o of unseen) o.visible = true
  }
  return water
}

/**
 * Petals, stems, caps and crystals. `part` in the geometry says which colours of the palette it
 * takes, and `uv.y` goes from the heart (0), that gives light, to the edge (1).
 */
function soft(palette: string[], glow: number, move = ''): ShaderMaterial {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { time, palette: { value: palette.map((c) => new Color(c)) } },
    vertexShader: `attribute float part;uniform float time;varying float k;varying float id;varying vec2 at;varying vec3 n,wp;
    void main(){k=part;at=uv;id=fract(float(gl_InstanceID)*.618);vec3 p=position;${move}
      vec4 w=instanceMatrix*vec4(p,1.);n=normalize(mat3(instanceMatrix)*normal);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float time;uniform vec3 palette[${palette.length}];varying float k;varying float id;varying vec2 at;varying vec3 n,wp;${NOISE}${AIR}
    void main(){vec3 e=wp-cameraPosition;float d=length(e);vec3 v=e/d,m=normalize(n);if(dot(m,v)>0.)m=-m;
      int i=int(k+.5)*2;vec3 heart=palette[i],edge=palette[i+1];
      float t=clamp(at.y,0.,1.);vec3 c=mix(heart,edge,smoothstep(0.,.9,t));
      if(k<.5)c*=.88+.12*sin(at.x*46.);
      float front=.5+.55*max(dot(m,normalize(vec3(.4,.6,.7))),0.);
      float rim=pow(1.-max(dot(m,-v),0.),2.5);
      vec3 lit=c*front+mix(vec3(.9,.45,.7),vec3(.35,.4,.9),.5+.5*m.y)*rim*.35;
      float beat=.85+.15*sin(time*.8+id*30.);
      if(k<.5)lit+=heart*pow(1.-t,1.6)*${glow.toFixed(2)}*beat;
      if(k>1.5)lit+=heart*${glow.toFixed(2)}*beat;
      gl_FragColor=vec4(mix(lit,air(v.y),1.-exp(-pow(d*.03,2.))),1.);}`,
  })
}

/** Marks every vertex of a geometry with its place in the palette */
function part<T extends BufferGeometry>(geometry: T, value: number): T {
  const count = geometry.attributes.position.count
  geometry.setAttribute('part', new Float32BufferAttribute(new Array<number>(count).fill(value), 1))
  return geometry
}

function merge(parts: BufferGeometry[]): BufferGeometry {
  const geometry = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return geometry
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

/** One petal that rises from the origin: `open` is how far it leans out, 0 to 1.6 */
function petal(
  quality: Quality,
  long: number,
  wide: number,
  open: number,
  turn: number,
): BufferGeometry {
  const geometry = new PlaneGeometry(1, 1, pick(quality, 2, 4), pick(quality, 6, 9))
  const at = geometry.attributes.position
  const uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const x = uv.getX(i) - 0.5
    const t = uv.getY(i)
    const w = wide * Math.pow(Math.sin(Math.PI * (0.06 + 0.93 * Math.pow(t, 0.8))), 0.75)
    // Leans out from the base, and the tip curls back up
    const lean = open * (1.15 - 0.45 * t)
    const cup = 4 * x * x * w * 0.32
    at.setXYZ(
      i,
      x * w,
      Math.cos(lean) * t * long + cup * Math.sin(lean),
      0.05 + Math.sin(lean) * t * long - cup * Math.cos(lean),
    )
  }
  geometry.rotateY(turn)
  geometry.computeVertexNormals()
  return part(geometry, 0)
}

/** x, z, height of the stem, size of the flower, turn, how far it bows */
const FLOWERS: [number, number, number, number, number, number][] = [
  [7.6, -10.6, 3.4, 2.1, -0.7, 0.62],
  [-6.2, -9.2, 2.3, 1.35, 0.5, 0.6],
  [-9.6, -13, 4.2, 2, 0.6, 0.55],
  [10.4, -4.2, 2.6, 1.5, -1.2, 0.6],
  [-9.4, -2.4, 2.4, 1.4, 1.3, 0.55],
  [14, -14, 5, 2.4, -0.7, 0.5],
  [-3.4, -17, 4, 2, 0.1, 0.5],
  [-16, -8, 4.6, 2.2, 1.1, 0.5],
  [16, -2, 3.8, 1.9, -1.4, 0.5],
  [4.2, -20, 5, 2.4, -0.1, 0.45],
  [-12, 1.6, 2.6, 1.5, 1.6, 0.6],
  // Small ones near the subject
  [-3.1, -2.6, 0.4, 0.34, 0.6, 0.35],
  [-3.7, -3.4, 0.62, 0.42, 0.3, 0.4],
  [-4.4, -2.4, 0.34, 0.3, 0.9, 0.3],
  [4.3, -1.6, 0.42, 0.36, -0.8, 0.35],
  [4.9, -2.3, 0.6, 0.42, -0.5, 0.4],
  [-2.3, -4.6, 0.4, 0.32, 0.2, 0.3],
  [5.9, -0.8, 0.4, 0.34, -1, 0.35],
  [-5.6, -0.9, 0.44, 0.36, 1, 0.35],
]

function flowers(quality: Quality): InstancedMesh[] {
  const petals: BufferGeometry[] = []
  for (const [count, long, wide, open, from] of [
    [8, 1, 0.56, 1.32, 0],
    [7, 0.92, 0.5, 0.88, 0.4],
    [5, 0.72, 0.42, 0.45, 0.2],
  ]) {
    for (let i = 0; i < count; i++) {
      petals.push(petal(quality, long, wide, open, from + (i / count) * Math.PI * 2))
    }
  }
  const heart = part(new SphereGeometry(0.13, 14, 10).translate(0, 0.16, 0), 2)
  const sway = `p.xz*=1.+.03*sin(time*.6+id*20.);`
  const heads = new InstancedMesh(
    merge([...petals, heart]),
    soft(['#ffc27a', '#f0589c', '#2f7a68', '#2f7a68', '#ffe08a', '#ffe08a'], 0.55, sway),
    FLOWERS.length,
  )
  // A stem of height 1 that bows at the top; it is scaled in height only
  const stems: BufferGeometry[] = []
  const tip = new Vector3()
  const ends = FLOWERS.map(([x, z, tall, size, turn, bow]) => {
    const y = height(x, z)
    const out = tall * bow * 0.45
    const at = (t: number) =>
      new Vector3(
        x + Math.sin(turn) * out * t * t * t,
        y - 0.1 + tall * (t - 0.12 * t * t * t),
        z + Math.cos(turn) * out * t * t * t,
      )
    const curve = new CatmullRomCurve3([at(0), at(0.35), at(0.7), at(1)])
    stems.push(part(new TubeGeometry(curve, 14, 0.02 + size * 0.032, 7), 1))
    return at(1)
  })
  const stalks = new InstancedMesh(
    merge(stems),
    soft(['#2f7a68', '#2f7a68', '#1f5a5a', '#4aa07a'], 0),
    1,
  )
  place(stalks, 1, () => {})
  place(heads, FLOWERS.length, (o, i) => {
    const [, , , size, turn, bow] = FLOWERS[i]
    tip.copy(ends[i])
    o.position.copy(tip)
    o.rotation.set(bow * 1.35, turn, 0)
    o.scale.setScalar(size)
  })
  return [heads, stalks]
}

/** Arched stems with bells of light, like lilies of the valley */
function lanterns(quality: Quality): InstancedMesh {
  const curve = new CatmullRomCurve3(
    [
      [0, -0.05, 0],
      [0.02, 0.5, 0],
      [0.14, 0.85, 0],
      [0.42, 1, 0],
      [0.72, 0.92, 0],
      [0.92, 0.72, 0],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
  )
  const parts: BufferGeometry[] = [part(new TubeGeometry(curve, 24, 0.014, 6), 1)]
  const outline = [
    [0.004, 0],
    [0.036, -0.008],
    [0.06, -0.04],
    [0.066, -0.08],
    [0.076, -0.115],
    [0.1, -0.138],
  ].map(([x, y]) => new Vector2(x, y))
  for (let i = 0; i < 6; i++) {
    const p = curve.getPoint(0.5 + i * 0.1)
    const s = 1.35 - i * 0.12
    const bell = new LatheGeometry(outline, pick(quality, 14, 20))
    const uv = bell.attributes.uv
    // The light is inside, at the top of the bell
    for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.034, uv.getY(k))
    bell.scale(s, s, s).translate(p.x, p.y - 0.02, i % 2 ? 0.03 : -0.03)
    const light = new SphereGeometry(0.024 * s, 8, 6)
    light.translate(p.x, p.y - 0.02 - 0.125 * s, i % 2 ? 0.03 : -0.03)
    parts.push(part(bell, 0), part(light, 2))
  }
  const plants: [number, number, number, number][] = [
    [-5.4, -5.6, 3.1, -0.3],
    [-7.4, -7.2, 4, 0.2],
    [7, -5.4, 2.7, 3.5],
    [10.8, -8, 4.2, 3.2],
    [-1.6, -13.4, 4, 0.1],
    [-12, -6, 4.4, -0.5],
    [8.6, -0.8, 2.6, 4],
    [-7.8, 0, 2.4, -0.9],
    [2, -16.5, 4.6, 3],
  ]
  const mesh = new InstancedMesh(
    merge(parts),
    soft(['#ffe6b0', '#b48cf0', '#2f7a68', '#4aa07a', '#fff0c0', '#fff0c0'], 0.75),
    plants.length,
  )
  place(mesh, plants.length, (o, i) => {
    const [x, z, size, turn] = plants[i]
    o.position.set(x, height(x, z), z)
    o.rotation.y = turn
    o.scale.setScalar(size)
  })
  return mesh
}

/** Pearly mushrooms in small families */
function mushrooms(quality: Quality): InstancedMesh {
  const spin = pick(quality, 18, 26)
  const lathe = (points: number[][]) =>
    new LatheGeometry(
      points.map(([x, y]) => new Vector2(x, y)),
      spin,
    )
  const cap: number[][] = []
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.54 * (1 - i / 10)
    cap.push([Math.sin(a) * 0.4, 0.6 + Math.cos(a) * 0.4])
  }
  const geometry = merge([
    part(
      lathe([
        [0.12, -0.1],
        [0.08, 0.2],
        [0.07, 0.6],
      ]),
      1,
    ),
    part(lathe(cap.reverse()), 0),
    part(
      lathe([
        [0.06, 0.62],
        [0.25, 0.6],
        [0.39, 0.56],
      ]),
      2,
    ),
  ])
  const families: Triple[] = [
    [-3.6, -6.6, 1.5],
    [6.9, -2.6, 1.2],
    [-6.7, -3.6, 1.3],
    [11, -12, 3.2],
    [-11, -9.6, 2.8],
    [-5.6, -13.4, 2.6],
    [8.6, -16, 3.4],
  ]
  const mesh = new InstancedMesh(
    geometry,
    soft(['#8ad8f0', '#7a5cd8', '#e8d0f0', '#b898d8', '#9af0ff', '#9af0ff'], 0.35),
    families.length * 4,
  )
  place(mesh, families.length * 4, (o, i) => {
    const [fx, fz, size] = families[Math.floor(i / 4)]
    const k = i % 4
    const s = size * [1, 0.62, 0.45, 0.32][k]
    const x = fx + (k ? Math.cos(k * 2.2 + fx) * size * 0.62 : 0)
    const z = fz + (k ? Math.sin(k * 2.2 + fx) * size * 0.62 : 0)
    o.position.set(x, height(x, z) - 0.03, z)
    o.rotation.set((rnd(i, 3) - 0.5) * 0.2, rnd(i, 4) * 6, (rnd(i, 5) - 0.5) * 0.3)
    o.scale.set(s, s * (0.9 + rnd(i, 6) * 0.5), s)
  })
  return mesh
}

/** Crystals that grow on the shore of the pond */
function crystals(): InstancedMesh {
  const body = new CylinderGeometry(0.16, 0.2, 1, 6, 1).translate(0, 0.4, 0).toNonIndexed()
  const top = new ConeGeometry(0.16, 0.34, 6, 1).translate(0, 1.07, 0).toNonIndexed()
  const geometry = merge([body, top])
  geometry.computeVertexNormals()
  const groups: [number, number][] = [
    [2.35, 1.1],
    [2.8, 0.7],
    [0.42, 1.25],
    [-0.25, 0.8],
    [3.5, 1.3],
    [4.3, 1.5],
    [5.4, 1.4],
  ]
  const each = 6
  const mesh = new InstancedMesh(
    geometry,
    new ShaderMaterial({
      uniforms: { time },
      vertexShader: `varying vec3 n,wp;varying float y,id;void main(){y=position.y;id=fract(float(gl_InstanceID)*.618);vec4 w=instanceMatrix*vec4(position,1.);wp=w.xyz;n=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform float time;varying vec3 n,wp;varying float y,id;${NOISE}${AIR}void main(){vec3 e=wp-cameraPosition;float d=length(e);vec3 v=e/d,m=normalize(n);
        float f=pow(1.-max(dot(m,-v),0.),2.);vec3 r=reflect(v,m);
        vec3 c=mix(vec3(.1,.5,.62),vec3(.62,.3,.8),smoothstep(0.,1.1,y+id*.5-.2));
        c*=.35+.9*pow(.5+.5*dot(r,normalize(vec3(.3,.6,.7))),2.);
        c+=vec3(.3,.8,.95)*(1.-smoothstep(-.1,.7,y))*(.5+.12*sin(time*.7+id*20.));c+=vec3(1.,.8,1.)*f*.5;
        c+=vec3(1.4)*pow(max(dot(r,normalize(vec3(.4,.6,.6))),0.),30.);
        gl_FragColor=vec4(mix(c,air(v.y),1.-exp(-pow(d*.03,2.))),1.);}`,
    }),
    groups.length * each,
  )
  place(mesh, groups.length * each, (o, i) => {
    const [angle, size] = groups[Math.floor(i / each)]
    const k = i % each
    const x = POND.x + (Math.cos(angle) * (POND.radius + 0.1)) / 0.86 + (rnd(i, 1) - 0.5) * size
    const z = POND.z - Math.sin(angle) * (POND.radius + 0.1) + (rnd(i, 2) - 0.5) * size * 0.7
    const s = size * (k ? 0.35 + rnd(i, 3) * 0.45 : 1.15)
    o.position.set(x, Math.max(height(x, z), POND.level) - 0.12, z)
    o.rotation.set((rnd(i, 4) - 0.5) * 0.9, rnd(i, 5) * 6, (rnd(i, 6) - 0.5) * 0.9)
    o.scale.set(s, s, s)
  })
  return mesh
}

/** Short soft grass, with a tiny star of a flower here and there */
function grass(quality: Quality): Mesh {
  const count = pick(quality, 14000, 34000)
  const blade = new PlaneGeometry(pick(quality, 0.062, 0.042), 0.24, 1, 2).translate(0, 0.12, 0)
  const at = blade.attributes.position
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) * (1 - at.getY(i) / 0.26))
  const geometry = new InstancedBufferGeometry()
  geometry.setIndex(blade.index)
  geometry.setAttribute('position', at)
  const off = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const r = Math.pow(Math.random(), 1.3) * 18
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    const y = height(x, z)
    // Under the water it would be seen through it
    off.set([x, y < POND.level ? -5 : y - 0.02, z, Math.random()], i * 4)
  }
  geometry.setAttribute('off', new InstancedBufferAttribute(off, 4))
  geometry.instanceCount = count
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { time, closeness },
      vertexShader: `attribute vec4 off;uniform float time;varying float y;varying float k;varying float ds;varying float sh;varying vec2 g;${NOISE}${PARTING}
      void main(){y=position.y/.24;k=off.w;float a=off.w*40.;float near=smoothstep(.3,1.9,length(off.xz));
        vec3 p=position;p.y*=(.5+off.w*.8)*mix(.28,1.,near)*mix(1.,.55,smoothstep(1.8,4.5,off.z));p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
        float w=noise(off.xz*.5+time*vec2(.4,.2));p.xz+=vec2(.8,.35)*y*y*(w-.35)*.16;g=off.xz;
        sh=smoothstep(.1,1.7,length(off.xz-vec2(-.35,-.25)));
        vec4 v=viewMatrix*vec4(p*parting(off.xz)+off.xyz,1.);ds=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying float y,k,ds,sh;varying vec2 g;${NOISE}void main(){
        float patchy=smoothstep(.3,.7,noise(g*.7));
        vec3 c=mix(vec3(.012,.06,.075),mix(vec3(.05,.27,.23),vec3(.2,.2,.42),patchy),y);
        c=mix(c,vec3(.5,.32,.62),y*y*step(.93,k)*.8);c*=mix(.4,1.1,sh);
        c=mix(c,vec3(.34,.12,.3),1.-exp(-pow(ds*.03,2.)));gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Petals that fall slowly, turning, all around but in front of the camera */
function petals(quality: Quality): InstancedMesh {
  const count = pick(quality, 46, 80)
  const geometry = new PlaneGeometry(1, 1.35, 2, 4)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const t = at.getY(i) / 1.35 + 0.5
    const x = at.getX(i) * Math.pow(Math.sin(Math.PI * (0.1 + t * 0.82)), 0.7)
    at.setXYZ(i, x, at.getY(i), x * x * 0.7 + (t - 0.5) * (t - 0.5) * 0.8)
  }
  const spot = new Float32Array(count * 4)
  for (let i = 0; i < spot.length; i++) spot[i] = rnd(i, 121)
  geometry.setAttribute('spot', new InstancedBufferAttribute(spot, 4))
  const mesh = new InstancedMesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { time },
      vertexShader: `attribute vec4 spot;uniform float time;varying float y;varying float k;
      mat2 spin(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
      void main(){y=uv.y;k=spot.w;float t=fract(spot.x+time*(.022+spot.y*.02));float size=.045+.05*spot.z;
        vec3 p=position*size*smoothstep(0.,.06,t)*(1.-smoothstep(.94,1.,t));p.yz=spin(time*(.7+spot.y)+spot.x*40.)*p.yz;p.xy=spin(time*.5+spot.w*40.)*p.xy;
        float a=3.1416*(.86+spot.z*1.28),r=1.5+spot.w*8.;
        p+=vec3(cos(a)*r+sin(time*.7+spot.y*30.)*.4+(t-.5)*1.8,4.4-t*4.5,sin(a)*r+cos(time*.6+spot.x*30.)*.3);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying float y;varying float k;void main(){gl_FragColor=vec4(mix(vec3(1.,.55,.62),vec3(.85,.2,.45),y)*(.75+.35*k),1.);}`,
    }),
    count,
  )
  place(mesh, count, () => {})
  return mesh
}

/** A glade at nightfall, with flowers that keep the light of the day */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#a05c8e',
    density: 0.024,
    hemi: ['#f2dcff', '#3a4a70', 1.05],
    key: ['#fff0ea', 2.1, [2.8, 5, 5]],
    env: 0.35,
    points: [['#ffb0d8', 7, [2.8, 1.6, -2.2]]],
  })
  const ground = terrain(
    quality,
    height,
    '#1f4a48',
    `diffuseColor.rgb*=.6+.8*fbm(wp.xz*1.6);
      float shore=(1.-smoothstep(${(POND.level - 0.02).toFixed(2)},${(POND.level + 0.12).toFixed(2)},wp.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.22,.34),shore);`,
  )
  const lawn = grass(quality)
  const water = pond(quality, [ground, lawn])
  scene.add(
    dusk(),
    ground,
    lawn,
    water,
    ...flowers(quality),
    lanterns(quality),
    mushrooms(quality),
    crystals(),
    petals(quality),
    particles(quality, {
      count: 170,
      color: '#ffe0a0',
      color2: '#ffa0d8',
      size: 6,
      spread: 8,
      height: 3.6,
      speed: 0.12,
      sway: 0.6,
      inner: 1.1,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.38, dispose: () => water.dispose() })
}

export default create
