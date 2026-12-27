// A painted model from every side, with the lights of the app: show.html?f=<path>&face=<x>,<y>,<z>,<size>[,back|top]
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
const q = new URLSearchParams(location.search),
  S = 560
const r = new T.WebGLRenderer({
  canvas: document.getElementById('c'),
  antialias: true,
  preserveDrawingBuffer: true,
})
r.setSize(S * 5, S)
r.setScissorTest(true)
r.toneMapping = T.NeutralToneMapping
const s = new T.Scene()
s.background = new T.Color('#4a5568')
s.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture
s.environmentIntensity = 0.35
s.add(new T.HemisphereLight('#dfe8ff', '#54506a', 1.1))
const l = new T.DirectionalLight('#fff4e4', 2.6)
s.add(l)
const g = await new GLTFLoader()
  .setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'))
  .loadAsync(q.get('f'))
s.add(g.scene)
const b = new T.Box3().setFromObject(g.scene, true),
  c = b.getCenter(new T.Vector3()),
  R = b.getSize(new T.Vector3()).length() / 2
const draw = (i, target, dir, dist) => {
  const cam = new T.PerspectiveCamera(26, 1, 0.01, 50)
  cam.position.copy(target).addScaledVector(dir.normalize(), dist)
  cam.lookAt(target)
  l.position.copy(cam.position).add(new T.Vector3(1, 2.5, 0.5))
  r.setViewport(i * S, 0, S, S)
  r.setScissor(i * S, 0, S, S)
  r.render(s, cam)
}
;[0.5, 0, Math.PI / 2, Math.PI * 0.88].forEach((a, i) =>
  draw(i, c, new T.Vector3(Math.sin(a), 0.16, Math.cos(a)), R * 4.2),
)
const [x, y, z, size, way] = q.get('face').split(',')
draw(
  4,
  new T.Vector3(+x, +y, +z),
  way === 'top' ? new T.Vector3(0.15, 1, z < 0 ? -0.75 : 0.75) : new T.Vector3(0.22, 0.1, 1),
  size * 2.4,
)
window.done = true
