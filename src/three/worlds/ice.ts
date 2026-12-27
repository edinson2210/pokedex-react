import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
} from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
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

/** Snowy shores: under the ice near the subject, over it from about 13 metres */
const shore: Height = (x, z) => {
  const r = Math.hypot(x * 0.9, z)
  const rise = smooth(10, 26, r + (fbm(x * 0.16, z * 0.16) - 0.5) * 9)
  return camera(z, -0.5 + rise * (1.1 + fbm(x * 0.2 + 5, z * 0.2) * 2.2))
}

type Uniforms = Record<string, { value: unknown }>

/** Adds GLSL to a standard material, at the same place as the patch of `terrain` */
function dress(material: MeshStandardMaterial, patch: string, uniforms: Uniforms = {}, pars = '') {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { time }, uniforms)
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
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 wp;uniform float time;${NOISE}${pars}`,
      )
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${patch}`)
  }
  material.customProgramCacheKey = () => `ice ${pars} ${patch}`
  return material
}

/** The lake. It mirrors the subject and the sky, and shows cracks at two depths. */
function lake(): Reflector {
  const mirror = new Reflector(new PlaneGeometry(90, 90), {
    textureWidth: 768,
    textureHeight: 768,
    multisample: 0,
    clipBias: 0.002,
  })
  const own = mirror.material as ShaderMaterial
  const { textureMatrix } = own.uniforms
  own.dispose()
  mirror.material = dress(
    new MeshStandardMaterial({ color: '#0a3a58', roughness: 0.42 }),
    `
    vec2 p=wp.xz;vec3 v=normalize(cameraPosition-wp);float far=length(cameraPosition-wp);
    vec2 slip=v.xz/max(v.y,.12);
    float snow=smoothstep(.56,.76,fbm(p*.42+3.)+.12*noise(p*4.1))*smoothstep(2.,5.,length(p))
      // Clear ice next to the camera, where phones have white text over it
      *smoothstep(4.,9.,length(cameraPosition.xz-p));
    float bend=noise(p*.9)*.65+noise(p*2.6)*.3;
    float c1=cracks(p*.34+bend*.7);float c2=cracks((p-slip*.16)*.8+bend*.5+9.);float c3=cracks((p-slip*.4)*.42+bend*.9+21.);
    float soft=1.+far*.05;
    float line=(1.-smoothstep(0.,.022*soft,c1))/soft+(1.-smoothstep(0.,.016*soft,c2))*.45/soft;
    float veil=(1.-smoothstep(0.,.2,c1))*.22+(1.-smoothstep(0.,.3,c3))*.3;
    vec3 deep=mix(vec3(.002,.018,.045),vec3(.006,.085,.15),smoothstep(.3,.7,noise((p-slip*.5)*.6)));
    vec2 b=(p-slip*.25)*3.2;float bubble=(1.-smoothstep(.05,.13,length(fract(b)-.5+.5*(hash2(floor(b))-.5))))*step(.86,hash(floor(b)+3.));
    vec3 ice=deep+vec3(.04,.24,.33)*veil+vec3(.42,.78,.92)*(line*.62+bubble*.16);
    float shade=mix(.5,1.,smoothstep(.25,1.5,length(p)));
    diffuseColor.rgb=mix(ice*.75,vec3(.20,.33,.48),snow)*shade;
    roughnessFactor=mix(.5,.95,snow);
    vec4 m=mirrorMatrix*vec4(p.x,-p.y,0.,1.);vec2 uv=m.xy/m.w+(vec2(noise(p*2.3),noise(p*2.3+40.))-.5)*.016;
    float wide=.0022;vec3 seen=vec3(0.);
    for(int i=-2;i<=2;i++)seen+=texture2D(mirrorMap,uv+vec2(float(i)*.0012,float(i)*wide)).rgb;
    float fresnel=.16+.84*pow(1.-clamp(v.y,0.,1.),4.);
    totalEmissiveRadiance+=min(seen*.2,vec3(1.2))*fresnel*(1.-snow*.95)*(1.-line*.5)+ice*.22*(1.-snow)*shade;`,
    { mirrorMap: { value: mirror.getRenderTarget().texture }, mirrorMatrix: textureMatrix },
    'uniform sampler2D mirrorMap;uniform mat4 mirrorMatrix;',
  )
  mirror.receiveShadow = true
  mirror.rotateX(-Math.PI / 2)
  return mirror
}

/** Blue inside, snow on what looks up, light coming through the thin edges */
const glacier = () =>
  dress(
    new MeshStandardMaterial({
      color: '#6fc3e0',
      roughness: 0.6,
      flatShading: true,
      side: DoubleSide,
    }),
    `
    vec3 wn=inverseTransformDirection(normal,viewMatrix);
    vec2 w=vec2(wp.x+wp.z,wp.y*1.6)*.5;float n=noise(w)*.6+noise(w*2.6)*.36;float bands=noise(vec2(wp.y*1.5+n*6.,wp.x*.12+3.));
    vec3 body=mix(vec3(.004,.035,.10),vec3(.03,.19,.36),smoothstep(-.5,8.,wp.y+n*5.-2.5));
    body=mix(body,vec3(.22,.58,.72),smoothstep(.6,.95,bands)*.3);
    float cap=smoothstep(.45,.75,wn.y+n*.25);
    float crack=1.-smoothstep(0.,.05,cracks(vec2(wp.x+wp.z*.6,wp.y*.4)*.3+n));body+=vec3(.03,.16,.21)*crack;
    diffuseColor.rgb=mix(body,vec3(.25,.38,.55),cap);roughnessFactor=mix(.55,.95,cap);
    float rim=pow(max(1.-abs(dot(normal,normalize(vViewPosition))),0.),2.);
    totalEmissiveRadiance+=body*(.3+.9*rim)*(1.-cap)+vec3(.01,.13,.17)*(1.-smoothstep(0.,2.2,wp.y))*(1.-cap);`,
  )

/** The front of a glacier, all around the far side of the lake. Low in the middle. */
function wall(): BufferGeometry {
  const columns = 230
  const rows = 11
  const at = new Float32Array((columns + 1) * (rows + 1) * 3)
  const index: number[] = []
  for (let i = 0; i <= columns; i++) {
    const a = (i / columns - 0.5) * 4.3
    // Whole slabs come forward or stay behind
    const slab = rnd(Math.floor(i / 7 + fbm(i * 0.21, 2) * 2.4), 5)
    const side = smooth(0.2, 1.05, Math.abs(a + 0.06))
    const top = 1.6 + side * 7 + fbm(i * 0.09, 4) * 3.4 + slab * 2.4
    const reach = 41 - side * 12 - slab * 4.6 + fbm(i * 0.05, 8) * 6
    for (let j = 0; j <= rows; j++) {
      const v = Math.min(1, (j + (rnd(Math.floor(i / 3), 6) - 0.5) * (j % 8 ? 1.6 : 0)) / 8)
      const back = Math.max(0, j - 8)
      const ledge = rnd(Math.floor(i / 3), 6) < 0.55 && j > 4 ? 1.1 : 0
      const jitter = rnd(i, 40) * 1.5 + rnd(i, j) * 0.16 + ledge
      const r = reach + v * 1.4 + jitter + back * back * 2.4
      const y = -0.6 + v * (top + 0.6) + back * (0.7 + fbm(i * 0.12, j) * 1.1)
      at.set([Math.sin(a) * r, y, -Math.cos(a) * r], (i * (rows + 1) + j) * 3)
      if (i < columns && j < rows) {
        const k = i * (rows + 1) + j
        index.push(k, k + rows + 1, k + 1, k + 1, k + rows + 1, k + rows + 2)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(at, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

const ARCH = { x: 2.2, z: -21, half: 7.2, tall: 6.6 }

/** Point of the axis of the arch, `t` from 0 to 1 */
const axis = (t: number) => {
  const a = Math.PI * (1.06 - t * 1.12)
  const lean = Math.cos(a)
  return {
    a,
    x: ARCH.x + lean * ARCH.half * (1 + 0.12 * Math.sin(t * 9)),
    y: Math.sin(a) * ARCH.tall * (1 + 0.1 * Math.sin(t * 5 + 1)),
    z: ARCH.z - lean * 1.6,
  }
}

function arch(): BufferGeometry {
  const steps = 24
  const sides = 8
  const at: number[] = []
  const index: number[] = []
  for (let i = 0; i <= steps; i++) {
    const { a, x, y, z } = axis(i / steps)
    const foot = 1 - Math.sin(Math.max(0, Math.min(Math.PI, a)))
    const thick = 0.95 + foot * foot * 2.1 + fbm(i * 0.7, 3) * 0.7
    for (let j = 0; j <= sides; j++) {
      const b = ((j % sides) / sides) * Math.PI * 2
      const r = thick * (0.72 + rnd(i, (j % sides) + 9) * 0.55)
      const out = Math.cos(b + (i % 2) * 0.35) * r
      at.push(x + Math.cos(a) * out, y + Math.sin(a) * out, z + Math.sin(b) * r * 1.15)
      if (i < steps && j < sides) {
        const k = i * (sides + 1) + j
        index.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

function icicles(material: MeshStandardMaterial): InstancedMesh {
  const count = 54
  const mesh = new InstancedMesh(
    new ConeGeometry(0.17, 1, 5).translate(0, -0.5, 0),
    material,
    count,
  )
  const place = new Object3D()
  for (let i = 0; i < count; i++) {
    const { a, x, y, z } = axis(0.2 + 0.6 * ((i + rnd(i, 1)) / count))
    place.position.set(x - Math.cos(a) * 0.3, y - Math.sin(a) * 0.3, z + 0.1 + rnd(i, 2) * 0.9)
    const long = 0.5 + rnd(i, 3) ** 2 * 2.1
    place.scale.set(0.7 + long * 0.35, long, 0.7 + long * 0.35)
    place.updateMatrix()
    mesh.setMatrixAt(i, place.matrix)
  }
  return mesh
}

/** Groups of ice blades that the lake has pushed up */
function shards(material: MeshStandardMaterial): InstancedMesh {
  const groups = [
    [-6.2, -5.4, 1.25],
    [6.6, -4.6, 1.15],
    [-10.5, -3, 1.9],
    [11, -7.5, 2],
    [-9.5, -13, 2.2],
    [-3.6, -17, 1.4],
    [15, -1.5, 2.3],
    [-16, -1, 2.4],
    [17, -14, 2.8],
    [-18, -11, 2.8],
  ]
  const each = 9
  const geometry = new CylinderGeometry(0.02, 0.32, 1, 5, 1).translate(0, 0.42, 0)
  const mesh = new InstancedMesh(geometry, material, groups.length * each)
  const place = new Object3D()
  groups.forEach(([x, z, size], g) => {
    for (let i = 0; i < each; i++) {
      const turn = i * 2.4 + g
      const out = Math.sqrt(i / each)
      place.position.set(
        x + Math.cos(turn) * out * size * 0.75,
        -0.1,
        z + Math.sin(turn) * out * size * 0.55,
      )
      place.rotation.set(Math.sin(turn) * out * 0.75, turn, -Math.cos(turn) * out * 0.75)
      const long = size * (1.15 - out * 0.75) * (0.75 + rnd(g, i) * 0.6)
      place.scale.set(size * 0.8, long, size * (0.45 + rnd(i, g) * 0.4))
      place.updateMatrix()
      mesh.setMatrixAt(g * each + i, place.matrix)
    }
  })
  return mesh
}

/** Three curtains of light in one mesh, folding slowly */
function aurora(quality: Quality): Mesh {
  const columns = pick(quality, 110, 200)
  const at: number[] = []
  const index: number[] = []
  for (let band = 0; band < 3; band++) {
    for (let i = 0; i <= columns; i++) {
      for (let j = 0; j < 2; j++) at.push(i / columns, j, band)
      const k = (band * (columns + 1) + i) * 2
      if (i < columns) index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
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
        low: { value: new Color('#1fe08a') },
        high: { value: new Color('#7a3cff') },
      },
      vertexShader: `uniform float time;varying vec3 q;${NOISE}
      void main(){q=position;float b=q.z;float a=(q.x-.5)*3.7;float t=time*.035;
        float fold=sin(a*3.1+t*2.+b*2.)*5.+sin(a*7.3-t*3.+b)*2.6+(noise(vec2(a*6.+t*2.,b*7.))-.5)*5.;
        float r=68.-b*6.+fold;
        float foot=2.6+b*3.2+sin(a*2.2+b*1.7+t)*2.6;
        vec3 p=vec3(sin(a)*r,foot+q.y*(17.+b*3.),-cos(a)*r);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float time;uniform vec3 low,high;varying vec3 q;${NOISE}
      void main(){float b=q.z;float v=clamp(q.y,0.,1.);float x=q.x*46.+b*17.;
        float rays=.12+1.7*pow(noise(vec2(x*1.5+time*.10,time*.08+b)),1.6)*(.3+noise(vec2(x*.4-time*.04,b*3.)));
        float fine=.7+.6*noise(vec2(x*6.,time*.2));
        float gate=smoothstep(.22,.62,noise(vec2(q.x*5.+b*4.-time*.02,time*.03+b*9.)));
        float up=smoothstep(0.,.05,v)*(pow(1.-v,2.6)*.7+exp(-v*11.)*.9);
        float ends=smoothstep(0.,.08,q.x)*(1.-smoothstep(.92,1.,q.x));
        vec3 c=mix(low,high,smoothstep(.08,.6,q.y));
        gl_FragColor=vec4(c*(.95-b*.2),rays*fine*gate*up*ends);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Polar night on a frozen lake, with an ice arch between glaciers */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#0a2c48',
    density: 0.013,
    hemi: ['#a9d8ff', '#0c3550', 0.95],
    key: ['#eaf4ff', 2.45, [3, 5, 4.5]],
    env: 0.3,
  })
  const ice = glacier()
  const mirror = lake()
  const snow = particles(quality, {
    count: 420,
    color: '#cfe6ff',
    color2: '#ffffff',
    size: 4.2,
    spread: 11,
    inner: 0.6,
    height: 6.5,
    speed: -0.55,
    sway: 0.5,
  })
  // One mesh: everything here is drawn twice, because of the mirror
  const parts = [wall(), arch()]
  const cliffs = new Mesh(mergeGeometries(parts), ice)
  for (const part of parts) part.dispose()
  const heaven = sky({
    top: '#020617',
    mid: '#06203f',
    low: '#0e4a60',
    sun: [-0.6, 0.12, -1],
    sunColor: '#5fe8d0',
    sunSize: 0.0001,
    halo: 0.12,
    clouds: 0,
    stars: 1,
  })
  // After the ground, so that what is hidden costs nothing
  heaven.renderOrder = 1
  scene.add(
    heaven,
    aurora(quality),
    mirror,
    terrain(
      quality,
      shore,
      '#46688f',
      `float drift=fbm(wp.xz*vec2(.5,1.4)+3.);diffuseColor.rgb*=.62+.55*drift;
      totalEmissiveRadiance+=vec3(.01,.06,.10)*(.5+drift);`,
    ),
    cliffs,
    icicles(ice),
    shards(ice),
    snow,
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.28, dispose: () => mirror.dispose() })
}

export default create
