import {
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { BufferGeometry, Material } from 'three'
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
  sky,
  smooth,
  terrain,
  time,
} from './kit'
import type { Height } from './kit'

/** Level of the slime */
const POOL = -0.2

/** Mud banks between pools. The subject stands on one of them. */
const height: Height = (x, z) => {
  const r = Math.hypot(x, z)
  const island = smooth(1.7, 3.4, r)
  const banks = (fbm(x * 0.24 + 5, z * 0.24 + 2) - 0.5) * 3 - 0.3
  const far = smooth(17, 40, r) * 2.4 * fbm(x * 0.09 + 3, z * 0.09)
  return camera(z * 0.75, island * banks + far + (fbm(x * 1.6, z * 1.6) - 0.5) * 0.1)
}

/** Slime with slow swirls and bubbles that swell and burst */
function slime(): Mesh {
  const mesh = new Mesh(
    new PlaneGeometry(110, 110).rotateX(-Math.PI / 2).translate(0, POOL, 0),
    new ShaderMaterial({
      uniforms: { time },
      vertexShader: `varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 wp;uniform float time;${NOISE}
      vec3 bubbles(vec2 p,float s){vec2 q=p*s,i=floor(q);vec2 h=hash2(i);float t=fract(time*(.12+h.x*.14)+h.y);
        vec2 c=(h-.5)*.5;float size=.24*smoothstep(0.,.75,t);float d=length(fract(q)-.5-c);float on=step(.62,hash(i+31.));
        float alive=1.-smoothstep(.78,.8,t);
        float skin=(1.-smoothstep(size-.02,size,d))*alive;float rim=(1.-smoothstep(0.,.05,abs(d-size*.9)))*alive;
        float ring=(1.-smoothstep(0.,.03,abs(d-.24-(t-.78)*.9)))*smoothstep(.78,.8,t)*(1.-smoothstep(.85,1.,t));
        float shine=(1.-smoothstep(.0,.05,length(fract(q)-.5-c-vec2(-.35,-.35)*size)))*alive;
        return vec3(skin*.5+rim,ring,shine)*on;}
      void main(){vec2 p=wp.xz;float far=length(cameraPosition-wp);
        vec2 w=vec2(fbm(p*.5+time*.05),fbm(p*.5+vec2(4.,-time*.04)));float n=fbm(p*.9+w*2.6);
        float vein=1.-smoothstep(0.,.07,abs(n-.5));
        vec3 c=mix(vec3(.02,.13,.03),vec3(.12,.62,.05),smoothstep(.3,.72,n));
        c+=vec3(.35,.95,.08)*vein*.42;
        vec3 b=bubbles(p,1.5)+bubbles(p+9.3,2.9)*.8;float near=1.-smoothstep(10.,22.,far);
        c+=(vec3(.3,.95,.12)*b.x*.7+vec3(.5,1.,.2)*b.y*.5+vec3(1.2,1.4,.8)*b.z)*near;
        // Darker on the side of the camera, where the page writes
        c*=mix(1.,.3,smoothstep(.5,3.6,p.y));
        c=mix(c,vec3(.05,.2,.08),1.-exp(-pow(far*.026,2.)));
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  return mesh
}

function place(mesh: InstancedMesh, count: number, put: (o: Object3D, i: number) => void): void {
  const o = new Object3D()
  for (let i = 0; i < count; i++) {
    o.rotation.set(0, 0, 0)
    put(o, i)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  }
  mesh.frustumCulled = false
}

/** Adds GLSL to a standard material. `op` is the position in the geometry, `id` the instance. */
function patched(material: MeshStandardMaterial, patch: string): MeshStandardMaterial {
  material.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 op;varying float id;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nop=position;id=fract(float(gl_InstanceID)*.618);',
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 op;varying float id;uniform float time;${NOISE}`,
      )
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${patch}`)
  }
  material.customProgramCacheKey = () => `poison ${patch}`
  return material
}

/** x, z, height, lean */
type Stalk = [number, number, number, number]

/** The giants, by hand */
const GIANTS: Stalk[] = [
  [5.6, -8.5, 5.4, 0.1],
  [8.6, -11.5, 7.4, -0.08],
  [3.9, -11.5, 3.2, -0.12],
  [-7.6, -10.5, 5.2, 0.1],
  [-5.4, -13.5, 3.4, -0.1],
  [-12.5, -6.5, 6.4, 0.06],
  [13.5, -5.5, 6, 0.08],
  [-10.5, 0.2, 4.6, -0.1],
  [11, 0.6, 4.4, 0.1],
]

function mushrooms(quality: Quality): InstancedMesh<BufferGeometry, Material>[] {
  const stalks = [...GIANTS]
  for (let i = 0; stalks.length < pick(quality, 60, 90); i++) {
    const angle = Math.PI * (0.92 + rnd(i, 21) * 1.16)
    const small = i % 3 !== 0
    const r = small ? 2.6 + rnd(i, 22) * 7 : 13 + rnd(i, 22) * 22
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    if (height(x, z) < POOL + 0.05 || (small && z > 0.2)) continue
    // Too close to the light on the ground
    if (Math.hypot(x + 2.6, z + 1.6) < 1.5) continue
    const tall = small ? 0.25 + rnd(i, 23) * 0.55 : 3 + rnd(i, 23) * 5
    stalks.push([x, z, tall, (rnd(i, 24) - 0.5) * 0.35])
  }
  const round = pick(quality, 20, 32)
  const line = (points: number[][]) => points.map(([x, y]) => new Vector2(x, y))
  const stem = new LatheGeometry(
    line([
      [0.16, -0.12],
      [0.12, 0.04],
      [0.075, 0.25],
      [0.06, 0.55],
      [0.065, 0.8],
      [0.09, 0.95],
    ]),
    12,
  )
  const top: number[][] = []
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 0.56
    top.push([Math.sin(a) * 0.43, 0.84 + Math.cos(a) * 0.27])
  }
  const cap = new LatheGeometry(line(top.reverse()), round)
  const gills = new LatheGeometry(
    line([
      [0.07, 0.9],
      [0.2, 0.88],
      [0.34, 0.84],
      [0.424, 0.795],
    ]),
    round,
  )
  const color = (roughness: number, side: Material['side'] = DoubleSide) =>
    new MeshStandardMaterial({ roughness, side })
  const stems = new InstancedMesh(
    stem,
    patched(
      color(0.9),
      `diffuseColor.rgb=mix(vec3(.12,.07,.2),vec3(.26,.2,.34),op.y)*(.7+.5*noise(vec2(atan(op.x,op.z)*7.,op.y*3.)));
       totalEmissiveRadiance+=vec3(.1,.5,.06)*smoothstep(.55,.95,op.y)*.35;`,
    ),
    stalks.length,
  )
  const caps = new InstancedMesh(
    cap,
    patched(
      color(0.42),
      `vec2 q=normalize(op.xz+1e-5)*acos(clamp((op.y-.84)/.27,-.6,1.))*2.7+id*40.;vec2 i=floor(q);float spot=0.;
       for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(x,y);vec2 h=hash2(g);float s=.16+.3*h.x*h.y*1.6;spot=max(spot,(1.-smoothstep(s-.07,s,length(g+h*.8+.1-q))));}
       vec3 skin=mix(vec3(.2,.035,.42),vec3(.42,.05,.4),id);skin*=mix(.45,1.2,smoothstep(.78,1.12,op.y));
       diffuseColor.rgb=mix(skin,vec3(.55,.9,.3),spot);
       totalEmissiveRadiance+=vec3(.3,.85,.12)*spot*(.3+.16*sin(time*.8+id*30.));`,
    ),
    stalks.length,
  )
  const under = new InstancedMesh(
    gills,
    patched(
      color(0.8),
      `float g=.5+.5*sin(atan(op.x,op.z)*44.);diffuseColor.rgb=vec3(.1,.2,.08);
       totalEmissiveRadiance+=mix(vec3(.04,.25,.03),vec3(.32,1.,.14),g)*(.55+.2*sin(time*.8+id*30.));`,
    ),
    stalks.length,
  )
  for (const mesh of [stems, caps, under]) {
    place(mesh, stalks.length, (o, i) => {
      const [x, z, tall, lean] = stalks[i]
      const wide = tall * (0.85 + rnd(i, 31) * 0.4)
      o.position.set(x, height(x, z) - 0.05, z)
      o.rotation.set(lean * 0.6, i * 2.4, lean)
      o.scale.set(wide, tall, wide)
    })
    mesh.castShadow = mesh !== under
  }
  return [stems, caps, under]
}

/** Dead roots that come out of the slime and go back into it */
function roots(quality: Quality): Mesh {
  const parts: TubeGeometry[] = []
  const v = new Vector3()
  const center = new Vector3()
  const count = pick(quality, 13, 20)
  for (let i = 0; i < count; i++) {
    const angle = Math.PI * (0.95 + ((i * 0.618) % 1) * 1.1)
    const r = 3.6 + rnd(i, 41) * 11
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    const long = 1 + r * 0.16 + rnd(i, 42)
    const tall = 0.35 + rnd(i, 43) * r * 0.2
    const turn = rnd(i, 44) * 6.28
    const points: Vector3[] = []
    for (let k = 0; k <= 6; k++) {
      const t = k / 6
      const bend = Math.sin(t * 9 + i) * 0.3
      const along = (t - 0.5) * long * 2
      points.push(
        new Vector3(
          x + Math.cos(turn) * along - Math.sin(turn) * bend,
          POOL - 0.35 + Math.sin(t * Math.PI) * tall * 1.5 + Math.sin(t * 13 + i * 2) * 0.09,
          z + Math.sin(turn) * along + Math.cos(turn) * bend,
        ),
      )
    }
    const curve = new CatmullRomCurve3(points)
    const steps = pick(quality, 26, 40)
    const around = 7
    const thick = 0.1 + rnd(i, 45) * 0.05 * Math.sqrt(r)
    const tube = new TubeGeometry(curve, steps, thick, around)
    const at = tube.attributes.position
    // Thinner towards one end, with knots
    for (let j = 0; j < at.count; j++) {
      const t = Math.floor(j / (around + 1)) / steps
      curve.getPointAt(t, center)
      v.fromBufferAttribute(at, j)
      const knot = 1.25 - t * 0.85 + Math.sin(t * 31 + i) * 0.12
      v.sub(center).multiplyScalar(knot).add(center)
      at.setXYZ(j, v.x, v.y, v.z)
    }
    parts.push(tube)
  }
  const geometry = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: '#2b1c33', roughness: 0.85 }))
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** Bubbles that leave the slime, wobble and vanish */
function bubbles(quality: Quality): InstancedMesh {
  const count = pick(quality, 34, 60)
  const geometry = new SphereGeometry(1, 16, 12)
  const spot = new Float32Array(count * 4)
  for (let i = 0, k = 0; i < count; k++) {
    const angle = Math.PI * (0.9 + rnd(k, 51) * 1.2)
    const r = 2.6 + rnd(k, 52) * 11
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    if (height(x, z) > POOL - 0.04 && k < 900) continue
    spot.set([x, z, rnd(k, 53), 0.05 + rnd(k, 54) * 0.12], i * 4)
    i++
  }
  geometry.setAttribute('spot', new InstancedBufferAttribute(spot, 4))
  const mesh = new InstancedMesh(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `attribute vec4 spot;uniform float time;varying vec3 n,e;varying float a;
      void main(){float t=fract(time*(.06+spot.z*.05)+spot.z*7.);float s=spot.w*smoothstep(0.,.12,t);
        vec3 p=position*s*(1.+vec3(1.,-1.,1.)*sin(time*3.+spot.z*40.)*.06);
        p+=vec3(spot.x+sin(time*.7+spot.z*50.)*.16,${POOL.toFixed(2)}+t*(1.4+spot.z*1.6),spot.y+cos(time*.6+spot.z*30.)*.16);
        a=1.-smoothstep(.86,.95,t);vec4 v=viewMatrix*vec4(p,1.);n=normalMatrix*normal;e=v.xyz;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec3 n,e;varying float a;void main(){vec3 m=normalize(n),v=normalize(-e);float f=1.-max(dot(m,v),0.);
        float shine=pow(max(dot(m,normalize(vec3(-.5,.7,.6))),0.),40.);
        vec3 c=mix(vec3(.12,.5,.06),vec3(.6,1.,.25),pow(f,2.))+vec3(1.2)*shine;
        gl_FragColor=vec4(c,a*(.16+.7*pow(f,1.8)+shine));}`,
    }),
    count,
  )
  place(mesh, count, () => {})
  return mesh
}

/** Low mist in stacked sheets that open around the subject */
function mist(quality: Quality): InstancedMesh {
  const count = pick(quality, 2, 3)
  const mesh = new InstancedMesh(
    new PlaneGeometry(70, 70).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: {
        time,
        near: { value: new Color('#6f4fae') },
        far: { value: new Color('#5fae58') },
      },
      vertexShader: `varying vec3 wp;varying float k;void main(){vec4 w=instanceMatrix*vec4(position,1.);k=float(gl_InstanceID);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 wp;varying float k;uniform float time;uniform vec3 near,far;${NOISE}
      void main(){vec2 p=wp.xz;float r=length(p);
        vec2 q=p*.32+vec2(time*.05+k*3.7,k*1.9-time*.03);float n=noise(q)*.55+noise(q*2.1+3.)*.3+noise(q*4.3+7.)*.15;
        float a=smoothstep(.4,.85,n)*smoothstep(1.5,4.5,r)*(1.-smoothstep(22.,34.,r))*(1.-smoothstep(1.5,4.,p.y));
        gl_FragColor=vec4(mix(near,far,smoothstep(4.,16.,r)),a*.36);}`,
    }),
    count,
  )
  place(mesh, count, (o, i) => o.position.set(0, 0.2 + i * 0.2, 0))
  mesh.renderOrder = 1
  return mesh
}

/** A swamp at night, lit by its own poison */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#1f4a30',
    density: 0.03,
    hemi: ['#c4d8c8', '#2c4a20', 1.05],
    key: ['#f2ecff', 2.3, [2.5, 5, 5]],
    env: 0.35,
    points: [['#7dff3a', 9, [-2.6, 0.4, -1.6]]],
  })
  const rim = new DirectionalLight('#8cff5a', 0.75)
  rim.position.set(-4, 3, -7)
  scene.add(
    rim,
    sky({
      top: '#0a0716',
      mid: '#2c1a4c',
      low: '#417f46',
      sun: [-0.3, 0.16, -1],
      sunColor: '#c8ff9a',
      sunSize: 0.045,
      halo: 0.3,
      clouds: 0.85,
      cloudColor: '#5a3a80',
      stars: 0.4,
    }),
    terrain(
      quality,
      height,
      '#2e2338',
      `diffuseColor.rgb*=(.55+.9*fbm(wp.xz*2.6))*mix(.45,1.,smoothstep(.15,1.3,length(wp.xz)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.1,.03),smoothstep(.5,.75,fbm(wp.xz*1.1+4.))*.7);
      float shore=(1.-smoothstep(0.,.13,wp.y-(${POOL.toFixed(2)})))*smoothstep(1.4,2.4,length(wp.xz));
      totalEmissiveRadiance+=vec3(.04,.24,.02)*shore*shore*(.8+.2*sin(time*.6+wp.x));`,
    ),
    slime(),
    ...mushrooms(quality),
    roots(quality),
    bubbles(quality),
    mist(quality),
    particles(quality, {
      count: 150,
      color: '#9cff50',
      color2: '#c070ff',
      size: 6,
      spread: 8,
      height: 3.6,
      speed: 0.14,
      sway: 0.6,
      inner: 1.4,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.35 })
}

export default create
