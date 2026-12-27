import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

export const time = { value: 0 }
const small = innerWidth < 820

export const NOISE = /* glsl */ `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 hash2(vec2 p){return vec2(hash(p),hash(p+19.7));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
float cracks(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float d=length(g+hash2(i+g)-f);
    if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
`

// Value noise on the CPU, for terrain height
const rnd = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const vnoise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y)
  let f = x - i, g = y - j
  f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g)
  const a = rnd(i, j), b = rnd(i + 1, j), c = rnd(i, j + 1), d = rnd(i + 1, j + 1)
  return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.28 + vnoise(x * 4.3, y * 4.3) * 0.17
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

function sky({ top, mid, low, sun, sunColor, sunSize = 0.03, halo = 0.4, clouds = 0.5, cloudColor, stars = 0 }) {
  return new T.Mesh(
    new T.SphereGeometry(90, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: {
        time, top: { value: new T.Color(top) }, mid: { value: new T.Color(mid) }, low: { value: new T.Color(low) },
        sun: { value: new T.Vector3(...sun).normalize() }, sunColor: { value: new T.Color(sunColor) },
        cloudColor: { value: new T.Color(cloudColor ?? sunColor) }, k: { value: new T.Vector4(sunSize, halo, clouds, stars) },
      },
      vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float time;uniform vec3 top,mid,low,sun,sunColor,cloudColor;uniform vec4 k;${NOISE}
      void main(){vec3 v=normalize(d);float h=max(v.y,0.);
        vec3 c=mix(low,mid,smoothstep(0.,.22,h));c=mix(c,top,smoothstep(.16,.75,h));
        vec2 uv=v.xz/(h+.22);
        vec2 sc=v.xy*85.;float s=step(.982,hash(floor(sc)))*smoothstep(.16,.0,length(fract(sc)-.5))*k.w*smoothstep(.04,.3,h);c+=s*2.;
        float a=acos(clamp(dot(v,sun),-1.,1.));
        c+=sunColor*(smoothstep(k.x,k.x*.86,a)*1.5+exp(-a*5.)*k.y);
        float n=fbm(uv*1.5+vec2(time*.012,0.)+fbm(uv*2.4-time*.008)*.7);
        float m=smoothstep(.42,.86,n)*k.z*smoothstep(.0,.16,h);
        c=mix(c,cloudColor*(.35+.65*exp(-a*1.6)),m);
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
}

export function particles({ count, color, color2 = color, size, spread, height, speed, sway = 0.4, inner = 0 }) {
  const n = small ? count >> 1 : count
  const seed = new Float32Array(n * 4)
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random()
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('seed', new T.BufferAttribute(seed, 4))
  const p = new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { time, c1: { value: new T.Color(color) }, c2: { value: new T.Color(color2) }, k: { value: new T.Vector4(spread, height, speed, sway) }, s: { value: new T.Vector2(size * Math.min(devicePixelRatio, 2), inner) } },
    vertexShader: `attribute vec4 seed;uniform float time;uniform vec4 k;uniform vec2 s;varying float a;varying float m;
      void main(){float t=fract(seed.x+time*k.z*(.5+seed.w)/k.y);float r=s.y+sqrt(seed.y)*(k.x-s.y);float an=seed.z*6.2832+time*.05;
        vec3 p=vec3(cos(an)*r,t*k.y,sin(an)*r);
        p.x+=sin(time*(.6+seed.w)+seed.x*40.)*k.w;p.z+=cos(time*(.5+seed.y)+seed.z*40.)*k.w;
        a=smoothstep(0.,.12,t)*smoothstep(1.,.55,t)*(.55+.45*sin(time*(2.+seed.w*4.)+seed.y*30.));m=seed.w;
        vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=s.x*(.4+seed.w)*9./-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform vec3 c1,c2;varying float a;varying float m;void main(){float d=length(gl_PointCoord-.5);float g=smoothstep(.5,.0,d);gl_FragColor=vec4(mix(c1,c2,m)*2.,g*g*a);}`,
  }))
  p.frustumCulled = false
  return p
}

function terrain(height, color, patch) {
  const seg = small ? 140 : 220
  const g = new T.PlaneGeometry(110, 110, seg, seg).rotateX(-Math.PI / 2)
  const a = g.attributes.position
  // Denser vertices near the subject
  for (let i = 0; i < a.count; i++) {
    const w = (v) => Math.sign(v) * 55 * Math.pow(Math.abs(v) / 55, 1.6)
    const x = w(a.getX(i)), z = w(a.getZ(i))
    a.setXYZ(i, x, height(x, z), z)
  }
  g.computeVertexNormals()
  const m = new T.MeshStandardMaterial({ color, roughness: 0.92 })
  m.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wp;uniform float time;${NOISE}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${patch}`)
  }
  const mesh = new T.Mesh(g, m)
  mesh.receiveShadow = true
  return mesh
}

function rocks(count, color, min, max, scale, height = () => 0, detail = 2) {
  const ico = new T.IcosahedronGeometry(1, detail)
  ico.deleteAttribute('normal'); ico.deleteAttribute('uv')
  const g = mergeVertices(ico)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(p, i)
    v.multiplyScalar(0.62 + 0.7 * fbm(v.x * 1.7 + 9, v.y * 1.7 + v.z * 2.1))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true }), count)
  const o = new T.Object3D()
  for (let i = 0; i < count; i++) {
    // Leave the space between camera and subject clear
    const an = Math.PI * (0.92 + rnd(i, 3) * 1.16), r = min + rnd(i, 7) * (max - min), s = scale * (0.4 + rnd(i, 11) * 1.3)
    const x = Math.cos(an) * r, z = Math.sin(an) * r
    o.position.set(x, height(x, z), z)
    o.rotation.set(rnd(i, 1) * 6, rnd(i, 2) * 6, 0)
    o.scale.set(s, s * (0.7 + rnd(i, 5) * 0.9), s)
    o.updateMatrix(); m.setMatrixAt(i, o.matrix)
  }
  m.castShadow = m.receiveShadow = true
  return m
}

function base(o) {
  const s = new T.Scene()
  s.fog = new T.FogExp2(o.fog, o.density)
  s.environmentIntensity = o.env ?? 0.35
  s.add(new T.HemisphereLight(o.hemi[0], o.hemi[1], o.hemi[2]))
  const key = new T.DirectionalLight(o.key[0], o.key[1])
  key.position.set(...o.key[2]).normalize().multiplyScalar(12)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 })
  key.shadow.normalBias = 0.03; key.shadow.radius = 5
  s.add(key)
  for (const [c, i, p] of o.points ?? []) { const l = new T.PointLight(c, i, 14, 1.6); l.position.set(...p); s.add(l) }
  return s
}

function fire() {
  const s = base({
    fog: '#4a1710', density: 0.02, hemi: ['#ff9a6a', '#3a1008', 0.9], key: ['#ffd2a4', 3.2, [3, 5, 5]],
    points: [['#ff4a10', 26, [-2.6, 0.5, -1.8]], ['#ff7a20', 18, [2.8, 0.4, -1.4]]],
  })
  s.add(sky({ top: '#160a12', mid: '#5a1a14', low: '#c8431a', sun: [-0.42, 0.2, -1], sunColor: '#ff7a30', sunSize: 0.001, halo: 0.7, clouds: 0.85, cloudColor: '#8a3020' }))
  const vx = -15, vz = -36
  const h = (x, z) => {
    const r = Math.hypot(x, z), d = Math.hypot(x - vx, z - vz)
    const cone = d < 2.4 ? 15 - (2.4 - d) * 0.8 : 19.5 * Math.exp(-d / 9.2)
    return smooth(2.6, 12, r) * (fbm(x * 0.22, z * 0.22) - 0.32) * 4.2 + cone * smooth(8, 20, r) - 0.02
  }
  s.add(terrain(h, '#241d20', `
    float d0=length(wp.xz-vec2(${vx}.,${vz}.));float cone=smoothstep(17.,5.,d0);
    float cr=cracks(wp.xz*.62+fbm(wp.xz*1.3)*.55);
    float w=mix(.05,.13,smoothstep(1.4,6.,length(wp.xz)));
    float heat=.45+.55*sin(time*.7+fbm(wp.xz*.7+time*.06)*9.);
    float lava=smoothstep(w,0.,cr)*(1.-cone);
    float glow=smoothstep(w*4.5,0.,cr)*(1.-cone);
    float an=atan(wp.x-(${vx}.),wp.z-(${vz}.));
    lava+=cone*smoothstep(.56,.72,noise(vec2(an*4.5,d0*.16-time*.05)+fbm(wp.xz*.4)))*1.3;
    lava+=smoothstep(3.1,1.6,d0)*2.;
    diffuseColor.rgb*=.55+.9*fbm(wp.xz*3.);
    totalEmissiveRadiance+=vec3(1.9,.34,.03)*lava*(.7+heat)+vec3(.5,.05,.0)*glow*glow*(.4+heat*.6);`))
  s.add(rocks(46, '#2a2023', 5, 20, 0.75, h))
  s.add(particles({ count: 420, color: '#ff5a14', color2: '#ffc060', size: 6, spread: 9, height: 6, speed: 0.7, sway: 0.5 }))
  return s
}

function water() {
  const s = base({
    fog: '#5f8fa8', density: 0.014, hemi: ['#a8dcf5', '#0f3a55', 1.5], key: ['#fff0d2', 3, [3, 4, 4]],
    points: [['#48c8ff', 14, [-2.5, 0.8, -1.5]]],
  })
  const sunV = [0.5, 0.17, -1]
  s.add(sky({ top: '#0c2f58', mid: '#3a86b0', low: '#ffd2a0', sun: sunV, sunColor: '#ffc98a', sunSize: 0.05, halo: 0.5, clouds: 0.75, cloudColor: '#ffe2c8' }))
  const g = new T.PlaneGeometry(150, 150, 240, 240).rotateX(-Math.PI / 2)
  const a = g.attributes.position
  for (let i = 0; i < a.count; i++) {
    const w = (v) => Math.sign(v) * 75 * Math.pow(Math.abs(v) / 75, 1.9)
    a.setXYZ(i, w(a.getX(i)), 0, w(a.getZ(i)))
  }
  const sea = new T.Mesh(g, new T.ShaderMaterial({
    uniforms: { time, sun: { value: new T.Vector3(...sunV).normalize() } },
    vertexShader: `varying vec3 wp;uniform float time;
      float wave(vec2 p){float r=length(p);float h=sin(p.x*.7+time*1.1)*.10+sin(p.y*.9-time*.9+p.x*.3)*.08+sin(dot(p,vec2(1.7,1.3))+time*1.7)*.035;
        h+=sin(r*5.-time*3.6)*.05*exp(-r*.75);return h;}
      void main(){vec3 p=position;p.y+=wave(p.xz);wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 wp;uniform float time;uniform vec3 sun;${NOISE}
      float H(vec2 p){float r=length(p);return sin(p.x*.7+time*1.1)*.10+sin(p.y*.9-time*.9+p.x*.3)*.08+sin(dot(p,vec2(1.7,1.3))+time*1.7)*.035+sin(r*5.-time*3.6)*.05*exp(-r*.75)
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
        float q=length(p);float foam=smoothstep(.52,.74,fbm(p*4.+time*.25))*(smoothstep(2.1,.9,q)+.0);
        foam+=smoothstep(.36,.44,h)*.5*smoothstep(.45,.7,fbm(p*5.-time*.2));
        c=mix(c,vec3(.86,.95,1.),clamp(foam,0.,.85));
        c=mix(c,vec3(.72,.55,.42),1.-exp(-pow(dist*.0145,2.)));
        gl_FragColor=vec4(c,1.);}`,
  }))
  sea.frustumCulled = false
  s.add(sea)
  s.add(rocks(16, '#3a4652', 11, 30, 2.3, () => -0.7))
  s.add(particles({ count: 260, color: '#bfeaff', size: 4.5, spread: 3.4, height: 2.2, speed: 0.55, sway: 0.25, inner: 0.7 }))
  return s
}

function grass() {
  const s = base({
    fog: '#b5d3a8', density: 0.021, hemi: ['#dcefff', '#36561f', 0.75], key: ['#fff0c0', 2.9, [4, 5, 3]], env: 0.22,
  })
  s.add(sky({ top: '#4a9ad0', mid: '#a8dcd8', low: '#f6f0b8', sun: [0.45, 0.3, -1], sunColor: '#fff2b0', sunSize: 0.05, halo: 0.55, clouds: 0.7, cloudColor: '#ffffff' }))
  const h = (x, z) => smooth(2.4, 16, Math.hypot(x, z)) * (fbm(x * 0.13, z * 0.13) - 0.25) * 4.5
  s.add(terrain(h, '#4c7a2a', `diffuseColor.rgb*=.6+.8*fbm(wp.xz*1.4);`))
  const n = small ? 16000 : 52000
  const blade = new T.PlaneGeometry(0.035, 0.34, 1, 3).translate(0, 0.17, 0)
  const b = blade.attributes.position
  for (let i = 0; i < b.count; i++) b.setX(i, b.getX(i) * (1 - b.getY(i) / 0.36))
  const g = new T.InstancedBufferGeometry().copy(blade)
  const off = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    const an = Math.random() * 6.2832, r = 0.75 + Math.pow(Math.random(), 1.5) * 17
    const x = Math.cos(an) * r, z = Math.sin(an) * r
    off.set([x, h(x, z) - 0.02, z, Math.random()], i * 4)
  }
  g.setAttribute('off', new T.InstancedBufferAttribute(off, 4)); g.instanceCount = n
  const field = new T.Mesh(g, new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { time },
    vertexShader: `attribute vec4 off;uniform float time;varying float y;varying float k;varying float ds;varying float sh;${NOISE}
      void main(){y=position.y/.34;k=off.w;float a=off.w*40.;float near=smoothstep(.7,2.,length(off.xz));
        vec3 p=position;p.y*=(.45+off.w*.9)*mix(.45,1.,near);p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
        float w=noise(off.xz*.45+time*vec2(.8,.35));p.xz+=vec2(.8,.35)*y*y*(w-.25)*.3;
        sh=smoothstep(.55,1.7,length(off.xz-vec2(-.35,-.2)));
        vec4 v=viewMatrix*vec4(p+off.xyz,1.);ds=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying float y,k,ds,sh;void main(){vec3 c=mix(vec3(.035,.11,.012),mix(vec3(.24,.5,.06),vec3(.5,.62,.1),k),y);c*=mix(.4,1.15,sh);
      c=mix(c,vec3(.39,.58,.26),1.-exp(-pow(ds*.026,2.)));gl_FragColor=vec4(c,1.);}`,
  }))
  field.frustumCulled = false
  s.add(field)
  // Round-crowned trees
  const count = 60, crown = rocks(count, '#5b9a34', 15, 38, 1.7, (x, z) => h(x, z) + 3, 4)
  crown.material.flatShading = false; crown.material.color.set('#4f8f2e')
  s.add(crown)
  const trunk = new T.InstancedMesh(new T.CylinderGeometry(0.13, 0.26, 4, 7), new T.MeshStandardMaterial({ color: '#5a4030', roughness: 1 }), count)
  const o = new T.Object3D(), m = new T.Matrix4()
  for (let i = 0; i < count; i++) { crown.getMatrixAt(i, m); o.position.setFromMatrixPosition(m); o.position.y -= 1.9; o.updateMatrix(); trunk.setMatrixAt(i, o.matrix) }
  s.add(trunk)
  s.add(rocks(9, '#8a8f80', 3.4, 8, 0.4, h))
  s.add(particles({ count: 200, color: '#fff6b0', color2: '#d8ff90', size: 4.5, spread: 7, height: 3.4, speed: 0.12, sway: 0.6 }))
  return s
}

function ghost() {
  const s = base({
    fog: '#2a1a4a', density: 0.042, hemi: ['#a890ff', '#1c1034', 1.1], key: ['#d8d0ff', 2.6, [2, 5, 5]],
    points: [['#b040ff', 24, [-2.4, 1.2, -1.8]], ['#40ffd0', 9, [2.6, 0.6, -0.8]]],
  })
  s.add(sky({ top: '#07040f', mid: '#1c1040', low: '#5a3a90', sun: [0.3, 0.2, -1], sunColor: '#e8dcff', sunSize: 0.09, halo: 0.35, clouds: 0.8, cloudColor: '#6a4aa0', stars: 1 }))
  const h = (x, z) => smooth(2.2, 12, Math.hypot(x, z)) * (fbm(x * 0.2, z * 0.2) - 0.3) * 3
  s.add(terrain(h, '#2c2440', `diffuseColor.rgb*=.5+.9*fbm(wp.xz*2.4);
    float mist=fbm(wp.xz*.55+vec2(time*.09,time*.04));totalEmissiveRadiance+=vec3(.16,.07,.34)*smoothstep(.4,.8,mist)*smoothstep(1.2,5.,length(wp.xz));`))
  // Leafless trees
  const wood = new T.MeshStandardMaterial({ color: '#17101f', roughness: 1 })
  const limb = new T.CylinderGeometry(0.6, 1, 1, 6).translate(0, 0.5, 0)
  const grow = (parent, len, rad, depth, k) => {
    const m = new T.Mesh(limb, wood); m.scale.set(rad, len, rad); parent.add(m)
    if (!depth) return
    for (let i = 0; i < 3; i++) {
      const b = new T.Group(); b.position.y = len * (0.62 + i * 0.16)
      b.rotation.set(0.5 + rnd(k, i) * 0.6, rnd(k + 3, i) * 6.28, 0, 'YXZ'); parent.add(b)
      grow(b, len * (0.52 + rnd(k, i + 5) * 0.2), rad * 0.52, depth - 1, k * 1.7 + i)
    }
  }
  for (const [x, z, l] of [[-4.6, -5, 2.6], [4.8, -6.5, 3], [-8.5, -10, 3.4], [9.5, -11, 3.2], [1.6, -14, 3.4], [-3.4, -15, 3]]) {
    const t = new T.Group(); t.position.set(x, h(x, z) - 0.1, z); grow(t, l, l * 0.075, 3, x * 3 + 50); s.add(t)
  }
  // Tombstones
  const stone = new T.Shape(); stone.moveTo(-0.3, 0); stone.lineTo(-0.3, 0.65); stone.absarc(0, 0.65, 0.3, Math.PI, 0, true); stone.lineTo(0.3, 0)
  const sg = new T.ExtrudeGeometry(stone, { depth: 0.14, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 })
  const sm = new T.MeshStandardMaterial({ color: '#5a5470', roughness: 0.95 })
  for (const [x, z, r] of [[-2.9, -2.4, 0.2], [3.2, -2.9, -0.25], [-5.6, -3.6, 0.35], [1.9, -5, 0.1], [5.8, -4.6, -0.4], [-1.9, -6, -0.1]]) {
    const m = new T.Mesh(sg, sm); m.position.set(x, h(x, z) - 0.06, z); m.rotation.set(-0.06, r, r * 0.25); m.castShadow = true; s.add(m)
  }
  s.add(particles({ count: 90, color: '#a050ff', color2: '#50ffd8', size: 15, spread: 7, height: 3, speed: 0.16, sway: 0.7, inner: 1.4 }))
  return s
}

const make = { fire, water, grass, ghost }
const cache = {}
export const world = (name) => (cache[name] ??= make[name]())

let holoScene
export function holo() {
  if (holoScene) return holoScene
  const s = base({
    fog: '#05080f', density: 0.05, hemi: ['#6ab8ff', '#0a0a14', 0.2], key: ['#fff4ea', 1.5, [2, 4, 6]], env: 0.3,
    points: [['#30c0ff', 2.2, [0, 0.7, 0]]],
  })
  s.background = new T.Color('#05080f')
  const cyan = { value: new T.Color('#3cc8ff') }
  const flat = (geo, frag, y, blending = T.AdditiveBlending) => {
    const m = new T.Mesh(geo, new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, blending, uniforms: { time, c: cyan },
      vertexShader: `varying vec3 p;varying vec2 u;varying float dz;void main(){p=position;u=uv;vec4 v=modelViewMatrix*vec4(position,1.);dz=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec3 p;varying vec2 u;varying float dz;uniform float time;uniform vec3 c;${NOISE}void main(){${frag}}`,
    }))
    m.position.y = y; s.add(m); return m
  }
  const disc = (r0, r1) => new T.RingGeometry(r0, r1, 128, 1).rotateX(-Math.PI / 2)
  flat(disc(1.5, 26), `float r=length(p.xz);vec2 g=abs(fract(p.xz*.8)-.5);float l=smoothstep(.5-.02*(1.+dz*.12),.5,max(g.x,g.y));
    float pulse=smoothstep(.5,0.,abs(r-mod(time*2.4,22.)));gl_FragColor=vec4(c,l*exp(-r*.17)*(.2+pulse*.9));`, -0.55)
  const floor = new T.Mesh(new T.CircleGeometry(40, 64).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#0a0f1a', roughness: 0.45, metalness: 0.5 }))
  floor.position.y = -0.56; floor.receiveShadow = true; s.add(floor)

  // The projector is the Pokedex itself: red lacquer, dark band, blue lens, three lamps
  const mat = (color, roughness, metalness = 0, o = {}) => new T.MeshPhysicalMaterial({ color, roughness, metalness, ...o })
  const lathe = (pts, m) => { const x = new T.Mesh(new T.LatheGeometry(pts.map((q) => new T.Vector2(...q)), 128), m); x.castShadow = x.receiveShadow = true; s.add(x); return x }
  const red = mat('#b80010', 0.32, 0.1, { clearcoat: 1, clearcoatRoughness: 0.12 })
  lathe([[0, -0.56], [1.72, -0.56], [1.8, -0.5], [1.8, -0.36], [1.74, -0.3], [1.66, -0.29]], red)
  lathe([[1.67, -0.31], [1.64, -0.29], [1.64, -0.22], [1.67, -0.2]], mat('#0b0d12', 0.5, 0.4))
  lathe([[1.67, -0.21], [1.72, -0.2], [1.68, -0.1], [1.52, -0.03], [1.32, -0.01], [1.3, -0.05]], mat('#aeb8c4', 0.34, 0.2, { clearcoat: 1 }))
  lathe([[1.31, -0.05], [1.12, -0.09], [0, -0.09]], mat('#0c1a28', 0.14, 0.6, { emissive: '#0a4a78', emissiveIntensity: 0.45 }))
  for (const [i, c] of ['#ff3a3a', '#ffd23a', '#3aff7a'].entries()) {
    const l = new T.Mesh(new T.SphereGeometry(0.045, 20, 14), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6 }))
    const an = Math.PI / 2 - 0.62 - i * 0.09; l.position.set(Math.cos(an) * 1.8, -0.42, Math.sin(an) * 1.8); s.add(l)
  }
  const lens = new T.Mesh(new T.SphereGeometry(0.15, 32, 20), mat('#2aa8ff', 0.08, 0, { emissive: '#0a78ff', emissiveIntensity: 0.9, clearcoat: 1 }))
  lens.position.set(0, -0.36, 1.72); lens.scale.set(1, 1, 0.5); s.add(lens)
  const rim = new T.Mesh(new T.TorusGeometry(0.17, 0.03, 16, 48), mat('#f2f5f8', 0.25, 0.2)); rim.position.set(0, -0.36, 1.76); s.add(rim)

  flat(disc(0.1, 1.12), `float r=length(p.xz);gl_FragColor=vec4(c,(.07+.3*smoothstep(.06,0.,abs(fract(r*4.-time*.5)-.5)))*smoothstep(1.12,.9,r));`, -0.07)
  flat(new T.CylinderGeometry(1.75, 1.12, 3.4, 96, 1, true), `float l=.5+.5*sin(u.y*150.-time*5.);float n=noise(vec2(u.x*70.,time*.5));
    gl_FragColor=vec4(c,pow(1.-u.y,1.7)*(.085+.05*l+.1*n*n));`, 1.63)
  const ring = (r, w, n, y, sp) => {
    const m = flat(disc(r, r + w), `float a=atan(p.z,p.x)/6.2832+.5;float t=step(.5,fract(a*${n}.));float gap=step(.12,fract(a*3.));gl_FragColor=vec4(c*1.4,t*gap*.75);`, y)
    m.userData.spin = sp; return m
  }
  const rings = [ring(1.42, 0.05, 120, 0.02, 0.12), ring(1.56, 0.02, 48, 0.02, -0.2), ring(1.62, 0.035, 90, 2.5, -0.1)]
  s.add(particles({ count: 240, color: '#5ad4ff', size: 3, spread: 1.3, height: 3, speed: 0.3, sway: 0.05 }))
  s.userData.tick = (dt) => rings.forEach((r) => (r.rotation.y += r.userData.spin * dt))
  return (holoScene = s)
}
