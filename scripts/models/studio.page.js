// Runs inside the browser opened by studio.mjs: draws models on a contact sheet.
import * as THREE from 'three'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'))
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setClearColor('#5b6573')
const camera = new THREE.PerspectiveCamera(20, 1, 0.01, 1000)
const scene = new THREE.Scene()
scene.add(new THREE.HemisphereLight('#ffffff', '#9a9a9a', 2.2))
const sun = new THREE.DirectionalLight('#ffffff', 1.8)
sun.position.set(1.5, 2.5, 4)
scene.add(sun)

let last = null
async function open(url) {
  if (last?.url === url) return last
  if (last) close(last)
  last = null
  const file = await loader.loadAsync(url)
  const body = file.scene
  body.traverse((o) => {
    o.frustumCulled = false
    if (!o.isMesh) return
    if (!o.geometry.hasAttribute('normal')) o.geometry.computeVertexNormals()
    o.material = standard(o.material)
  })
  last = { url, body, clips: file.animations, mixer: new THREE.AnimationMixer(body) }
  return last
}

/** The app shows every material with the light of its scene, also the unlit ones */
function standard(m) {
  if (!m.isMeshStandardMaterial) {
    const { map, color, side, alphaTest, transparent, opacity, depthWrite, vertexColors } = m
    const same = { map, color, side, alphaTest, transparent, opacity, depthWrite, vertexColors }
    m = new THREE.MeshStandardMaterial(same)
  }
  m.roughness = Math.max(m.roughness, 0.55)
  m.metalness = Math.min(m.metalness, 0.2)
  return m
}

function close({ body, mixer }) {
  mixer.stopAllAction()
  body.traverse((o) => {
    if (!o.isMesh) return
    o.geometry.dispose()
    o.material.map?.dispose()
    o.material.dispose()
  })
}

/**
 * cells: { url, label, clip?, time?, turn?, from? } with `from` the side the camera looks from, in
 * radians. Cells in a row with the same url and clip keep the framing of the first one, so that a
 * clip that walks away is seen walking away.
 */
window.drawSheet = async ({ cells, columns, size }) => {
  const sheet = document.createElement('canvas')
  sheet.width = columns * size
  sheet.height = Math.ceil(cells.length / columns) * size
  const paper = sheet.getContext('2d')
  renderer.setSize(size, size, false)
  const problems = []
  let framing = null
  for (const [at, cell] of cells.entries()) {
    const [x, y] = [(at % columns) * size, Math.floor(at / columns) * size]
    let note = ''
    try {
      const { body, clips, mixer } = await open(cell.url)
      mixer.stopAllAction()
      const clip = clips.find((one) => one.name === cell.clip)
      if (cell.clip && !clip) problems.push(`${cell.label}: no clip ${cell.clip}`)
      if (clip) {
        mixer.clipAction(clip).play()
        mixer.setTime((cell.time ?? 0.2) * clip.duration)
      }
      const root = new THREE.Group()
      root.rotation.y = cell.turn ?? 0
      root.add(body)
      scene.add(root)
      root.updateMatrixWorld(true)
      const shot = `${cell.url} ${cell.clip}`
      if (framing?.shot !== shot) {
        const box = new THREE.Box3().setFromObject(root, true)
        framing = { shot, box, ball: box.getBoundingSphere(new THREE.Sphere()) }
      }
      const { center, radius } = framing.ball
      const { x: wide, y: high, z: deep } = framing.box.getSize(new THREE.Vector3())
      note = [wide, high, deep].map((n) => n.toPrecision(2)).join(' x ')
      const from = cell.from ?? 0
      const half = Math.max(high, Math.hypot(wide, from ? deep : 0)) * 0.56
      const distance = half / Math.tan((camera.fov * Math.PI) / 360) + deep / 2
      camera.position.set(Math.sin(from), 0.1, Math.cos(from)).setLength(distance).add(center)
      camera.near = distance / 100
      camera.far = distance + radius * 20
      camera.lookAt(center)
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
      scene.remove(root)
      paper.drawImage(renderer.domElement, x, y)
    } catch (error) {
      problems.push(`${cell.label}: ${error.message}`)
    }
    paper.strokeStyle = '#222'
    paper.strokeRect(x, y, size, size)
    paper.font = 'bold 13px sans-serif'
    paper.fillStyle = '#ffee88'
    paper.fillText(cell.label, x + 5, y + 15)
    paper.font = '9px sans-serif'
    paper.fillStyle = '#ddd'
    paper.fillText(cell.note ?? note, x + 5, y + size - 5)
  }
  return { image: sheet.toDataURL('image/jpeg', 0.9), problems }
}
window.ready = true
