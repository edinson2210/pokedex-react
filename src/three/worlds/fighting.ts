import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { CreateWorld, Quality } from '../types'
import { NOISE, base, finish, particles, pick, rocks, smooth, terrain, time } from './kit'
import type { Height, Triple } from './kit'

/** The arena is a disc of stone; the courtyard around it is lower */
const ARENA = 4.7
const YARD = -0.34
/** Where the courtyard ends and the mountain falls */
const EDGE = 19

const height: Height = (x, z) => {
  const r = Math.hypot(x, z)
  return YARD - 0.1 * (1 - smooth(ARENA - 0.6, ARENA - 0.2, r)) - smooth(EDGE, EDGE + 9, r) * 16
}

/** Direction of the sun, inside the gate */
const SUN: Triple = [0.035, 0.108, -1]

/** Sky at sunrise, with the peaks of other mountains over a sea of mist */
function peaks(): Mesh {
  const mesh = new Mesh(
    new SphereGeometry(90, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { time, sun: { value: new Vector3(...SUN).normalize() } },
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float time;uniform vec3 sun;${NOISE}
      // Height of the tallest needle of rock at this angle
      float ridge(float x,float s,float k){float q=x*s+k*7.3,i=floor(q),top=0.;
        for(int j=-1;j<=1;j++){float c=i+float(j);vec2 h=hash2(vec2(c,k));float w=.28+.3*h.x;float e=abs(q-c-.2-.6*h.y)/w;
          top=max(top,(.35+.65*hash(vec2(c+9.,k)))*exp(-pow(e,1.7)*1.1));}
        return top+(noise(vec2(q*7.,k))-.5)*.1+(noise(vec2(q*19.,k))-.5)*.045;}
      void main(){vec3 v=normalize(d);float h=v.y;float x=atan(v.x,-v.z);
        float a=acos(clamp(dot(v,sun),-1.,1.));
        vec3 warm=vec3(1.,.55,.24),mist=mix(vec3(.72,.42,.36),warm,exp(-a*2.2));
        vec3 c=mix(vec3(.95,.55,.32),vec3(.36,.31,.44),smoothstep(0.,.2,h));c=mix(c,vec3(.07,.17,.42),smoothstep(.08,.5,h));
        c+=vec3(1.,.5,.18)*exp(-a*4.5)*.55;
        float n=fbm(vec2(x*2.2+time*.004,h*15.)+fbm(vec2(x*5.,h*9.))*.7);
        c=mix(c,mix(vec3(1.,.62,.4),vec3(.62,.4,.46),smoothstep(.06,.3,h)),smoothstep(.45,.8,n)*smoothstep(.05,.14,h)*.7);
        c=mix(c,vec3(1.55,1.12,.6),1.-smoothstep(.05,.054,a));
        float px=fwidth(h)*1.2;
        for(int i=0;i<4;i++){float k=float(i);float s=8.5-k*1.3;
          float top=-.03+ridge(x,s,k+1.)*(.215-k*.022)-k*.012;
          vec3 rock=mix(vec3(.62,.34,.33),vec3(.05,.085,.17),(k+.8)/4.);
          rock+=(noise(vec2(x*60.,h*90.-x*30.))-.5)*.05*k*.5;
          rock+=warm*exp(-a*3.)*.22;
          rock=mix(mist,rock,smoothstep(-.03,.02+top*.55,h+(noise(vec2(x*8.+time*.02*(k+1.),k*3.))-.5)*.045));
          c=mix(c,rock,(1.-smoothstep(-px,px,h-top)));}
        // The sea of mist below
        float w=fbm(vec2(x*7.+time*.012,h*34.+3.));
        c=mix(c,mist*(.86+.3*w),(1.-smoothstep(-.05,.02,h+(w-.5)*.05)));
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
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

/** Paints a geometry with one colour, so that things of several colours are one mesh */
function paint(geometry: BufferGeometry, color: string): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  if (flat !== geometry) geometry.dispose()
  const c = new Color(color)
  const at = flat.attributes.position.count
  const colors = new Float32Array(at * 3)
  for (let i = 0; i < at; i++) c.toArray(colors, i * 3)
  flat.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return flat
}

function merge(parts: BufferGeometry[]): BufferGeometry {
  const geometry = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return geometry
}

const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  new BoxGeometry(w, h, d).translate(x, y, z)
const post = (r0: number, r1: number, h: number, x = 0, y = 0, z = 0, sides = 14) =>
  new CylinderGeometry(r0, r1, h, sides).translate(x, y, z)

const matte = (roughness = 0.85) => new MeshStandardMaterial({ vertexColors: true, roughness })

/** Stone disc made of slabs in rings, with a painted circle worn by many fights */
function arena(): Mesh {
  const material = new MeshStandardMaterial({ color: '#a89c8e', roughness: 0.86 })
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 op;varying vec3 on;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nop=position;on=normal;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 op;varying vec3 on;${NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {float r=length(op.xz),a=atan(op.x,op.z)/6.2832+.5;
        float ring=r<.95?0.:floor((r-.95)/.94)+1.;float inside=r<.95?r/.95:fract((r-.95)/.94);
        float many=ring<.5?1.:ring*6.+2.;float u=a*many+ring*.37;float slab=floor(u);
        float px=fwidth(r)+.004;
        float gap=min(min(inside,1.-inside)*.94,ring<.5?1.:min(fract(u),1.-fract(u))/many*6.2832*r);
        float joint=smoothstep(.012,.012+px*1.5,gap);
        float stone=fbm(op.xz*5.+slab*3.1),fine=noise(op.xz*46.);
        vec3 c=vec3(.235,.205,.19)*(.7+.4*hash(vec2(slab,ring)))*(.62+.62*stone+.16*fine);
        // Paint, rubbed off where the feet have been
        float worn=smoothstep(.34,.56,fbm(op.xz*2.3+3.)+.12*fine);
        float band=(1.-smoothstep(-px,px,abs(r-3.36)-.1))+(1.-smoothstep(-px,px,abs(r-1.42)-.035));
        c=mix(c,vec3(.36,.025,.015)*(.7+.6*stone),band*worn*.9);
        c=mix(c*.32,c,joint);
        c=mix(c,vec3(.09,.12,.04),smoothstep(.6,.8,fbm(op.xz*1.7+9.))*(1.-joint*.75)*step(.5,on.y));
        if(on.y<.5)c=vec3(.18,.155,.14)*(.6+.6*fbm(vec2(a*60.,op.y*7.)))*mix(.35,1.,smoothstep(.02,.05,abs(fract(a*44.)-.5)));
        // Darker on the side of the camera, where the page writes
        diffuseColor.rgb=c*mix(1.,.72,smoothstep(1.2,4.,op.z));}`,
      )
  }
  material.customProgramCacheKey = () => 'fighting arena'
  const mesh = new Mesh(
    new CylinderGeometry(ARENA, ARENA + 0.12, 0.42, 96).translate(0, -0.21, 0),
    material,
  )
  mesh.receiveShadow = true
  return mesh
}

/** The gate: two leaning pillars and two beams, the upper one curved */
function gate(): Mesh {
  const red = '#b5291b'
  const dark = '#241a1c'
  const half = 3.3
  const parts: BufferGeometry[] = []
  for (const side of [-1, 1]) {
    const pillar = post(0.24, 0.29, 5, 0, 2.5, 0, 20)
    pillar.applyMatrix4(new Matrix4().makeRotationZ(side * 0.035)).translate(side * half, 0, 0)
    parts.push(paint(pillar, red))
    parts.push(paint(post(0.4, 0.46, 0.5, side * half, 0.2, 0, 20), dark))
    parts.push(paint(post(0.33, 0.33, 0.08, side * (half - 0.03), 0.9, 0, 20), dark))
  }
  parts.push(paint(box(7.7, 0.34, 0.26, 0, 3.86, 0), red))
  for (const side of [-1, 1]) parts.push(paint(box(0.2, 0.52, 0.34, side * 2.75, 3.86, 0), dark))
  parts.push(paint(box(0.62, 0.86, 0.16, 0, 4.42, 0.04), dark))
  parts.push(paint(box(0.44, 0.66, 0.18, 0, 4.42, 0.06), '#d8a444'))
  // The curved beams, as a section swept along x
  const curved = (long: number, y: number, h: number, d: number, color: string) => {
    const beam = new BoxGeometry(long, h, d, 24, 1, 1)
    const at = beam.attributes.position
    for (let i = 0; i < at.count; i++) {
      const t = at.getX(i) / (long / 2)
      const up = Math.pow(Math.abs(t), 2.6) * 0.42
      at.setXYZ(i, at.getX(i) + (at.getY(i) > 0 ? t * 0.14 : 0), at.getY(i) + y + up, at.getZ(i))
    }
    beam.computeVertexNormals()
    parts.push(paint(beam, color))
  }
  curved(8.9, 5.02, 0.34, 0.4, red)
  curved(9.5, 5.3, 0.24, 0.62, dark)
  const mesh = new Mesh(merge(parts), matte(0.62))
  mesh.position.set(-1.15, YARD, -15.5)
  mesh.rotation.y = 0.05
  mesh.scale.setScalar(0.98)
  return mesh
}

/** Rope with paper streamers, tied between the pillars */
function rope(): Mesh {
  const parts: BufferGeometry[] = []
  const curve = new CatmullRomCurve3(
    [-3.1, -1.6, 0, 1.6, 3.1].map((x) => new Vector3(x, 3.42 - 0.34 * (1 - (x / 3.1) ** 2), 0.1)),
  )
  const points = curve.getPoints(22)
  points.forEach((p, i) => {
    if (i === 0) return
    const q = points[i - 1]
    const piece = new CylinderGeometry(0.1, 0.1, p.distanceTo(q) * 1.08, 8)
    piece.rotateZ(Math.PI / 2 - 0.25).translate((p.x + q.x) / 2, (p.y + q.y) / 2, p.z)
    parts.push(paint(piece, i % 2 ? '#d8bd84' : '#c2a266'))
  })
  for (const t of [0.2, 0.4, 0.6, 0.8]) {
    const p = curve.getPoint(t)
    for (let k = 0; k < 3; k++) {
      parts.push(
        paint(
          box(0.17, 0.2, 0.02, p.x + (k % 2 ? 0.07 : -0.03), p.y - 0.2 - k * 0.19, p.z),
          '#f4efe4',
        ),
      )
    }
  }
  const mesh = new Mesh(merge(parts), matte())
  mesh.position.set(-1.15, YARD, -15.5)
  mesh.rotation.y = 0.05
  return mesh
}

/** x, z, turn. Two red and two blue in turns. */
const BANNERS: Triple[] = [
  [-5.4, -7.2, 0.25],
  [4.7, -7.8, -0.15],
  [-3.6, -10.8, 0.1],
  [2.7, -11.2, -0.05],
  [-9.6, -3, 0.9],
  [9.4, -3.8, -0.8],
  [-7.6, -5.4, 0.5],
  [7.2, -6.2, -0.4],
  [-10.6, -0.2, 1.2],
  [10.8, -0.8, -1.1],
]

/** Tall narrow flags with an emblem, moved by the wind of the mountain */
function banners(): Group {
  const group = new Group()
  const pole = merge([
    paint(post(0.035, 0.05, 4.4, 0, 2.2, 0, 8), '#3a2620'),
    paint(
      new CylinderGeometry(0.022, 0.022, 1, 6).rotateZ(Math.PI / 2).translate(0.42, 4.12, 0),
      '#3a2620',
    ),
    paint(new SphereGeometry(0.075, 10, 8).translate(0, 4.42, 0), '#d8a444'),
    paint(box(0.4, 0.22, 0.4, 0, 0.08, 0), '#77706a'),
  ])
  const poles = new InstancedMesh(pole, matte(), BANNERS.length)
  const flags = new InstancedMesh(
    new PlaneGeometry(0.86, 3.1, 8, 22).translate(0.46, 2.56, 0),
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: {
        time,
        inks: { value: [new Color('#b3231a'), new Color('#233a78')] },
        fog: { value: new Color('#d89a78') },
      },
      vertexShader: `uniform float time;varying vec2 at;varying float ink;varying float fold;varying float d;
      void main(){at=uv;ink=mod(float(gl_InstanceID)/2.,2.)<1.?0.:1.;float free=uv.x*mix(1.,.35,smoothstep(.85,1.,uv.y));
        float w=time*2.1+float(gl_InstanceID)*1.7;vec3 p=position;
        float wave=sin(uv.x*3.2+uv.y*5.-w)*.6+sin(uv.y*9.+uv.x*2.-w*1.35)*.28;
        p.z+=wave*free*.3;p.x-=free*free*.07*(1.+sin(w*.5));fold=cos(uv.x*3.2+uv.y*5.-w)*free;
        vec4 v=viewMatrix*instanceMatrix*vec4(p,1.);d=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform vec3 inks[2];uniform vec3 fog;varying vec2 at;varying float ink;varying float fold;varying float d;${NOISE}
      void main(){vec3 c=ink<.5?inks[0]:inks[1];vec3 paper=vec3(.86,.76,.6);
        vec2 p=(at-vec2(.5,.74))*vec2(.86,3.1);float r=length(p),px=fwidth(r)+.002;
        float mark=(1.-smoothstep(-px,px,abs(r-.25)-.028));
        // Three strokes inside the circle
        for(int i=0;i<3;i++){float a=float(i)*2.0944+.3;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;mark=max(mark,(1.-smoothstep(-px,px,max(abs(q.x)-.03,abs(q.y-.11)-.085))));}
        // Bands and a row of diamonds under it
        float strokes=(1.-smoothstep(-px,px,abs(at.y-.3)*3.1-.05))+(1.-smoothstep(-px,px,abs(at.y-.12)*3.1-.05));
        vec2 q=vec2(abs(fract(at.x*3.)-.5)/3.*.86,abs(at.y-.21)*3.1);strokes+=(1.-smoothstep(-px,px,q.x+q.y-.1));
        float hem=step(.94,at.y)+step(at.y,.03);
        c=mix(c,paper,max(max(mark,strokes),min(hem,1.)));
        c*=.7+.4*fold;c+=c*vec3(1.,.6,.3)*.35;
        gl_FragColor=vec4(mix(c,fog,1.-exp(-pow(d*.021,2.))),1.);}`,
    }),
    BANNERS.length,
  )
  for (const mesh of [poles, flags]) {
    place(mesh, BANNERS.length, (o, i) => {
      const [x, z, turn] = BANNERS[i]
      o.position.set(x, YARD, z)
      o.rotation.y = turn
      if (x < 0) o.rotation.y += Math.PI
    })
    group.add(mesh)
  }
  return group
}

/** Trunks with arms to train the blows, and straw rolls */
function dummies(): InstancedMesh {
  const wood = '#7a4f30'
  const rod = (y: number, turn: number, long: number) =>
    paint(
      new CylinderGeometry(0.035, 0.05, long, 8)
        .rotateX(Math.PI / 2)
        .translate(0, 0, long / 2)
        .rotateY(turn)
        .translate(0, y, 0),
      '#9c7048',
    )
  const parts = [
    paint(post(0.17, 0.19, 1.9, 0, 0.95), wood),
    paint(post(0.2, 0.2, 0.1, 0, 1.9), '#4a2f20'),
    paint(post(0.36, 0.4, 0.14, 0, 0.07), '#77706a'),
    rod(1.5, 0.4, 0.6),
    rod(1.42, -0.4, 0.6),
    rod(1.05, 0, 0.6),
    rod(0.55, 0.15, 0.7),
  ]
  for (const y of [1.18, 1.24, 1.3, 0.76, 0.82]) {
    parts.push(
      paint(
        new TorusGeometry(0.185, 0.032, 6, 16).rotateX(Math.PI / 2).translate(0, y, 0),
        '#d8bd84',
      ),
    )
  }
  const spots: Triple[] = [
    [-5.5, -3.4, 1],
    [5.6, -3.5, -0.9],
    [-6.5, -1.5, 1.3],
    [6.6, -1.7, -1.3],
    [-3.5, -6.4, 0.4],
    [7, 0.6, -1.6],
  ]
  const mesh = new InstancedMesh(merge(parts), matte(), spots.length)
  place(mesh, spots.length, (o, i) => {
    const [x, z, turn] = spots[i]
    o.position.set(x, YARD, z)
    o.rotation.y = turn
  })
  mesh.castShadow = true
  return mesh
}

/** Stone lanterns with a flame inside */
function lamps(): Group {
  const stone = '#8c837a'
  const parts = [
    paint(post(0.26, 0.32, 0.16, 0, 0.08, 0, 6), stone),
    paint(post(0.1, 0.13, 0.72, 0, 0.5, 0, 6), stone),
    paint(post(0.25, 0.15, 0.13, 0, 0.92, 0, 6), stone),
    paint(post(0.05, 0.44, 0.24, 0, 1.38, 0, 6), stone),
    paint(new SphereGeometry(0.07, 8, 6).translate(0, 1.54, 0), stone),
  ]
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    parts.push(paint(post(0.03, 0.03, 0.3, Math.sin(a) * 0.19, 1.12, Math.cos(a) * 0.19, 4), stone))
  }
  const spots: [number, number][] = [
    [-3.4, -12.8],
    [1.3, -13],
    [-8.4, -8.6],
    [6.9, -9.6],
    [-12.6, -2],
    [12.8, -3.4],
  ]
  const bodies = new InstancedMesh(merge(parts), matte(0.95), spots.length)
  const flames = new InstancedMesh(
    new CylinderGeometry(0.13, 0.13, 0.26, 6).translate(0, 1.12, 0),
    new ShaderMaterial({
      uniforms: { time },
      vertexShader: `varying float id;void main(){id=float(gl_InstanceID);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float id;uniform float time;void main(){gl_FragColor=vec4(vec3(1.9,1.05,.38)*(.88+.12*sin(time*2.3+id*2.)),1.);}`,
    }),
    spots.length,
  )
  const group = new Group()
  for (const mesh of [bodies, flames]) {
    place(mesh, spots.length, (o, i) => o.position.set(spots[i][0], YARD, spots[i][1]))
    group.add(mesh)
  }
  return group
}

/** A roof with raised corners, as wide as 2 and as high as 1 before scaling */
function roof(): BufferGeometry {
  const geometry = new PlaneGeometry(2, 2, 12, 12).rotateX(-Math.PI / 2)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i)
    const z = at.getZ(i)
    const r = Math.max(Math.abs(x), Math.abs(z))
    const corner = Math.min(Math.abs(x), Math.abs(z)) * r
    at.setY(i, Math.pow(1 - r, 1.5) + Math.pow(corner, 4) * 0.28)
  }
  geometry.computeVertexNormals()
  return geometry
}

/** Two towers with five roofs, at the edge of the mountain */
function pagodas(): Mesh {
  const parts: BufferGeometry[] = []
  for (const [x, z, size, turn] of [
    [11.2, -20, 1, 0.3],
    [-20.5, -9, 1.2, 0.9],
  ]) {
    for (let i = 0; i < 5; i++) {
      const w = 1.75 - i * 0.24
      const y = i * 1.3
      const m = new Matrix4()
        .makeTranslation(x, YARD - 0.6, z)
        .multiply(new Matrix4().makeRotationY(turn))
        .multiply(new Matrix4().makeScale(size, size, size))
      const floor = [
        paint(box(w * 1.3, 0.86, w * 1.3, 0, y + 0.43, 0), '#d8c4a4'),
        paint(box(w * 1.36, 0.12, w * 1.36, 0, y + 0.82, 0), '#9c2a1c'),
        paint(box(w * 0.4, 0.62, w * 1.32, 0, y + 0.36, 0), '#5a2a1e'),
        paint(
          roof()
            .scale(w * 1.25, 0.62, w * 1.25)
            .translate(0, y + 0.86, 0),
          '#2e3440',
        ),
      ]
      for (const side of [-1, 1]) {
        for (const other of [-1, 1]) {
          floor.push(
            paint(box(0.13, 0.86, 0.13, side * w * 0.65, y + 0.43, other * w * 0.65), '#9c2a1c'),
          )
        }
      }
      floor.forEach((f) => f.applyMatrix4(m))
      parts.push(...floor)
      if (i === 4) {
        parts.push(paint(post(0.03, 0.07, 1.3, 0, y + 1.9, 0, 8), '#d8a444').applyMatrix4(m))
      }
    }
  }
  const material = matte(0.8)
  material.side = DoubleSide
  return new Mesh(merge(parts), material)
}

/** Low wall with a roof of tiles around the courtyard, open at the gate */
function wall(): InstancedMesh {
  const outline = new Shape()
  outline.moveTo(-0.55, 0)
  outline.quadraticCurveTo(-0.2, 0.08, 0, 0.36)
  outline.quadraticCurveTo(0.2, 0.08, 0.55, 0)
  outline.lineTo(-0.55, 0)
  const long = 2.62
  const cover = new ExtrudeGeometry(outline, { depth: long, bevelEnabled: false, curveSegments: 6 })
  cover.translate(0, 1.18, -long / 2).rotateY(Math.PI / 2)
  const parts = [
    paint(box(long, 1.24, 0.34, 0, 0.58, 0), '#cdb797'),
    paint(box(long, 0.34, 0.42, 0, 0.1, 0), '#77706a'),
    paint(box(0.16, 1.24, 0.42, -long / 2, 0.58, 0), '#4a2f26'),
    paint(cover, '#343a46'),
  ]
  for (let i = 0; i < 7; i++) {
    const x = -long / 2 + (i + 0.5) * (long / 7)
    for (const side of [-1, 1]) {
      const tile = new CylinderGeometry(0.045, 0.045, 0.62, 5).rotateX(side * 1.02)
      parts.push(paint(tile.translate(x, 1.34, side * 0.27), '#4a5262'))
    }
  }
  const spots: [number, number][] = []
  const r = 17.3
  for (let a = -2.05; a <= 2.05; a += long / r) {
    const x = Math.sin(a) * r
    const z = -Math.cos(a) * r
    if (Math.abs(x + 1.15) > 3.9 || z > 0) spots.push([x, z])
  }
  const mesh = new InstancedMesh(merge(parts), matte(), spots.length)
  place(mesh, spots.length, (o, i) => {
    const [x, z] = spots[i]
    o.position.set(x, YARD, z)
    o.rotation.y = Math.atan2(x, z)
  })
  return mesh
}

/** Old pines: a bent trunk and flat clouds of needles */
function pines(quality: Quality): Group {
  const spots: [number, number, number][] = [
    [-9.8, -12.4, 1],
    [8.4, -13.4, 0.85],
    [14.4, -8, 1.1],
    [-14.6, -6.2, 1.15],
    [13.8, 2, 0.9],
    [-13.6, 3, 0.9],
  ]
  const trunks: BufferGeometry[] = []
  const pads: Matrix4[] = []
  const o = new Object3D()
  spots.forEach(([x, z, s], i) => {
    const lean = i % 2 ? 1 : -1
    const at = (t: number) =>
      new Vector3(
        x + lean * s * (Math.sin(t * 4.2) * 0.45 + t * 0.6),
        YARD + t * 4 * s,
        z + Math.cos(t * 5) * 0.2 * s,
      )
    for (let k = 0; k < 9; k++) {
      const a = at(k / 9)
      const b = at((k + 1) / 9)
      const piece = new CylinderGeometry(
        0.1 * s * (1.5 - k * 0.12),
        0.1 * s * (1.65 - k * 0.12),
        a.distanceTo(b) * 1.15,
        7,
      )
      o.position.copy(a).lerp(b, 0.5)
      o.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize())
      o.scale.setScalar(1)
      o.updateMatrix()
      trunks.push(paint(piece.applyMatrix4(o.matrix), '#4a3028'))
    }
    for (let k = 0; k < 6; k++) {
      const t = 0.5 + k * 0.1
      const p = at(t)
      const wide = s * (1.35 - k * 0.14)
      const angle = k * 2.4 + i
      o.position.set(
        p.x + Math.cos(angle) * wide * 0.62,
        p.y + 0.1,
        p.z + Math.sin(angle) * wide * 0.45,
      )
      if (k === 5) o.position.set(p.x, p.y + 0.15, p.z)
      o.rotation.set(0, k, 0)
      o.scale.set(wide, wide * 0.3, wide * 0.82)
      o.updateMatrix()
      pads.push(o.matrix.clone())
    }
  })
  const crowns = rocks({
    count: pads.length,
    color: '#3f5c3a',
    min: 0,
    max: 0,
    size: 1,
    detail: pick(quality, 3, 5),
    flat: true,
  })
  pads.forEach((matrix, i) => crowns.setMatrixAt(i, matrix))
  crowns.frustumCulled = false
  crowns.castShadow = false
  const group = new Group()
  group.add(new Mesh(merge(trunks), matte(1)), crowns)
  return group
}

/** Thin mist that crawls over the courtyard */
function mist(quality: Quality): InstancedMesh {
  const count = pick(quality, 1, 2)
  const mesh = new InstancedMesh(
    new PlaneGeometry(64, 64).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { time },
      vertexShader: `varying vec3 wp;varying float k;void main(){vec4 w=instanceMatrix*vec4(position,1.);k=float(gl_InstanceID);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 wp;varying float k;uniform float time;${NOISE}
      void main(){vec2 p=wp.xz;float r=length(p);vec2 q=p*.27+vec2(time*.05+k*3.7,k*1.9-time*.02);
        float n=noise(q)*.55+noise(q*2.1+3.)*.3+noise(q*4.3+7.)*.15;
        float a=smoothstep(.38,.8,n)*smoothstep(4.6,9.,r)*(1.-smoothstep(23.,30.,r));
        gl_FragColor=vec4(1.,.68,.48,a*.5);}`,
    }),
    count,
  )
  place(mesh, count, (o, i) => o.position.set(0, YARD + 0.2 + i * 0.3, 0))
  mesh.renderOrder = 1
  return mesh
}

/** The courtyard of a dojo on top of a mountain, when the sun comes up through its gate */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#cf9276',
    density: 0.016,
    hemi: ['#ffe9dc', '#7a5a58', 0.78],
    key: ['#fff0dc', 2.05, [-3.2, 5, 4.6]],
    env: 0.3,
  })
  const rim = new DirectionalLight('#ffa050', 1.7)
  rim.position.set(0.6, 1.7, -8)
  scene.add(
    rim,
    peaks(),
    terrain(
      quality,
      height,
      '#7c6654',
      `float cr=cracks(wp.xz*.95+fbm(wp.xz*.8)*.3);float slab=smoothstep(.02,.075,cr);
      diffuseColor.rgb*=.55+.7*fbm(wp.xz*3.4)+.12*noise(wp.xz*38.);
      diffuseColor.rgb=mix(mix(vec3(.05,.07,.02),vec3(.12,.085,.055),noise(wp.xz)),diffuseColor.rgb,slab);
      float shade=smoothstep(${ARENA.toFixed(1)}-.1,${ARENA.toFixed(1)}+.7,length(wp.xz));diffuseColor.rgb*=mix(.45,1.,shade);`,
    ),
    arena(),
    gate(),
    rope(),
    banners(),
    dummies(),
    lamps(),
    pagodas(),
    wall(),
    pines(quality),
    mist(quality),
    particles(quality, {
      count: 120,
      color: '#ffd9a0',
      color2: '#ffb070',
      size: 4.5,
      spread: 9,
      height: 4,
      speed: 0.15,
      sway: 0.8,
      inner: 1,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.28 })
}

export default create
