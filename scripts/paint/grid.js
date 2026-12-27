// A flat view with a ruler, to find where things go:
// grid.html?f=<path>&view=front|back|side|top&at=<u>,<v>&size=<s>   in heights of the model
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
const q = new URLSearchParams(location.search),
  S = 900
const r = new T.WebGLRenderer({
  canvas: document.getElementById('c'),
  antialias: true,
  preserveDrawingBuffer: true,
})
r.setSize(S, S)
const g = await new GLTFLoader()
  .setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'))
  .loadAsync(q.get('f'))
const s = new T.Scene()
s.background = new T.Color('#333')
s.add(new T.HemisphereLight('#fff', '#888', 2.2))
const l = new T.DirectionalLight('#fff', 1.6)
s.add(l)
s.add(g.scene)
g.scene.updateMatrixWorld(true)
const names = new Map()
g.scene.traverse((o) => {
  if (!o.isMesh) return
  o.frustumCulled = false
  if (!o.material.map) {
    const n = o.material.name + o.name
    if (!names.has(n)) names.set(n, names.size)
    o.material = new T.MeshStandardMaterial({
      side: 2,
      color: new T.Color().setHSL((names.get(n) * 0.381) % 1, 0.6, 0.55),
    })
  }
})
const b = new T.Box3().setFromObject(g.scene, true),
  H = b.max.y - b.min.y,
  c = b.getCenter(new T.Vector3())
const [u, v] = (q.get('at') ?? '0,0.5').split(',').map(Number),
  size = Number(q.get('size') ?? 1.2),
  view = q.get('view') ?? 'front'
const cam = new T.OrthographicCamera(
  (-size * H) / 2,
  (size * H) / 2,
  (size * H) / 2,
  (-size * H) / 2,
  0.001 * H,
  60 * H,
)
const dir = { front: [0, 0, 1], back: [0, 0, -1], side: [1, 0, 0], top: [0, 1, 0] }[view]
const right = { front: [1, 0, 0], back: [-1, 0, 0], side: [0, 0, -1], top: [1, 0, 0] }[view],
  up = view === 'top' ? [0, 0, -1] : [0, 1, 0]
const base = new T.Vector3(c.x, b.min.y, c.z),
  target = base
    .clone()
    .addScaledVector(new T.Vector3(...right), u * H)
    .addScaledVector(new T.Vector3(...up), v * H)
cam.up.set(...up)
cam.position.copy(target).addScaledVector(new T.Vector3(...dir), 20 * H)
cam.lookAt(target)
l.position.copy(cam.position).add(new T.Vector3(3 * H, 8 * H, 0))
r.render(s, cam)
const svg = document.getElementById('g')
svg.setAttribute('width', S)
svg.setAttribute('height', S)
const step = size > 0.8 ? 0.1 : size > 0.35 ? 0.05 : 0.02
let h = ''
for (let i = -40; i <= 40; i++) {
  const x = ((i * step - u) / size) * S + S / 2,
    y = S / 2 - ((i * step - v) / size) * S
  const t = (i * step).toFixed(2)
  if (x > 0 && x < S)
    h += `<path d="M${x} 0V${S}" stroke="#fff" stroke-opacity=".35"/><text x="${x + 2}" y="14" fill="#ff0" font-size="14">${t}</text>`
  if (y > 0 && y < S)
    h += `<path d="M0 ${y}H${S}" stroke="#fff" stroke-opacity=".35"/><text x="2" y="${y - 2}" fill="#0ff" font-size="14">${t}</text>`
}
svg.innerHTML = h
window.done = true
