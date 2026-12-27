import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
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
import type { CreateWorld, Quality } from '../types'
import {
  NOISE,
  PARTING,
  base,
  closeness,
  fbm,
  finish,
  particles,
  pick,
  rnd,
  rocks,
  smooth,
  time,
} from './kit'
import type { Height, Triple } from './kit'

const SUN = new Vector3(0.75, 0.42, -0.8).normalize()
const SUN_GLSL = `vec3(${SUN.toArray()
  .map((n) => n.toFixed(4))
  .join(',')})`

/** Distance from the subject to the edge of its island: near behind it, far where the camera is */
const edge = (angle: number) =>
  5.4 +
  smooth(-0.35, 0.75, Math.sin(angle)) * 9.5 +
  (fbm(Math.cos(angle) * 2 + 5, Math.sin(angle) * 2) - 0.5) * 2.6

const height: Height = (x, z) => {
  const r = Math.hypot(x, z)
  const soft = (fbm(x * 0.4, z * 0.4) - 0.45) * 0.5 * smooth(1.6, 5, r)
  const round = smooth(0.72, 1.02, r / edge(Math.atan2(z, x)))
  return Math.min(soft, 0.14) - round * round * 0.5
}

/** Blue sky with a bank of tall clouds all around */
function heaven(): Mesh {
  const mesh = new Mesh(
    new SphereGeometry(95, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float time;${NOISE}
      float heap(vec2 p,float h,float top){return fbm(p)*1.15+(top-h)*5.2-.55;}
      void main(){vec3 v=normalize(d);float h=v.y;float a=atan(v.x,-v.z);
        vec3 c=mix(vec3(.50,.74,.90),vec3(.115,.36,.72),smoothstep(0.,.20,h));c=mix(c,vec3(.03,.13,.42),smoothstep(.15,.7,h));
        float q=acos(clamp(dot(v,${SUN_GLSL}),-1.,1.));
        c+=vec3(1.,.86,.62)*(exp(-q*4.)*.42+(1.-smoothstep(.035,.045,q))*2.);
        float wisp=fbm(vec2(a*3.,h*22.)+time*.004);c=mix(c,vec3(.80,.90,.98),smoothstep(.52,.85,wisp)*smoothstep(.08,.2,h)*.5);
        for(int i=0;i<2;i++){float k=float(i);
          float top=mix(.17,.085,k)*(.25+1.25*noise(vec2(a*mix(2.1,3.4,k)+k*31.+time*.0022,k*3.)));
          vec2 p=vec2(a*mix(11.,15.,k)+k*17.+time*.006,h*mix(13.,18.,k));
          float m=heap(p,h,top);float toSun=heap(p+vec2(.24,.30),h+.018,top);
          float light=clamp(.5+(m-toSun)*1.15,0.,1.);
          vec3 cloud=mix(vec3(.30,.47,.72),vec3(1.,.97,.92),light*light*.92);
          cloud=mix(cloud,vec3(.62,.80,.93),(1.-smoothstep(0.,.07,h))*mix(.75,.4,k));
          cloud*=mix(.72,1.,smoothstep(-1.2,.7,a));
          c=mix(c,cloud,smoothstep(0.,.16,m)*mix(.85,1.,k));}
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  // After the ground, so that what is hidden costs nothing
  mesh.renderOrder = 2
  return mesh
}

const SEA = -3.1

/** The top of the clouds under the islands, rolling slowly */
function cloudSea(quality: Quality): Mesh {
  const segments = pick(quality, 110, 170)
  const geometry = new PlaneGeometry(180, 180, segments, segments).rotateX(-Math.PI / 2)
  const at = geometry.attributes.position
  const spread = (v: number) => Math.sign(v) * 90 * Math.pow(Math.abs(v) / 90, 1.5)
  for (let i = 0; i < at.count; i++) at.setXYZ(i, spread(at.getX(i)), 0, spread(at.getZ(i)))
  const roll = `
    float puff(vec2 p){float n=abs(noise(p)*2.-1.);return sqrt(n*n+.035);}
    float roll(vec2 p){p+=vec2(time*.22,time*.06);float far=smoothstep(8.,45.,length(p));
      return (puff(p*.10)*1.35+puff(p*.23+7.)*.85+puff(p*.52-time*.012)*.42)*(.75+far*.7);}`
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms: { time },
      vertexShader: `uniform float time;varying vec3 wp;${NOISE}${roll}
      void main(){vec3 p=position;p.y=${SEA}+roll(p.xz)*1.15-.6;wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float time;varying vec3 wp;${NOISE}${roll}
      float full(vec2 p){return roll(p)*1.15+(puff(p*1.3+time*.03)*.16+(fbm(p*1.7)-.5)*.34)*(1.-smoothstep(14.,60.,length(p))*.7);}
      void main(){vec2 p=wp.xz;float far=length(cameraPosition-wp);float e=.12+far*.006;
        float h=full(p);vec3 n=normalize(vec3(h-full(p+vec2(e,0.)),e*1.3,h-full(p+vec2(0.,e))));
        float light=clamp(dot(n,${SUN_GLSL})*.62+.40,0.,1.);
        vec3 c=mix(vec3(.17,.34,.62),vec3(.98,.95,.93),smoothstep(.05,1.,light)*smoothstep(.2,2.5,h)*.93+.05);
        c*=mix(.74,1.,smoothstep(-34.,18.,wp.x));
        c=mix(c,vec3(.62,.80,.93),1.-exp(-pow(far*.0145,2.)));
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  return mesh
}

interface Island {
  at: Triple
  radius: number
  deep: number
  seed: number
  /** Where its water falls, in radians around it */
  water?: number
}

const ISLANDS: Island[] = [
  { at: [6.6, 2.6, -25], radius: 5.6, deep: 5.4, seed: 3, water: 2.05 },
  { at: [-11.5, 3.9, -33], radius: 5, deep: 5.4, seed: 11, water: 1.2 },
  { at: [-17.5, 1.7, -10.5], radius: 4.2, deep: 4.6, seed: 23, water: 0.75 },
  { at: [18, 2.5, -7.5], radius: 4.6, deep: 5, seed: 31, water: 2.5 },
  { at: [-3.6, 6.2, -52], radius: 3.6, deep: 4.6, seed: 41 },
  { at: [25, 5.5, -34], radius: 5, deep: 6, seed: 53, water: 1.9 },
  { at: [-31, 6, -26], radius: 5, deep: 6, seed: 61 },
  { at: [1.2, 1.1, -16.5], radius: 1.1, deep: 1.5, seed: 71 },
  { at: [-6.8, 0.6, -13.5], radius: 0.8, deep: 1.2, seed: 83 },
]

const outline = ({ radius, seed }: Island, a: number) =>
  radius * (0.72 + 0.56 * fbm(Math.cos(a) * 1.3 + seed, Math.sin(a) * 1.3 + seed))

/** Height of the ground of an island over its own level */
const bump = ({ radius, seed }: Island, x: number, z: number) =>
  (0.35 + fbm(x * 0.35 + seed, z * 0.35)) *
  radius *
  0.34 *
  (1 - smooth(0.1, 1, Math.hypot(x, z) / radius))

/** A grassy top, a rim, and a root of rock that gets thin downwards. `own` is that of the subject. */
function island(shape: Island, own = false): BufferGeometry {
  const { at, radius, deep, seed } = shape
  const sides = own ? 96 : 40
  const inner = own ? 22 : 9
  const outer = own ? 12 : 14
  const position: number[] = []
  const index: number[] = []
  for (let i = 0; i <= inner + outer; i++) {
    const top = Math.min(1, i / inner)
    const down = Math.max(0, i - inner) / outer
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2
      const rim = own ? edge(a) : outline(shape, a)
      const rough = 0.8 + 0.5 * fbm(Math.cos(a) * 3 + seed, Math.sin(a) * 3 + down * 5)
      const r =
        down === 0
          ? rim * top
          : rim * (1 - down) ** 0.72 * (1.05 - down * 0.25) * (rough * 0.45 + 0.6)
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      const spikes = fbm(Math.cos(a) * 4 + seed, Math.sin(a) * 4) * 0.7 + 0.55
      const ground = own ? height(x, z) : bump(shape, x, z)
      const y = down === 0 ? ground : -0.12 - down ** 0.85 * deep * spikes
      position.push(at[0] + x, at[1] + y, at[2] + z)
      const k = i * sides
      const next = (j + 1) % sides
      if (i < inner + outer) {
        index.push(k + j, k + next, k + sides + j, k + next, k + sides + next, k + sides + j)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  geometry.setAttribute(
    'level',
    new BufferAttribute(new Float32Array(position.length / 3).fill(at[1]), 1),
  )
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  if (radius > 0) geometry.computeBoundingSphere()
  return geometry
}

function earth(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.95 })
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float level;varying vec3 wp;varying float up;',
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nwp=transformed;up=wp.y-level;',
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 wp;varying float up;${NOISE}`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        float n=noise(wp.xz*1.3+wp.y);float s=wp.y*2.1+noise(wp.xz*.5)*2.;
        vec3 stone=mix(vec3(.19,.135,.13),vec3(.52,.36,.24),noise(vec2(s,3.))*.7+n*.3);
        stone*=.72+.5*noise(vec2((wp.x+wp.z)*2.4,wp.y*.8));
        vec3 grass=mix(vec3(.045,.13,.018),vec3(.17,.30,.045),n*.6+.4*noise(wp.xz*5.));
        float close=smoothstep(1.5,9.,length(cameraPosition.xz-wp.xz));
        grass*=mix(.35+.75*noise(wp.xz*vec2(75.,34.)+n*8.),1.,close)*mix(.55,1.,close);
        // Grass hangs over the rim
        float green=smoothstep(-.42,-.16,up+noise(vec2((wp.x-wp.z)*3.1,wp.x*1.7))*.45-.24)*smoothstep(-.35,.1,wn.y);
        diffuseColor.rgb=mix(stone,grass,green);
        vec3 dent=vec3(noise(wp.yz*2.6),noise(wp.xz*2.6),noise(wp.xy*2.6))-.5;
        normal=normalize(normal+(viewMatrix*vec4(dent,0.)).xyz*.7*(1.-green));
        diffuseColor.rgb*=mix(.5,1.,smoothstep(.25,1.6,length(wp.xz)));
        // Light that comes back from the clouds
        totalEmissiveRadiance+=stone*vec3(.30,.42,.62)*(1.-green)*(1.-smoothstep(-.8,.4,wn.y))*.9;`,
      )
  }
  material.customProgramCacheKey = () => 'flying earth'
  return material
}

/** Short grass that shows the wind going through it */
function meadow(quality: Quality): Mesh {
  const count = pick(quality, 17000, 36000)
  const blade = new PlaneGeometry(pick(quality, 0.045, 0.034), 0.25, 1, 2).translate(0, 0.125, 0)
  const at = blade.attributes.position
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) * (1 - at.getY(i) / 0.27))
  const geometry = new InstancedBufferGeometry()
  geometry.setIndex(blade.index)
  geometry.setAttribute('position', at)
  const off = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    // Two of three on the side of the camera, where the island is larger
    const angle = Math.random() * Math.PI * (i % 3 ? 1.2 : 2) - (i % 3 ? 0.31 : 0)
    const reach = Math.min(10, edge(angle) - 0.6)
    const r = 0.7 + Math.pow(Math.random(), 0.85) * reach
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    off.set([x, height(x, z) - 0.02, z, Math.random()], i * 4)
  }
  geometry.setAttribute('off', new InstancedBufferAttribute(off, 4))
  geometry.instanceCount = count
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { time, closeness },
      vertexShader: `attribute vec4 off;uniform float time;varying float y,k,sh,gust,near;varying vec2 at;${NOISE}${PARTING}
      void main(){y=position.y/.25;k=off.w;at=off.xz;float a=off.w*40.;float away=length(off.xz);
        vec3 p=position;p.y*=(.45+off.w*.8)*mix(.5,1.,smoothstep(.7,2.,away));p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
        gust=smoothstep(.45,.85,noise(vec2(dot(off.xz,vec2(.8,.6))*.42-time*1.25,dot(off.xz,vec2(-.6,.8))*.22+time*.1)));
        p.xz+=vec2(.8,.6)*y*y*(gust*.20+.03+.03*sin(time*5.+off.w*30.)*gust);p.y*=1.-gust*.28;
        sh=smoothstep(.5,1.7,length(off.xz-vec2(-.3,-.2)));
        near=smoothstep(1.5,7.5,length(cameraPosition.xz-off.xz));
        gl_Position=projectionMatrix*viewMatrix*vec4(p*parting(off.xz)+off.xyz,1.);}`,
      fragmentShader: `varying float y,k,sh,gust,near;varying vec2 at;${NOISE}void main(){
        vec3 tip=mix(vec3(.16,.42,.06),vec3(.42,.58,.10),k);
        vec3 c=mix(vec3(.03,.11,.015),tip,y);c+=vec3(.12,.17,.07)*gust*y;
        // White and yellow flowers, in patches
        float patchy=smoothstep(.55,.7,noise(at*.55+3.));
        c=mix(c,k>.5?vec3(.95,.95,1.):vec3(1.,.78,.20),step(.955,fract(k*57.))*patchy*step(.62,y));
        c*=mix(.4,1.08,sh)*mix(.55,1.,near);gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Round trees on the other islands */
function groves(): Mesh[] {
  const lumps = [
    [0, 0, 0, 1],
    [0.62, -0.18, 0.2, 0.66],
    [-0.55, -0.12, 0.3, 0.7],
    [0.05, 0.42, -0.25, 0.68],
    [-0.1, -0.2, -0.6, 0.64],
  ].map(([x, y, z, r]) => new SphereGeometry(r, 12, 9).translate(x, y, z))
  const crown = mergeGeometries(lumps)
  for (const lump of lumps) lump.dispose()
  const spots: [number, number, number, number][] = []
  for (const shape of ISLANDS) {
    const trees = shape.radius < 2 ? 1 : 7
    for (let i = 0; i < trees; i++) {
      const a = i * 2.4 + shape.seed
      const r = trees === 1 ? 0 : Math.sqrt((i + 0.6) / trees) * shape.radius * 0.62
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      const size = shape.radius < 2 ? 0.32 : (0.5 + rnd(i, shape.seed) * 0.5) * shape.radius * 0.17
      spots.push([shape.at[0] + x, shape.at[1] + bump(shape, x, z), shape.at[2] + z, size])
    }
  }
  const leaves = new InstancedMesh(
    crown,
    new MeshStandardMaterial({ color: '#4c8a35', roughness: 0.95 }),
    spots.length,
  )
  const trunks = new InstancedMesh(
    new CylinderGeometry(0.1, 0.2, 1.6, 6).translate(0, 0.6, 0),
    new MeshStandardMaterial({ color: '#6a4c38', roughness: 1 }),
    spots.length,
  )
  const place = new Object3D()
  spots.forEach(([x, y, z, size], i) => {
    place.rotation.y = i * 1.7
    place.scale.setScalar(size)
    place.position.set(x, y, z)
    place.updateMatrix()
    trunks.setMatrixAt(i, place.matrix)
    place.position.y += size * 1.75
    place.scale.y *= 0.9
    place.updateMatrix()
    leaves.setMatrixAt(i, place.matrix)
  })
  return [leaves, trunks]
}

/** Water that leaves the islands and turns into mist before the clouds */
function waterfalls(): Mesh {
  const strips = ISLANDS.filter((shape) => shape.water !== undefined).map((shape, i) => {
    const a = shape.water ?? 0
    const r = outline(shape, a) * 1.01
    const strip = new PlaneGeometry(1, 1, 6, 24)
    const count = strip.attributes.position.count
    const from = new Float32Array(count * 4)
    const way = new Float32Array(count * 3)
    for (let k = 0; k < count; k++) {
      from.set(
        [shape.at[0] + Math.cos(a) * r, shape.at[1], shape.at[2] + Math.sin(a) * r, i],
        k * 4,
      )
      way.set([Math.cos(a), Math.sin(a), shape.radius * 0.21], k * 3)
    }
    strip.setAttribute('from', new BufferAttribute(from, 4))
    strip.setAttribute('way', new BufferAttribute(way, 3))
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
      uniforms: { time },
      vertexShader: `attribute vec4 from;attribute vec3 way;varying vec3 q;void main(){q=vec3(uv,from.w);float down=1.-uv.y;
        float fall=from.y-(${SEA}+.4);vec3 side=vec3(-way.y,0.,way.x);
        vec3 p=from.xyz+side*position.x*way.z*(1.+down*down*1.5);
        p.xz+=way.xy*(sqrt(down)*.7+.14-position.x*position.x*way.z*.35);p.y+=.06-down*fall;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float time;varying vec3 q;${NOISE}void main(){float down=clamp(1.-q.y,0.,1.);
        float flow=sqrt(down)*5.-time*1.1;
        float n=noise(vec2(q.x*8.+q.z*7.,flow*1.6))*.55+noise(vec2(q.x*21.+q.z*3.,flow*3.4))*.45;
        float across=smoothstep(0.,.22,q.x+(n-.5)*.2*down)*smoothstep(0.,.22,1.-q.x+(n-.5)*.2*down);
        float a=across*mix(.96,.35+.8*n,smoothstep(0.,.55,down))*(1.-smoothstep(.62,1.,down))*smoothstep(0.,.05,down+(n-.5)*.03);
        gl_FragColor=vec4(mix(vec3(.42,.68,.88),vec3(1.),smoothstep(.25,.75,n+down*.15)),a);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Two flocks going round, all in the vertex shader */
function birds(): Mesh {
  const each = 9
  const at: number[] = []
  const bird: number[] = []
  const triangles: Triple[][] = [
    [
      [0, 0, 0.34],
      [0.07, 0, -0.1],
      [-0.07, 0, -0.1],
    ],
    [
      [0.07, 0, -0.1],
      [0, 0, -0.38],
      [-0.07, 0, -0.1],
    ],
    [
      [0.02, 0, 0.17],
      [0.42, 0, 0.15],
      [0.03, 0, -0.16],
    ],
    [
      [0.42, 0, 0.15],
      [0.42, 0, -0.1],
      [0.03, 0, -0.16],
    ],
    [
      [0.42, 0, 0.15],
      [0.92, 0, -0.18],
      [0.42, 0, -0.1],
    ],
  ]
  for (let i = 0; i < each * 2; i++) {
    for (const [t, triangle] of triangles.entries()) {
      for (const mirror of t < 2 ? [1] : [1, -1]) {
        for (const [x, y, z] of triangle) {
          at.push(x * mirror, y, z)
          bird.push(i % each, Math.floor(i / each))
        }
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  geometry.setAttribute('bird', new BufferAttribute(new Float32Array(bird), 2))
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { time },
      vertexShader: `attribute vec2 bird;uniform float time;varying float tip;
      void main(){float flock=bird.y,n=bird.x;float row=floor((n+1.)/2.),side=mod(n,2.)*2.-1.;
        float way=flock<.5?1.:-1.;float radius=flock<.5?21.:15.;
        float a=time*.085*way+flock*2.6-row*.05*way;
        float r=radius+side*row*.85+sin(time*.5+n)*.25;
        vec3 c=vec3(sin(a)*r,(flock<.5?6.1:4.3)+sin(a*2.+flock)*.9+sin(time*.7+n*2.)*.18,-24.+cos(a)*r*.62);
        float beat=sin(time*(5.2+flock)+n*1.3)*smoothstep(-.4,.5,sin(time*.6+n*.5+flock));
        vec3 p=position;float w=abs(p.x);p.y+=w*beat*.62-w*w*beat*.18+w*.10;tip=w;
        vec2 f=normalize(vec2(cos(a)*r,-sin(a)*r*.62))*way;
        p=vec3(p.x*f.y+p.z*f.x,p.y,-p.x*f.x+p.z*f.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(p*(flock<.5?1.7:1.25)+c,1.);}`,
      fragmentShader: `varying float tip;void main(){gl_FragColor=vec4(mix(vec3(.93,.95,1.),vec3(.10,.14,.22),smoothstep(.62,.8,tip)),1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** The top of a floating island, over a sea of clouds with more islands and their waterfalls */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#a9cfe8',
    density: 0.0125,
    hemi: ['#d4ebff', '#6f8f86', 1.05],
    key: ['#fff2d8', 2.7, [3.6, 5, 4]],
    env: 0.25,
  })
  const own = island({ at: [0, 0, 0], radius: 8, deep: 7, seed: 1 }, true)
  const parts = [own, ...ISLANDS.map((shape) => island(shape))]
  const land = new Mesh(mergeGeometries(parts), earth())
  for (const part of parts) part.dispose()
  land.receiveShadow = true
  scene.add(
    heaven(),
    cloudSea(quality),
    land,
    meadow(quality),
    ...groves(),
    waterfalls(),
    birds(),
    rocks({ count: 8, color: '#9a9a94', min: 3, max: 4.6, size: 0.26, height }),
    particles(quality, {
      count: 130,
      color: '#ffffff',
      color2: '#ffe9a8',
      size: 3.6,
      spread: 8,
      inner: 0.8,
      height: 4,
      speed: 0.25,
      sway: 1,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.25 })
}

export default create
