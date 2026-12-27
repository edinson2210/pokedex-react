// Augmented reality without a phone, and fails when something is wrong:
//   node prototypes/stage/shoot.mjs run prototypes/checks/ar.mjs
// Add ONLY=door,missing,... for some of its parts, and FILES=pikachu,wailord for some of the files.
// STAGE_URL says where the app is. Pictures and files go to .playwright-mcp/ar/.
//
// What it cannot say: whether a phone does it well. The session is a fake of WebXR that draws over a
// painted floor, and the files are read by the tools of USD and drawn by RealityKit on a Mac.
// (`qlmanage -t` never answers from a terminal, and `usdrecord` draws the inside of what is hollow.)
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'

const SITE = process.env.STAGE_URL ?? 'http://localhost:5199'
const OUT = '.playwright-mcp/ar'
const read = (file) => JSON.parse(readFileSync(`public/data/${file}`, 'utf8'))
const book = {
  ...read('models.json'),
  ...read('form-models.json'),
  ...read('painted-models.json'),
  ...read('forged-models.json'),
}
const dex = read('index.json')
const everybody = dex.flatMap((entry) => [
  { ...entry, species: entry.slug },
  ...read(`p/${entry.id}.json`).forms.map((form) => ({ ...form, species: entry.slug })),
])
const one = (slug) => everybody.find((entry) => entry.slug === slug)
const addressOf = ({ slug, species }) =>
  `/pokemon/${species}${slug === species ? '' : `?forma=${slug}`}`
const LONG = readFileSync('src/features/pokemon/bodies.ts', 'utf8')
  .match(/LONG[^`]*`([^`]*)`/)[1]
  .split(/\s+/)

const check = (right, what) => {
  if (!right) throw new Error(what)
}
const same = (a, b, what) =>
  check(a === b, `${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`)
const near = (a, b, by, what) => check(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`)

const PHASE = `document.querySelector('.poke')?.dataset.phase`
const DOOR = `document.querySelector('.home-door')`
const SHEET = `document.querySelector('.ar-sheet[open]')`
const ANDROID =
  'Mozilla/5.0 (Linux; Android 16; SM-S948B) AppleWebKit/537.36 Chrome/148.0.0.0 Mobile Safari/537.36'
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1'

/** What each graphics context has alive and draws, and what goes wrong in the page */
const WATCH = `window.wrong = []
  addEventListener('error', (event) => window.wrong.push(event.message))
  addEventListener('unhandledrejection', (event) => window.wrong.push(String(event.reason)))
  window.cards = new Map()
  {
    const gl = WebGL2RenderingContext.prototype
    const of = (one) => {
      if (!window.cards.has(one)) window.cards.set(one, { Texture: 0, Buffer: 0, Program: 0, Framebuffer: 0, draws: 0 })
      return window.cards.get(one)
    }
    for (const kind of ['Texture', 'Buffer', 'Program', 'Framebuffer']) {
      const { ['create' + kind]: create, ['delete' + kind]: remove } = gl
      gl['create' + kind] = function (...args) { of(this)[kind]++; return create.apply(this, args) }
      gl['delete' + kind] = function (one) { if (one) of(this)[kind]--; return remove.call(this, one) }
    }
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced']) {
      const draw = gl[name]
      gl[name] = function (...args) { of(this).draws++; return draw.apply(this, args) }
    }
    window.cardOf = (stage) => [...window.cards].find(([one]) =>
      stage ? one.canvas.className === 'stage-canvas' : one === window.fake?.gl)
  }`

/** A phone with a flat floor 1.4 m under it. It looks down, and the page draws over that floor. */
const FAKE = (options) => `{
  const options = ${JSON.stringify(options)}
  const fake = (window.fake = { asked: null, session: null, floor: true, pitch: -0.62, near: 0, far: 0, sources: [], light: true })
  const P = () => {
    const f = 1 / Math.tan(0.52), a = innerWidth / innerHeight
    const { near: n, far: r } = fake.near ? fake : { near: 0.1, far: 1000 }
    return new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, -(r + n) / (r - n), -1, 0, 0, (-2 * r * n) / (r - n), 0])
  }
  const pose = (matrix) => ({ transform: { matrix, position: { x: matrix[12], y: matrix[13], z: matrix[14] } } })
  const eye = () => {
    const [c, s] = [Math.cos(fake.pitch), Math.sin(fake.pitch)]
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1])
  }
  // Out of the lens to a place of the screen, from -1 to 1
  const way = (x, y) => {
    const p = P(), m = eye()
    const v = [x / p[0], y / p[5], -1], long = Math.hypot(...v)
    return [0, 1, 2].map((i) => (m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2]) / long)
  }
  const frame = () => ({
    session: fake.session,
    getViewerPose: () => ({ ...pose(eye()), views: [{ ...pose(eye()), eye: 'none', projectionMatrix: P() }] }),
    getPose: (space) => {
      const [x, y, z] = way(...space.at)
      return pose(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, -x, -y, -z, 0, 0, 0, 0, 1]))
    },
    getHitTestResults: () => {
      const [x, y, z] = way(0, 0)
      if (!fake.floor || y > -0.05) return []
      const far = -1.4 / y
      return [{ getPose: () => pose(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x * far, -1.4, z * far, 1])) }]
    },
    getLightEstimate: () => fake.light && ({
      primaryLightIntensity: { x: 2, y: 1.8, z: 1.5 }, primaryLightDirection: { x: 0.5, y: 0.8, z: 0.3 },
      sphericalHarmonicsCoefficients: new Float32Array(27).fill(1),
    }),
  })
  class Session extends EventTarget {
    inputSources = []
    enabledFeatures = ['hit-test']
    environmentBlendMode = 'alpha-blend'
    domOverlayState = options.overlay === false ? null : { type: 'screen' }
    ended = false
    updateRenderState(state) {
      if (state.depthNear) Object.assign(fake, { near: state.depthNear, far: state.depthFar })
    }
    requestReferenceSpace = async (type) => Object.assign(new EventTarget(), { type })
    requestHitTestSource = async () => ({ cancel: () => (fake.cancelled = true) })
    requestLightProbe = async () => new EventTarget()
    requestAnimationFrame = (call) => requestAnimationFrame((now) => this.ended || call(now, frame()))
    cancelAnimationFrame = (id) => cancelAnimationFrame(id)
    end = async () => {
      if (this.ended) throw new DOMException('It had ended', 'InvalidStateError')
      this.ended = true
      fake.gl?.canvas.remove()
      document.querySelector('#room')?.remove()
      this.dispatchEvent(Object.assign(new Event('end'), { session: this }))
    }
  }
  delete window.XRWebGLBinding
  window.XRWebGLLayer = class {
    framebuffer = null
    ignoreDepthValues = false
    framebufferWidth = innerWidth
    framebufferHeight = innerHeight
    constructor(session, gl) {
      fake.gl = gl
      const room = document.createElement('div')
      room.id = 'room'
      room.style.cssText = 'position:fixed;inset:0;z-index:18;background:linear-gradient(#d9d2c4 0 14%,#7d6a55 14% 15%,#c9a57a 15%,#a97f52)'
      gl.canvas.style.cssText = 'position:fixed;inset:0;z-index:19;width:100%;height:100%'
      document.body.append(room, gl.canvas)
    }
    getViewport = () => ({ x: 0, y: 0, width: innerWidth, height: innerHeight })
  }
  WebGL2RenderingContext.prototype.makeXRCompatible = async () => {}
  Object.defineProperty(navigator, 'xr', { configurable: true, value: Object.assign(new EventTarget(), {
    isSessionSupported: async () => true,
    requestSession: async (mode, init) => {
      fake.asked = { mode, ...init, active: navigator.userActivation.isActive }
      if (fake.refuse) throw new DOMException('No', fake.refuse)
      return (fake.session = new Session())
    },
  }) })
  const tell = (type, source) =>
    fake.session.dispatchEvent(Object.assign(new Event(type), { inputSource: source, frame: frame() }))
  /** Paths of some fingers at once, from -1 to 1 */
  fake.touch = async (paths, ms) => {
    const sources = paths.map(([at]) => ({ targetRayMode: 'screen', targetRaySpace: { at } }))
    for (const source of sources) tell('selectstart', source)
    const start = performance.now()
    for (;;) {
      await new Promise(requestAnimationFrame)
      const t = Math.min(1, (performance.now() - start) / ms)
      paths.forEach(([a, b = a], i) => (sources[i].targetRaySpace.at = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]))
      if (t === 1) break
    }
    await new Promise(requestAnimationFrame)
    for (const source of sources) { tell('select', source); tell('selectend', source) }
  }
}`

function driver(page) {
  const { evaluate, until, wait, send } = page
  const scripts = []
  const self = {
    ...page,
    async size(width, height, mobile = true) {
      await send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        mobile,
        deviceScaleFactor: 1,
      })
      await send('Emulation.setTouchEmulationEnabled', { enabled: mobile })
    },
    agent: (userAgent) => send('Emulation.setUserAgentOverride', { userAgent }),
    async inject(source) {
      const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source })
      scripts.push(identifier)
    },
    async clean() {
      for (const identifier of scripts.splice(0)) {
        await send('Page.removeScriptToEvaluateOnNewDocument', { identifier })
      }
      await self.agent('')
      await send('Emulation.setEmulatedMedia', { features: [] })
      await self.size(412, 890)
    },
    async open(slug) {
      const who = one(slug)
      check(who, `There is nobody called ${slug}`)
      await evaluate('window.stale = true')
      await send('Page.navigate', { url: SITE + addressOf(who) })
      await until('!window.stale && !!document.querySelector(".poke")')
      return who
    },
    world: () => until(`${PHASE} === 'world'`, 25),
    door: () => until(`!!${DOOR}`, 10),
    /** A real press, with the permissions that it gives */
    async press(element) {
      const at = await evaluate(`(() => {
        const box = ${element}?.getBoundingClientRect()
        return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : null
      })()`)
      check(at, `There is no ${element}`)
      const event = { ...at, button: 'left', clickCount: 1 }
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...event })
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...event })
    },
    text: (selector) =>
      evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? null`),
    says: (selector, words, seconds = 8) =>
      until(
        `document.querySelector(${JSON.stringify(selector)})?.textContent.includes(${JSON.stringify(words)})`,
        seconds,
      ),
    button: (words) =>
      `[...document.querySelectorAll('.ar-sheet[open] button, .ar-overlay button')].find((one) => one.textContent.trim() === ${JSON.stringify(words)})`,
    code: () =>
      evaluate(`performance.getEntriesByType('resource').map((one) => one.name)
        .filter((name) => /features\\/ar\\/(ArSheet|ar\\.css)|three\\/ar\\/|USDZExporter|\\/(ArSheet|arSession|arFile|arSize)-/.test(name)).length`),
    async shot(width = 412) {
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })
      return sharp(Buffer.from(data, 'base64')).resize({ width }).toBuffer()
    },
    async sheet(name, shots, columns) {
      const sizes = await Promise.all(shots.map((one) => sharp(one).metadata()))
      const width = Math.max(...sizes.map((one) => one.width))
      const height = Math.max(...sizes.map((one) => one.height))
      const rows = Math.ceil(shots.length / columns)
      const file = `${OUT}/${name}.jpg`
      await sharp({
        create: {
          width: columns * (width + 4),
          height: rows * (height + 4),
          channels: 3,
          background: '#333',
        },
      })
        .composite(
          shots.map((input, i) => ({
            input,
            left: (i % columns) * (width + 4),
            top: Math.floor(i / columns) * (height + 4),
          })),
        )
        .jpeg({ quality: 88 })
        .toFile(file)
      console.log(file)
    },
    async healthy() {
      const wrong = await evaluate('window.wrong ?? []')
      check(wrong.length === 0, `The page failed: ${wrong.join(' | ')}`)
    },
    /** Opens the camera of the fake phone */
    async start(slug, options = {}) {
      await self.agent(ANDROID)
      await self.inject(FAKE(options))
      const who = await self.open(slug)
      await self.world()
      await self.door()
      await self.press(DOOR)
      await until(`!!${self.button('Abrir la cámara')}`, 25)
      return who
    },
    camera: async () => {
      // The sheet comes up from the edge
      await wait(350)
      await self.press(self.button('Abrir la cámara'))
      await until(`document.querySelector('.ar-overlay').dataset.on === 'true'`, 5)
    },
    touch: (paths, ms) => evaluate(`fake.touch(${JSON.stringify(paths)}, ${ms})`),
    tap: (x, y) => self.touch([[[x, y]]], 60),
    /** Middle and size of what is drawn over the floor and is not of the page, in pixels */
    seen: () =>
      evaluate(`new Promise((done) => fake.session.requestAnimationFrame(() => {
        const { gl } = fake
        const [w, h] = [gl.canvas.width, gl.canvas.height]
        const dots = new Uint8Array(w * h * 4)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, dots)
        let [left, right, low, top, sum] = [w, 0, h, 0, 0]
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4
          if (dots[i + 3] < 200) continue
          left = Math.min(left, x); right = Math.max(right, x); low = Math.min(low, y); top = Math.max(top, y)
          sum += dots[i] + dots[i + 1] * 2
        }
        done(right > left ? { x: (left + right) / 2 / w, y: 1 - low / h, wide: (right - left) / w, high: (top - low) / h, sum } : null)
      }))`),
  }
  return self
}

/** Entries of a zip, as they are in the file */
function entriesOf(file) {
  const entries = []
  for (let at = 0; file.readUInt32LE(at) === 0x04034b50;) {
    const [method, size, name, extra] = [
      file.readUInt16LE(at + 8),
      file.readUInt32LE(at + 22),
      file.readUInt16LE(at + 26),
      file.readUInt16LE(at + 28),
    ]
    const start = at + 30 + name + extra
    entries.push({
      name: file.toString('utf8', at + 30, at + 30 + name),
      method,
      start,
      data: file.subarray(start, start + size),
    })
    at = start + size
  }
  return entries
}

function boundsOf(entries) {
  const least = [Infinity, Infinity, Infinity]
  const most = [-Infinity, -Infinity, -Infinity]
  for (const { name, data } of entries) {
    if (!name.startsWith('geometries/')) continue
    const [, points] = data.toString('utf8').match(/point3f\[\] points = \[(.*)\]/)
    for (const [, ...at] of points.matchAll(/\(([^,]+), ([^,]+), ([^)]+)\)/g)) {
      at.map(Number).forEach((n, i) => {
        check(Number.isFinite(n), `A vertex is not a number in ${name}`)
        least[i] = Math.min(least[i], n)
        most[i] = Math.max(most[i], n)
      })
    }
  }
  return { least, size: most.map((n, i) => n - least[i]) }
}

const tool = (name) => {
  try {
    return execFileSync('which', [name], { encoding: 'utf8' }).trim()
  } catch {
    return null
  }
}

const FILES =
  process.env.FILES?.split(',') ??
  `pikachu charizard gengar terapagos charizard-mega-x inteleon-gmax cinderace-gmax charizard-gmax
  alcremie wailord rotom chien-pao unown corviknight ponyta gholdengo`.split(/\s+/)

const PARTS = {
  /** It is where there is a model and a finger, whole and big, and it brings nothing by itself */
  async door(app) {
    const shots = []
    for (const [width, height] of [
      [412, 890],
      [890, 412],
      [390, 844],
      [360, 740],
      [320, 640],
      [740, 360],
      [820, 1180],
      [1180, 820],
    ]) {
      const at = `on ${width} x ${height}`
      await app.size(width, height)
      for (const slug of ['zapdos', 'charizard-gmax', 'mr-mime']) {
        if (!one(slug)) continue
        await app.open(slug)
        await app.world()
        await app.door()
        await app.wait(300)
        const wrong = await app.evaluate(`(() => {
          const box = (one) => one.getBoundingClientRect()
          const door = box(${DOOR})
          const others = [...document.querySelectorAll('.lid a, .poke h1 span, .poke-genus, .poke-form, .poke-info .types li, .rail button, .poke-size dd, .poke-down, .poke-compare, .dock :is(a, button)')]
          const words = (one) => { const range = document.createRange(); range.selectNodeContents(one); return range.getBoundingClientRect() }
          const touch = (b) => b.width && door.left < b.right && b.left < door.right && door.top < b.bottom && b.top < door.bottom
          return {
            small: door.width < 44 || door.height < 44,
            out: door.left < 0 || door.top < 0 || door.right > innerWidth || door.bottom > innerHeight,
            touching: others.filter((one) => touch(/^(P|SPAN|DD)$/.test(one.tagName) ? words(one) : box(one))).map((one) => one.className || one.textContent),
            wide: document.documentElement.scrollWidth - innerWidth,
          }
        })()`)
        check(!wrong.small, `The door is too small ${at}`)
        check(!wrong.out, `The door is out of the screen ${at}`)
        same(wrong.touching.join(), '', `The door touches ${at} with ${slug}`)
        check(wrong.wide <= 0, `The page is too wide ${at}`)
        same(await app.code(), 0, 'Files of augmented reality before pressing')
        if (width === 412 || height === 412) shots.push(await app.shot(width))
      }
    }
    await app.sheet('door-standing', shots.slice(0, shots.length / 2), 3)
    await app.sheet('door-lying', shots.slice(shots.length / 2), 1)

    // A picture has no volume. Today everybody has a model
    const flat = everybody.find(({ id }) => !book[id])
    if (flat) {
      await app.open(flat.slug)
      await app.world()
      same(await app.evaluate(`!!${DOOR}`), false, `The door of ${flat.slug}, which is a picture`)
    }
    await app.size(1440, 860, false)
    await app.open('pikachu')
    await app.world()
    same(await app.evaluate(`!!${DOOR}`), false, 'The door on a computer')
  },

  /** What is missing, in simple words, and the page goes on */
  async missing(app) {
    const NO = `Object.defineProperty(navigator, 'xr', { configurable: true, value: undefined });`
    const shots = []
    for (const [agent, source, words] of [
      [ANDROID, `navigator.xr.isSessionSupported = async () => false`, 'Servicios de Google Play'],
      [ANDROID, NO, 'Abrí esta página en Chrome'],
      [ANDROID.replace('SM-S948B', 'SM-S948B; wv'), NO, 'adentro de otra aplicación'],
      [
        ANDROID,
        `${NO} Object.defineProperty(window, 'isSecureContext', { value: false })`,
        'https',
      ],
      [IPHONE, NO, 'Abrí esta página en Safari'],
    ]) {
      await app.agent(agent)
      await app.inject(source)
      await app.open('pikachu')
      await app.world()
      await app.door()
      await app.press(DOOR)
      await app.says('.ar-sheet[open]', words)
      await app.wait(300)
      shots.push(await app.shot())
      await app.press(app.button('Entendido'))
      await app.until(`!document.querySelector('.ar-sheet')`)
      same(await app.evaluate(PHASE), 'world', 'Phase')
      await app.clean()
      await app.inject(WATCH)
    }
    await app.sheet('missing', shots, 5)
  },

  /** No permission for the camera: it is told, and it can be tried again at once */
  async refused(app) {
    await app.start('pikachu')
    await app.wait(300)
    const shots = [await app.shot()]
    await app.evaluate(`fake.refuse = 'NotAllowedError'`)
    await app.press(app.button('Abrir la cámara'))
    await app.says('.ar-note', 'Sin permiso')
    shots.push(await app.shot())
    await app.evaluate(`fake.refuse = 'NotSupportedError'`)
    await app.press(app.button('Abrir la cámara'))
    await app.says('.ar-note', 'Servicios de Google Play para RA')
    await app.evaluate(`fake.refuse = null`)
    await app.until(`!!${app.button('Abrir la cámara')}`, 20)
    await app.camera()
    await app.evaluate('fake.session.end()')
    await app.sheet('refused', shots, 2)
  },

  /** From the floor to the way out, with the hands of a child in the middle */
  async session(app) {
    await app.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
    })
    await app.start('pikachu')
    await app.evaluate('fake.floor = false')
    await app.camera()
    const asked = await app.evaluate(
      `({ mode: fake.asked.mode, need: fake.asked.requiredFeatures.join(), like: fake.asked.optionalFeatures.join(), root: fake.asked.domOverlay.root.className, active: fake.asked.active })`,
    )
    same(asked.mode, 'immersive-ar', 'Mode')
    same(asked.need, 'hit-test', 'What it needs')
    check(!asked.like.includes('camera'), 'It asks to read the camera')
    same(asked.root, 'ar-overlay', 'What is drawn over the camera')
    check(asked.active, 'The camera was not asked for in a press')
    await app.says('.ar-guide', 'Mové el teléfono despacio')
    const shots = [await app.shot()]
    const still = await app.evaluate('cardOf(true)[1].draws')
    await app.tap(0, 0)
    same(await app.seen(), null, 'Somebody without a floor')

    await app.evaluate('fake.floor = true')
    await app.says('.ar-guide', 'Tocá la pantalla')
    await app.wait(400)
    shots.push(await app.shot())
    await app.tap(0.4, 0.3)
    await app.wait(700)
    shots.push(await app.shot())
    await app.says('.ar-size', '40 cm, tamaño real')
    await app.says('.ar-guide', 'Un dedo para girarlo', 5)
    await app.wait(300)
    const first = await app.seen()
    near(first.x, 0.5, 0.05, 'It is not where the circle was')
    shots.push(await app.shot())

    // One finger
    await app.touch(
      [
        [
          [-0.4, 0],
          [0.5, 0],
        ],
      ],
      500,
    )
    await app.wait(200)
    const turned = await app.seen()
    check(Math.abs(turned.sum / first.sum - 1) > 0.005, 'One finger did not turn it')
    near(turned.x, first.x, 0.09, 'One finger moved it')
    shots.push(await app.shot())

    // Two
    const [narrow, open] = [0.12, 0.3]
    await app.touch(
      [
        [
          [-narrow, 0],
          [-open, 0],
        ],
        [
          [narrow, 0],
          [open, 0],
        ],
      ],
      600,
    )
    await app.says('.ar-size', 'más grande que el real')
    const words = await app.text('.ar-size')
    near(parseFloat(words.replace(',', '.')), words.includes('cm') ? 100 : 1, 0.12, words)
    await app.wait(100)
    const grown = await app.seen()
    check(grown.high > first.high * 1.6, `Two fingers did not make it bigger: ${grown.high}`)
    shots.push(await app.shot())
    await app.press(app.button('Volver al tamaño real'))
    await app.says('.ar-size', '40 cm, tamaño real')
    await app.wait(2200)
    near((await app.seen()).high / first.high, 1, 0.3, 'Its size after going back')

    // Somewhere else
    await app.tap(0.55, -0.35)
    await app.wait(1500)
    const moved = await app.seen()
    check(moved.x > first.x + 0.12, `It did not go where it was touched: ${moved.x}`)
    check(moved.y > first.y + 0.08, `It did not come nearer: ${moved.y}`)
    shots.push(await app.shot())
    const prevented = await app.evaluate(
      `!document.querySelector('.ar-leave').dispatchEvent(new Event('beforexrselect', { bubbles: true, cancelable: true }))`,
    )
    check(prevented, 'A press on a button would also touch the floor')
    const small = await app.evaluate(
      `[...document.querySelectorAll('.ar-overlay button')].filter((one) => { const box = one.getBoundingClientRect(); return box.width < 44 || box.height < 44 }).length`,
    )
    same(small, 0, 'Small buttons over the camera')
    same(await app.evaluate('cardOf(true)[1].draws'), still, 'Drawings of the stage meanwhile')

    // It ends by itself, and can be opened again
    await app.evaluate('window.before = cardOf(false); fake.session.end()')
    await app.says('.ar-note', 'La cámara se cerró')
    await app.until(`!!${app.button('Abrir la cámara')}`, 20)
    const left = await app.evaluate('({ ...before[1], lost: before[0].isContextLost() })')
    console.log('left in the graphics card:', JSON.stringify(left))
    check(left.lost, 'Its graphics context is still alive')
    same(left.Buffer, 0, 'Buffers that nobody threw away')
    // three keeps the one of its shadows, which goes with the context
    check(left.Program <= 1, `${left.Program} programs that nobody threw away`)
    check(left.Texture <= 6, `${left.Texture} textures that nobody threw away`)
    check(await app.evaluate('fake.cancelled'), 'The hit test goes on')
    await app.wait(300)
    shots.push(await app.shot())

    // And by its button
    await app.camera()
    await app.says('.ar-guide', 'Tocá la pantalla')
    await app.press(`document.querySelector('.ar-leave')`)
    await app.until(
      `!document.querySelector('.ar-sheet') && !document.querySelector('.ar-overlay')`,
    )
    same(await app.evaluate(PHASE), 'world', 'Phase after it')
    const after = await app.evaluate('cardOf(true)[1].draws')
    await app.wait(500)
    check((await app.evaluate('cardOf(true)[1].draws')) > after, 'The stage did not go on')
    shots.push(await app.shot())
    await app.sheet('session', shots, 5)
  },

  /** Who does not fit: small, then as big as it is and far enough, and small again */
  async giant(app) {
    const shots = []
    for (const slug of ['charizard-gmax', 'wailord', 'butterfree-gmax']) {
      const { height } = await app.start(slug)
      const said = `${String(height).replace('.', ',')} m, tamaño real`
      await app.camera()
      await app.says('.ar-guide', 'Tocá la pantalla')
      await app.tap(0, 0)
      await app.says('.ar-size', 'miniatura', 5)
      await app.wait(2400)
      const mini = await app.seen()
      check(mini.high > 0.1 && mini.high < 0.9, `Its miniature is ${mini.high} of the screen`)
      shots.push(await app.shot())
      await app.press(app.button('Tamaño real'))
      await app.says('.ar-size', said)
      await app.evaluate('fake.pitch = 0.25')
      await app.wait(3500)
      const real = await app.seen()
      check(real && real.high > 0.3, `${slug} cannot be seen at its real size`)
      check(real.high < 0.99 || slug === 'wailord', `${slug} does not fit: ${real.high}`)
      const { near: close, far } = await app.evaluate('({ near: fake.near, far: fake.far })')
      check(close <= 0.1 && far > height * 4, `It is drawn from ${close} to ${far} m`)
      shots.push(await app.shot())
      await app.press(app.button('Miniatura'))
      await app.says('.ar-size', 'miniatura')
      await app.evaluate('fake.pitch = -0.62')
      await app.wait(3500)
      near((await app.seen()).high / mini.high, 1, 0.2, 'Its miniature again')
      await app.evaluate('fake.session.end()')
      await app.healthy()
      await app.clean()
      await app.inject(WATCH)
    }
    await app.sheet('giants', shots, 6)
  },

  /** A phone that cannot draw the page over the camera, one that floats, and one lying down */
  async bare(app) {
    await app.start('rotom', { overlay: false })
    await app.evaluate(
      `document.head.insertAdjacentHTML('beforeend', '<style>.ar-overlay{visibility:hidden}</style>')`,
    )
    await app.camera()
    await app.wait(500)
    const shots = [await app.shot()]
    await app.tap(0, 0)
    await app.wait(2600)
    shots.push(await app.shot())
    await app.touch(
      [
        [
          [-0.2, 0],
          [-0.4, 0],
        ],
        [
          [0.2, 0],
          [0.4, 0],
        ],
      ],
      500,
    )
    await app.wait(400)
    shots.push(await app.shot())
    await app.evaluate('fake.session.end()')
    await app.sheet('bare', shots, 3)
    await app.clean()
    await app.inject(WATCH)
    await app.size(890, 412)
    await app.start('charizard')
    await app.wait(300)
    const lying = [await app.shot(890)]
    await app.camera()
    await app.says('.ar-guide', 'Tocá la pantalla')
    await app.tap(0, 0)
    await app.wait(2600)
    lying.push(await app.shot(890))
    await app.evaluate('fake.session.end()')
    await app.sheet('lying', lying, 1)
  },

  /** The stage is found just as it was left. With reduced motion nothing of it moves by itself. */
  async same(app) {
    await app.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    })
    await app.agent(ANDROID)
    await app.inject(FAKE({}))
    await app.open('charizard-gmax')
    await app.world()
    // The stage tries how many pixels this machine can draw, and each try changes them all a little
    await app.wait(5000)
    const look = async () => {
      const { data } = await app.send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: 0, y: 130, width: 412, height: 320, scale: 1 },
      })
      return sharp(Buffer.from(data, 'base64')).raw().toBuffer()
    }
    const before = await look()
    await app.press(DOOR)
    await app.until(`!!${app.button('Abrir la cámara')}`, 25)
    await app.camera()
    await app.says('.ar-guide', 'Tocá la pantalla')
    await app.tap(0, 0)
    await app.wait(600)
    check(await app.seen(), 'With reduced motion it did not appear')
    await app.press(`document.querySelector('.ar-leave')`)
    await app.until(`!document.querySelector('.ar-sheet')`)
    await app.wait(800)
    const after = await look()
    const moved = before.filter((value, i) => Math.abs(value - after[i]) > 6).length
    check(moved / before.length < 0.002, `The stage changed: ${moved} of ${before.length}`)
  },

  /** The page goes away with the camera on, or while everything is still coming */
  async away(app) {
    await app.start('pikachu')
    await app.camera()
    await app.evaluate(`window.before = cardOf(false); document.querySelector('.lid a').click()`)
    await app.until(`fake.session.ended`, 5)
    await app.wait(300)
    check(await app.evaluate('before[0].isContextLost()'), 'Its graphics context is still alive')
    check(!(await app.evaluate(`!!document.querySelector('.ar-overlay')`)), 'It is still there')
  },

  /** What an iPhone opens: a link that Safari takes, and a file that Apple can read */
  async files(app) {
    const tools = Object.fromEntries(['usdchecker', 'usdcat', 'swiftc'].map((n) => [n, tool(n)]))
    console.log('tools:', JSON.stringify(tools))
    mkdirSync(`${OUT}/usdz`, { recursive: true })
    await app.agent(IPHONE)
    await app.inject(`Object.defineProperty(navigator, 'xr', { configurable: true, value: undefined })
      const { supports } = DOMTokenList.prototype
      DOMTokenList.prototype.supports = function (one) { return one === 'ar' || supports.call(this, one) }
      const { revokeObjectURL } = URL
      window.revoked = []
      URL.revokeObjectURL = (url) => { window.revoked.push(url); revokeObjectURL.call(URL, url) }`)
    const shots = []
    const pictures = []
    const bench = mkdtempSync(join(tmpdir(), 'ar-draw-'))
    const draw = tools.swiftc && join(bench, 'draw')
    if (draw) {
      const code = 'prototypes/checks/draw-usdz.swift'
      execFileSync(tools.swiftc, ['-O', code, '-o', draw], { stdio: 'pipe' })
    }
    for (const slug of FILES) {
      const who = await app.open(slug)
      await app.world()
      await app.door()
      await app.press(DOOR)
      const link = `document.querySelector('.ar-sheet a[rel=ar]')`
      await app.until(`!!${link}`, 40)
      const huge = await app.evaluate(`!!${app.button('Tamaño real')}`)
      check(huge || who.height <= 2.5, `${slug} should start as a miniature`)
      const sizes = huge && /charizard-gmax|wailord/.test(slug) ? ['miniature', 'real'] : ['']
      for (const size of sizes) {
        if (size === 'real') {
          const old = await app.evaluate(`${link}.href.split('#')[0]`)
          await app.press(app.button('Tamaño real'))
          await app.until(`${link} && !${link}.href.startsWith(${JSON.stringify(old)})`, 30)
          check(
            await app.evaluate(`revoked.includes(${JSON.stringify(old)})`),
            'The old file stays',
          )
        }
        const real = !huge || size === 'real'
        const found = await app.evaluate(`(async () => {
          const link = ${link}
          const blob = await (await fetch(link.href.split('#')[0])).blob()
          const data = await new Promise((done) => {
            const reader = new FileReader()
            reader.onload = () => done(reader.result.split(',')[1])
            reader.readAsDataURL(blob)
          })
          return { type: blob.type, data, hash: new URL(link.href).hash, first: link.firstElementChild.tagName, children: link.childElementCount }
        })()`)
        same(found.type, 'model/vnd.usdz+zip', 'Type')
        same(found.first, 'IMG', 'The first thing in the link')
        check(found.children <= 2, 'Safari does not take links with more than two things')
        same(found.hash, `#allowsContentScaling=${real ? 0 : 1}`, 'What two fingers can do')
        const name = `${slug}${size === 'real' ? '-real' : ''}`
        const path = `${OUT}/usdz/${name}.usdz`
        const file = Buffer.from(found.data, 'base64')
        writeFileSync(path, file)

        const entries = entriesOf(file)
        same(entries[0].name, 'model.usda', 'The first file')
        for (const { name: inner, method, start } of entries) {
          same(method, 0, `Compression of ${inner}`)
          same(start % 64, 0, `Alignment of ${inner}`)
        }
        const scene = entries[0].data.toString('utf8')
        const wanted = new Set(
          [...scene.matchAll(/@([^@]+)@/g)].map(([, it]) => it.replace('./', '')),
        )
        const inside = new Set(entries.map((entry) => entry.name))
        for (const it of wanted) check(inside.has(it), `${name} has no ${it}`)
        const textures = entries.filter((entry) => entry.name.startsWith('textures/'))
        check(textures.length > 0, `${name} has no pictures`)
        let widest = 0
        for (const { data } of textures) {
          const { width, height } = await sharp(data).metadata()
          widest = Math.max(widest, width, height)
        }
        check(widest <= 1024, `A picture of ${widest} pixels in ${name}`)
        const { least, size: metres } = boundsOf(entries)
        near(least[1], 0, 0.02 * metres[1], `The feet of ${name}`)
        const longest = Math.max(...metres)
        if (real) {
          near(
            (LONG.includes(slug) ? longest : metres[1]) / who.height,
            1,
            0.02,
            `Metres of ${name}`,
          )
        } else near(longest, 1.2, 0.03, `Miniature of ${name}`)
        let verdict = '-'
        if (tools.usdchecker) {
          try {
            execFileSync(tools.usdchecker, ['--arkit', path], { encoding: 'utf8', stdio: 'pipe' })
            verdict = 'passed'
          } catch (error) {
            verdict =
              `${error.stdout ?? ''}${error.stderr ?? ''}`.trim().slice(0, 600) || String(error)
          }
        }
        if (tools.usdcat) execFileSync(tools.usdcat, ['-l', path], { stdio: 'pipe' })
        if (draw) {
          const told = execFileSync(draw, [`${OUT}/usdz`, path], {
            encoding: 'utf8',
            timeout: 60_000,
          })
          const [, high] = told.trim().split(' ').slice(1).map(Number)
          near(high / metres[1], 1, 0.02, `Height of ${name} for RealityKit`)
          const picture = await sharp(`${OUT}/usdz/${name}.png`).jpeg().toBuffer()
          pictures.push(picture)
        }
        console.log(
          `${name}: ${(file.length / 1e6).toFixed(2)} MB, ${metres.map((n) => n.toFixed(2)).join(' x ')} m, ${textures.length} pictures up to ${widest}, usdchecker ${verdict}`,
        )
        app.verdicts = [...(app.verdicts ?? []), verdict]
        if (/^(pikachu|charizard-gmax)$/.test(slug)) shots.push(await app.shot())
      }
      const url = await app.evaluate(`${link}.href.split('#')[0]`)
      await app.press(`document.querySelector('.ar-sheet header button')`)
      await app.until(`!document.querySelector('.ar-sheet')`)
      check(await app.evaluate(`revoked.includes(${JSON.stringify(url)})`), 'The file stays')
      await app.healthy()
    }
    rmSync(bench, { recursive: true, force: true })
    if (shots.length) await app.sheet('link', shots, 3)
    if (pictures.length) await app.sheet('files', pictures, 5)
    if (tools.usdchecker) {
      const bad = app.verdicts.filter((one) => one !== 'passed').length
      same(bad, 0, 'Files that usdchecker refuses')
    }
  },
}

export default async (page) => {
  mkdirSync(OUT, { recursive: true })
  const app = driver(page)
  const only = process.env.ONLY?.split(',')
  const failed = []
  for (const [name, part] of Object.entries(PARTS)) {
    if (only && !only.includes(name)) continue
    const start = Date.now()
    try {
      await app.clean()
      await app.inject(WATCH)
      await part(app)
      await app.healthy()
      console.log(`ok   ${name} (${((Date.now() - start) / 1000).toFixed(1)} s)`)
    } catch (error) {
      failed.push(name)
      console.log(`FAIL ${name}: ${error.message}`)
      writeFileSync(`${OUT}/failed-${name}.jpg`, await app.shot().catch(() => Buffer.alloc(0)))
    }
  }
  await app.clean()
  if (failed.length) throw new Error(`Failed: ${failed.join(', ')}`)
}
