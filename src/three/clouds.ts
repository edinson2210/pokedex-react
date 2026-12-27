import {
  CustomBlending,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  ShaderMaterial,
  Vector4,
} from 'three'
import type { Quality } from './types'
import { NOISE, pick, rnd, time } from './worlds/kit'

/** Where the clouds of a giant turn: a ring over its head */
export interface Crown {
  x: number
  y: number
  z: number
  radius: number
}

/** Whatever is over this share of its height says where its head is */
const UPPER = 0.55

/**
 * `points` are x, y, z of a body that stands on y = 0, in any order. The ring goes over the top, so
 * that it never cuts the body, and its size depends on that of the giant more than on its shape:
 * neither a pin over a tower nor a hoop around open wings.
 */
export function crownOf(points: ArrayLike<number>): Crown {
  let tall = 0
  let far = 0
  for (let i = 0; i < points.length; i += 3) {
    tall = Math.max(tall, points[i + 1])
    far = Math.max(far, Math.hypot(points[i], points[i + 2]))
  }
  let [x, z, spread, count] = [0, 0, 0, 0]
  const upper = (visit: (x: number, z: number) => void) => {
    for (let i = 0; i < points.length; i += 3) {
      if (points[i + 1] >= tall * UPPER) visit(points[i], points[i + 2])
    }
  }
  upper((px, pz) => {
    x += px
    z += pz
    count++
  })
  x /= count
  z /= count
  upper((px, pz) => (spread += Math.hypot(px - x, pz - z) / count))
  const size = Math.max(tall, far)
  const radius = Math.min(size * 0.33, Math.max(size * 0.22, spread * 1.3))
  return { x, y: tall + radius * 0.16, z, radius }
}

export interface Clouds {
  mesh: Mesh
  /** 0: not there. 1: gathered over its head. */
  gather(amount: number): void
}

/**
 * The red clouds of energy over a gigamax. Soft puffs that look at the camera, in one draw call and
 * moved by their shader. They hide a little of what is behind and add their light to it, so that
 * they can be seen both in the night of the ghosts and in a bright sky.
 */
export function createClouds(quality: Quality, crown: Crown): Clouds {
  const count = pick(quality, 22, 34)
  const plane = new PlaneGeometry(2, 2)
  const geometry = new InstancedBufferGeometry()
  geometry.index = plane.index
  geometry.setAttribute('position', plane.attributes.position)
  const seed = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    // Even around the ring, with a little luck, so that it never has a hole
    seed.set([(i + rnd(i, 3) * 0.8) / count, rnd(i, 5), rnd(i, 7), rnd(i, 11)], i * 4)
  }
  geometry.setAttribute('seed', new InstancedBufferAttribute(seed, 4))
  geometry.instanceCount = count
  const amount = { value: 0 }
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // Premultiplied: alpha hides and colour adds, each on its own
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    uniforms: {
      time,
      amount,
      crown: { value: new Vector4(crown.x, crown.y, crown.z, crown.radius) },
    },
    vertexShader: `attribute vec4 seed;uniform float time,amount;uniform vec4 crown;
      varying vec2 at;varying vec3 s;
      void main(){
        float angle=seed.x*6.2832+time*.16;
        // Three heavy clouds, each with a tail that opens, or nobody would see the ring turn
        float lobe=fract(seed.x*3.);
        float r=crown.w*(.8+.42*lobe+.16*(seed.y-.5))*(1.+.7*(1.-amount));
        vec3 way=vec3(cos(angle),0.,sin(angle));
        vec3 p=crown.xyz+way*r;
        p.y+=crown.w*(.16*(seed.z-.5)+.05*sin(time*.5+seed.w*40.));
        float unit=length(modelMatrix[0].xyz);
        float size=(.1+.36*crown.w)*(.75+.4*seed.w)*(1.15-.75*lobe)*unit*(.5+.5*amount);
        // Long along the ring, where the ring is seen from the side
        vec3 along=(modelViewMatrix*vec4(-way.z,0.,way.x,0.)).xyz/unit;
        float flat_=length(along.xy);
        vec2 a=mix(vec2(1.,0.),along.xy/max(flat_,.001),step(.05,flat_));
        vec2 b=vec2(-a.y,a.x);
        vec4 v=modelViewMatrix*vec4(p,1.);
        v.xy+=(a*position.x*(.95+.75*flat_)+b*position.y*(.72-.22*lobe))*size;
        at=position.xy;s=vec3(seed.y*31.,seed.z*17.,seed.w);
        gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 at;varying vec3 s;uniform float time,amount;${NOISE}
      float puff(vec2 q){return noise(q)*.68+noise(q*2.1+9.)*.32;}
      void main(){
        float d=length(at);if(d>1.)discard;
        vec2 q=at*vec2(1.9,1.)+s.xy+vec2(-time*.09,time*.03);
        q+=(noise(q*.8+s.yx)-.5)*.6;
        float n=puff(q);
        // Eaten by its own noise from the outside in, so that its edge is never round
        float thick=(1.-d*d)*1.2-(1.-n)*.85;
        float body=smoothstep(.0,.62,thick);
        // Lit from over the ring: folds that look up are bright and what is under them is dark
        float fold=clamp((n-puff(q+vec2(.12,.34)))*1.35+.4+at.y*.22,0.,1.);
        vec3 dark=vec3(.05,.0,.014),mid=vec3(.3,.006,.045);
        vec3 light=mix(vec3(.95,.05,.12),vec3(1.,.14,.27),s.z);
        vec3 c=mix(mix(dark,mid,smoothstep(.1,.5,fold)),light,smoothstep(.42,1.,fold)*.95);
        // Its thin edges let the light through
        c+=light*(1.-smoothstep(.0,.4,thick))*.3;
        gl_FragColor=vec4(c*body,body*.8)*amount;}`,
  })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  return {
    mesh,
    gather(value) {
      amount.value = value
      mesh.visible = value > 0
    },
  }
}
