import {
  CylinderGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
} from 'three'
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
  rocks,
  sky,
  terrain,
  time,
} from './kit'

const height = hills(4.5, 0.13, 0.25, 2.4, 16)

function blades(quality: Quality): Mesh {
  const count = pick(quality, 24000, 52000)
  // Fewer blades, but wider ones
  const blade = new PlaneGeometry(pick(quality, 0.046, 0.035), 0.34, 1, 3).translate(0, 0.17, 0)
  const at = blade.attributes.position
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) * (1 - at.getY(i) / 0.36))
  const geometry = new InstancedBufferGeometry()
  geometry.setIndex(blade.index)
  geometry.setAttribute('position', at)
  const off = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const r = 0.75 + Math.pow(Math.random(), 1.5) * 17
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
      vertexShader: `attribute vec4 off;uniform float time;varying float y;varying float k;varying float ds;varying float sh;${NOISE}${PARTING}
      void main(){y=position.y/.34;k=off.w;float a=off.w*40.;float near=smoothstep(.7,2.,length(off.xz));
        vec3 p=position;p.y*=(.45+off.w*.9)*mix(.45,1.,near);p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
        float w=noise(off.xz*.45+time*vec2(.8,.35));p.xz+=vec2(.8,.35)*y*y*(w-.25)*.3;
        sh=smoothstep(.55,1.7,length(off.xz-vec2(-.35,-.2)));
        vec4 v=viewMatrix*vec4(p*parting(off.xz)+off.xyz,1.);ds=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying float y,k,ds,sh;void main(){vec3 c=mix(vec3(.035,.11,.012),mix(vec3(.24,.5,.06),vec3(.5,.62,.1),k),y);c*=mix(.4,1.15,sh);
      c=mix(c,vec3(.39,.58,.26),1.-exp(-pow(ds*.026,2.)));gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** A meadow with round trees */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#b5d3a8',
    density: 0.021,
    hemi: ['#dcefff', '#36561f', 0.75],
    key: ['#fff0c0', 2.9, [4, 5, 3]],
    env: 0.22,
  })
  const trees = 60
  const crowns = rocks({
    count: trees,
    color: '#4f8f2e',
    min: 15,
    max: 38,
    size: 1.7,
    height: (x, z) => height(x, z) + 3,
    detail: 4,
    flat: false,
  })
  const trunks = new InstancedMesh(
    new CylinderGeometry(0.13, 0.26, 4, 7),
    new MeshStandardMaterial({ color: '#5a4030', roughness: 1 }),
    trees,
  )
  const place = new Object3D()
  const crown = new Matrix4()
  for (let i = 0; i < trees; i++) {
    crowns.getMatrixAt(i, crown)
    place.position.setFromMatrixPosition(crown)
    place.position.y -= 1.9
    place.updateMatrix()
    trunks.setMatrixAt(i, place.matrix)
  }
  scene.add(
    sky({
      top: '#4a9ad0',
      mid: '#a8dcd8',
      low: '#f6f0b8',
      sun: [0.45, 0.3, -1],
      sunColor: '#fff2b0',
      sunSize: 0.05,
      halo: 0.55,
      clouds: 0.7,
      cloudColor: '#ffffff',
    }),
    terrain(quality, height, '#4c7a2a', `diffuseColor.rgb*=.6+.8*fbm(wp.xz*1.4);`),
    blades(quality),
    crowns,
    trunks,
    rocks({ count: 9, color: '#8a8f80', min: 3.4, max: 8, size: 0.4, height }),
    particles(quality, {
      count: 200,
      color: '#fff6b0',
      color2: '#d8ff90',
      size: 4.5,
      spread: 7,
      height: 3.4,
      speed: 0.12,
      sway: 0.6,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.3 })
}

export default create
