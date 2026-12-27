import {
  BackSide,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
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
import {
  NOISE,
  base,
  camera,
  fbm,
  finish,
  particles,
  pick,
  rnd,
  smooth,
  terrain,
  time,
} from './kit'
import type { Height, Triple } from './kit'

/** The tallest spire, with a crown of broken pieces around it */
const TOWER = { x: 8.2, z: -17, tall: 9.4 }

/** Low dunes of ash and black glass */
const height: Height = (x, z) => {
  const r = Math.hypot(x, z)
  const dunes = (fbm(x * 0.15 + 8, z * 0.26 + 3) - 0.42) * 3
  return camera(z, smooth(2.6, 12, r) * dunes + (fbm(x * 0.9, z * 0.9) - 0.5) * 0.1)
}

/** Linear colour of the sky without the eclipse. Everything far away fades into it. */
const AIR = /* glsl */ `
const vec3 ECLIPSE=vec3(.1417,.1417,-.9797);
vec3 air(vec3 v){float h=v.y;vec3 c=mix(vec3(.235,.014,.026),vec3(.055,.005,.026),smoothstep(-.02,.17,h));
  c=mix(c,vec3(.008,.003,.014),smoothstep(.12,.55,h));
  return c+vec3(.6,.05,.035)*exp(-acos(clamp(dot(v,ECLIPSE),-1.,1.))*3.6)*.75;}
`

/** A black sun with its corona, streaks of cloud and a dead city on the horizon */
function eclipse(): Mesh {
  const mesh = new Mesh(
    new SphereGeometry(90, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float time;${NOISE}${AIR}
      // Roofs of the city: height at this angle, for one row of blocks
      vec2 block(float x,float s,float k){float q=x*s,i=floor(q);float r=hash(vec2(i,k));
        float slant=(fract(q)-.5)*(hash(vec2(i,k+4.))-.5)*.02*step(.6,r);return vec2(.012+r*r*.05+slant,i);}
      void main(){vec3 v=normalize(d);float h=v.y,x=atan(v.x,-v.z);vec3 c=air(v);
        vec3 side=normalize(cross(ECLIPSE,vec3(0.,1.,0.))),up=cross(side,ECLIPSE);
        vec2 m=vec2(dot(v,side),dot(v,up))/.082;float r=length(m),front=step(0.,dot(v,ECLIPSE));
        float a=atan(m.y,m.x);vec2 ring=vec2(cos(a),sin(a));
        float rays=.45+.9*pow(noise(ring*3.4+time*.03)*.6+noise(ring*9.-time*.04)*.4,1.6);
        float out1=max(r-1.,0.);
        vec3 corona=vec3(2.3,.95,.62)*exp(-out1*26.)+vec3(1.25,.17,.09)*exp(-out1*4.6)*rays+vec3(.5,.03,.03)*exp(-out1*1.5)*rays*.7;
        c+=corona*front*smoothstep(.985,1.005,r);
        // Long thin clouds, lit from behind
        float n=fbm(vec2(x*2.6+time*.006,h*22.)+fbm(vec2(x*6.,h*12.))*.8);
        float cloud=smoothstep(.46,.78,n)*smoothstep(.015,.08,h)*(1.-smoothstep(.3,.5,h));
        c=mix(c,vec3(.035,.006,.016)+vec3(.55,.05,.035)*exp(-out1*1.1)*front,cloud*.75*smoothstep(.9,1.35,mix(9.,r,front)));
        c=mix(c,vec3(.004,.0015,.004),front*(1.-smoothstep(.985,1.005,r)));
        float px=fwidth(h);
        for(int i=0;i<2;i++){float k=float(i);vec2 b=block(x,34.-k*13.,k+2.);float top=b.x*(1.+k*.35);
          vec3 wall=mix(air(vec3(v.x,.02,v.z)),vec3(.012,.004,.012),.42+k*.36);
          vec2 w=vec2(x*(34.-k*13.)*5.,h*330.);float lit=step(.93,hash(floor(w)+b.y))*step(.3,fract(w.x))*step(.4,fract(w.y));
          wall+=vec3(.9,.22,.1)*lit*step(h,top-.004)*(.35+.15*sin(time*.5+hash(floor(w))*40.));
          c=mix(c,wall,(1.-smoothstep(-px,px,h-top)));}
        c=mix(c,vec3(.33,.02,.032),(1.-smoothstep(-.02,.03,h))*.85);
        gl_FragColor=vec4(c,1.);}`,
    }),
  )
  mesh.frustumCulled = false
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

/** Black glass: it only shows what it reflects, and a red edge towards the eclipse */
function glass(move = ''): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { time },
    vertexShader: `uniform float time;varying vec3 n,wp;varying vec2 lp;varying float id;
    mat2 spin(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
    void main(){lp=position.xz;id=fract(float(gl_InstanceID)*.618);vec4 w=instanceMatrix*vec4(position,1.);mat3 b=mat3(instanceMatrix);
      // Far taller than wide: without this the normals would point up
      n=normalize(b*(normal/vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2]))));
      ${move}
      wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float time;varying vec3 n,wp;varying vec2 lp;varying float id;${NOISE}${AIR}
    void main(){vec3 e=wp-cameraPosition;float d=length(e);vec3 v=e/d,m=normalize(n);
      vec3 r=reflect(v,m);float f=pow(1.-max(dot(m,-v),0.),3.);
      // Facets a little out of true break the reflection
      r=normalize(r+(vec3(noise(wp.xy*.9+id*9.),noise(wp.yz*.9),noise(wp.xz*.9+5.))-.5)*.12);
      vec3 seen=air(vec3(r.x,abs(r.y)*.7,r.z));
      vec3 c=vec3(.006,.004,.011)+seen*(.05+.8*f);
      // Cold light of the other side of the sky, so that the forms are not lost
      c+=vec3(.022,.021,.05)*pow(max(dot(m,normalize(vec3(-.5,.35,.8))),0.),1.5);
      float rim=max(dot(m,normalize(vec3(ECLIPSE.x*2.,.25,-.55))),0.);
      c+=vec3(1.5,.15,.09)*rim*(.04+2.*f);
      c+=vec3(1.1,.09,.06)*f*max(dot(v,ECLIPSE),0.)*.5;
      // A thread of light along the edges
      float g=abs(fract(atan(lp.x,lp.y)*.79577+.5)-.5);float line=1.-smoothstep(0.,fwidth(g)*1.4+.006,g);
      c+=vec3(1.3,.12,.07)*line*(.25+.75*max(dot(normalize(vec3(ECLIPSE.x-wp.x*.03,.1,-.3)),m)+.6,0.));
      gl_FragColor=vec4(mix(c,air(v),(1.-exp(-pow(d*.021,2.)))*.85),1.);}`,
  })
}

/** A leaning needle with a slanted tip, 1 metre tall before scaling */
function needle(): BufferGeometry {
  const geometry = new CylinderGeometry(0.42, 1, 1, 5, 1).translate(0, 0.5, 0)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    if (at.getY(i) > 0.9) at.setY(i, 0.86 + at.getX(i) * 0.3 + at.getZ(i) * 0.12)
  }
  const sharp = geometry.toNonIndexed()
  geometry.dispose()
  sharp.computeVertexNormals()
  return sharp
}

function spires(quality: Quality): InstancedMesh {
  const count = pick(quality, 74, 110)
  const mesh = new InstancedMesh(needle(), glass(), count)
  const byHand: [number, number, number, number, number][] = [
    // x, z, height, lean to a side, width
    [TOWER.x, TOWER.z, TOWER.tall, -0.05, 1.25],
    [TOWER.x + 2.3, TOWER.z + 0.8, 5.6, -0.2, 0.85],
    [TOWER.x - 2, TOWER.z - 0.4, 4.2, 0.16, 0.75],
    [-9.4, -13.5, 6.6, 0.12, 1.05],
    [-7.4, -12.6, 3.7, -0.2, 0.7],
    [-11.6, -13, 4.6, 0.3, 0.8],
    [-14.5, -4.4, 7, -0.08, 1.1],
    [-12.8, -3.4, 3.4, 0.24, 0.7],
    [14.2, -5, 6.4, 0.1, 1.1],
    [12.6, -4, 3, -0.22, 0.7],
  ]
  place(mesh, count, (o, i) => {
    if (i < byHand.length) {
      const [x, z, tall, lean, wide] = byHand[i]
      o.position.set(x, height(x, z) - 0.4, z)
      o.rotation.set(0.05, i * 1.3, 0)
      o.rotation.z = lean
      o.scale.set(wide, tall + 0.4, wide)
      return
    }
    const angle = Math.PI * (0.9 + rnd(i, 1) * 1.2)
    // Shards near the subject, needles far away
    const small = i % 5 < 3
    const r = small ? 3.6 + rnd(i, 2) * 9 : 20 + rnd(i, 2) * 20
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    const tall = small ? 0.25 + rnd(i, 3) * rnd(i, 4) * 1.5 : 3 + rnd(i, 3) * 6
    const wide = small ? tall * (0.16 + rnd(i, 5) * 0.12) : 0.5 + rnd(i, 5) * 0.9
    o.position.set(x, height(x, z) - tall * 0.12, z)
    o.rotation.set((rnd(i, 6) - 0.5) * 0.7, rnd(i, 7) * 6, (rnd(i, 8) - 0.5) * (small ? 1 : 0.3))
    o.scale.set(wide, tall, wide)
  })
  return mesh
}

/** Pieces of the tower that never fell: they turn around it */
function crown(quality: Quality): InstancedMesh {
  const count = pick(quality, 22, 34)
  const mesh = new InstancedMesh(
    needle(),
    glass(
      `vec3 o=vec3(${TOWER.x.toFixed(1)},0.,${TOWER.z.toFixed(1)});float a=time*(.05+id*.03);
       w.xyz-=o;w.xz=spin(a)*w.xz;n.xz=spin(a)*n.xz;w.xyz+=o;w.y+=sin(time*.4+id*30.)*.16;`,
    ),
    count,
  )
  const ground = height(TOWER.x, TOWER.z)
  place(mesh, count, (o, i) => {
    const a = (i / count) * Math.PI * 2 + rnd(i, 21) * 0.3
    const r = 2.3 + rnd(i, 22) * 1.1
    const s = 0.16 + rnd(i, 23) * 0.5
    o.position.set(
      TOWER.x + Math.cos(a) * r,
      ground + 4.4 + Math.sin(a) * 0.55 + rnd(i, 24) * 0.5,
      TOWER.z + Math.sin(a) * r,
    )
    o.rotation.set(rnd(i, 25) * 6, rnd(i, 26) * 6, rnd(i, 27) * 6)
    o.scale.set(s * 0.34, s * 1.3, s * 0.34)
  })
  return mesh
}

/** Crooked street lamps, the last thing left of the city here. One still works. */
function lamps(): Group {
  const parts = [
    new CylinderGeometry(0.035, 0.06, 2.9, 8).translate(0, 1.45, 0),
    new CylinderGeometry(0.1, 0.13, 0.24, 8).translate(0, 0.1, 0),
    new CylinderGeometry(0.025, 0.025, 0.7, 6).rotateZ(Math.PI / 2).translate(0.32, 2.86, 0),
    new CylinderGeometry(0.05, 0.17, 0.16, 10).translate(0.62, 2.78, 0),
  ]
  const post = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  const spots: [number, number, number, number][] = [
    [3.7, -4.3, 2.7, 0.07],
    [-5.6, -7.6, 0.5, -0.12],
    [-8.4, -1.4, 1.4, 0.2],
    [9.6, -1.6, 2.6, -0.16],
  ]
  const posts = new InstancedMesh(
    post,
    new MeshStandardMaterial({ color: '#17131c', roughness: 0.5, metalness: 0.4 }),
    spots.length,
  )
  const bulb = new Mesh(
    new SphereGeometry(0.075, 14, 10),
    new ShaderMaterial({
      uniforms: { time },
      vertexShader: `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float time;void main(){gl_FragColor=vec4(vec3(1.9,1.2,2.6)*(.92+.08*sin(time*1.7)),1.);}`,
    }),
  )
  const head = new Vector3(0.62, 2.69, 0)
  place(posts, spots.length, (o, i) => {
    const [x, z, turn, lean] = spots[i]
    o.position.set(x, height(x, z) - 0.05, z)
    o.rotation.set(0, turn, lean)
    if (i === 0) {
      o.updateMatrix()
      bulb.position.copy(head).applyMatrix4(o.matrix)
    }
  })
  posts.castShadow = true
  const group = new Group()
  group.add(posts, bulb)
  return group
}

/** Red mist over the ground: what is dark stands out against it */
function mist(quality: Quality): InstancedMesh {
  const count = pick(quality, 2, 3)
  const mesh = new InstancedMesh(
    new PlaneGeometry(84, 84).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { time },
      vertexShader: `varying vec3 wp;varying float k;void main(){vec4 w=instanceMatrix*vec4(position,1.);k=float(gl_InstanceID);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 wp;varying float k;uniform float time;${NOISE}
      void main(){vec2 p=wp.xz;float r=length(p);vec2 q=p*.24+vec2(time*.05+k*3.7,k*1.9-time*.03);
        float n=noise(q)*.55+noise(q*2.1+3.)*.3+noise(q*4.3+7.)*.15;
        float a=smoothstep(.3,.8,n)*smoothstep(2.2,7.,r)*(1.-smoothstep(30.,41.,r))*(1.-smoothstep(1.5,4.,p.y));
        gl_FragColor=vec4(.52,.035,.05,a*.42);}`,
    }),
    count,
  )
  place(mesh, count, (o, i) => o.position.set(0, 0.2 + i * 0.24, 0))
  mesh.renderOrder = 1
  return mesh
}

/** Flakes of ash, some still burning at the edges */
function ash(quality: Quality): InstancedMesh {
  const count = pick(quality, 130, 260)
  const geometry = new PlaneGeometry(1, 0.7, 2, 1)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.abs(at.getX(i)) * 0.4)
  const spot = new Float32Array(count * 4)
  for (let i = 0; i < spot.length; i++) spot[i] = rnd(i, 131)
  geometry.setAttribute('spot', new InstancedBufferAttribute(spot, 4))
  const mesh = new InstancedMesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `attribute vec4 spot;uniform float time;varying vec2 at;varying float k,a;
      mat2 spin(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
      void main(){at=uv-.5;k=spot.w;float t=fract(spot.x+time*(.018+spot.y*.018));vec3 p=position*(.018+.045*spot.z*spot.z);
        p.yz=spin(time*(.8+spot.y)+spot.x*40.)*p.yz;p.xy=spin(time*.6+spot.w*40.)*p.xy;
        float g=3.1416*(.8+spot.z*17.31-floor(spot.z*17.31)*1.)*1.35,r=1.3+spot.w*9.;
        p+=vec3(cos(g)*r+(t-.5)*3.+sin(time*.5+spot.y*30.)*.5,5.-t*5.2,sin(g)*r+cos(time*.4+spot.x*30.)*.4);
        a=smoothstep(0.,.08,t)*(1.-smoothstep(.92,1.,t));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 at;varying float k,a;void main(){float e=length(at*vec2(1.,1.2));
        vec3 c=mix(vec3(.05,.04,.055),vec3(.17,.13,.16),fract(k*7.));c=mix(c,vec3(2.2,.45,.12),step(.78,fract(k*13.))*smoothstep(.15,.45,e));
        gl_FragColor=vec4(c,a*(1.-smoothstep(.46,.54,e)));}`,
    }),
    count,
  )
  place(mesh, count, () => {})
  mesh.renderOrder = 2
  return mesh
}

/** Crows in circles, far away */
function crows(quality: Quality): InstancedMesh {
  const count = pick(quality, 14, 22)
  const geometry = new BufferGeometry()
  // Two wings of two triangles, and a body
  const points: Triple[] = [
    [0, 0, 0.22],
    [0, 0, -0.2],
    [0.42, 0, 0.12],
    [0.42, 0, -0.1],
    [1, 0, -0.16],
    [-0.42, 0, 0.12],
    [-0.42, 0, -0.1],
    [-1, 0, -0.16],
    [0, 0, 0.42],
    [0.07, 0, 0],
    [-0.07, 0, 0],
    [0, 0, -0.42],
  ]
  geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3))
  geometry.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 0, 5, 1, 1, 5, 6, 5, 7, 6, 8, 9, 10, 11, 10, 9])
  const mesh = new InstancedMesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { time },
      vertexShader: `uniform float time;varying float d;void main(){float i=float(gl_InstanceID),k=fract(i*.618);vec3 p=position;
        // Flaps, then glides
        float beat=sin(time*(5.+k*2.)+i*3.)*smoothstep(-.3,.4,sin(time*.5+i*2.));
        p.y+=abs(p.x)*(beat*.6+.14)-step(.9,abs(p.x))*beat*.16;p*=.2+.1*k;
        float a=-time*(.13+k*.05)+i*1.7,r=4.+k*7.;vec3 f=vec3(-sin(a),0.,cos(a))*-1.;vec3 s=vec3(-f.z,0.,f.x);
        vec3 w=s*p.x+vec3(0.,p.y+p.x*-.25,0.)+f*p.z;
        w+=vec3(1.5+cos(a)*r,3.4+k*2.6+sin(a*2.+i)*.3,-20.+sin(a)*r*.6);
        vec4 v=viewMatrix*vec4(w,1.);d=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying float d;void main(){gl_FragColor=vec4(mix(vec3(.008,.004,.012),vec3(.2,.014,.03),1.-exp(-pow(d*.015,2.))),1.);}`,
    }),
    count,
  )
  place(mesh, count, () => {})
  return mesh
}

/** What is left outside a dead city, under an eclipse */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#7a1a24',
    density: 0.024,
    hemi: ['#d8d4f0', '#5a2030', 0.8],
    key: ['#f4f0ff', 1.75, [-3, 5, 5]],
    env: 0.4,
    points: [['#a070ff', 16, [3.1, 2.4, -3.8]]],
  })
  for (const [x, power] of [
    [5, 2],
    [-5, 1.4],
  ]) {
    const rim = new DirectionalLight(new Color('#ff3a2c'), power)
    rim.position.set(x, 0.9, -6)
    scene.add(rim)
  }
  scene.add(
    eclipse(),
    terrain(
      quality,
      height,
      '#1c1822',
      `float ripple=fbm(vec2(wp.x*.9+fbm(wp.xz*.5)*2.,wp.z*2.6));
      diffuseColor.rgb*=.5+.95*ripple+.25*noise(wp.xz*30.);
      // Sheets of black glass, or of water, that hold the light of the eclipse
      vec3 eye=normalize(wp-cameraPosition);
      float sheet=smoothstep(.5,.58,fbm(wp.xz*.5+13.))*smoothstep(1.3,2.2,length(wp.xz));
      vec2 w=vec2(noise(wp.xz*2.+time*.12),noise(wp.xz*2.+8.-time*.1))-.5;
      vec3 up=normalize(vec3(w.x*.07,1.,w.y*.12));vec3 r=reflect(eye,up);
      float f=.06+.94*pow(1.-max(dot(up,-eye),0.),3.);
      float near=1.-smoothstep(.0,.2,distance(normalize(vec2(r.x,-r.z)),normalize(vec2(.1417,.9797))));
      vec3 sky=mix(vec3(.24,.014,.024),vec3(.05,.006,.02),smoothstep(0.,.3,r.y))+vec3(1.3,.2,.11)*near*(1.-smoothstep(.08,.36,abs(r.y-.16)));
      diffuseColor.rgb*=1.-.75*sheet;
      totalEmissiveRadiance+=sky*f*sheet*.6+vec3(.05,.004,.008)*(1.-sheet)*ripple;
      float foot=mix(.3,1.,smoothstep(.15,1.35,length(wp.xz)));diffuseColor.rgb*=foot;totalEmissiveRadiance*=foot;`,
    ),
    spires(quality),
    crown(quality),
    lamps(),
    crows(quality),
    mist(quality),
    ash(quality),
    particles(quality, {
      count: 120,
      color: '#ff4a28',
      color2: '#ff9a50',
      size: 4,
      spread: 10,
      height: 5,
      speed: 0.35,
      sway: 0.7,
      inner: 1.2,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.34 })
}

export default create
