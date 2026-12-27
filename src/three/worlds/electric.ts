import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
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
  rocks,
  terrain,
  time,
} from './kit'
import type { Triple } from './kit'

const height = hills(2.6, 0.09, 0.3, 3, 20)

const COIL = { x: 3.4, z: -24 }
/** The middle of the ring at the top of the coil */
const CROWN: Triple = [COIL.x, height(COIL.x, COIL.z) + 5.55, COIL.z]

/** Clouds lit from inside by slow, soft lightning, over a strip of dusk */
function storm(): Mesh {
  const mesh = new Mesh(
    new SphereGeometry(90, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float time;${NOISE}
      // Swells for a second and fades for three: never a flash
      float swell(float period,float shift){float t=fract(time/period+shift)*period;return smoothstep(0.,.9,t)*(1.-smoothstep(1.,4.2,t));}
      float cell(vec3 v,float a,float h,float wide){vec3 c=normalize(vec3(sin(a),h,-cos(a)));float q=acos(clamp(dot(v,c),-1.,1.));return exp(-q*q*wide);}
      void main(){vec3 v=normalize(d);float h=max(v.y,0.);
        vec2 uv=v.xz/(h+.16);
        float big=fbm(uv*.62+vec2(time*.010,0.)+fbm(uv*1.1-time*.006)*.8);
        float small=fbm(uv*1.9+big*1.6-vec2(time*.02,0.));
        float n=big*.68+small*.42;
        vec3 dusk=mix(vec3(.93,.44,.20),vec3(.30,.22,.34),smoothstep(0.,.085,h));
        dusk=mix(dusk,vec3(.05,.10,.20),smoothstep(.05,.24,h));
        vec3 dark=mix(vec3(.030,.052,.105),vec3(.012,.02,.05),smoothstep(.1,.5,h));
        vec3 light=mix(vec3(.44,.25,.24),vec3(.115,.17,.29),smoothstep(.02,.15,h));
        float body=smoothstep(.32,.62,n);
        vec3 c=mix(light,dark,smoothstep(.40,.72,n));
        c=mix(dusk,c,body*smoothstep(.012,.10,h+n*.03));
        float inside=smoothstep(.30,.62,n)*(.35+1.1*small);
        float flash=cell(v,-.62,.20,26.)*swell(11.,.1)+cell(v,.50,.17,34.)*swell(13.,.45)+cell(v,1.35,.2,20.)*swell(9.,.7)+cell(v,-1.45,.17,22.)*swell(12.,.85);
        c+=vec3(.42,.50,1.)*flash*inside*.8;
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  // After the ground, so that what is hidden costs nothing
  mesh.renderOrder = 1
  return mesh
}

/** Reeds with charged tips: a wave of light leaves the coil and crosses the plain */
function reeds(quality: Quality): Mesh {
  const count = pick(quality, 19000, 40000)
  const blade = new PlaneGeometry(pick(quality, 0.05, 0.036), 0.42, 1, 3).translate(0, 0.21, 0)
  const at = blade.attributes.position
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) * (1 - at.getY(i) / 0.44))
  const geometry = new InstancedBufferGeometry()
  geometry.setIndex(blade.index)
  geometry.setAttribute('position', at)
  const off = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    // Tufts, not a lawn
    // Some more on the side of the camera, which looks at that ground from close by
    const front = i % 4 === 0
    const angle = Math.random() * Math.PI * (front ? 1 : 2)
    const r = front ? 2 + Math.sqrt(Math.random()) * 8 : 0.9 + Math.pow(Math.random(), 1.4) * 20
    const tuft = 0.32 * Math.random()
    const around = Math.random() * 7
    const step = 0.55
    const cx = Math.round((Math.cos(angle) * r) / step)
    const cz = Math.round((Math.sin(angle) * r) / step)
    const loose = rnd(cx, cz) < 0.45 ? 1.5 : 1
    const x = (cx + rnd(cx, cz + 7) - 0.5) * step + Math.cos(around) * tuft * loose
    const z = (cz + rnd(cx + 7, cz) - 0.5) * step + Math.sin(around) * tuft * loose
    off.set([x, height(x, z) - 0.02, z, Math.random()], i * 4)
  }
  geometry.setAttribute('off', new InstancedBufferAttribute(off, 4))
  geometry.instanceCount = count
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { time, closeness },
      vertexShader: `attribute vec4 off;uniform float time;varying float y,k,ds,sh,charge;${NOISE}${PARTING}
      void main(){y=position.y/.42;k=off.w;float a=off.w*40.;float away=length(off.xz);float near=smoothstep(.7,2.3,away);
        float patchy=noise(off.xz*.38+5.);
        vec3 p=position;p.y*=(.4+off.w*.9)*mix(.35,1.,near)*(.55+patchy*.9);p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
        float w=noise(off.xz*.35+time*vec2(1.1,.3));
        p.xz+=(vec2(1.,.25)*(w*.42+.02)+vec2(cos(a*3.),sin(a*3.))*.13)*y*y;
        float d=length(off.xz-vec2(${COIL.x},${COIL.z}.));
        float wave=fract(d*.052-time*.075);charge=smoothstep(.72,.93,wave)*(1.-smoothstep(.93,1.,wave))*(.35+.9*noise(off.xz*1.3+time*.4));
        sh=smoothstep(.5,1.7,length(off.xz-vec2(-.35,-.2)));
        vec4 v=viewMatrix*vec4(p*parting(off.xz)+off.xyz,1.);ds=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying float y,k,ds,sh,charge;void main(){
        vec3 c=mix(vec3(.018,.030,.027),mix(vec3(.055,.15,.13),vec3(.24,.25,.13),k*k),y*(.4+.6*y));c*=mix(.4,1.1,sh);
        c+=vec3(.16,.62,1.)*charge*y*y*.95;
        c=mix(c,vec3(.115,.135,.205),1.-exp(-pow(ds*.027,2.)));gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

const UP = new Vector3(0, 1, 0)

/** Straight bars, each one a matrix: a whole power line is one draw call */
class Bars {
  readonly matrices: Matrix4[] = []

  add(a: Triple, b: Triple, thick: number): void {
    const from = new Vector3(...a)
    const way = new Vector3(...b).sub(from)
    const long = way.length()
    this.matrices.push(
      new Matrix4().compose(
        from.addScaledVector(way, 0.5),
        new Quaternion().setFromUnitVectors(UP, way.normalize()),
        new Vector3(thick, long, thick),
      ),
    )
  }

  /** Four legs that get closer, with crossed bars between them */
  mast(
    at: Triple,
    turn: number,
    tall: number,
    wide: number,
    top: number,
    floors: number,
    thick: number,
  ) {
    const [x, y, z] = at
    const corner = (floor: number, side: number): Triple => {
      const t = floor / floors
      const half = wide + (top - wide) * (1 - (1 - t) ** 1.5)
      const a = turn + Math.PI / 4 + (side * Math.PI) / 2
      return [x + Math.cos(a) * half, y + tall * t, z + Math.sin(a) * half]
    }
    for (let f = 0; f < floors; f++) {
      for (let s = 0; s < 4; s++) {
        this.add(corner(f, s), corner(f + 1, s), thick * 1.5)
        this.add(corner(f, s), corner(f + 1, s + 1), thick)
        this.add(corner(f, s + 1), corner(f + 1, s), thick)
        this.add(corner(f + 1, s), corner(f + 1, s + 1), thick)
      }
    }
  }

  mesh(material: MeshStandardMaterial): InstancedMesh {
    const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, this.matrices.length)
    this.matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
    return mesh
  }
}

/** Two lines of pylons that meet at the coil. x, z and height. */
const LINES: Triple[][] = [
  [
    [-33, 5, 10],
    [-17.5, -9.5, 9.6],
    [-9.5, -31, 9.6],
    [-6, -54, 9.6],
  ],
  [
    [34, 3, 10],
    [18, -11, 9.4],
    [21, -36, 9.6],
  ],
]
const ARMS = [
  [0.7, 2.5],
  [0.86, 1.9],
] as const

/** Ends of the arms of a pylon, where the wires hang */
function hooks([x, z, tall]: Triple, turn: number): Triple[] {
  const y = height(x, z)
  return ARMS.flatMap(([up, reach]) =>
    [-1, 1].map((side): Triple => [
      x + Math.cos(turn) * reach * side,
      y + tall * up - 0.45,
      z + Math.sin(turn) * reach * side,
    ]),
  )
}

function powerLines(bars: Bars): BufferGeometry {
  const wires: BufferGeometry[] = []
  const wire = (a: Triple, b: Triple, sag: number) => {
    const steps = 18
    const sides = 4
    const at: number[] = []
    const along: number[] = []
    const index: number[] = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const mix = (k: 0 | 1 | 2) => a[k] + (b[k] - a[k]) * t
      const y = mix(1) - 4 * sag * t * (1 - t)
      for (let j = 0; j < sides; j++) {
        const w = (j / sides) * Math.PI * 2
        at.push(mix(0) + Math.cos(w) * 0.028, y + Math.sin(w) * 0.028, mix(2) + Math.cos(w) * 0.028)
        along.push(t)
        const k = i * sides + j
        const n = i * sides + ((j + 1) % sides)
        if (i < steps) index.push(k, n, k + sides, n, n + sides, k + sides)
      }
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
    geometry.setAttribute('along', new BufferAttribute(new Float32Array(along), 1))
    geometry.setIndex(index)
    wires.push(geometry)
  }
  for (const line of LINES) {
    let before: Triple[] | null = null
    line.forEach((post, i) => {
      const [x, z, tall] = post
      const next = line[i + 1] ?? line[i - 1]
      const turn = Math.atan2(next[1] - z, next[0] - x) + Math.PI / 2
      const y = height(x, z)
      bars.mast([x, y - 0.2, z], turn, tall + 0.2, 1.25, 0.16, 7, 0.06)
      const ends = hooks(post, turn)
      for (const [e, [up, reach]] of ARMS.entries()) {
        for (const side of [-1, 1]) {
          const tip: Triple = [
            x + Math.cos(turn) * reach * side,
            y + tall * up,
            z + Math.sin(turn) * reach * side,
          ]
          bars.add([x, y + tall * up, z], tip, 0.1)
          bars.add([x, y + tall * (up + 0.075), z], tip, 0.06)
          // The insulator
          bars.add(tip, ends[e * 2 + (side + 1) / 2], 0.09)
        }
      }
      // Turns can swap the sides, and then the wires would cross
      const swap = before && i > 0 && gap(before[0], ends[0]) > gap(before[0], ends[1])
      const now = swap ? [ends[1], ends[0], ends[3], ends[2]] : ends
      if (before) for (const [k, from] of before.entries()) wire(from, now[k], 1.3)
      if (i === 1) for (const k of [0, 1]) wire(now[k], CROWN, 1.1)
      before = now
    })
  }
  const all = mergeGeometries(wires)
  for (const w of wires) w.dispose()
  return all
}

const gap = (a: Triple, b: Triple) => Math.hypot(a[0] - b[0], a[2] - b[2])

/** A giant coil on a lattice, with its ring on top */
function coil(bars: Bars): Group {
  const y = height(COIL.x, COIL.z)
  const group = new Group()
  group.position.set(COIL.x, y, COIL.z)
  bars.mast([COIL.x, y - 0.2, COIL.z], 0.3, 1.7, 1.7, 1.2, 1, 0.11)
  const steel = new MeshStandardMaterial({ color: '#8d97a8', roughness: 0.32, metalness: 0.85 })
  const copper = new MeshStandardMaterial({ color: '#d98248', roughness: 0.38, metalness: 0.75 })
  // The winding: its ridges are only in the shader
  copper.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float up;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nup=position.y;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float up;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float ridge=abs(fract(up*9.)-.5)*2.;diffuseColor.rgb*=.35+.9*ridge;
        totalEmissiveRadiance+=vec3(.10,.28,.6)*smoothstep(2.4,5.,up)*.5;`,
      )
  }
  copper.customProgramCacheKey = () => 'electric winding'
  const ring = (radius: number, tube: number, at: number) =>
    new TorusGeometry(radius, tube, 12, 40).rotateX(Math.PI / 2).translate(0, at, 0)
  const disc = (top: number, bottom: number, tall: number, at: number) =>
    new CylinderGeometry(top, bottom, tall, 24).translate(0, at, 0)
  const join = (parts: BufferGeometry[], material: MeshStandardMaterial) => {
    group.add(new Mesh(mergeGeometries(parts), material))
    for (const part of parts) part.dispose()
  }
  join(
    [
      disc(1.35, 1.5, 0.22, 1.55),
      disc(0.62, 0.7, 0.18, 5.02),
      ring(1.28, 0.36, 5.55),
      ring(0.62, 0.17, 5.98),
      disc(1.15, 1.15, 0.1, 5.55),
      disc(0.05, 0.09, 1.1, 6.4),
      new SphereGeometry(0.17, 16, 12).translate(0, 6.98, 0),
    ],
    steel,
  )
  join(
    [
      disc(0.46, 0.52, 3.4, 3.3),
      ring(0.85, 0.075, 1.95),
      ring(0.97, 0.075, 2.12),
      ring(1.09, 0.075, 2.29),
      ring(1.21, 0.075, 2.46),
    ],
    copper,
  )
  return group
}

/** Soft arcs leaving the ring. Each one is born, wanders and fades in some seconds. */
function arcs(): Mesh {
  const count = 11
  const steps = 36
  const at: number[] = []
  const ends: number[] = []
  const index: number[] = []
  const [x, y, z] = CROWN
  for (let a = 0; a < count; a++) {
    const turn = (a / count) * Math.PI * 2 + rnd(a, 1)
    const reach = 1.5 + rnd(a, 2) * 2
    const end = [
      x + Math.cos(turn) * (1.4 + reach),
      y + (rnd(a, 3) - 0.62) * 3.4,
      z + Math.sin(turn) * (1.4 + reach),
    ]
    for (let i = 0; i <= steps; i++) {
      for (const side of [-1, 1]) {
        at.push(i / steps, side, a)
        ends.push(...end, turn)
      }
      const k = (a * (steps + 1) + i) * 2
      if (i < steps) index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  geometry.setAttribute('end', new BufferAttribute(new Float32Array(ends), 4))
  geometry.setIndex(index)
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: {
        time,
        crown: { value: new Vector3(...CROWN) },
        color: { value: new Color('#8fb6ff') },
      },
      vertexShader: `attribute vec4 end;uniform float time;uniform vec3 crown;varying vec2 q;varying float life;${NOISE}
      vec3 path(float t){float s=position.z*13.7;vec3 a=crown+vec3(cos(end.w),0.,sin(end.w))*1.62;
        vec3 p=mix(a,end.xyz,t);p.y+=sin(t*3.1416)*.5;float w=sin(t*3.1416)*.75+t*.35;
        float m=time*.8;
        vec3 n=vec3(noise(vec2(t*5.+s,m)),noise(vec2(t*5.+s+30.,m)),noise(vec2(t*5.+s+60.,m)))-.5;
        vec3 f=vec3(noise(vec2(t*17.+s,m*1.7)),noise(vec2(t*17.+s+30.,m*1.7)),noise(vec2(t*17.+s+60.,m*1.7)))-.5;
        return p+(n*1.5+f*.5)*w;}
      void main(){float t=position.x;q=vec2(t,position.y);
        vec4 a=projectionMatrix*viewMatrix*vec4(path(t),1.);vec4 b=projectionMatrix*viewMatrix*vec4(path(t+.02),1.);
        vec2 way=normalize((b.xy/b.w-a.xy/a.w)*vec2(1.78,1.)+1e-5);
        a.xy+=vec2(-way.y/1.78,way.x)*position.y*.30*projectionMatrix[1][1]*(1.-t*.6);
        life=pow(.5+.5*sin(time*.9+position.z*2.4),2.);gl_Position=a;}`,
      fragmentShader: `uniform vec3 color;varying vec2 q;varying float life;void main(){float d=min(abs(q.y),1.);
        float core=1.-smoothstep(.03,.13,d);float glow=pow(1.-d,3.);float fade=smoothstep(0.,.05,q.x)*(1.-smoothstep(.55,1.,q.x));
        gl_FragColor=vec4(mix(color*.55*glow,vec3(1.5,1.7,2.2),core),(core+glow*.5)*fade*life);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Light around the ring, always facing the camera */
function halo(): Mesh {
  const mesh = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { time, crown: { value: new Vector3(...CROWN) } },
      vertexShader: `uniform vec3 crown;varying vec2 q;void main(){q=position.xy*2.;vec4 v=viewMatrix*vec4(crown,1.);v.xy+=position.xy*11.;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float time;varying vec2 q;void main(){float d=length(q*vec2(1.,1.35));float a=pow(max(1.-d,0.),2.6);gl_FragColor=vec4(vec3(.22,.38,1.),a*(.50+.12*sin(time*.9)));}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** A high plain under a storm at dusk, with a giant coil that feeds from two power lines */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#5c6480',
    density: 0.017,
    hemi: ['#9fb4e0', '#1c2a30', 0.95],
    key: ['#fff0dc', 1.85, [3.5, 5, 5]],
    env: 0.35,
    points: [['#5a90ff', 16, [2.8, 1.8, -2.6]]],
  })
  const bars = new Bars()
  const wires = powerLines(bars)
  const tower = coil(bars)
  const iron = new MeshStandardMaterial({ color: '#39404f', roughness: 0.7, metalness: 0.3 })
  scene.add(
    storm(),
    terrain(
      quality,
      height,
      '#2f4038',
      `float d=length(wp.xz-vec2(${COIL.x},${COIL.z}.));diffuseColor.rgb*=(.3+.8*fbm(wp.xz*1.7))*(.55+.8*noise(wp.xz*vec2(38.,17.)));
      diffuseColor.rgb*=mix(.45,1.,smoothstep(.3,1.6,length(wp.xz)));
      totalEmissiveRadiance+=vec3(.03,.09,.22)*exp(-d*.24);`,
    ),
    reeds(quality),
    bars.mesh(iron),
    new Mesh(wires, new MeshStandardMaterial({ color: '#1a1f2b', roughness: 0.8 })),
    tower,
    halo(),
    arcs(),
    rocks({ count: 14, color: '#4a5262', min: 4.2, max: 16, size: 0.42, height }),
    particles(quality, {
      count: 170,
      color: '#7fb4ff',
      color2: '#fff0a0',
      size: 4,
      spread: 8,
      inner: 1,
      height: 3.6,
      speed: 0.35,
      sway: 0.35,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.3 })
}

export default create
