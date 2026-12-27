import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Points,
  Quaternion,
  ShaderMaterial,
  Shape,
  TorusGeometry,
  Vector3,
} from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { CreateWorld, Quality } from '../types'
import { NOISE, base, finish, particles, pick, pixels, rnd, sky, time } from './kit'
import type { Triple } from './kit'

type Uniforms = Record<string, { value: unknown }>

/** Adds GLSL to a standard material. `move` runs where the vertex has not been placed yet. */
function dress(
  material: MeshStandardMaterial,
  patch: string,
  {
    uniforms = {},
    pars = '',
    head = '',
    turn = '',
    move = '',
  }: {
    uniforms?: Uniforms
    pars?: string
    head?: string
    turn?: string
    move?: string
  } = {},
) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { time }, uniforms)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 wp;uniform float time;${head}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${turn}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${move}`)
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
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 wp;uniform float time;${NOISE}${pars}`,
      )
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${patch}`)
  }
  material.customProgramCacheKey = () => `steel ${pars} ${patch} ${head} ${turn} ${move}`
  return material
}

/** The furnace: the only warm light of the place */
const FIRE = { x: 4.4, y: 3.3, z: -24.5, radius: 3.6 }
const WARM = `vec3 toFire=vec3(${FIRE.x},${FIRE.y},${FIRE.z})-wp;`

/** Brushed plates with a blurred mirror on them */
function floor(quality: Quality): Reflector {
  const size = pick(quality, 640, 1024)
  const mirror = new Reflector(new PlaneGeometry(120, 120), {
    textureWidth: size,
    textureHeight: size,
    multisample: 0,
    clipBias: 0.002,
  })
  const own = mirror.material as ShaderMaterial
  const { textureMatrix } = own.uniforms
  own.dispose()
  mirror.material = dress(
    new MeshStandardMaterial({ color: '#5c6875', roughness: 0.45, metalness: 0.55 }),
    `
    vec2 p=wp.xz;vec3 v=normalize(cameraPosition-wp);float far=length(cameraPosition-wp);
    vec2 tile=p/vec2(2.2,1.6);tile.x+=.5*mod(floor(tile.y),2.);vec2 id=floor(tile),f=fract(tile);
    float own=hash(id+3.);bool flip=hash(id+9.)>.5;
    vec2 e=min(f,1.-f)*vec2(2.2,1.6);float seam=min(e.x,e.y);float aa=.004+far*.0012;
    float close=1.-smoothstep(9.,30.,far);float gap=(1.-smoothstep(.012,.012+aa,seam))*close;
    float lip=smoothstep(.012,.03,seam)*(1.-smoothstep(.03,.055+aa,seam));
    vec2 c=abs(f-.5)*vec2(2.2,1.6)-vec2(.98,.68);float rivet=1.-smoothstep(.026,.034+aa,length(c));
    vec2 g=flip?p.yx:p;float sharp=1.-smoothstep(3.,16.,far);
    float brush=noise(g*vec2(3.,150.))*.6+noise(g*vec2(9.,320.))*.4;brush=mix(.5,brush,sharp);
    float worn=fbm(p*.55+own*4.);float oil=smoothstep(.52,.72,fbm(p*.34+11.));
    diffuseColor.rgb=mix(vec3(.045,.056,.072),vec3(.105,.122,.145),own*.45+worn*.6)*(.75+brush*.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.021,.03),oil*.8);
    diffuseColor.rgb*=1.-gap*.85;diffuseColor.rgb+=(vec3(.05)*lip+vec3(.07)*rivet)*close;
    float shade=mix(.35,1.,smoothstep(.2,1.5,length(p)));diffuseColor.rgb*=shade;
    roughnessFactor=mix(.52,.3,oil);
    vec4 m=mirrorMatrix*vec4(p.x,-p.y,0.,1.);vec2 uv=m.xy/m.w;
    vec2 smear=(flip?vec2(.0026,.0016):vec2(.0010,.0048))*mix(1.,.4,oil);
    uv+=(brush-.5)*smear*1.5+(own-.5)*vec2(.004,.003);
    vec3 seen=vec3(0.);for(int i=-3;i<=3;i++){float k=float(i);seen+=texture2D(mirrorMap,uv+smear*k*.8).rgb*(1.-abs(k)*.2);}
    seen=min(seen/4.6,vec3(2.2));
    float fresnel=mix(.30,.50,oil)+.5*pow(1.-clamp(v.y,0.,1.),4.);
    totalEmissiveRadiance+=seen*fresnel*(.7+brush*.5)*(1.-gap)*mix(.7,1.,shade);`,
    {
      uniforms: {
        mirrorMap: { value: mirror.getRenderTarget().texture },
        mirrorMatrix: textureMatrix,
      },
      pars: 'uniform sampler2D mirrorMap;uniform mat4 mirrorMatrix;',
    },
  )
  mirror.receiveShadow = true
  mirror.rotateX(-Math.PI / 2)
  return mirror
}

interface Gear {
  at: Triple
  /** Its radius comes from here: they all have teeth of the same size, or they would not fit */
  teeth: number
  /** Turn around the vertical axis */
  yaw: number
  phase: number
  /** Radians per second */
  speed: number
}

const SIZE = 0.172
const PACE = 1.9

/** The next gear of a train, touching the previous one in a direction */
function after(from: Gear, angle: number, teeth: number, back = 0): Gear {
  const gap = (from.teeth + teeth) * SIZE
  const across = Math.cos(angle) * gap
  const step = (Math.PI * 2) / teeth
  // A tooth of one in front of a gap of the other
  const seen = ((angle - from.phase) * from.teeth) / (Math.PI * 2)
  return {
    at: [
      from.at[0] + across * Math.cos(from.yaw) + back * Math.sin(from.yaw),
      from.at[1] + Math.sin(angle) * gap,
      from.at[2] - across * Math.sin(from.yaw) + back * Math.cos(from.yaw),
    ],
    teeth,
    yaw: from.yaw,
    phase: angle + Math.PI - (0.5 - seen) * step,
    speed: (-from.speed * from.teeth) / teeth,
  }
}

function train(): Gear[] {
  const start = (at: Triple, teeth: number, yaw: number, way: number): Gear => ({
    at,
    teeth,
    yaw,
    phase: 0,
    speed: (way * PACE) / teeth,
  })
  // In front of the furnace
  const main = start([4.4, 3.2, -20], 27, 0, 1)
  const second = after(main, 2.62, 15)
  const third = after(second, 3.5, 21)
  const fourth = after(main, -0.42, 13)
  // On both sides, for the cameras that look there
  const left = start([-13.5, 2.6, -5.5], 23, 1.05, -1)
  const right = start([14.5, 3.4, -5], 25, -1.05, 1)
  return [
    main,
    second,
    third,
    fourth,
    left,
    after(left, 0.62, 14),
    after(left, 2.5, 17),
    right,
    after(right, 2.75, 13),
    after(right, 0.35, 18),
  ]
}

function gearShape(teeth: number): BufferGeometry {
  const radius = teeth * SIZE
  const outline = new Shape()
  const step = (Math.PI * 2) / teeth
  const inner = radius - 0.2
  const outer = radius + 0.19
  for (let i = 0; i < teeth; i++) {
    const corners = [
      [inner, -0.31],
      [outer, -0.15],
      [outer, 0.15],
      [inner, 0.31],
    ]
    for (const [k, [r, turn]] of corners.entries()) {
      const a = (i + turn) * step
      if (i === 0 && k === 0) outline.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else outline.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
  }
  outline.closePath()
  // Windows between the spokes
  const spokes = teeth > 18 ? 6 : 5
  const from = radius * 0.34
  const to = radius * 0.76
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2
    const wide = Math.PI / spokes
    const thin = 0.2 / from + 0.04
    const thinOut = 0.2 / to + 0.02
    const hole = new Path()
    hole.absarc(0, 0, to, a - wide + thinOut, a + wide - thinOut, false)
    hole.absarc(0, 0, from, a + wide - thin, a - wide + thin, true)
    hole.closePath()
    outline.holes.push(hole)
  }
  const depth = 0.55
  const parts: BufferGeometry[] = [
    new ExtrudeGeometry(outline, {
      depth,
      curveSegments: 10,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 1,
    }).translate(0, 0, -depth / 2),
    new TorusGeometry(radius * 0.855, 0.09, 5, 48).translate(0, 0, depth / 2 + 0.05).toNonIndexed(),
    new CylinderGeometry(radius * 0.2, radius * 0.24, depth + 0.5, 28)
      .rotateX(Math.PI / 2)
      .toNonIndexed(),
    new CylinderGeometry(radius * 0.09, radius * 0.09, depth + 0.8, 6)
      .rotateX(Math.PI / 2)
      .toNonIndexed(),
  ]
  const whole = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return whole
}

/** All the gears in one draw call: the vertex shader turns each one around its axis */
function gears(): Mesh {
  const parts = train().map(({ at, teeth, yaw, phase, speed }, i) => {
    const part = gearShape(teeth)
    const count = part.attributes.position.count
    const center = new Float32Array(count * 4)
    const spin = new Float32Array(count * 3)
    for (let k = 0; k < count; k++) {
      center.set([...at, yaw], k * 4)
      spin.set([phase, speed, i], k * 3)
    }
    part.setAttribute('center', new BufferAttribute(center, 4))
    part.setAttribute('spin', new BufferAttribute(spin, 3))
    return part
  })
  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  const mesh = new Mesh(
    geometry,
    dress(
      new MeshStandardMaterial({ color: '#8a94a0', roughness: 0.42, metalness: 0.7 }),
      `
      float r=length(vGear.xy);float ring=noise(vec2(r*34.,vGear.z))*.6+noise(vec2(r*90.,3.))*.4;
      float wear=fbm(vGear.xy*1.1+vGear.w*7.);
      vec3 paint=vGear.w<.5||mod(vGear.w,3.)<.5?vec3(.185,.15,.12):vec3(.105,.13,.165);
      diffuseColor.rgb=paint*(.62+ring*.5)*(.7+wear*.6);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.085,.04),smoothstep(.55,.8,wear)*.6);
      roughnessFactor=.34+wear*.3;
      ${WARM}float d=length(toFire);vec3 wn=inverseTransformDirection(normal,viewMatrix);
      float facing=pow(max(1.-abs(dot(normal,normalize(vViewPosition))),0.),2.);
      totalEmissiveRadiance+=vec3(1.,.36,.08)*exp(-d*.17)*(.02+max(dot(wn,toFire/d),0.)*1.9+facing*.5);`,
      {
        head: 'attribute vec4 center;attribute vec3 spin;varying vec4 vGear;',
        pars: 'varying vec4 vGear;',
        turn: `float ga=spin.x+time*spin.y;mat2 gr=mat2(cos(ga),sin(ga),-sin(ga),cos(ga));mat2 gy=mat2(cos(center.w),-sin(center.w),sin(center.w),cos(center.w));
          objectNormal.xy=gr*objectNormal.xy;objectNormal.xz=gy*objectNormal.xz;`,
        move: `vGear=vec4(position,spin.z);transformed.xy=gr*transformed.xy;transformed.xz=gy*transformed.xz;transformed+=center.xyz;`,
      },
    ),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Melted metal turning slowly behind the bars of the furnace */
function fire(): Mesh {
  const mesh = new Mesh(
    new CircleGeometry(FIRE.radius, 48),
    new ShaderMaterial({
      uniforms: { time },
      vertexShader: `varying vec2 q;void main(){q=position.xy/${FIRE.radius};gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float time;varying vec2 q;${NOISE}void main(){float r=length(q);float a=atan(q.y,q.x);
        vec2 p=q*2.4+vec2(sin(time*.10),-time*.16);float n=fbm(p+fbm(p*1.4-time*.07)*1.2);
        vec3 c=mix(vec3(.75,.10,.012),vec3(1.9,.72,.14),smoothstep(.25,.72,n));c=mix(c,vec3(2.3,1.55,.65),smoothstep(.60,.84,n)*.8);
        c*=mix(1.05,.35,smoothstep(.45,1.,r));gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.position.set(FIRE.x, FIRE.y, FIRE.z)
  return mesh
}

/** Warm haze in front of the furnace and light on the steam. Always faces the camera. */
function glow(): Mesh {
  const mesh = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { time, at: { value: new Vector3(FIRE.x, FIRE.y, FIRE.z + 3) } },
      vertexShader: `uniform vec3 at;varying vec2 q;void main(){q=position.xy*2.;vec4 v=viewMatrix*vec4(at,1.);v.xy+=position.xy*vec2(22.,17.);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float time;varying vec2 q;${NOISE}void main(){float a=pow(max(1.-length(q),0.),2.2);
        float n=.6+.7*noise(q*3.+vec2(0.,-time*.18));gl_FragColor=vec4(1.,.38,.10,a*n*.26);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Sparks that jump, fall and bounce once on the floor */
function sparks(quality: Quality): Points {
  const count = pick(quality, 260, 520)
  const seed = new Float32Array(count * 4)
  const from = new Float32Array(count * 3)
  const spots: Triple[] = [
    [8.6, 1.7, -19.4],
    [6.4, 4.6, -7.5],
    [-9.4, 4.4, -9.6],
  ]
  for (let i = 0; i < count; i++) {
    seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4)
    from.set(spots[i % 5 < 3 ? 1 : i % 5 === 3 ? 0 : 2], i * 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(from, 3))
  geometry.setAttribute('seed', new BufferAttribute(seed, 4))
  const points = new Points(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { time, pixels },
      vertexShader: `attribute vec4 seed;uniform float time,pixels;varying float life;
      void main(){float span=1.5+seed.w*1.1;float t=fract(time/span*.62+seed.x);float s=t*span;
        float a=seed.y*6.2832;float v=.35+seed.z*1.5;vec3 p=position;
        p.xz+=vec2(cos(a),sin(a))*v*s;
        float up=.6+seed.w*1.9;float y=p.y+up*s-3.6*s*s;
        // Time to reach the floor, and a smaller jump after it
        float hit=(up+sqrt(up*up+14.4*p.y))/7.2;
        if(s>hit){float q=s-hit;y=max(0.,(1.1+seed.z)*q-3.6*q*q);}
        p.y=y+.02;life=(1.-smoothstep(.55,1.,t))*smoothstep(0.,.03,t);
        vec4 e=viewMatrix*vec4(p,1.);gl_PointSize=(2.4+seed.z*3.2)*pixels*8./-e.z;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `varying float life;void main(){float d=length(gl_PointCoord-.5);float g=1.-smoothstep(.1,.5,d);
        gl_FragColor=vec4(mix(vec3(1.6,.35,.05),vec3(2.6,1.5,.6),life),g*life);}`,
    }),
  )
  points.frustumCulled = false
  return points
}

/** Everything that does not move: the furnace, tanks, pipes, chimneys and the ribs of the hall */
function hall(): BufferGeometry {
  const parts: BufferGeometry[] = []
  const add = (geometry: BufferGeometry, x: number, y: number, z: number) =>
    parts.push(
      geometry.index ? geometry.toNonIndexed().translate(x, y, z) : geometry.translate(x, y, z),
    )
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
    add(new BoxGeometry(w, h, d), x, y + h / 2, z)
  const tank = (r: number, h: number, x: number, z: number, y = 0, top = r) => {
    add(new CylinderGeometry(top, r, h, 28), x, y + h / 2, z)
    for (let k = 1; k < 4; k++) {
      const t = k / 4
      const at = r + (top - r) * t
      add(new CylinderGeometry(at + 0.07, at + 0.07, 0.16, 28), x, y + h * t, z)
    }
  }
  const pipe = (
    r: number,
    long: number,
    x: number,
    y: number,
    z: number,
    along: 'x' | 'z' = 'x',
  ) => {
    const tube = new CylinderGeometry(r, r, long, 14)
    add(along === 'x' ? tube.rotateZ(Math.PI / 2) : tube.rotateX(Math.PI / 2), x, y, z)
  }
  const { x, y, z, radius } = FIRE
  // The mouth of the furnace, and its body
  add(new TorusGeometry(radius + 0.25, 0.5, 8, 40), x, y, z)
  add(new TorusGeometry(radius + 1.1, 0.35, 6, 40), x, y, z - 0.3)
  tank(6.4, 11, x, z - 7.2, 0, 5)
  tank(2.2, 6, x, z - 7.2, 11, 1.7)
  tank(2.1, 7.4, -8.5, -31)
  tank(2.1, 7.4, -13.6, -31)
  tank(2.9, 9.5, -21.5, -30, 0, 2.3)
  tank(1, 15, -4.6, -39, 0, 0.75)
  tank(1, 17, -1, -43, 0, 0.75)
  tank(1.1, 16, 17, -36, 0, 0.8)
  tank(3, 8, 20, -28, 0, 2.6)
  tank(2.6, 7, -26, -14)
  tank(3, 8.5, 27, -13, 0, 2.4)
  for (const k of [0, 1, 2]) pipe(0.34 - k * 0.07, 30, -14, 2.2 + k * 1.25, -27.6 - k * 0.3)
  for (const k of [0, 1]) pipe(0.32 - k * 0.08, 30, -21, 5.2 + k * 0.9, -10, 'z')
  for (const k of [0, 1]) pipe(0.32 - k * 0.08, 30, 22, 5.6 + k * 0.9, -10, 'z')
  // The rest of the works, far away
  for (let i = 0; i < 34; i++) {
    const a = (i / 33 - 0.5) * 4.4
    const far = 44 + rnd(i, 2) * 14
    const [px, pz] = [Math.sin(a) * far, -Math.cos(a) * far]
    const tall = 3 + rnd(i, 4) * 6
    if (i % 3 === 0) tank(0.9, tall + 9, px, pz, 0, 0.65)
    else if (i % 3 === 1) box(5 + rnd(i, 6) * 6, tall, 5, px, 0, pz)
    else tank(2.6 + rnd(i, 7) * 1.6, tall, px, pz)
  }
  // Beds of the gears
  box(3.2, 0.9, 2.4, 4.4, 0, -21.6)
  box(1.1, 3.2, 1, 4.4, 0, -21.2)
  box(9, 0.6, 2, -5, 0, -21.6)
  box(1, 5, 0.9, -1.8, 0, -21.4)
  // A walkway behind
  box(34, 0.18, 1.5, -13, 5.1, -25.6)
  for (let i = 0; i < 12; i++) {
    box(0.09, 0.95, 0.09, -29 + i * 2.7, 5.28, -24.95)
    if (i % 3 === 0) box(0.22, 5.1, 0.22, -29 + i * 2.7, 0, -25.6)
  }
  box(32, 0.08, 0.08, -13.5, 6.15, -24.95)
  const whole = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return whole
}

/** Lattice ribs over the hall: straight bars in one draw call */
function ribs(material: MeshStandardMaterial): InstancedMesh {
  const bars: Matrix4[] = []
  const up = new Vector3(0, 1, 0)
  const bar = (a: Vector3, b: Vector3, thick: number) => {
    const way = b.clone().sub(a)
    const long = way.length()
    bars.push(
      new Matrix4().compose(
        a.clone().addScaledVector(way, 0.5),
        new Quaternion().setFromUnitVectors(up, way.normalize()),
        new Vector3(thick, long, thick),
      ),
    )
  }
  for (const z of [-1.5, -10, -18.5]) {
    const point = (i: number, wide: number, tall: number) => {
      const a = (i / 26) * Math.PI
      // Straight walls and a round roof
      const c = Math.cos(a)
      return new Vector3(Math.sign(c) * Math.abs(c) ** 0.55 * wide, Math.sin(a) ** 0.8 * tall, z)
    }
    for (let i = 0; i < 26; i++) {
      const [a, b] = [point(i, 11.6, 9.4), point(i + 1, 11.6, 9.4)]
      const [c, d] = [point(i, 12.7, 10.4), point(i + 1, 12.7, 10.4)]
      bar(a, b, 0.2)
      bar(c, d, 0.2)
      bar(a, d, 0.1)
      bar(b, d, 0.1)
    }
  }
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, bars.length)
  bars.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
  return mesh
}

/** An old foundry open to a cold sky: huge gears turn in front of the only furnace still lit */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#3a5265',
    density: 0.0185,
    hemi: ['#b9d3ea', '#3a332f', 0.85],
    key: ['#f3f6ff', 2.1, [-3, 5, 4.6]],
    env: 0.4,
    points: [['#ff8a3a', 11, [4.4, 2.6, -3]]],
  })
  const mirror = floor(quality)
  const iron = dress(
    new MeshStandardMaterial({ color: '#4a5866', roughness: 0.62, metalness: 0.45 }),
    `
    float n=fbm(vec2(wp.x+wp.z*.7,wp.y)*.8);float run=noise(vec2((wp.x-wp.z)*2.6,wp.y*.35));
    vec2 sheet=fract(vec2(wp.x+wp.z,wp.y)*vec2(.55,.7));float joint=smoothstep(0.,.03,min(sheet.x,sheet.y));
    diffuseColor.rgb*=(.55+n*.75)*mix(.55,1.,joint);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.095,.045),smoothstep(.5,.85,run*.6+n*.55)*.7);
    ${WARM}float d=length(toFire);vec3 wn=inverseTransformDirection(normal,viewMatrix);
    totalEmissiveRadiance+=vec3(1.,.36,.08)*exp(-d*.2)*(.12+max(dot(wn,toFire/d),0.)*.9);`,
  )
  const heaven = sky({
    top: '#0d1826',
    mid: '#25425a',
    low: '#4f6c80',
    sun: [-0.5, 0.2, -1],
    sunColor: '#cfe2f0',
    sunSize: 0.0001,
    halo: 0.22,
    clouds: 0.9,
    cloudColor: '#5c7385',
  })
  // After the hall, so that what is hidden costs nothing
  heaven.renderOrder = 1
  scene.add(
    heaven,
    mirror,
    new Mesh(hall(), iron),
    ribs(iron),
    fire(),
    gears(),
    glow(),
    sparks(quality),
    particles(quality, {
      count: 170,
      color: '#ff8a3c',
      color2: '#ffd9a0',
      size: 3.4,
      spread: 8,
      inner: 0.9,
      height: 4.5,
      speed: 0.4,
      sway: 0.5,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.3, dispose: () => mirror.dispose() })
}

export default create
