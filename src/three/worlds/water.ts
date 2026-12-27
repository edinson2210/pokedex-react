import { Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import type { CreateWorld, Quality } from '../types'
import { NOISE, base, finish, particles, pick, rocks, sky, time } from './kit'
import type { Triple } from './kit'

const SUN: Triple = [0.5, 0.17, -1]

/** The swell, the same in both shaders */
const SWELL = `sin(p.x*.7+time*1.1)*.10+sin(p.y*.9-time*.9+p.x*.3)*.08+sin(dot(p,vec2(1.7,1.3))+time*1.7)*.035+sin(r*5.-time*3.6)*.05*exp(-r*.75)`

/** The same, for whoever floats on it */
function surface(x: number, z: number): number {
  const t = time.value
  const r = Math.hypot(x, z)
  return (
    Math.sin(x * 0.7 + t * 1.1) * 0.1 +
    Math.sin(z * 0.9 - t * 0.9 + x * 0.3) * 0.08 +
    Math.sin(x * 1.7 + z * 1.3 + t * 1.7) * 0.035 +
    Math.sin(r * 5 - t * 3.6) * 0.05 * Math.exp(-r * 0.75)
  )
}

function sea(quality: Quality): Mesh {
  const segments = pick(quality, 160, 240)
  const geometry = new PlaneGeometry(150, 150, segments, segments).rotateX(-Math.PI / 2)
  const at = geometry.attributes.position
  const spread = (v: number) => Math.sign(v) * 75 * Math.pow(Math.abs(v) / 75, 1.9)
  for (let i = 0; i < at.count; i++) at.setXYZ(i, spread(at.getX(i)), 0, spread(at.getZ(i)))
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms: { time, sun: { value: new Vector3(...SUN).normalize() } },
      vertexShader: `varying vec3 wp;uniform float time;
      float wave(vec2 p){float r=length(p);return ${SWELL};}
      void main(){vec3 p=position;p.y+=wave(p.xz);wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 wp;uniform float time;uniform vec3 sun;${NOISE}
      float H(vec2 p){float r=length(p);return ${SWELL}
        +(fbm(p*1.6+vec2(time*.35,-time*.2))+fbm(p*2.3-vec2(time*.25,time*.3)))*.085;}
      void main(){vec2 p=wp.xz;float dist=length(cameraPosition-wp);float e=.03+dist*.004;
        float h=H(p);vec3 n=normalize(vec3(h-H(p+vec2(e,0)),e*1.25,h-H(p+vec2(0,e))));
        n=normalize(mix(n,vec3(0,1,0),smoothstep(8.,70.,dist)*.8));
        vec3 v=normalize(cameraPosition-wp);float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);
        vec3 r=reflect(-v,n);r.y=abs(r.y);
        vec3 sk=mix(vec3(1.,.64,.35),vec3(.05,.24,.44),smoothstep(0.,.3,r.y));sk=mix(sk,vec3(.005,.03,.1),smoothstep(.3,.9,r.y));
        vec3 deep=mix(vec3(.004,.06,.12),vec3(.01,.28,.34),clamp(h*1.8+.25,0.,1.));
        vec3 c=mix(deep,sk,f);
        c+=vec3(1.,.72,.42)*pow(max(dot(r,sun),0.),420.)*7.+vec3(1.,.6,.3)*pow(max(dot(r,sun),0.),24.)*.22;
        float q=length(p);float foam=smoothstep(.52,.74,fbm(p*4.+time*.25))*(1.-smoothstep(.9,2.1,q));
        foam+=smoothstep(.36,.44,h)*.5*smoothstep(.45,.7,fbm(p*5.-time*.2));
        c=mix(c,vec3(.86,.95,1.),clamp(foam,0.,.85));
        c=mix(c,vec3(.72,.55,.42),1.-exp(-pow(dist*.0145,2.)));
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Open sea at sunset. The subject is half sunk and rides the swell. */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#5f8fa8',
    density: 0.014,
    hemi: ['#a8dcf5', '#0f3a55', 1.5],
    key: ['#fff0d2', 3, [3, 4, 4]],
    points: [['#48c8ff', 14, [-2.5, 0.8, -1.5]]],
  })
  scene.add(
    sky({
      top: '#0c2f58',
      mid: '#3a86b0',
      low: '#ffd2a0',
      sun: SUN,
      sunColor: '#ffc98a',
      sunSize: 0.05,
      halo: 0.5,
      clouds: 0.75,
      cloudColor: '#ffe2c8',
    }),
    sea(quality),
    rocks({ count: 16, color: '#3a4652', min: 11, max: 30, size: 2.3, height: () => -0.7 }),
    particles(quality, {
      count: 260,
      color: '#bfeaff',
      size: 4.5,
      spread: 3.4,
      height: 2.2,
      speed: 0.55,
      sway: 0.25,
      inner: 0.7,
    }),
  )
  return finish(scene, { lift: -0.36, float: 0.07, bloom: 0.3, surface })
}

export default create
