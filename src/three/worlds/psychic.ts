import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  Object3D,
  OctahedronGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { CreateWorld, Quality } from '../types'
import { NOISE, base, finish, particles, pick, rnd, time } from './kit'
import type { Triple } from './kit'

/** Centre of the giant rings */
const RINGS: Triple = [5.6, 4.3, -25]

/** Linear colours of the void, the same for the sky and for what fades into it */
const VOID = /* glsl */ `
vec3 veil(float h){vec3 c=mix(vec3(.27,.07,.42),vec3(.05,.022,.21),smoothstep(0.,.2,h));
  return mix(c,vec3(.01,.006,.07),smoothstep(.15,.7,h));}
`

/** Nebula: two layers of warped noise, stars, and a far glow behind the rings */
function nebula(): Mesh {
  const mesh = new Mesh(
    new SphereGeometry(90, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { time, heart: { value: new Vector3(...RINGS).normalize() } },
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float time;uniform vec3 heart;${NOISE}${VOID}
      void main(){vec3 v=normalize(d);float h=max(v.y,0.);
        // The seam of the angle stays behind the camera
        vec2 p=vec2(atan(v.x,-v.z)*2.2,h*4.6);
        vec2 w=vec2(fbm(p+vec2(time*.012,3.)),fbm(p*1.3+vec2(9.,-time*.01)));
        float a=fbm(p*1.2+w*2.4),b=fbm(p*2.1-w*1.8+4.);
        vec3 c=veil(h);
        c+=vec3(.5,.06,.37)*smoothstep(.46,.86,a)*1.25;
        c+=vec3(.08,.16,.75)*smoothstep(.45,.85,b)*.75;
        c+=vec3(1.,.5,.75)*pow(smoothstep(.55,.95,a*.6+b*.5),2.)*.9;
        float g=acos(clamp(dot(v,heart),-1.,1.));
        c+=vec3(.85,.28,.75)*exp(-g*6.5)*.5;
        vec2 sc=vec2(atan(v.x,-v.z),v.y)*70.;vec2 cell=floor(sc);float r=hash(cell);
        float star=step(.955,r)*(1.-smoothstep(0.,.1+.1*fract(r*91.),length(fract(sc)-.5)));
        c+=star*vec3(1.,.85,1.)*(1.2+.8*sin(time*(.5+fract(r*57.))+r*90.));
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** A calm plane that reflects everything, with slow rings of ripples around the subject */
function mirror(quality: Quality): Reflector {
  const plane = new Reflector(new CircleGeometry(88, 64), {
    textureWidth: pick(quality, 512, 1024),
    textureHeight: pick(quality, 512, 720),
    multisample: pick(quality, 0, 4),
    clipBias: 0.001,
    shader: {
      name: 'DreamMirror',
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        time: { value: 0 },
      },
      vertexShader: `uniform mat4 textureMatrix;varying vec4 at;varying vec3 wp;
      void main(){at=textureMatrix*vec4(position,1.);wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `uniform sampler2D tDiffuse;uniform float time;varying vec4 at;varying vec3 wp;${NOISE}${VOID}
      void main(){vec2 p=wp.xz;float r=length(p),far=length(cameraPosition-wp);
        // Slope of the ripples: rings from the subject, and a light swell
        float ring=cos(r*7.-time*1.5)*exp(-r*.34)*smoothstep(.2,1.,r);
        vec2 n=normalize(p+1e-4)*ring*.5+(vec2(noise(p*.8+time*.1),noise(p*.8+7.-time*.1))-.5)*.45;
        vec2 uv=at.xy/at.w+n*vec2(.01,.022)*(1.-smoothstep(7.,30.,far));
        // Softer the farther down it is reflected: a hard copy would compete with the subject
        vec3 seen=vec3(0.);vec2 soft=vec2(.0008,.0012)*(1.+(1.-smoothstep(4.,14.,far))*.8);
        for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):i==1?vec2(1.,.4):i==2?vec2(-.4,1.):i==3?vec2(-1.,-.4):vec2(.4,-1.);
          seen+=clamp(texture2D(tDiffuse,uv+o*soft).rgb,0.,4.)*.2;}
        float f=pow(1.-clamp((cameraPosition.y-wp.y)/far,0.,1.),2.2);
        vec3 deep=vec3(.03,.014,.13);
        vec3 c=mix(deep,seen,mix(.3,.94,f));
        // Fine circles engraved in the plane, one of them lit
        float px=max(fwidth(r),1e-4);
        float line=1.-smoothstep(0.,px*1.3+.006,abs(fract(r/1.55+.5)-.5)*1.55);
        float fade=exp(-r*.2)*smoothstep(1.,1.5,r);
        c+=vec3(.75,.35,.95)*line*fade*.42;
        c+=vec3(.5,.24,.85)*smoothstep(.35,1.,ring)*.12;
        // Floating things leave a soft shade under them
        c*=mix(.5,1.,smoothstep(.1,1.25,r));
        gl_FragColor=vec4(mix(c,veil(0.),smoothstep(55.,86.,r)),1.);}`,
    },
  })
  plane.rotateX(-Math.PI / 2)
  const { uniforms } = plane.material as ShaderMaterial
  uniforms.time = time
  return plane
}

/**
 * Polished matter of a dream: no lights, only its normal and the way it is looked at.
 * `move` changes `p` (after the instance matrix, if any) and `n`. `glow` changes `c`.
 */
function dream(a: string, b: string, move = '', glow = ''): ShaderMaterial {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { time, a: { value: new Color(a) }, b: { value: new Color(b) } },
    vertexShader: `uniform float time;varying vec3 n,wp;varying vec2 at;varying float id;
    mat2 spin(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
    void main(){at=uv;id=0.;vec3 p=position;n=normal;mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
        id=fract(float(gl_InstanceID)*.618);m=modelMatrix*instanceMatrix;
      #endif
      ${move}
      vec4 w=m*vec4(p,1.);n=normalize(mat3(m)*n);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float time;uniform vec3 a,b;varying vec3 n,wp;varying vec2 at;varying float id;${NOISE}${VOID}
    void main(){vec3 v=normalize(cameraPosition-wp),m=normalize(n);if(dot(m,v)<0.)m=-m;
      float f=pow(1.-max(dot(m,v),0.),2.5);vec3 r=reflect(-v,m);
      vec3 c=mix(a,b,smoothstep(-.7,.9,m.y+m.x*.5));
      c*=.45+.6*max(dot(m,normalize(vec3(.4,.6,.7))),0.);
      c+=(.5+.5*cos(6.2832*(vec3(0.,.33,.62)+r.y*.6+id*.4)))*vec3(.6,.35,.8)*(.12+f*.75);
      ${glow}
      float d=length(cameraPosition-wp);
      gl_FragColor=vec4(mix(c,veil(.03),1.-exp(-pow(d*.017,2.))),1.);}`,
  })
}

/** Three nested rings that turn around an eye of light */
function rings(quality: Quality): { group: Group; turn: (t: number) => void } {
  const group = new Group()
  group.position.set(...RINGS)
  const material = dream(
    '#3c1f8c',
    '#c78cff',
    '',
    // Lit edges, and a light that travels around each ring
    `float q=abs(fract(at.y*4.)-.5),face=step(.02,abs(fract(at.y*2.)-.5));
     float sweep=pow(.5+.5*sin(at.x*12.566-time*.7),6.);
     c+=(vec3(1.4,.6,1.2)*sweep*(1.-smoothstep(.0,.3,q))*.55+vec3(.8,.36,.95)*smoothstep(.38,.45,q)*(.5+sweep))*face;`,
  )
  const hoops = [5.1, 3.9, 2.8].map((radius, i) => {
    const thick = 0.09
    const wide = 0.34 - i * 0.05
    const outline = [
      [radius - thick, -wide],
      [radius + thick, -wide],
      [radius + thick, wide],
      [radius - thick, wide],
      [radius - thick, -wide],
    ].map(([x, y]) => new Vector2(x, y))
    const hoop = new Mesh(new LatheGeometry(outline, pick(quality, 72, 128)), material)
    group.add(hoop)
    return hoop
  })
  const eye = new Mesh(
    new SphereGeometry(1.05, 32, 24),
    new ShaderMaterial({
      uniforms: { time },
      vertexShader: `varying vec3 n,e;void main(){n=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);e=v.xyz;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float time;varying vec3 n,e;void main(){float f=max(dot(normalize(n),normalize(-e)),0.);
        float w=.5+.5*sin(f*16.-time*1.1);
        gl_FragColor=vec4(mix(vec3(1.5,.35,1.1),vec3(1.7,1.25,1.6),smoothstep(.45,1.,f))*(.75+.25*w),1.);}`,
    }),
  )
  group.add(eye)
  const turn = (t: number) => {
    hoops[0].rotation.set(1.15 + Math.sin(t * 0.11) * 0.25, t * 0.05, 0.35 + t * 0.07)
    hoops[1].rotation.set(0.5 - t * 0.1, 0.4, 1.1 + t * 0.05)
    hoops[2].rotation.set(1.9 + t * 0.13, t * 0.09, -0.5)
  }
  turn(time.value)
  return { group, turn }
}

/** The triangle of Penrose. It only exists as a drawing, so it always faces the camera. */
function impossible(places: [Triple, number][]): InstancedMesh {
  const side = 5
  const at: number[] = []
  const shade: number[] = []
  // Distances to the three sides of the hole; each arm is the one before with them rotated
  let arm = [
    [0, 0],
    [side + 1, 0],
    [-2, side + 3],
    [-1, side + 3],
    [side + 3, -1],
    [0, -1],
  ].map(([u, v]) => [u, v, side - u - v])
  for (let i = 0; i < 3; i++) {
    const flat = arm.map(([u, v]) => [
      (u + v / 2 - side / 2) / 5,
      ((v - side / 3) * Math.sqrt(0.75)) / 5,
      0,
    ])
    for (const [p, q, r] of [
      [0, 1, 5],
      [5, 1, 4],
      [1, 3, 4],
      [1, 2, 3],
    ]) {
      at.push(...flat[p], ...flat[q], ...flat[r])
      shade.push(i, i, i)
    }
    arm = arm.map(([a, b, c]) => [c, a, b])
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(at, 3))
  geometry.setAttribute('shade', new Float32BufferAttribute(shade, 1))
  const mesh = new InstancedMesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { time },
      vertexShader: `attribute float shade;uniform float time;varying float s;varying float y;varying float d;void main(){s=shade;y=position.y;
        float a=time*.06+float(gl_InstanceID)*2.;float k=length(instanceMatrix[0].xyz);
        vec4 v=viewMatrix*instanceMatrix*vec4(0.,sin(time*.4+float(gl_InstanceID)*2.)*.12,0.,1.);
        v.xy+=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy*k;d=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying float s,y,d;${VOID}void main(){
        vec3 c=s<.5?vec3(.62,.3,.86):s<1.5?vec3(.27,.1,.55):vec3(.11,.045,.3);
        c*=1.+y*.15;gl_FragColor=vec4(mix(c,veil(.03),1.-exp(-pow(d*.018,2.))),1.);}`,
    }),
    places.length,
  )
  place(mesh, places.length, (o, i) => {
    o.position.set(...places[i][0])
    o.scale.setScalar(places[i][1])
  })
  return mesh
}

function place(mesh: InstancedMesh, count: number, put: (o: Object3D, i: number) => void): void {
  const o = new Object3D()
  for (let i = 0; i < count; i++) {
    put(o, i)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  }
  mesh.frustumCulled = false
}

/** Crystals that float, turn and bob, never in front of the subject */
function prisms(quality: Quality): InstancedMesh {
  const count = pick(quality, 34, 52)
  const mesh = new InstancedMesh(
    new OctahedronGeometry(1, 0),
    dream(
      '#4a1fb0',
      '#ff9ad8',
      `float t=time*(.12+id*.2)+id*40.;p.xz=spin(t)*p.xz;n.xz=spin(t)*n.xz;p.y+=sin(time*.5+id*30.)*.12;`,
    ),
    count,
  )
  place(mesh, count, (o, i) => {
    const angle = Math.PI * (0.94 + ((i * 0.618) % 1) * 1.12)
    const r = 4.4 + Math.pow(rnd(i, 4), 1.4) * 21
    const s = 0.1 + rnd(i, 9) * 0.05 * r * 0.55
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    // Nothing right behind the head of the subject
    const behind = Math.abs((x - 0.4) / (6.4 - z)) < 0.12
    // The left of the picture is for text
    const left = Math.cos(angle) < -0.3 && Math.sin(angle) < -0.55
    o.position.set(x, 0.7 + rnd(i, 6) * (0.8 + r * 0.24), z)
    o.rotation.set((rnd(i, 1) - 0.5) * 0.5, 0, (rnd(i, 2) - 0.5) * 0.5)
    o.scale.set(s, s * (1.6 + rnd(i, 5) * 1.4), s)
    if (behind || (left && i % 3)) o.scale.setScalar(0)
  })
  return mesh
}

/** Stairs that go up in circles to nowhere */
function stairs(): InstancedMesh {
  const flights: [number, number, number, number][] = [
    [-14.5, -19, 2.6, 0],
    [17, -13, 2.8, 2],
    [-19, -3, 2.6, 4],
  ]
  const steps = 26
  const mesh = new InstancedMesh(
    new BoxGeometry(1.7, 0.2, 0.62),
    dream('#2a1470', '#a878f0'),
    flights.length * steps,
  )
  place(mesh, flights.length * steps, (o, i) => {
    const [x, z, r, from] = flights[Math.floor(i / steps)]
    const k = i % steps
    const angle = from + k * 0.27
    o.position.set(x + Math.cos(angle) * r, 0.05 + k * 0.23, z + Math.sin(angle) * r)
    o.rotation.y = -angle
  })
  return mesh
}

/** A dream: a mirror without end under a nebula, with things that cannot be */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#2c1260',
    density: 0.02,
    hemi: ['#d9c4ff', '#4a2a8c', 0.85],
    key: ['#fff2f8', 1.55, [3, 5, 5]],
    env: 0.4,
    points: [['#ff58c8', 10, [2.6, 1.8, -2]]],
  })
  const plane = mirror(quality)
  const { group, turn } = rings(quality)
  scene.add(
    nebula(),
    plane,
    group,
    prisms(quality),
    stairs(),
    impossible([
      [[-6.6, 3.7, -19], 1.35],
      [[19, 4.6, -21], 1.7],
      [[-24, 4.4, -13], 1.6],
    ]),
    particles(quality, {
      count: 160,
      color: '#ff9ae8',
      color2: '#a0b0ff',
      size: 5,
      spread: 9,
      height: 5,
      speed: 0.14,
      sway: 0.5,
      inner: 1.2,
    }),
  )
  return finish(scene, {
    lift: 0.13,
    float: 0.05,
    bloom: 0.35,
    tick: turn,
    dispose: () => plane.dispose(),
  })
}

export default create
