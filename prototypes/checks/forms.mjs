// Goes through the forms of a Pokemon by itself, and fails when something is wrong:
//   node prototypes/stage/shoot.mjs run prototypes/checks/forms.mjs
// Add ONLY=address,quick,... for some of its parts. STAGE_URL says where the app is. Contact sheets
// go to .playwright-mcp/forms-app/. Which forms have a model is read from the books, never written
// here: they grow.
import { mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'

const SITE = process.env.STAGE_URL ?? 'http://localhost:5199'
const OUT = '.playwright-mcp/forms-app'
const read = (file) => JSON.parse(readFileSync(`public/data/${file}`, 'utf8'))
const book = {
  ...read('models.json'),
  ...read('form-models.json'),
  ...read('painted-models.json'),
  ...read('forged-models.json'),
}
const dex = read('index.json')
const speciesOf = (slug) => dex.find((entry) => entry.slug === slug)
const formsOf = (slug) => read(`p/${speciesOf(slug).id}.json`).forms
const formOf = (species, slug) => formsOf(species).find((form) => form.slug === slug)
/** [name of the species, form] */
const everyForm = () =>
  dex.flatMap(({ slug, id }) => read(`p/${id}.json`).forms.map((form) => [slug, form]))

const check = (right, what) => {
  if (!right) throw new Error(what)
}
const same = (a, b, what) =>
  check(a === b, `${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`)

const PHASE = `document.querySelector('.poke')?.dataset.phase`
const WORLD = `${PHASE} === 'world'`
/** Counts what is alive in the graphics card, and keeps what goes wrong */
const WATCH = `window.wrong = []
  addEventListener('error', (event) => window.wrong.push(event.message))
  addEventListener('unhandledrejection', (event) => window.wrong.push(String(event.reason)))
  window.alive = { Texture: 0, Buffer: 0, Program: 0 }
  for (const kind of Object.keys(window.alive)) {
    const gl = WebGL2RenderingContext.prototype
    const { ['create' + kind]: create, ['delete' + kind]: remove } = gl
    gl['create' + kind] = function (...args) { window.alive[kind]++; return create.apply(this, args) }
    gl['delete' + kind] = function (one) { if (one) window.alive[kind]--; return remove.call(this, one) }
  }`

function driver(page) {
  const { evaluate, until, wait, send } = page
  const scripts = []
  const self = {
    ...page,
    phone: () => self.size(412, 890, true),
    desk: () => self.size(1440, 860, false),
    size: (width, height, mobile) =>
      send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 }),
    async inject(source) {
      const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source })
      scripts.push(identifier)
    },
    async clean() {
      for (const identifier of scripts.splice(0)) {
        await send('Page.removeScriptToEvaluateOnNewDocument', { identifier })
      }
      await send('Emulation.setEmulatedMedia', { features: [] })
    },
    async open(path) {
      await evaluate('window.stale = true')
      await send('Page.navigate', { url: SITE + path })
      await until('!window.stale && !!document.querySelector(".poke")')
    },
    world: () => until(WORLD, 25),
    /** Files of models that the page has asked for */
    models: () =>
      evaluate(`performance.getEntriesByType('resource').map((one) => new URL(one.name).pathname)
        .filter((path) => path.endsWith('.glb'))`),
    asked: async (url) => (await self.models()).some((path) => url.endsWith(path)),
    press: (name) =>
      evaluate(`(() => {
        const button = [...document.querySelectorAll('.rail button')].find((one) => one.title === ${JSON.stringify(name)})
        if (!button) throw new Error('There is no button for ' + ${JSON.stringify(name)})
        button.click()
      })()`),
    chosen: () =>
      evaluate(
        `[...document.querySelectorAll('.rail [aria-pressed=true]')].map((one) => one.title).join()`,
      ),
    note: () => evaluate(`document.querySelector('.dock-note')?.textContent ?? null`),
    async shot(width = 480) {
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })
      return sharp(Buffer.from(data, 'base64')).resize({ width }).toBuffer()
    },
    async sheet(name, shots, columns) {
      const { width, height } = await sharp(shots[0]).metadata()
      const rows = Math.ceil(shots.length / columns)
      const size = { width: columns * (width + 4), height: rows * (height + 4) }
      await sharp({ create: { ...size, channels: 3, background: '#333' } })
        .composite(
          shots.map((input, i) => ({
            input,
            left: (i % columns) * (width + 4),
            top: Math.floor(i / columns) * (height + 4),
          })),
        )
        .jpeg({ quality: 88 })
        .toFile(`${OUT}/${name}.jpg`)
    },
    /** Share of the upper part of the free side that has the red of the clouds */
    async redness() {
      const { data } = await send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: 700, y: 0, width: 560, height: 200, scale: 0.5 },
      })
      const { data: pixels, info } = await sharp(Buffer.from(data, 'base64'))
        .raw()
        .toBuffer({ resolveWithObject: true })
      let red = 0
      for (let i = 0; i < pixels.length; i += info.channels) {
        const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]]
        if (r > 90 && r > g * 2.2 && r > b * 1.25) red++
      }
      return red / (info.width * info.height)
    },
    async healthy() {
      const wrong = await evaluate('window.wrong')
      check(wrong.length === 0, `The page failed: ${wrong.join(' | ')}`)
    },
  }
  return self
}

const PARTS = {
  /** An address with a form shows it at once, without its species going first */
  async address(app) {
    const mega = formOf('charizard', 'charizard-mega-x')
    for (const path of ['charizard?forma=charizard-mega-x', 'charizard-mega-x']) {
      await app.open(`/pokemon/${path}`)
      await app.world()
      check(await app.asked(book[mega.id].url), `${path} did not ask for its model`)
      check(!(await app.asked(book[6].url)), `${path} showed Charizard first`)
      same(await app.chosen(), mega.name, 'On stage')
      same(await app.note(), null, 'Note of a form in 3D')
    }
  },

  /** One after another, whole, with the way out of the previous one */
  async change(app) {
    await app.open('/pokemon/charizard')
    await app.world()
    const shots = [await app.shot()]
    for (const { id, name } of formsOf('charizard')) {
      await app.press(name)
      await app.until(`${PHASE} !== 'world'`, 3)
      await app.world()
      same(await app.chosen(), name, 'On stage')
      check(await app.asked(book[id].url), `${name} did not ask for its model`)
      await app.wait(500)
      shots.push(await app.shot())
    }
    await app.sheet('charizard', shots, 2)
  },

  /** Faster than anything can load: only the last one counts */
  async quick(app) {
    await app.open('/pokemon/charizard')
    await app.until(`${PHASE} !== 'loading'`)
    const names = formsOf('charizard').map(({ name }) => name)
    for (let i = 0; i < 14; i++) {
      await app.press(names[i % names.length])
      await app.wait([40, 130, 420][i % 3])
    }
    await app.press(names[0])
    await app.wait(300)
    await app.world()
    await app.wait(700)
    same(await app.chosen(), names[0], 'After many changes')
    same(await app.evaluate(PHASE), 'world', 'Phase')
    check(await app.asked(book[formsOf('charizard')[0].id].url), 'The last one never came')
  },

  async shiny(app) {
    const [slug, solid] = everyForm().find(([, { id }]) => book[id]?.shiny) ?? []
    check(solid, 'No form has a shiny model')
    const { shiny } = book[solid.id]
    const toggle = `document.querySelector('.dock [aria-label=Shiny]')`
    await app.open(`/pokemon/${slug}?forma=${solid.slug}`)
    await app.world()
    await app.evaluate(`${toggle}.click()`)
    await app.until(`${PHASE} !== 'world'`, 3)
    await app.world()
    check(await app.asked(shiny.url), 'Its shiny model was not asked for')
    same(await app.note(), null, 'Note of a shiny in 3D')
    await app.evaluate(`${toggle}.click()`)
    await app.until(`${PHASE} !== 'world'`, 3)
    await app.world()
    const flat = formsOf('gengar').find(({ id }) => book[id] && !book[id].shiny)
    if (!flat) return
    await app.open(`/pokemon/gengar?forma=${flat.slug}`)
    await app.world()
    await app.evaluate(`${toggle}.click()`)
    await app.until(`!!document.querySelector('.dock-note')`, 5)
    same(await app.note(), 'Su shiny no tiene modelo 3D: es una imagen', 'Note')
  },

  /** Its picture, and the page says so. Every card with a model has its mark. */
  async picture(app) {
    const [slug, form] = everyForm().find(([, { id }]) => !book[id]) ?? []
    if (form) {
      await app.open(`/pokemon/${slug}?forma=${form.slug}`)
      await app.world()
      same(await app.note(), 'Esta forma no tiene modelo 3D: es una imagen', form.slug)
    }
    for (const one of ['charizard', 'pikachu', 'rotom', slug ?? 'gengar']) {
      await app.open(`/pokemon/${one}`)
      await app.until(`document.querySelectorAll('.forms button').length > 0`)
      await app.until(`/3D/.test(document.querySelector('#formas .data-lead').textContent)`)
      const solid = formsOf(one).filter(({ id }) => book[id]).length
      const marks = await app.evaluate(
        `document.querySelectorAll('.forms-tag:not(.is-shown)').length`,
      )
      same(marks, solid, `Marks of 3D of ${one}`)
      const lead = await app.evaluate(`document.querySelector('#formas .data-lead').textContent`)
      const whole = solid === formsOf(one).length && !!book[speciesOf(one).id]
      same(/Todas/.test(lead), whole, `What is said of ${one}: ${lead}`)
    }
  },

  async neighbours(app) {
    await app.open('/pokemon/charizard?forma=charizard-gmax')
    await app.world()
    for (const [way, slug] of [
      ['is-right', 'squirtle'],
      ['is-left', 'charizard'],
    ]) {
      await app.evaluate(`document.querySelector('.dock .${way}').click()`)
      await app.until(`location.pathname === '/pokemon/${slug}'`)
      same(await app.evaluate('location.search'), '', 'The form stayed in the address')
      await app.wait(300)
      await app.world()
      same(await app.evaluate(`document.querySelector('.poke-form')`), null, 'A form of ' + slug)
      check(await app.asked(book[speciesOf(slug).id].url), `${slug} did not ask for its model`)
    }
  },

  /** On phones, whoever chooses at the end of the page is taken to see it */
  async phone(app) {
    await app.phone()
    await app.open('/pokemon/charizard')
    await app.world()
    await app.evaluate(
      `document.getElementById('formas').scrollIntoView({ behavior: 'instant' }), 0`,
    )
    await app.wait(500)
    await app.evaluate(`document.querySelectorAll('.forms button')[3].click()`)
    await app.until('window.scrollY < 5', 5)
    await app.world()
    const wide = await app.evaluate('document.documentElement.scrollWidth - innerWidth')
    check(wide <= 0, `The page is ${wide} pixels too wide`)
    const [slug, flat] = everyForm().find(([, { id }]) => !book[id]) ?? []
    for (const width of flat ? [412, 360, 320] : []) {
      await app.size(width, 740, true)
      await app.evaluate('localStorage.clear()')
      await app.open(`/pokemon/${slug}?forma=${flat.slug}`)
      await app.until(`!!document.querySelector('.news[data-on]')`, 25)
      await app.wait(400)
      const { note, news } = await app.evaluate(`(() => {
        const [note, news] = ['.dock-note', '.news'].map((one) => document.querySelector(one).getBoundingClientRect())
        return { note: note.toJSON(), news: news.toJSON() }
      })()`)
      check(news.top >= note.bottom, `The news cover the note of the model at ${width}`)
      check(note.left >= 8 && note.right <= width - 8, `The note is cut at ${width}`)
    }
    for (const [width, height] of [
      [412, 890],
      [395, 800],
      [380, 740],
      [360, 740],
      [320, 640],
    ]) {
      await app.size(width, height, true)
      await app.open('/pokemon/pikachu')
      await app.until(`document.querySelectorAll('.rail button').length > 5`)
      const small = await app.evaluate(`[...document.querySelectorAll('.rail button')]
        .map((one) => one.getBoundingClientRect())
        .filter((box) => box.width < 40 || box.left < 0 || box.right > innerWidth).length`)
      same(small, 0, `Buttons too small or out of a screen of ${width}`)
      // The unknown weight of a giant is the longest word there
      await app.open('/pokemon/pikachu?forma=pikachu-gmax')
      await app.until(`!!document.querySelector('.poke-form')`)
      const touch = await app.evaluate(`(() => {
        const link = document.querySelector('.poke-down').getBoundingClientRect()
        return [...document.querySelectorAll('.poke-size dd')].some((one) => {
          const box = one.getBoundingClientRect()
          return box.right > link.left - 8 && box.bottom > link.top && box.top < link.bottom
        })
      })()`)
      check(!touch, `The size runs into the way to the data on a screen of ${width}`)
    }
  },

  /** The clouds are not there as a hologram, come with the world, and only a giant has them */
  async clouds(app) {
    await app.open('/pokemon/snorlax?forma=snorlax-gmax')
    await app.until(`${PHASE} === 'hologram'`)
    const before = await app.redness()
    await app.world()
    await app.wait(400)
    const after = await app.redness()
    await app.open('/pokemon/snorlax')
    await app.world()
    await app.wait(400)
    const usual = await app.redness()
    console.log('red of the clouds:', { before, after, usual })
    check(before < 0.005, `There are clouds over the hologram: ${before}`)
    check(after > 0.04, `The clouds are missing: ${after}`)
    check(usual < 0.005, `There are clouds over the usual one: ${usual}`)
  },

  /** A phone lying down: the giant and its clouds are whole, and nothing is over anything */
  async low(app) {
    for (const [width, height, mobile] of [
      [890, 412, true],
      [740, 360, true],
      [546, 334, false],
      [932, 430, true],
    ]) {
      const at = `on ${width} x ${height}`
      await app.size(width, height, mobile)
      await app.open('/pokemon/snorlax?forma=snorlax-gmax')
      await app.world()
      await app.wait(900)
      const left = Math.round(width * 0.4)
      const { data } = await app.send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: left, y: 0, width: width - 68 - left, height: height / 2, scale: 1 },
      })
      const { data: pixels, info } = await sharp(Buffer.from(data, 'base64'))
        .raw()
        .toBuffer({ resolveWithObject: true })
      const rows = Array.from({ length: info.height }, (_, y) => {
        let red = 0
        for (let x = 0; x < info.width; x++) {
          const [r, g, b] = pixels.subarray((y * info.width + x) * info.channels)
          if (r > 90 && r > g * 2.2 && r > b * 1.25) red++
        }
        return red
      })
      check(rows.filter((red) => red > 8).length > 12, `The clouds are missing ${at}`)
      check(rows[0] + rows[1] === 0, `The clouds are cut ${at}`)
      const wrong = await app.evaluate(`(() => {
        const box = (one) => one.getBoundingClientRect()
        const buttons = [...document.querySelectorAll('.dock :is(a, button)')].map(box)
        const words = [...document.querySelectorAll('.lid a, .poke h1 span, .poke-genus, .poke-form, .poke-info li, .rail button, .poke-size dd')].map(box)
        const doors = [...document.querySelectorAll('.poke-compare')].map(box)
        const out = (one) => one.left < 0 || one.top < 0 || one.right > innerWidth || one.bottom > innerHeight
        const touch = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
        return {
          buttons: buttons.length,
          out: [...buttons, ...doors, ...words].filter(out).length,
          small: buttons.filter((one) => one.height < 40).length + doors.filter((one) => one.width < 44 || one.height < 44).length,
          touching: [...buttons, ...doors].filter((one) => words.some((word) => touch(one, word))).length,
        }
      })()`)
      check(wrong.buttons >= 6, `There are only ${wrong.buttons} buttons ${at}`)
      for (const what of ['out', 'small', 'touching']) same(wrong[what], 0, `${what} ${at}`)
    }
  },

  /** A file that never comes, without failing either: its picture takes its place */
  async stalled(app) {
    const { id, slug } = formOf('charizard', 'charizard-mega-x')
    await app.send('Fetch.enable', { patterns: [{ urlPattern: `${book[id].url}*` }] })
    try {
      await app.open(`/pokemon/charizard?forma=${slug}`)
      await app.until(`${PHASE} === 'loading'`)
      await app.until(WORLD, 40)
    } finally {
      await app.send('Fetch.disable')
    }
  },

  /** With reduced motion the clouds are there and nothing moves */
  async calm(app) {
    await app.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    })
    await app.open('/pokemon/snorlax?forma=snorlax-gmax')
    await app.world()
    // The stage tries how many pixels this machine can draw, and each try changes them all a little
    await app.wait(5000)
    check((await app.redness()) > 0.04, 'The clouds are missing')
    const look = async () => {
      const { data } = await app.send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: 700, y: 0, width: 700, height: 600, scale: 0.5 },
      })
      return sharp(Buffer.from(data, 'base64')).raw().toBuffer()
    }
    const first = await look()
    await app.wait(900)
    const second = await look()
    const moved = first.filter((value, i) => Math.abs(value - second[i]) > 6).length
    check(moved / first.length < 0.001, `Something moves: ${moved} of ${first.length}`)
  },

  /** Without the books of the forms, species go on and forms are pictures */
  async books(app) {
    await app.inject(`{ const ask = window.fetch
      window.fetch = (...args) => /(form|painted|forged)-models/.test(String(args[0]))
        ? Promise.reject(new TypeError('offline')) : ask(...args) }`)
    await app.open('/pokemon/charizard')
    await app.world()
    check(await app.asked(book[6].url), 'Charizard lost its model')
    await app.press(formOf('charizard', 'charizard-gmax').name)
    await app.wait(300)
    await app.world()
    same(await app.note(), 'Esta forma no tiene modelo 3D: es una imagen', 'Note')
  },

  /** What twenty forms leave behind */
  async memory(app) {
    await app.open('/pokemon/charizard')
    await app.world()
    const names = [speciesOf('charizard').name, ...formsOf('charizard').map(({ name }) => name)]
    const measure = async () => {
      await app.send('HeapProfiler.collectGarbage')
      const { usedSize } = await app.send('Runtime.getHeapUsage')
      const alive = await app.evaluate('window.alive')
      return { heap: Math.round(usedSize / 1e5) / 10, ...alive }
    }
    let warm
    for (let i = 1; i <= 24; i++) {
      await app.press(names[i % names.length])
      await app.until(`${PHASE} !== 'world'`, 3)
      await app.world()
      // The pipeline gives back what only an opening needs after two seconds
      if (i !== 4 && i !== 24) continue
      await app.wait(3000)
      if (i === 4) warm = await measure()
    }
    const end = await measure()
    console.log('memory after 4 forms', warm, 'and after 24', end)
    for (const kind of ['Texture', 'Buffer', 'Program']) {
      check(end[kind] <= warm[kind] * 1.1 + 4, `${kind}: from ${warm[kind]} to ${end[kind]}`)
    }
    check(end.heap < warm.heap * 1.25 + 5, `Heap: from ${warm.heap} to ${end.heap} MB`)
  },
}

/** Seconds for one part. A browser that stops answering would leave it waiting for ever. */
const LIMIT = Number(process.env.LIMIT ?? 240)
class Stuck extends Error {}
function inTime(work, name) {
  let timer
  const late = new Promise((_, fail) => {
    timer = setTimeout(() => fail(new Stuck(`${name} took more than ${LIMIT} s`)), LIMIT * 1000)
  })
  return Promise.race([work, late]).finally(() => clearTimeout(timer))
}

export default async (page) => {
  mkdirSync(OUT, { recursive: true })
  const app = driver(page)
  const only = process.env.ONLY?.split(',') ?? Object.keys(PARTS)
  const failed = []
  for (const name of only) {
    try {
      await app.desk()
      await app.inject(WATCH)
      await inTime(PARTS[name](app).then(app.healthy), name)
      console.log('right:', name)
    } catch (error) {
      // Nothing else can be asked to that browser
      if (error instanceof Stuck) throw error
      failed.push(name)
      console.error(`WRONG: ${name}:`, error.message)
    }
    await app.clean()
  }
  check(!failed.length, `Failed: ${failed.join(', ')}`)
}
