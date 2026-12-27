import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { world, holo, time } from './worlds.js'

const MODELS = 'https://cdn.jsdelivr.net/gh/Pokemon-3D-api/assets@a363e1b8e30102bdb8ec295f27644b867366aa8e/models/opt/regular/'
// y: lift over the ground (negative sinks it into the water); size: longest side in metres of the scene
const POKES = [
  { id: 6, world: 'fire', size: 2.9, turn: 0.35, y: 0 },
  { id: 130, world: 'water', size: 3.3, turn: 0.4, y: -0.36 },
  { id: 1, world: 'grass', size: 1.9, turn: 0.35, y: 0 },
  { id: 94, world: 'ghost', size: 2.3, turn: 0.3, y: 0.28 },
]
const TYPES = { fire: ['Fuego', '#ff8a3c'], flying: ['Volador', '#b9a6ff'], water: ['Agua', '#6cb4ff'], grass: ['Planta', '#8fdc5c'], poison: ['Veneno', '#d07ae0'], ghost: ['Fantasma', '#a98ae8'] }
const STATS = ['PS', 'Ataque', 'Defensa', 'At. esp.', 'Def. esp.', 'Velocidad']
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (id) => document.getElementById(id)
const q = new URLSearchParams(location.search)

const renderer = new T.WebGLRenderer({ canvas: $('scene'), powerPreference: 'high-performance' })
renderer.toneMapping = T.NeutralToneMapping
renderer.shadowMap.enabled = true
const environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
const camera = new T.PerspectiveCamera(32, 1, 0.1, 200)
const orbit = new OrbitControls(camera, renderer.domElement)
Object.assign(orbit, { enableDamping: true, enablePan: false, minDistance: 4.5, maxDistance: 10, minPolarAngle: 0.9, maxPolarAngle: 1.56, minAzimuthAngle: -1.1, maxAzimuthAngle: 1.1 })
const composer = new EffectComposer(renderer, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 }))
const pass = new RenderPass(new T.Scene(), camera)
const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.3, 0.5, 1)
composer.addPass(pass); composer.addPass(bloom); composer.addPass(new OutputPass())

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/'))
const holoU = { on: { value: 0 }, sweep: { value: 9 }, tint: { value: new T.Color('#3cc8ff') } }

function hologram(m) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uOn: holoU.on, uSweep: holoU.sweep, uTint: holoU.tint, time })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 hW;uniform float uOn,time;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        hW=(inverse(viewMatrix)*mvPosition).xyz;
        float gl=step(.992,fract(sin(floor(time*7.)*12.9)*4375.))*step(.5,fract(hW.y*2.3+time))*uOn;gl_Position.x+=gl*.05*gl_Position.w;`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 hW;uniform float uOn,uSweep,time;uniform vec3 uTint;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float k=uOn*smoothstep(uSweep-.02,uSweep+.02,hW.y);
        float fr=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.);
        float lum=dot(gl_FragColor.rgb,vec3(.3,.59,.11));
        float line=.72+.28*sin(hW.y*190.-time*6.);
        vec3 hc=(mix(uTint*(lum*1.7+.05),gl_FragColor.rgb,.4)+uTint*fr*1.5)*line;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,hc,k);
        gl_FragColor.a=mix(gl_FragColor.a,clamp(.5+fr*.5+lum*.3,0.,1.)*line,k);
        gl_FragColor.rgb+=uTint*3.*smoothstep(.035,0.,abs(hW.y-uSweep))*uOn;`)
  }
  return m
}

const models = {}
const model = (p) => (models[p.id] ??= loader.loadAsync(`${MODELS}${p.id}.glb`).then((g) => {
  const body = g.scene
  const mixer = new T.AnimationMixer(body)
  const clip = g.animations.find((a) => /idle|idol/i.test(a.name)) ?? g.animations[0]
  if (clip) { mixer.clipAction(clip).play(); mixer.update(0.4) }
  body.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false
    const fix = (m) => {
      const n = m.isMeshStandardMaterial ? m : new T.MeshStandardMaterial({ map: m.map, color: m.color, side: m.side, alphaTest: m.alphaTest, transparent: m.transparent, opacity: m.opacity })
      n.roughness = Math.max(n.roughness, 0.55); n.metalness = Math.min(n.metalness, 0.2)
      n.userData.t = n.transparent
      return hologram(n)
    }
    o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material)
  })
  body.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(body, true), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3())
  const k = p.size / Math.max(size.x, size.y, size.z)
  body.position.sub(new T.Vector3(mid.x, box.min.y, mid.z)).multiplyScalar(1)
  const group = new T.Group(), scaled = new T.Group()
  scaled.scale.setScalar(k); scaled.add(body); group.add(scaled)
  return { group, mixer, clip, scaled, k, height: size.y * k, wide: Math.max(size.x, size.z) * k }
}))

const facts = {}
const fact = (id) => (facts[id] ??= Promise.all(['pokemon', 'pokemon-species'].map((r) => fetch(`https://pokeapi.co/api/v2/${r}/${id}`).then((x) => { if (!x.ok) throw new Error(r); return x.json() }))))
const es = (l, k) => l.filter((x) => x.language.name === 'es').at(-1)?.[k]?.replace(/\s+/g, ' ')

function radar(v) {
  const at = (i, r) => { const a = (i / 6) * 2 * Math.PI - Math.PI / 2; return [150 + Math.cos(a) * r, 140 + Math.sin(a) * r] }
  const poly = (f) => v.map((_, i) => at(i, f(i)).map((n) => n.toFixed(1)).join()).join(' ')
  return `<svg viewBox="0 0 300 285" role="img" aria-label="${STATS.map((s, i) => `${s} ${v[i]}`).join(', ')}">
    ${[1, 0.66, 0.33].map((k) => `<polygon points="${poly(() => 92 * k)}" fill="none" stroke="#3cc8ff" stroke-opacity=".3"/>`).join('')}
    <polygon points="${poly((i) => Math.min(1, v[i] / 150) * 92)}" fill="#3cc8ff" fill-opacity=".28" stroke="#7fe0ff" stroke-width="2"/>
    ${STATS.map((s, i) => { const [x, y] = at(i, 118); return `<text x="${x}" y="${y}">${s}</text><text x="${x}" y="${y + 16}" style="font-size:16px;font-weight:700">${v[i]}</text>` }).join('')}</svg>`
}

let style = q.get('style') === 'holo' ? 'holo' : 'world', at = Math.max(0, POKES.findIndex((p) => p.id === +q.get('id'))), now, color = q.has('color'), turn = 0

function info([p, s]) {
  const types = p.types.map((t) => TYPES[t.type.name])
  document.body.style.setProperty('--accent', types[0][1])
  $('info').innerHTML = `<div class="num">N.º ${String(p.id).padStart(4, '0')}</div><h1>${es(s.names, 'name') ?? p.name}</h1>
    <div class="genus">${es(s.genera, 'genus') ?? ''}</div><div class="types">${types.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div>
    <p class="text">${es(s.flavor_text_entries, 'flavor_text') ?? ''}</p>
    <dl><div><dt>Altura</dt><dd>${(p.height / 10).toLocaleString('es')} m</dd></div><div><dt>Peso</dt><dd>${(p.weight / 10).toLocaleString('es')} kg</dd></div><div><dt>Captura</dt><dd>${s.capture_rate} de 255</dd></div></dl>`
  const v = p.stats.map((x) => x.base_stat)
  $('stats').innerHTML = style === 'holo' ? radar(v) : v.map((n, i) => `<div class="row"><span>${STATS[i]}</span><b>${n}</b><span class="bar"><i style="width:${Math.min(100, n / 1.6)}%"></i></span></div>`).join('')
}

function resize() {
  const w = innerWidth, h = innerHeight, wide = w > 820
  renderer.setPixelRatio(Math.min(devicePixelRatio, wide ? 2 : 1.75)); renderer.setSize(w, h, false)
  composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h)
  camera.aspect = w / h
  camera.fov = wide ? 32 : 44
  // Moves the subject away from the text: right on wide screens, up on phones
  if (wide) camera.setViewOffset(w, h, style === 'holo' ? 0 : -w * 0.045, 0, w, h)
  else camera.setViewOffset(w, h, 0, h * 0.17, w, h)
  camera.updateProjectionMatrix()
}

async function show() {
  const mine = ++turn, p = POKES[at]
  $('veil').classList.remove('off')
  document.querySelectorAll('#switch button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.to === style))
  document.querySelectorAll('#picker button').forEach((b, i) => b.setAttribute('aria-pressed', i === at))
  let m, f
  try { [m, f] = await Promise.all([model(p), fact(p.id), new Promise((r) => setTimeout(r, now && !calm ? 450 : 0))]) }
  catch (e) { if (mine === turn) { $('info').innerHTML = '<p class="text">No se pudo cargar este Pokémon. Revisá la conexión y volvé a elegirlo.</p>'; $('veil').classList.add('off'); delete models[p.id]; delete facts[p.id] } console.error(e); return }
  if (mine !== turn) return
  document.body.dataset.style = style
  const s = style === 'holo' ? holo() : world(p.world)
  s.environment = environment
  if (now) now.m.group.removeFromParent()
  // The projector has a fixed width, so the model is fitted to it
  const fit = style === 'holo' ? Math.min(2.2 / m.height, 3 / m.wide) : 1
  m.scaled.scale.setScalar(m.k * fit)
  m.group.rotation.y = p.turn; s.add(m.group)
  now = { m, p, s, style, height: m.height * fit, base: style === 'holo' ? 0.12 : p.y, float: style === 'holo' || p.world === 'ghost' ? 0.05 : p.world === 'water' ? 0.07 : 0 }
  pass.scene = s
  bloom.strength = style === 'holo' ? 0.42 : 0.3
  holoU.on.value = style === 'holo' ? 1 : 0
  holoU.sweep.value = color ? 9 : -9
  paint()
  resize(); info(f)
  const mid = now.base + now.height * 0.5
  orbit.target.set(0, style === 'holo' ? 0.95 : Math.max(0.9, mid), 0)
  camera.position.set(0.5, orbit.target.y + (style === 'holo' ? 0.85 : 0.35), style === 'holo' ? 8.2 : 6.4)
  orbit.update()
  history.replaceState(null, '', `?style=${style}&id=${p.id}${color ? '&color' : ''}`)
  $('solid').textContent = color ? 'Ver holograma' : 'Ver a color'
  window.ready = true
  $('veil').classList.add('off')
}

// Below the sweep line the model has its colours, above it is a hologram
function paint() {
  const see = now.style === 'holo' && holoU.sweep.value < 3
  now.m.group.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) { if (m.transparent !== (see || m.userData.t)) { m.transparent = see || m.userData.t; m.needsUpdate = true } } })
}

POKES.forEach((p, i) => {
  const b = document.createElement('button')
  b.innerHTML = `<img alt="Ver Pokémon ${p.id}" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${p.id}.png">`
  b.onclick = () => { if (i !== at) { at = i; show() } }
  $('picker').append(b)
})
document.querySelectorAll('#switch button').forEach((b) => (b.onclick = () => { if (b.dataset.to !== style) { style = b.dataset.to; show() } }))
$('solid').onclick = () => { if (now?.style !== 'holo') return; color = !color; if (color) holoU.sweep.value = -0.1; else holoU.sweep.value = 3; $('solid').textContent = color ? 'Ver holograma' : 'Ver a color'; paint() }
addEventListener('resize', resize)

const clock = new T.Clock()
let frames = 0
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05)
  if (!now) return
  if (!calm) time.value += dt
  const t = time.value
  if (!calm) now.m.mixer.update(dt)
  now.m.group.position.y = now.base + Math.sin(t * 1.3) * now.float
  // Breathing for models without their own animation
  if (!now.m.clip) now.m.group.scale.set(1 + Math.sin(t * 2) * 0.004, 1 + Math.sin(t * 2) * 0.012, 1 + Math.sin(t * 2) * 0.004)
  if (now.style === 'holo') {
    now.m.group.rotation.y = now.p.turn + (calm ? 0 : Math.sin(t * 0.35) * 0.3)
    const goal = color ? 3.2 : -0.2, v = holoU.sweep.value
    if (v > -1 && v < 4 && v !== goal) { holoU.sweep.value = goal > v ? Math.min(goal, v + dt * 1.8) : Math.max(goal, v - dt * 1.8); if (holoU.sweep.value === goal) { holoU.sweep.value = color ? 9 : -9; paint() } }
    now.s.userData.tick(calm ? 0 : dt)
  }
  orbit.update()
  composer.render(dt)
  window.frames = ++frames
})
show()
