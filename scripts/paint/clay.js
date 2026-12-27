// Parts of a colourless model, each in its own colour, from several sides: clay.html?f=<file>
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const q = new URLSearchParams(location.search)
const r = new T.WebGLRenderer({
  canvas: document.getElementById('c'),
  antialias: true,
  preserveDrawingBuffer: true,
})
const S = 480
r.setSize(S * 4, S)
r.setScissorTest(true)
const g = await new GLTFLoader().loadAsync('/.playwright-mcp/paint/src/' + q.get('f') + '.glb')
const s = new T.Scene()
s.background = new T.Color('#445566')
s.add(new T.HemisphereLight('#fff', '#667', 2))
const l = new T.DirectionalLight('#fff', 2)
l.position.set(2, 4, 5)
s.add(l)
s.add(g.scene)
const names = new Map()
g.scene.traverse((o) => {
  if (!o.isMesh) return
  o.frustumCulled = false
  const n = o.material.name.split('-')[1] + '/' + (o.parent.name || o.name).split('_').pop()
  if (!names.has(n)) names.set(n, new T.Color().setHSL((names.size * 0.381) % 1, 0.75, 0.55))
  o.material = new T.MeshStandardMaterial({ color: names.get(n), side: 2 })
})
g.scene.updateMatrixWorld(true)
const b = new T.Box3().setFromObject(g.scene, true),
  c = b.getCenter(new T.Vector3()),
  R = b.getSize(new T.Vector3()).length() / 2
;[0.45, 0, Math.PI / 2, Math.PI].forEach((a, i) => {
  const cam = new T.PerspectiveCamera(25, 1, R / 50, R * 60)
  cam.position.set(c.x + Math.sin(a) * R * 4.3, c.y + R * 0.4, c.z + Math.cos(a) * R * 4.3)
  cam.lookAt(c)
  r.setViewport(i * S, 0, S, S)
  r.setScissor(i * S, 0, S, S)
  r.render(s, cam)
})
window.info = [...names].map(([n, k]) => n + ' #' + k.getHexString()).join('  ')
window.done = true
