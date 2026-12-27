// What a recipe needs to know of a colourless model: its parts, each in its own colour, with rulers.
// study.html?f=<path>
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const S = 620,
  W = 5
const r = new T.WebGLRenderer({
  canvas: document.getElementById('c'),
  antialias: true,
  preserveDrawingBuffer: true,
})
r.setSize(S * W, S)
r.setScissorTest(true)
const g = await new GLTFLoader().loadAsync(new URLSearchParams(location.search).get('f'))
const s = new T.Scene()
s.background = new T.Color('#333')
s.add(new T.HemisphereLight('#fff', '#777', 2))
const l = new T.DirectionalLight('#fff', 1.7)
s.add(l)
s.add(g.scene)
const names = new Map()
g.scene.updateMatrixWorld(true)
g.scene.traverse((o) => {
  if (!o.isMesh) return
  o.frustumCulled = false
  const node =
    (o.parent.isGroup || o.parent.type === 'Object3D') && /pm\d/.test(o.parent.name)
      ? o.parent.name
      : o.name
  const n = `${node.replace(/^.*pm\d+_\d+_\d+_?/, '')}·${o.material.name.split('-')[1]}`
  if (!names.has(n))
    names.set(
      n,
      new T.Color().setHSL(
        (names.size * 0.381) % 1,
        0.8 - (names.size % 3) * 0.2,
        0.5 + (names.size % 2) * 0.14,
      ),
    )
  o.material = new T.MeshStandardMaterial({ side: 2, color: names.get(n), roughness: 0.9 })
})
const b = new T.Box3().setFromObject(g.scene, true),
  H = b.max.y - b.min.y,
  c = b.getCenter(new T.Vector3()),
  z = b.getSize(new T.Vector3())
const span = Math.max(z.x, z.y, z.z) * 1.06
let h = ''
const flat = (i, dir, right, up, sign) => {
  const cam = new T.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0.001, H * 90)
  cam.up.set(...up)
  cam.position.copy(c).addScaledVector(new T.Vector3(...dir), H * 30)
  cam.lookAt(c)
  l.position.copy(cam.position).add(new T.Vector3(H * 4, H * 12, H * 3))
  r.setViewport(i * S, 0, S, S)
  r.setScissor(i * S, 0, S, S)
  r.render(s, cam)
  const px = (u) => i * S + S / 2 + ((u * H) / span) * S,
    py = (v) => S / 2 - (((v - (up[1] ? 0.5 : 0)) * H) / span) * S
  const t = span / H > 1.6 ? 0.2 : 0.1
  for (let k = -30; k <= 30; k++) {
    const v = +(k * t).toFixed(2)
    if (px(v) > i * S && px(v) < (i + 1) * S)
      h += `<path d="M${px(v)} 0V${S}" stroke="#fff" stroke-opacity=".22"/><text x="${px(v) + 1}" y="11" fill="#ff0" font-size="11">${+(v * sign).toFixed(2)}</text>`
    if (py(v) > 0 && py(v) < S)
      h += `<path d="M${i * S} ${py(v)}h${S}" stroke="#fff" stroke-opacity=".22"/><text x="${i * S + 1}" y="${py(v) - 1}" fill="#0ff" font-size="11">${up[1] ? v : +(-v).toFixed(2)}</text>`
  }
}
flat(0, [0, 0, 1], [1, 0, 0], [0, 1, 0], 1)
flat(1, [1, 0, 0], [0, 0, -1], [0, 1, 0], -1)
flat(2, [0, 0, -1], [-1, 0, 0], [0, 1, 0], -1)
flat(3, [0, 1, 0], [1, 0, 0], [0, 0, -1], 1)
const cam = new T.PerspectiveCamera(26, 1, H / 100, H * 60),
  R = z.length() / 2
cam.position.copy(c).add(new T.Vector3(0.48, 0.16, 0.86).multiplyScalar(R * 4.2))
cam.lookAt(c)
r.setViewport(4 * S, 0, S, S)
r.setScissor(4 * S, 0, S, S)
r.render(s, cam)
;[...names].forEach(([n, k], i) => {
  h += `<rect x="${4 * S + 4}" y="${4 + i * 15}" width="12" height="12" fill="#${k.getHexString()}"/><text x="${4 * S + 20}" y="${14 + i * 15}" fill="#fff" font-size="13" font-family="Arial">${n}</text>`
})
const svg = document.getElementById('g')
svg.setAttribute('width', S * W)
svg.setAttribute('height', S)
svg.innerHTML = h
window.done = true
