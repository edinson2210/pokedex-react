// Runs inside a page of the app, opened by studio.mjs: draws faces with the materials of the app.
const files = new URL('.', import.meta.url)
// Two copies of three do not understand each other, so it is the one that the app imports
const code = await (await fetch('/src/three/models.ts')).text()
const THREE = await import(location.origin + /"([^"]*\/deps\/three\.js[^"]*)"/.exec(code)[1])
const { createModelLoader } = await import(location.origin + '/src/three/models.ts')
const { disposeFigure, isMesh, setTransparent } = await import(
  location.origin + '/src/three/figure.ts'
)

const loader = createModelLoader()
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setClearColor('#5b6573')
const camera = new THREE.PerspectiveCamera(18, 1, 0.01, 100)
const scene = new THREE.Scene()
scene.add(new THREE.HemisphereLight('#ffffff', '#9a9a9a', 2.2))
const sun = new THREE.DirectionalLight('#ffffff', 1.8)
sun.position.set(1.5, 2.5, 4)
scene.add(sun)

/** Where to look: { center, half }, from the parts named as eyes, the bone of the head, or a guess */
function findFace(root, look) {
  const body = new THREE.Box3().setFromObject(root, true)
  const size = body.getSize(new THREE.Vector3())
  const whole = Math.max(size.x, size.y)
  if (look) {
    const [x, y, half] = look
    const center = body.getCenter(new THREE.Vector3())
    center.x += (x * size.x) / 2
    center.y = body.min.y + y * size.y
    return { center, half: half * whole, by: 'hand' }
  }
  const eyes = new THREE.Box3()
  const heads = []
  root.traverse((o) => {
    if (o.isBone && /(^|[_ .:|\d])head(_?\d*)?$/i.test(o.name)) heads.push(o)
    if (!isMesh(o)) return
    const names = [o.material].flat().map((m) => `${m.name} ${m.map?.name ?? ''} ${o.name}`)
    if (names.some((name) => /eye|iris/i.test(name) && !/eyebrow/i.test(name)))
      eyes.union(new THREE.Box3().setFromObject(o, true))
  })
  if (!eyes.isEmpty()) {
    const center = eyes.getCenter(new THREE.Vector3())
    const { x, y } = eyes.getSize(new THREE.Vector3())
    const half = Math.min(Math.max(x * 0.75, y * 1.1, whole * 0.09), whole * 0.5)
    return { center, half, by: 'eyes' }
  }
  if (heads.length) {
    const center = heads[0].getWorldPosition(new THREE.Vector3())
    center.y += whole * 0.05
    return { center, half: whole * 0.24, by: 'head' }
  }
  const center = body.getCenter(new THREE.Vector3())
  center.y = body.max.y - whole * 0.3
  return { center, half: whole * 0.36, by: 'guess' }
}

async function drawPicture(paper, url, x, y, size) {
  const picture = await createImageBitmap(await (await fetch(url)).blob())
  const small = new OffscreenCanvas(picture.width, picture.height)
  const pen = small.getContext('2d', { willReadFrequently: true })
  pen.drawImage(picture, 0, 0)
  const { data, width, height } = pen.getImageData(0, 0, picture.width, picture.height)
  let [left, top, right, bottom] = [width, height, 0, 0]
  for (let at = 0; at < width * height; at++) {
    if (data[at * 4 + 3] < 20) continue
    const [px, py] = [at % width, Math.floor(at / width)]
    ;[left, right] = [Math.min(left, px), Math.max(right, px)]
    ;[top, bottom] = [Math.min(top, py), Math.max(bottom, py)]
  }
  const [wide, high] = [right - left, bottom - top]
  const scale = size / Math.max(wide, high)
  const [w, h] = [wide * scale, high * scale]
  paper.drawImage(picture, left, top, wide, high, x + (size - w) / 2, y + (size - h) / 2, w, h)
}

/** cells: { url, label, entry, height, types, from, look?, body? } or { picture, label } */
window.drawSheet = async ({ cells, columns, size }) => {
  const sheet = document.createElement('canvas')
  sheet.width = columns * size
  sheet.height = Math.ceil(cells.length / columns) * size
  const paper = sheet.getContext('2d')
  paper.fillStyle = '#e8ebef'
  paper.fillRect(0, 0, sheet.width, sheet.height)
  renderer.setSize(size, size, false)
  const problems = []
  let last = null
  const close = () => {
    if (!last) return
    scene.remove(last.figure.root)
    disposeFigure(last.figure)
    last = null
  }
  for (const [at, cell] of cells.entries()) {
    const [x, y] = [(at % columns) * size, Math.floor(at / columns) * size]
    let note = ''
    try {
      if (cell.picture) await drawPicture(paper, new URL(cell.picture, files), x, y, size)
      else {
        const shown = `${cell.url} ${cell.entry?.turn} ${cell.entry?.clip}`
        if (last?.shown !== shown) {
          close()
          const { height, types, entry } = cell
          const subject = { id: 0, height, types }
          const figure = await loader.load(subject, {
            ...entry,
            url: String(new URL(cell.url, files)),
          })
          figure.hologram.uOn.value = 0
          setTransparent(figure, false)
          figure.root.rotation.y = entry.turn ?? 0
          scene.add(figure.root)
          figure.root.updateMatrixWorld(true)
          last = { shown, figure, face: findFace(figure.root, cell.look) }
        }
        const { figure, face } = last
        const { center, half } = cell.body
          ? {
              center: new THREE.Vector3(0, figure.height / 2, 0),
              half: Math.max(figure.height, figure.wide) * 0.54,
            }
          : face
        note = cell.body ? '' : face.by
        const distance = half / Math.tan((camera.fov * Math.PI) / 360) + figure.wide / 2
        camera.position.set(Math.sin(cell.from), 0.06, Math.cos(cell.from))
        camera.position.setLength(distance).add(center)
        camera.near = distance / 100
        camera.far = distance + 30
        camera.lookAt(center)
        camera.updateProjectionMatrix()
        // Colours at the corners of the camera are as wide as asked at the distance of the face
        camera.zoom = (distance * Math.tan((camera.fov * Math.PI) / 360)) / half
        camera.updateProjectionMatrix()
        renderer.render(scene, camera)
        paper.drawImage(renderer.domElement, x, y)
      }
    } catch (error) {
      problems.push(`${cell.label}: ${error.message}`)
    }
    paper.strokeStyle = '#222'
    paper.strokeRect(x, y, size, size)
    paper.font = 'bold 14px sans-serif'
    paper.lineWidth = 3
    paper.fillStyle = '#ffee88'
    paper.strokeText(cell.label, x + 5, y + 16)
    paper.fillText(cell.label, x + 5, y + 16)
    paper.lineWidth = 1
    paper.font = '9px sans-serif'
    paper.fillText(note, x + 5, y + size - 5)
  }
  close()
  return { image: sheet.toDataURL('image/jpeg', 0.92), problems }
}
window.ready = true
