import {
  BackSide,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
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
import { NOISE, base, fbm, finish, hills, particles, pick, rnd, rocks, terrain, time } from './kit'
import type { Triple } from './kit'

const height = hills(2.4, 0.2, 0.35, 2.4, 11)
/** The dandelion: base of its stem, height, radius of the ball */
const CLOCK = { x: 4.3, z: -10.5, tall: 4, radius: 1.45 }

/** Linear colour of the air, by direction: the sun is behind and to the right. Plants fade into it. */
const AIR = /* glsl */ `
vec3 air(vec3 v){float g=max(dot(v,normalize(vec3(.42,.5,-1.))),0.);
  vec3 c=mix(vec3(.1,.22,.06),vec3(.025,.12,.06),smoothstep(-.05,.5,v.y));
  return c+vec3(.85,.74,.2)*pow(g,4.5)*.95;}
`

/** What an insect sees far away: only blurred leaves and circles of light */
function blur(): Mesh {
  const mesh = new Mesh(
    new SphereGeometry(90, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float time;${NOISE}${AIR}
      vec3 circles(vec2 p,float s,float keep){vec2 q=p*s,i=floor(q);vec3 c=vec3(0.);
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(x,y);vec2 h=hash2(g);
          float r=.28+.4*h.x;float l=length(g+.5+(h-.5)*.8+vec2(sin(time*.2+h.y*40.),cos(time*.17+h.x*40.))*.06-q);
          float on=step(keep,hash(g+5.))*(.6+.4*sin(time*(.3+h.x*.5)+h.y*30.));
          c+=mix(vec3(.5,.62,.1),vec3(.9,.85,.4),h.y)*on*(1.-smoothstep(r-.07,r,l))*(.55+.45*smoothstep(r-.25,r,l));}
        return c;}
      void main(){vec3 v=normalize(d);vec2 p=vec2(atan(v.x,-v.z),v.y);
        vec3 c=air(v);
        // Shapes of leaves, out of focus
        float n=noise(p*vec2(5.,2.4)+vec2(0.,1.))*.6+noise(p*vec2(11.,4.)+4.)*.4;
        c*=mix(.5,1.35,smoothstep(.25,.75,n));
        float sun=pow(max(dot(v,normalize(vec3(.42,.5,-1.))),0.),3.);
        c+=(circles(p,5.,.5)*.16+circles(p+3.,9.,.6)*.14)*(.25+sun*1.3);
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/**
 * Leaf matter: lit from the front by the key light and from behind by the sun, that shines through.
 * `uv.x` goes across the leaf (0.5 is the vein) and `uv.y` along it. `bend` moves `p` with the wind.
 */
function leaf(dark: string, light: string, bend: string, veins: number): ShaderMaterial {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      time,
      dark: { value: new Color(dark) },
      light: { value: new Color(light) },
    },
    vertexShader: `uniform float time;varying vec2 at;varying vec3 n,wp;varying float id;
    void main(){at=uv;id=fract(float(gl_InstanceID)*.618);mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vec3 p=w.xyz;
      ${bend}
      n=normalize(mat3(m)*normal);wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float time;uniform vec3 dark,light;varying vec2 at;varying vec3 n,wp;varying float id;${NOISE}${AIR}
    void main(){vec3 eye=wp-cameraPosition;float d=length(eye);vec3 v=eye/d;vec3 m=normalize(n);if(dot(m,v)>0.)m=-m;
      vec3 sun=normalize(vec3(.42,.5,-1.));
      float x=abs(at.x-.5)*2.;
      float vein=(1.-smoothstep(.02,.09,x));
      float side=smoothstep(.75,1.,abs(fract(at.y*${veins.toFixed(1)}-x*1.6)-.5)*2.);
      vec3 c=mix(dark,light,.3+.5*noise(vec2(at.x*7.+id*30.,at.y*9.))+.2*id);
      float front=.42+.6*max(dot(m,normalize(vec3(.4,.6,.7))),0.);
      float through=max(dot(-m,sun),0.)*.75+pow(max(dot(v,sun),0.),6.)*.8;
      vec3 lit=c*front;
      lit+=light*vec3(1.3,1.1,.4)*through*(1.-.55*vein-.3*side)*mix(.6,1.2,at.y);
      lit=mix(lit,lit*1.35+.02,vein*.6);
      lit*=mix(.45,1.,smoothstep(-.2,2.2,wp.y));
      vec3 h=normalize(normalize(vec3(.4,.6,.7))-v);lit+=vec3(.7,.8,.6)*pow(max(dot(m,h),0.),40.)*.25;
      gl_FragColor=vec4(mix(lit,air(v),1.-exp(-pow(d*.046,2.))),1.);}`,
  })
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

/** A strip folded along its vein that rises along y and falls towards z. `wide` is by length. */
function strip(rows: number, wide: (t: number) => number, fall: number, fold: number, across = 4) {
  const geometry = new PlaneGeometry(1, 1, across, rows)
  const at = geometry.attributes.position
  const uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const x = uv.getX(i) - 0.5
    const t = uv.getY(i)
    const bend = t * t * fall
    const w = wide(t)
    at.setXYZ(
      i,
      x * w,
      Math.sin(Math.min(bend, 2.4) + 1e-4) / Math.max(fall * t, 1e-2) + Math.abs(x) * w * fold,
      (1 - Math.cos(bend)) / Math.max(fall * t, 1e-2),
    )
    if (t === 0) at.setXYZ(i, x * w, 0, 0)
  }
  geometry.computeVertexNormals()
  return geometry
}

const wind = (much: number) =>
  `float k=uv.y*uv.y*${much.toFixed(2)};p.x+=sin(time*.7+w.z*.4+id*6.)*k;p.z+=cos(time*.55+w.x*.4+id*9.)*k*.6;`

/** Blades of grass as tall as towers, in front of each other until the air hides them */
function blades(quality: Quality): InstancedMesh {
  const count = pick(quality, 150, 230)
  const mesh = new InstancedMesh(
    strip(pick(quality, 10, 16), (t) => 0.075 * Math.pow(1 - t, 0.55) + 0.001, 1.25, 0.5),
    leaf('#17491a', '#76a838', wind(0.3), 0),
    count,
  )
  place(mesh, count, (o, i) => {
    const angle = Math.PI * (0.88 + rnd(i, 1) * 1.24)
    const r = 5 + Math.pow(rnd(i, 2), 0.8) * 21
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    const tall = 3.4 + rnd(i, 3) * 5 + r * 0.12
    o.position.set(x, height(x, z) - 0.1, z)
    o.rotation.set((rnd(i, 4) - 0.5) * 0.3, rnd(i, 5) * 6.28, (rnd(i, 6) - 0.5) * 0.35)
    o.scale.set(tall * (0.9 + rnd(i, 7) * 0.7), tall, tall)
    // Leaves the light and the dandelion in sight
    if (Math.hypot(x - CLOCK.x, z - CLOCK.z) < 2.4 || (z > CLOCK.z && Math.abs(x - 2.2) < 2.2)) {
      o.scale.multiplyScalar(0.3)
    }
  })
  return mesh
}

/** Fronds with their leaflets, in crowns */
function ferns(quality: Quality): InstancedMesh {
  const pairs = pick(quality, 15, 22)
  const leaflet = strip(3, (t) => 0.3 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)), 0.5, 0.3)
  const parts: BufferGeometry[] = []
  const o = new Object3D()
  const arc = (t: number) => new Vector3(0, Math.sin(t * 1.9) * 0.62, t * 0.95 - t * t * 0.16)
  for (let i = 1; i < pairs; i++) {
    const t = i / pairs
    const long = 0.27 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.8) + 0.02
    for (const side of [-1, 1]) {
      o.position.copy(arc(t))
      o.rotation.set(Math.PI / 2 - 0.25 - t * 0.4, side * (1.2 - t * 0.45), 0, 'YXZ')
      o.scale.setScalar(long)
      o.updateMatrix()
      parts.push(leaflet.clone().applyMatrix4(o.matrix))
    }
  }
  const stem = new CylinderGeometry(0.004, 0.012, 1, 5, 14, true)
  const at = stem.attributes.position
  for (let i = 0; i < at.count; i++) {
    const p = arc(at.getY(i) + 0.5)
    at.setXYZ(i, at.getX(i), p.y + at.getZ(i), p.z)
  }
  parts.push(stem)
  const geometry = mergeGeometries(parts)
  for (const part of [...parts, leaflet]) part.dispose()
  const plants: Triple[] = [
    [-5.2, -5.6, 3.6],
    [7.4, -4.6, 3.2],
    [-9.5, -9, 4.6],
    [0.6, -13, 4],
    [10.5, -11, 4.6],
    [-8.5, -0.6, 3],
    [10.4, 1, 3.2],
  ]
  const fronds = 8
  const mesh = new InstancedMesh(
    geometry,
    leaf('#1d5c1c', '#7fc23c', wind(0.05), 0),
    plants.length * fronds,
  )
  place(mesh, plants.length * fronds, (object, i) => {
    const [x, z, size] = plants[Math.floor(i / fronds)]
    object.position.set(x, height(x, z) - 0.05, z)
    object.rotation.set(rnd(i, 11) * 0.3 - 0.25, (i % fronds) * 0.785 + rnd(i, 12) * 0.5, 0)
    object.scale.setScalar(size * (0.75 + rnd(i, 13) * 0.4))
  })
  return mesh
}

/** Moss close to the eye: small sprouts that make the floor soft */
function moss(quality: Quality): InstancedMesh {
  const count = pick(quality, 4500, 10000)
  const mesh = new InstancedMesh(
    strip(3, (t) => 0.3 * Math.pow(Math.sin(Math.PI * (0.15 + t * 0.85)), 0.8) + 0.01, 1, 0.3, 2),
    leaf('#2f5a16', '#7da03a', '', 0),
    count,
  )
  let k = 0
  place(mesh, count, (o, i) => {
    let x: number
    let z: number
    // In patches, and none under the subject
    do {
      const angle = rnd(k, 101) * 6.283
      const r = 0.9 + Math.pow(rnd(k, 102), 1.2) * 8
      x = Math.cos(angle) * r
      z = Math.sin(angle) * r
    } while (fbm(x * 0.8 + 11, z * 0.8 + 3) < 0.45 && k++ < count * 6)
    k++
    const s = 0.045 + rnd(i, 103) * 0.065
    o.position.set(x, height(x, z) - 0.01, z)
    o.rotation.set(rnd(i, 104) * 0.8, rnd(i, 105) * 6.283, 0)
    o.scale.setScalar(s)
  })
  return mesh
}

/** Broad leaves near the ground: clover-like plants around the clearing */
const LEAVES: [number, number, number, number, number][] = [
  // x, z, size, turn, how far it lies down
  [-3.3, -2.5, 1.7, 0.7, 0.75],
  [-4.4, -1.5, 1.5, 1.9, 0.9],
  [3.7, -2.4, 1.6, -0.7, 0.8],
  [4.9, -1.2, 1.3, -1.7, 0.95],
  [-6.4, -4, 2.4, 0.4, 0.55],
  [6.4, -7, 2.6, -0.5, 0.5],
  [-2.4, -7.5, 2.3, 0.2, 0.6],
  [-6.6, 0.8, 1.6, 1.4, 0.8],
  [7.4, 1, 1.7, -1.4, 0.8],
  [2.2, -8, 1.9, 0.9, 0.7],
]

function broad(): InstancedMesh {
  const mesh = new InstancedMesh(
    strip(14, (t) => 0.8 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.9) + 0.012, 0.9, 0.28),
    leaf('#1c5f22', '#86c840', wind(0.06), 7),
    LEAVES.length,
  )
  place(mesh, LEAVES.length, (o, i) => {
    const [x, z, size, turn, down] = LEAVES[i]
    o.position.set(x, height(x, z) - 0.05, z)
    o.rotation.set(down, turn, 0)
    o.scale.setScalar(size)
  })
  return mesh
}

/** Drops of dew. Each one shows the light upside down, like a lens. */
function dew(quality: Quality): InstancedMesh {
  const count = pick(quality, 46, 80)
  const mesh = new InstancedMesh(
    new SphereGeometry(1, 20, 14),
    new ShaderMaterial({
      vertexShader: `varying vec3 n,wp;void main(){vec4 w=instanceMatrix*vec4(position,1.);wp=w.xyz;n=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 n,wp;${AIR}void main(){vec3 m=normalize(n),v=normalize(wp-cameraPosition);float f=pow(1.-max(dot(m,-v),0.),3.);
        vec3 t=refract(v,m,.72);t.y=-t.y;vec3 c=air(normalize(t))*mix(.45,2.1,(1.-smoothstep(-.7,.3,m.y)));
        c+=air(reflect(v,m))*f*1.6;c+=vec3(2.4,2.4,2.)*pow(max(dot(m,normalize(vec3(-.35,.75,.55))),0.),90.);
        c+=vec3(.9,.95,.6)*pow(max(dot(m,normalize(vec3(.3,-.75,.35))),0.),9.)*.55;gl_FragColor=vec4(c,1.);}`,
    }),
    count,
  )
  place(mesh, count, (o, i) => {
    const angle = Math.PI * (0.9 + rnd(i, 61) * 1.2)
    const r = 2.1 + rnd(i, 62) * 5
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    const s = i < 5 ? 0.16 + rnd(i, 63) * 0.12 : 0.025 + rnd(i, 63) * 0.06
    o.position.set(x, height(x, z) + s * 0.62, z)
    o.scale.set(s, s * 0.86, s)
  })
  return mesh
}

/** Parachute of a seed: fine hairs drawn on a square that opens towards y */
const HAIRS = /* glsl */ `
float hairs(vec2 p,float many){float r=length(p),a=atan(p.y,p.x)/6.2832*many;float k=hash(vec2(floor(a),many));
  float w=fwidth(p.x)*1.2+.012;float line=(1.-smoothstep(0.,w,abs(fract(a)-.5)/many*6.2832*r));
  return line*smoothstep(.62+.38*k,.5+.38*k,r)*smoothstep(0.,.08,r);}
`

/** The dandelion clock: a ball of seeds ready to go */
function dandelion(quality: Quality): Group {
  const group = new Group()
  const ground = height(CLOCK.x, CLOCK.z)
  const center = new Vector3(CLOCK.x, ground + CLOCK.tall, CLOCK.z)
  const stem = new CylinderGeometry(0.07, 0.11, CLOCK.tall, 10, 12, true)
  const at = stem.attributes.position
  for (let i = 0; i < at.count; i++) {
    const t = at.getY(i) / CLOCK.tall + 0.5
    at.setX(i, at.getX(i) + Math.sin(t * Math.PI) * 0.35)
  }
  stem.computeVertexNormals()
  const green = new MeshStandardMaterial({ color: '#7f9a48', roughness: 0.7 })
  const stalk = new Mesh(stem, green)
  stalk.position.set(CLOCK.x, ground + CLOCK.tall / 2, CLOCK.z)
  const heart = new Mesh(
    new SphereGeometry(0.2, 16, 12),
    new MeshStandardMaterial({ color: '#8a7a48', roughness: 1 }),
  )
  heart.position.copy(center)

  const count = pick(quality, 150, 240)
  const square = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 1, 0)
  const rod = new PlaneGeometry(0.012, 0.86).translate(0, 0.57, 0)
  // Marks the thread, which has no hairs drawn on it
  for (const [part, value] of [
    [square, 0],
    [rod, 1],
  ] as const) {
    const n = part.attributes.position.count
    part.setAttribute('rod', new Float32BufferAttribute(new Array<number>(n).fill(value), 1))
  }
  const seed = mergeGeometries([square, rod])
  square.dispose()
  rod.dispose()
  const ball = new InstancedMesh(
    seed,
    new ShaderMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `attribute float rod;varying float r;varying vec2 at;varying float lit;void main(){r=rod;at=uv*2.-1.;
        vec4 w=instanceMatrix*vec4(position,1.);vec3 o=normalize(mat3(instanceMatrix)*vec3(0.,1.,0.));
        lit=.55+.45*dot(o,normalize(vec3(.42,.5,-1.)));gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying float r;varying vec2 at;varying float lit;${NOISE}${HAIRS}
      void main(){float a=r>.5?.5:hairs(at,22.)*.8+.1*(1.-smoothstep(.2,1.,length(at)));
        gl_FragColor=vec4(mix(vec3(.62,.66,.48),vec3(1.25,1.2,.85),lit),a);}`,
    }),
    count,
  )
  const up = new Vector3(0, 1, 0)
  const out = new Vector3()
  place(ball, count, (o, i) => {
    const y = 1 - (2 * (i + 0.5)) / count
    const a = i * 2.39996
    const flat = Math.sqrt(1 - y * y)
    out.set(Math.cos(a) * flat, y, Math.sin(a) * flat)
    o.position.copy(center)
    o.quaternion.setFromUnitVectors(up, out)
    const s = CLOCK.radius * (0.94 + rnd(i, 71) * 0.1)
    o.scale.set(s * 0.42, s, s * 0.42)
  })
  ball.renderOrder = 1
  group.add(stalk, heart, ball)
  return group
}

/** Seeds that the wind carries across the clearing */
function seeds(quality: Quality): InstancedMesh {
  const count = pick(quality, 22, 38)
  const top = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0.42, 0)
  const cone = top.attributes.position
  const parts: BufferGeometry[] = [top]
  const kind: number[] = new Array<number>(cone.count).fill(0)
  for (const turn of [0, Math.PI / 2]) {
    const rod = new CylinderGeometry(0.008, 0.008, 0.9, 4, 1, true).rotateY(turn)
    const grain = new SphereGeometry(0.035, 6, 5).scale(1, 2.6, 1).translate(0, -0.5, 0)
    parts.push(rod, grain)
    kind.push(...new Array<number>(rod.attributes.position.count).fill(1))
    kind.push(...new Array<number>(grain.attributes.position.count).fill(2))
  }
  const geometry = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  geometry.setAttribute('kind', new Float32BufferAttribute(kind, 1))
  const spot = new Float32Array(count * 4)
  for (let i = 0; i < spot.length; i++) spot[i] = rnd(i, 81)
  geometry.setAttribute('spot', new InstancedBufferAttribute(spot, 4))
  const mesh = new InstancedMesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `attribute float kind;attribute vec4 spot;uniform float time;varying float k;varying vec2 at;varying float a;
      mat2 spin(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
      void main(){k=kind;at=uv*2.-1.;float t=fract(spot.x+time*(.012+spot.y*.012));vec3 p=position;
        if(kind<.5)p.y+=dot(at,at)*.13;
        p*=.2+.3*spot.w;p.yz=spin(sin(time*.6+spot.y*30.)*.35+.25)*p.yz;p.xy=spin(sin(time*.5+spot.z*30.)*.35)*p.xy;p.xz=spin(time*.2+spot.x*20.)*p.xz;
        // From the dandelion to the left, always behind the subject
        p+=vec3(mix(13.,-13.,t),.7+spot.z*3.4+sin(time*.35+spot.x*30.)*.35,-1.9-spot.w*8.-pow(abs(t-.5)*2.,2.)*-1.5);
        a=smoothstep(0.,.08,t)*(1.-smoothstep(.92,1.,t));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying float k;varying vec2 at;varying float a;${NOISE}${HAIRS}
      void main(){float o=k<.5?hairs(at,20.)*.9+.07*(1.-smoothstep(.2,1.,length(at))):k<1.5?.75:1.;
        gl_FragColor=vec4(k<1.5?vec3(1.15,1.15,.95):vec3(.2,.12,.05),o*a);}`,
    }),
    count,
  )
  place(mesh, count, () => {})
  mesh.renderOrder = 2
  return mesh
}

/** Slanted beams of light that come through the leaves */
function beams(): InstancedMesh {
  const count = 7
  const mesh = new InstancedMesh(
    new PlaneGeometry(1, 1).translate(0, 0.5, 0),
    new ShaderMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `varying vec2 at;varying float id;void main(){at=uv;id=float(gl_InstanceID);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 at;varying float id;uniform float time;void main(){float x=abs(at.x-.5)*2.;
        float a=pow(max(1.-x,0.),1.6)*smoothstep(0.,.35,at.y)*(1.-smoothstep(.6,1.,at.y));
        gl_FragColor=vec4(vec3(.95,.95,.42),a*(.13+.06*sin(time*.3+id*2.)));}`,
    }),
    count,
  )
  place(mesh, count, (o, i) => {
    o.position.set(-7 + i * 2.6, -0.4, -6 - rnd(i, 91) * 5)
    o.rotation.z = -0.42
    o.scale.set(0.9 + rnd(i, 92) * 1.5, 13, 1)
  })
  mesh.renderOrder = 1
  return mesh
}

/** The undergrowth, seen by something two centimetres tall */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#8fa650',
    density: 0.036,
    hemi: ['#f4ffdc', '#3c4a1c', 0.95],
    key: ['#fff6da', 2.3, [3, 5, 4.5]],
    env: 0.3,
  })
  scene.add(
    blur(),
    terrain(
      quality,
      height,
      '#4a4a22',
      `float moss=smoothstep(.3,.62,fbm(wp.xz*.8+3.));float grain=fbm(wp.xz*9.)*.55+fbm(wp.xz*34.)*.45;
      diffuseColor.rgb=mix(vec3(.075,.045,.02),vec3(.07,.13,.018),moss)*(.45+1.3*grain);
      float spot=smoothstep(.5,.72,fbm(wp.xz*.55+vec2(time*.02,0.)));diffuseColor.rgb*=1.+spot*.9;`,
    ),
    blades(quality),
    ferns(quality),
    moss(quality),
    broad(),
    rocks({
      count: 16,
      color: '#6b6a50',
      min: 2.8,
      max: 9,
      size: 0.3,
      height,
      detail: 3,
      flat: false,
    }),
    dew(quality),
    dandelion(quality),
    beams(),
    seeds(quality),
    particles(quality, {
      count: 130,
      color: '#fff3a0',
      color2: '#e0ff90',
      size: 5,
      spread: 8,
      height: 4,
      speed: 0.09,
      sway: 0.7,
      inner: 1,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.3 })
}

export default create
