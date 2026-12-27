// Goes through the comparator by itself, and fails when something is wrong:
//   node prototypes/stage/shoot.mjs run prototypes/checks/compare.mjs
// Add ONLY=address,travel,... for some of its parts. STAGE_URL says where the app is. Pictures and
// contact sheets go to .playwright-mcp/compare/. SHEETS=1 makes only the sheets to look at.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const SITE = process.env.STAGE_URL ?? 'http://localhost:5199'
const OUT = '.playwright-mcp/compare'
const dex = JSON.parse(readFileSync('public/data/index.json', 'utf8'))
const total = dex.length

function check(right, what) {
  if (!right) throw new Error(what)
}
const same = (a, b, what) =>
  check(
    JSON.stringify(a) === JSON.stringify(b),
    `${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`,
  )

const ADDRESS = '(location.pathname + location.search)'
const OPEN = `!!document.querySelector('.cmp-marks[data-on]')`
const PICKER = `!!document.querySelector('.cmp-picker[open]')`
const VERDICT = `document.querySelector('.cmp-verdict').textContent.replaceAll('\\u00a0', ' ')`
const SPOT = `!!document.querySelector('.cmp-spot[data-on]')`
const WAY = `document.querySelector('.is-way')?.textContent ?? null`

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
export const NO_WEBGL = `const { getContext } = HTMLCanvasElement.prototype
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    return /webgl/.test(kind) ? null : getContext.call(this, kind, ...rest)
  }`
export const ALL_SEEN = `localStorage.setItem('pokedex-register', JSON.stringify({ v: 1, all: false,
  seen: Array.from({ length: ${total} }, (_, i) => i + 1) }))`

/** Also for teams.mjs */
export function driver(page, out = OUT) {
  const { evaluate, until, wait, send } = page
  let scripts = []
  const self = {
    ...page,
    size: (width, height, mobile = false) =>
      send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        mobile,
        deviceScaleFactor: 1,
        screenWidth: width,
        screenHeight: height,
      }),
    calm: (value) =>
      send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: value ? 'reduce' : 'no-preference' }],
      }),
    /** Before anything of the page runs, from now on */
    async inject(...sources) {
      for (const identifier of scripts) {
        await send('Page.removeScriptToEvaluateOnNewDocument', { identifier })
      }
      scripts = []
      for (const source of [WATCH, ...sources]) {
        const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source })
        scripts.push(identifier)
      }
    },
    async open(path) {
      await evaluate('window.stale = true')
      await send('Page.navigate', { url: SITE + path })
      await until('!window.stale && !!document.querySelector("main")')
    },
    async forget() {
      await self.open('/')
      await evaluate(`localStorage.clear(), sessionStorage.clear(), 0`)
    },
    async pair(a, b) {
      await self.open(`/comparar?a=${a}&b=${b}`)
      await until(OPEN, 30)
    },
    /** The camera has got to where it was going: nothing that is written moves */
    async arrived(seconds = 20) {
      let last = ''
      let calm = 0
      for (let i = 0; i < seconds * 5; i++) {
        const now = await evaluate(
          `[...document.querySelectorAll('.cmp-rule, .cmp-spot')].map((one) => {
            const box = one.getBoundingClientRect()
            return Math.round(box.x / 3) + ',' + Math.round(box.height / 3)
          }).join()`,
        )
        calm = now === last ? calm + 1 : 0
        // Longer than it stays beside the small one
        if (calm > 10) return
        last = now
        await wait(200)
      }
      throw new Error('The camera never got there')
    },
    click: (selector) =>
      evaluate(`(() => {
        const one = document.querySelector(${JSON.stringify(selector)})
        if (!one) throw new Error('There is no ' + ${JSON.stringify(selector)})
        one.click()
      })()`),
    async press(key, text) {
      const windowsVirtualKeyCode = { Enter: 13, Escape: 27, ArrowRight: 39, ArrowDown: 40 }[key]
      const event = { key, code: key, windowsVirtualKeyCode }
      await send('Input.dispatchKeyEvent', { type: 'keyDown', text, ...event })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event })
    },
    type: (text) => send('Input.insertText', { text }),
    picture: async (width) => {
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })
      const buffer = Buffer.from(data, 'base64')
      return width ? sharp(buffer).resize({ width }).toBuffer() : buffer
    },
    shot: async (name) => writeFileSync(`${out}/${name}.jpg`, await self.picture()),
    async sheetOf(name, shots, columns) {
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
        .jpeg({ quality: 86 })
        .toFile(`${out}/${name}.jpg`)
      console.log(`${out}/${name}.jpg`)
    },
    /** Every control is big enough, inside the screen, and shows all of its words */
    async fits(where) {
      const wrong = await evaluate(`[
        ...document.querySelectorAll('.cmp .lid a, .cmp-tools button, .cmp-pad button, .cmp-pad a')
      ].flatMap((one) => {
        const box = one.getBoundingClientRect()
        const inside = box.left >= -1 && box.right <= innerWidth + 1 && box.top >= -1 && box.bottom <= innerHeight + 1
        const big = box.width >= 44 && box.height >= 44
        const words = [...one.querySelectorAll('b, small, span')].filter((part) => part.offsetWidth && !part.classList.contains('device-lens'))
        const whole = words.every((part) => {
          const own = part.getBoundingClientRect()
          return own.left >= box.left - 1 && own.right <= box.right + 1 && own.top >= box.top - 1 && own.bottom <= box.bottom + 1 && part.scrollWidth <= part.clientWidth + 1
        })
        return inside && big && whole ? [] : [one.textContent + ' ' + [box.left, box.top, box.width, box.height].map(Math.round) + (inside ? '' : ' out') + (big ? '' : ' small') + (whole ? '' : ' cut')]
      })`)
      check(!wrong.length, `Badly placed at ${where}: ${wrong.join(' | ')}`)
      const overlap = await evaluate(`(() => {
        const boxes = [...document.querySelectorAll('.cmp .lid a, .cmp-tools button, .cmp-pad button, .cmp-pad a, .cmp-verdict span')].map((one) => [one.textContent, one.getBoundingClientRect()])
        return boxes.flatMap(([a, p], i) => boxes.slice(i + 1).flatMap(([b, q]) =>
          Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1 ? [a + ' / ' + b] : []))
      })()`)
      check(!overlap.length, `One over the other at ${where}: ${overlap.join(' | ')}`)
      const wide = await evaluate('document.documentElement.scrollWidth - innerWidth')
      check(wide <= 0, `${where} scrolls sideways ${wide} px`)
    },
    async healthy() {
      const wrong = await evaluate('window.wrong')
      check(wrong.length === 0, `The page failed: ${wrong.join(' | ')}`)
    },
    /** Pixels of the measures over the world, null for the one that is not shown */
    rules: () =>
      evaluate(`[...document.querySelectorAll('.cmp-rule')].map((one) =>
        one.dataset.on === undefined ? null : one.dataset.long ? one.getBoundingClientRect().width : one.getBoundingClientRect().height)`),
  }
  return self
}

const seenIn = (page) =>
  page.evaluate(`JSON.parse(localStorage.getItem('pokedex-register') ?? '{"seen":[]}').seen`)

const PARTS = {
  /** Any address gives a pair, and says the one that it shows */
  async address(page) {
    for (const [from, to, title] of [
      ['', 'a=pikachu&b=charizard-gmax', 'Pikachu y Charizard Gigamax'],
      ['?a=agumon&b=', 'a=pikachu&b=charizard-gmax', 'Pikachu y Charizard Gigamax'],
      ['?a=143&b=munchlax', 'a=snorlax&b=munchlax', 'Snorlax y Munchlax'],
      [
        '?a=rapidash&b=rapidash-galar',
        'a=rapidash&b=rapidash-galar',
        'Rapidash y Rapidash de Galar',
      ],
      ['?a=charizard-ultra&b=eevee', 'a=charizard&b=eevee', 'Charizard y Eevee'],
      ['?a=ditto&b=ditto', 'a=ditto&b=ditto', 'Dos Ditto'],
    ]) {
      await page.open(`/comparar${from}`)
      await page.until(`${ADDRESS} === '/comparar?${to}'`, 10)
      await page.until(`document.title === '${title} · Pokédex'`, 5)
      check(!(await page.evaluate(PICKER)), `${from} asks for somebody`)
      await page.until(OPEN, 30)
    }
    await page.healthy()
  },

  /** From a page with its form, and back; and from the list */
  async doors(page) {
    await page.forget()
    await page.open('/pokemon/charizard?forma=charizard-mega-x')
    await page.until(`document.querySelector('.poke')?.dataset.phase === 'world'`, 30)
    await page.click('.poke-compare')
    await page.until(PICKER, 15)
    same(await page.evaluate(ADDRESS), '/comparar?a=charizard-mega-x', 'The door leads to')
    await page.wait(400)
    check(!(await page.evaluate(OPEN)), 'Somebody is shown before choosing')
    const title = await page.evaluate(`document.querySelector('#titulo-elegir').textContent`)
    same(title, '¿Quién va al lado de Mega-Charizard X?', 'It asks')

    // With the keyboard: writes, looks at the answers with the arrows, and goes back to write
    await page.type('mew')
    await page.until(`document.querySelectorAll('.cmp-picker li').length === 2`)
    await page.press('ArrowDown')
    const focused = `document.activeElement.textContent`
    check((await page.evaluate(focused)).endsWith('Mew'), 'The first answer is not Mew')
    await page.press('ArrowRight')
    check((await page.evaluate(focused)).endsWith('Mewtwo'), 'The arrows do not walk')
    await page.press('Enter', '\r')
    // It has megas: which one
    await page.until(`!!document.querySelector('.cmp-picker ul[data-forms]')`)
    await page.click('.cmp-picker li:last-child button')
    await page.until(`!${PICKER}`)
    await page.until(OPEN, 30)
    const address = await page.evaluate(ADDRESS)
    check(/^\/comparar\?a=charizard-mega-x&b=mewtwo-mega-/.test(address), `It is at ${address}`)

    // Another one, by the slot, with Enter alone. All of it is one step of the history.
    const steps = await page.evaluate('history.length')
    await page.click('.cmp-slot[data-side="0"]')
    await page.until(PICKER)
    await page.type('N.º 0129')
    await page.wait(200)
    await page.press('Enter', '\r')
    await page.until(`${ADDRESS}.startsWith('/comparar?a=magikarp&b=')`, 10)
    await page.click('.cmp-swap')
    await page.until(`${ADDRESS}.endsWith('&b=magikarp')`, 10)
    await page.click('.is-main')
    await page.until(`!${ADDRESS}.includes('magikarp')`, 10)
    same(await page.evaluate('history.length'), steps, 'Steps of the history')
    await page.evaluate('history.back()')
    await page.until(`${ADDRESS} === '/pokemon/charizard?forma=charizard-mega-x'`, 10)

    // Closing without choosing gives somebody sensible, and the lid goes back to the page
    await page.until(`!!document.querySelector('.poke-compare')`)
    await page.wait(600)
    await page.click('.poke-compare')
    await page.until(PICKER, 15)
    await page.press('Escape')
    await page.until(`${ADDRESS} === '/comparar?a=charizard-mega-x&b=pikachu'`, 10)
    await page.until(OPEN, 30)
    await page.click('.lid a')
    await page.until(`${ADDRESS} === '/pokemon/charizard?forma=charizard-mega-x'`, 10)

    await page.open('/')
    await page.until(`!!document.querySelector('.dex-game.is-duo')`)
    await page.click('.dex-game.is-duo')
    await page.until(`${ADDRESS} === '/comparar?a=pikachu&b=charizard-gmax'`, 15)
    await page.until(OPEN, 30)
    await page.click('.lid a')
    await page.until(`location.pathname === '/'`)
    await page.healthy()
  },

  /** What is on screen has the ratio of the numbers */
  async scale(page) {
    for (const [a, b, ratio] of [
      ['snorlax', 'munchlax', 2.1 / 0.6],
      ['raichu', 'pikachu', 2],
      ['rapidash', 'rapidash-galar', 1],
      ['pikachu', 'pikachu', 1],
      ['onix', 'machamp', 8.8 / 1.6],
      ['groudon', 'charizard', 3.5 / 1.7],
      ['charizard-gmax', 'eevee-gmax', 28 / 18],
    ]) {
      await page.pair(a, b)
      await page.arrived()
      const [first, second] = await page.rules()
      check(first && second, `${a} and ${b} are not measured: ${first}, ${second}`)
      // One that lies turned loses some of its length for the eye
      const off = first / second / ratio
      check(off > 0.84 && off < 1.16, `${a} and ${b}: ${first / second}, not ${ratio}`)
    }
  },

  /** A number never covers the body that it measures, nor the other number */
  async labels(page) {
    await page.calm(true)
    for (const [width, height] of [
      [412, 890],
      [890, 412],
    ]) {
      await page.size(width, height, true)
      for (const pair of [
        ['pikachu', 'snorlax'],
        ['munchlax', 'snorlax'],
        ['eevee', 'lucario'],
      ]) {
        for (const [a, b] of [pair, pair.toReversed()]) {
          await page.pair(a, b)
          await page.arrived()
          const at = `${a} and ${b} at ${width} x ${height}`
          const [first, second] = await page.evaluate(
            `[...document.querySelectorAll('.cmp-rule[data-on]')].map((one) => {
              const { left, top, right, bottom } = one.firstElementChild.getBoundingClientRect()
              return { label: [left, top, right, bottom], body: one.dataset.body.split(',').map(Number) }
            })`,
          )
          check(first && second, `Not both are measured: ${at}`)
          const touch = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3]
          for (const { label, body } of [first, second]) {
            check(!touch(label, body), `A number covers its body: ${at}, ${label} on ${body}`)
            const inside = label[0] >= 0 && label[1] >= 0 && label[2] <= width && label[3] <= height
            check(inside, `A number is cut: ${at}, ${label}`)
          }
          check(!touch(first.label, second.label), `One number covers the other: ${at}`)
        }
      }
    }
    await page.size(1440, 860)
    await page.calm(false)
  },

  /** From the small one to the giant, back, and half way */
  async travel(page) {
    await page.pair('pikachu', 'charizard-gmax')
    same(await page.evaluate(VERDICT), 'Este es Pikachu. Mide 40 cm', 'It starts with')
    same(await page.evaluate(WAY), 'Ver a los dos', 'The key says')
    check(!(await page.evaluate(SPOT)), 'It points at somebody that fills the picture')
    // Slow and without a jump: Pikachu only gets smaller
    let last = Infinity
    const sizes = []
    const from = Date.now()
    while (!(await page.evaluate(SPOT))) {
      const [own] = await page.rules()
      if (own) {
        check(own <= last + 1, `It grows on the way: ${last} to ${own}`)
        sizes.push((last = own))
      }
      check(Date.now() - from < 20_000, 'It never gets there')
      await page.wait(60)
    }
    check(Date.now() - from > 3000, `It goes too fast: ${Date.now() - from} ms`)
    const jumps = sizes.slice(1).map((size, i) => sizes[i] / size)
    check(Math.max(...jumps) < 1.6, `It jumps: ${Math.max(...jumps)}`)
    await page.arrived()
    same(
      await page.evaluate(VERDICT),
      'Charizard Gigamax mide unas 70 veces lo que mide Pikachu',
      'It ends with',
    )
    same(await page.evaluate(WAY), 'Ir con Pikachu', 'The key says')

    // The ring leads to it, and half way it can turn back
    await page.click('.cmp-spot')
    await page.wait(2200)
    await page.click('.is-way')
    await page.wait(300)
    const [half] = await page.rules()
    check(half === null || half < 200, `It got there too soon: ${half}`)
    await page.arrived()
    check(await page.evaluate(SPOT), 'It did not turn back')
    await page.click('.is-way')
    await page.until(`${VERDICT}.startsWith('Este es Pikachu')`, 15)
    await page.arrived()
    same(await page.evaluate(WAY), 'Ver a los dos', 'The key says')
    await page.click('.is-way')
    await page.until(SPOT, 15)

    // Of about the same size there is no way to go
    await page.pair('rapidash', 'rapidash-galar')
    same(await page.evaluate(WAY), null, 'With two equal ones the key says')
    await page.healthy()
  },

  /** Dragging turns both and changes nothing else */
  async turn(page) {
    await page.pair('snorlax', 'munchlax')
    await page.arrived()
    const before = await page.rules()
    const shot = await page.picture(480)
    const mouse = (type, x) =>
      page.send('Input.dispatchMouseEvent', {
        type,
        x,
        y: 330,
        button: 'left',
        buttons: 1,
        clickCount: 1,
      })
    await mouse('mousePressed', 600)
    for (let x = 600; x <= 1000; x += 40) await mouse('mouseMoved', x)
    await mouse('mouseReleased', 1000)
    await page.wait(900)
    const after = await page.rules()
    check(
      before.every((size, i) => Math.abs(size - after[i]) < 3),
      `The scale changed: ${before} to ${after}`,
    )
    const [a, b] = await Promise.all(
      [shot, await page.picture(480)].map((one) => sharp(one).raw().toBuffer()),
    )
    let changed = 0
    for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 40) changed++
    check(changed / a.length > 0.02, 'Dragging does not turn them')
  },

  /** Seen in their world they are registered, aloud. Choosing tells nobody who they are. */
  async register(page) {
    await page.forget()
    await page.pair('wailord', 'pikachu')
    await page.until(`document.querySelector('.news[data-on]') !== null`, 5)
    const news = await page.evaluate(`document.querySelector('.news').textContent`)
    same(news, `Nuevos registros: Wailord y Pikachu, 2 de ${total}`, 'It says')
    same(await seenIn(page), [25, 321], 'Registered')
    await page.click('.cmp-slot[data-side="1"]')
    await page.until(PICKER)
    const first = await page.evaluate(`(() => {
      const [one] = document.querySelectorAll('.cmp-picker li button')
      return { text: one.textContent, veiled: 'veiled' in one.dataset }
    })()`)
    same(first, { text: 'N.º 0001Sin registrar', veiled: true }, 'Bulbasaur is')
    await page.type('bulba')
    await page.until(`document.querySelectorAll('.cmp-picker li').length === 1`)
    check(
      (await page.evaluate(`document.querySelector('.cmp-picker li').textContent`)).includes(
        'Bulbasaur',
      ),
      'Whoever writes a name does not get it',
    )
    await page.press('Escape')
    await page.wait(300)
    same(await seenIn(page), [25, 321], 'Only looking registers')
    // Again, in silence
    await page.pair('wailord', 'pikachu-gmax')
    await page.wait(800)
    check(!(await page.evaluate(`!!document.querySelector('.news[data-on]')`)), 'It says it twice')
  },

  /** The words and the keys fit everywhere, with the longest names */
  async sizes(page) {
    // Without the way of the camera, which has its own part
    await page.calm(true)
    for (const [width, height, phone] of [
      [1440, 860],
      [1024, 768],
      [900, 640],
      [768, 1024, true],
      [412, 890, true],
      [360, 740, true],
      [360, 640, true],
      [320, 568, true],
      [890, 412, true],
      [740, 360, true],
      [667, 375, true],
    ]) {
      await page.size(width, height, phone)
      for (const [a, b] of [
        ['pikachu', 'charizard-gmax'],
        ['tauros-paldea-combat-breed', 'urshifu-single-strike-gmax'],
        ['fletchinder', 'crabominable'],
      ]) {
        const where = `${width} x ${height}, ${a}`
        await page.pair(a, b)
        await page.click('.is-way')
        await page.until(`${VERDICT}.startsWith('Este es')`)
        await page.wait(300)
        await page.fits(`${where}, beside the small one`)
        await page.click('.is-way')
        await page.until(`!${VERDICT}.startsWith('Este es')`)
        await page.wait(300)
        await page.fits(`${where}, with both`)
        const free = await page.evaluate(`(() => {
          const pad = document.querySelector('.cmp-pad').getBoundingClientRect().top
          return [...document.querySelectorAll('.cmp-rule[data-on] span, .cmp-spot[data-on] span')].every((one) => {
            const box = one.getBoundingClientRect()
            return box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= pad + ${width < 900 ? 34 : 4}
          })
        })()`)
        check(free, `A measure is cut at ${where}`)
      }
      await page.shot(`check-${width}x${height}`)
      // The data
      await page.evaluate(
        `document.querySelector('#datos').scrollIntoView({ behavior: 'instant' }), 0`,
      )
      await page.wait(200)
      const cut =
        await page.evaluate(`[...document.querySelectorAll('.cmp-facts :is(dd, p, b, th, h3, li, .control)')].flatMap((one) => {
        const box = one.getBoundingClientRect()
        if (one.closest('.sr-only')) return []
        return box.left < -1 || box.right > innerWidth + 1 || one.scrollWidth > one.clientWidth + 2 && getComputedStyle(one).display !== 'inline' ? [one.textContent] : []
      })`)
      check(!cut.length, `The data does not fit at ${width} x ${height}: ${cut.join(' | ')}`)
      // Choosing
      await page.evaluate(`scrollTo({ top: 0, behavior: 'instant' }), 0`)
      await page.click('.cmp-slot[data-side="1"]')
      await page.until(PICKER)
      await page.wait(400)
      const small =
        await page.evaluate(`[...document.querySelectorAll('.cmp-picker :is(button, input)')].slice(0, 30).flatMap((one) => {
        const box = one.getBoundingClientRect()
        return box.width >= 44 && box.height >= 44 && box.left >= -1 && box.right <= innerWidth + 1 ? [] : [one.textContent + [box.width, box.height]]
      })`)
      check(!small.length, `Hard to press at ${width} x ${height}: ${small.join(' | ')}`)
    }
    await page.size(1440, 860)
    await page.calm(false)
  },

  /** Without 3D: their pictures at the same scale, with the same way */
  async flat(page) {
    await page.inject(NO_WEBGL)
    await page.pair('snorlax', 'munchlax')
    const [first, second] = await page.rules()
    check(Math.abs(first / second / 3.5 - 1) < 0.03, `Wrong scale: ${first / second}`)
    await page.pair('joltik', 'eternatus-eternamax')
    check(await page.evaluate(SPOT), 'It does not say where Joltik is')
    await page.click('.is-way')
    await page.until(`${VERDICT}.startsWith('Este es Joltik')`, 10)
    await page.arrived()
    check((await page.rules())[0] > 100, 'Joltik is not seen')
    await page.shot('check-flat')
    await page.inject()
  },

  /** What does not arrive from one of them does not touch the other */
  async lost(page) {
    await page.send('Network.enable')
    await page.send('Network.setCacheDisabled', { cacheDisabled: true })
    const block = (...urls) => page.send('Network.setBlockedURLs', { urls })
    // Its model: its picture takes its place
    await block('*/143.glb*')
    await page.pair('snorlax', 'munchlax')
    await page.arrived()
    check((await page.rules()).every(Boolean), 'Its picture did not take its place')
    // Its picture too
    await block('*/143.glb*', '*/143.png*')
    await page.pair('snorlax', 'munchlax')
    await page.arrived()
    const [none, other] = await page.rules()
    check(none === null && other > 30, `Munchlax is not alone: ${none}, ${other}`)
    const said = await page.evaluate(`document.querySelector('.cmp-gone[data-on]')?.textContent`)
    same(said, 'No pudimos traer a Snorlax', 'It says')
    await page.shot('check-lost')
    await block()
    await page.send('Network.setCacheDisabled', { cacheDisabled: false })
  },

  /** Without movement there is no way: it is there at once, and so is the way back */
  async calm(page) {
    await page.calm(true)
    await page.pair('pikachu', 'charizard-gmax')
    await page.wait(400)
    check(await page.evaluate(SPOT), 'It does not start with both')
    await page.click('.is-way')
    await page.until(`${VERDICT}.startsWith('Este es')`, 2)
    await page.click('.is-way')
    await page.until(SPOT, 2)
    await page.calm(false)
  },

  /** Twenty surprises: never twice the same, and the memory stays where it was */
  async memory(page) {
    await page.pair('pikachu', 'charizard-gmax')
    const alive = []
    let last = await page.evaluate(ADDRESS)
    for (let i = 0; i < 20; i++) {
      await page.click('.is-main')
      await page.until(`${ADDRESS} !== ${JSON.stringify(last)}`, 5)
      last = await page.evaluate(ADDRESS)
      await page.until(`!${OPEN}`, 10)
      await page.until(OPEN, 40)
      // The memory of an opening is given back a moment after it
      await page.wait(2600)
      alive.push(await page.evaluate('({ ...window.alive })'))
    }
    // The first ones fill the few places that are kept
    const top = (list, kind) => Math.max(...list.map((one) => one[kind]))
    console.log(`alive: ${JSON.stringify(alive[5])} ${JSON.stringify(alive[19])}`)
    for (const kind of ['Texture', 'Buffer']) {
      const [early, late] = [top(alive.slice(3, 11), kind), top(alive.slice(12), kind)]
      check(late <= early * 1.35 + 10, `${kind}s grow from ${early} to ${late}`)
    }
    // The page of a Pokemon is as it was after all that
    await page.click('.cmp-pages a')
    await page.until(`document.querySelector('.poke')?.dataset.phase === 'world'`, 30)
    await page.healthy()
  },

  /** Changing in the middle of everything always ends with the last pair */
  async hurry(page) {
    await page.pair('snorlax', 'munchlax')
    for (const pause of [0, 200, 700, 1300, 1900, 2500, 3300, 0]) {
      await page.click('.cmp-swap')
      await page.wait(pause)
      await page.click('.is-main')
      await page.wait(pause / 2)
    }
    const address = await page.evaluate(ADDRESS)
    await page.until(OPEN, 40)
    await page.arrived()
    same(await page.evaluate(ADDRESS), address, 'It ended at')
    await page.healthy()
  },
}

/** Pictures to look at, not to pass */
async function sheets(page) {
  const SCREENS = {
    escritorio: [1440, 860, false, 720, 4],
    celular: [412, 890, true, 300, 8],
    chico: [360, 740, true, 280, 8],
    acostado: [890, 412, true, 600, 4],
  }
  const PAIRS = [
    ['pikachu', 'charizard-gmax'],
    ['joltik', 'centiskorch-gmax'],
    ['wailord', 'pikachu'],
    ['snorlax', 'munchlax'],
    ['rapidash', 'rapidash-galar'],
    ['kyogre', 'groudon'],
    ['onix', 'diglett'],
    ['cutiefly', 'eternatus-eternamax'],
  ]
  await page.inject(ALL_SEEN)
  for (const [name, [width, height, phone, small, columns]] of Object.entries(SCREENS)) {
    await page.size(width, height, phone)
    const near = []
    const far = []
    for (const pair of PAIRS) {
      await page.pair(...pair)
      await page.wait(700)
      near.push(await page.picture(small))
      await page.arrived()
      far.push(await page.picture(small))
    }
    await page.sheetOf(`pares-${name}`, [...near, ...far], columns)

    const others = []
    for (const pair of [PAIRS[0], PAIRS[3], PAIRS[4]]) {
      await page.pair(...pair)
      await page.click('.cmp-tools .round')
      await page.arrived()
      others.push(await page.picture(small))
    }
    await page.calm(true)
    await page.pair(...PAIRS[0])
    await page.wait(500)
    others.push(await page.picture(small))
    await page.calm(false)
    await page.inject(ALL_SEEN, NO_WEBGL)
    for (const pair of [PAIRS[0], PAIRS[2], PAIRS[3], PAIRS[7]]) {
      await page.pair(...pair)
      await page.wait(700)
      others.push(await page.picture(small))
    }
    await page.inject(ALL_SEEN)
    await page.sheetOf(`chico-quieto-plano-${name}`, others, columns)
  }
  for (const [name, [width, height, phone, small]] of Object.entries(SCREENS)) {
    if (name === 'chico') continue
    await page.size(width, height, phone)
    for (const pair of [PAIRS[0], PAIRS[1], PAIRS[2], PAIRS[6]]) {
      await page.open(`/comparar?a=${pair[0]}&b=${pair[1]}`)
      const frames = []
      const from = Date.now()
      while (Date.now() - from < 18_000) {
        const next = frames.length * 750
        while (Date.now() - from < next) await page.wait(10)
        frames.push(await page.picture(Math.round(small * 0.7)))
      }
      await page.sheetOf(`viaje-${name}-${pair.join('-')}`, frames, phone && width < 500 ? 12 : 6)
    }
  }
}

export default async (chrome) => {
  mkdirSync(OUT, { recursive: true })
  const page = driver(chrome)
  await page.inject()
  await page.size(1440, 860)
  if (process.env.SHEETS) return sheets(page)
  const parts = process.env.ONLY?.split(',') ?? Object.keys(PARTS)
  for (const part of parts) {
    const from = Date.now()
    try {
      await PARTS[part](page)
    } catch (error) {
      await page.shot(`check-failed-${part}`).catch(() => {})
      throw new Error(`${part}: ${error.message}`, { cause: error })
    }
    console.log(`${part}: well, ${Math.round((Date.now() - from) / 1000)} s`)
  }
}
