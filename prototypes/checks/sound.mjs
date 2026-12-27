// What the Pokedex says by itself: node prototypes/stage/shoot.mjs run prototypes/checks/sound.mjs
// ONLY=enter,... for some of its parts. STAGE_URL says where the app is.
const SITE = process.env.STAGE_URL ?? 'http://localhost:5199'

const check = (right, what) => {
  if (!right) throw new Error(what)
}
const same = (a, b, what) =>
  check(
    JSON.stringify(a) === JSON.stringify(b),
    `${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`,
  )

/** Writes down each cry and each sentence, without a sound */
const LISTEN = `window.heard = []
  const { start } = AudioBufferSourceNode.prototype
  AudioBufferSourceNode.prototype.start = function (...args) {
    window.heard.push(this.context.state === 'running' ? 'cry' : 'mute cry')
    return start.apply(this, args)
  }
  const mouth = Object.getPrototypeOf(speechSynthesis)
  mouth.speak = (words) => { if (words.text.trim()) window.heard.push(words.text) }
  mouth.getVoices = () => []
  window.wrong = []
  addEventListener('error', (event) => window.wrong.push(event.message))
  addEventListener('unhandledrejection', (event) => window.wrong.push(String(event.reason)))`

const WORLD = `document.querySelector('.poke')?.dataset.phase === 'world'`

const PARTS = {
  /** From the list, by the dock, back again, and not twice for the same visit */
  async enter(app) {
    await app.open('/')
    await app.press('a[href="/pokemon/charizard"], a[href="/pokemon/bulbasaur"]')
    await app.says(['cry', 'Bulbasaur. Pokémon Semilla.'])
    await app.click('.dock .is-right')
    await app.says(['cry', 'Bulbasaur. Pokémon Semilla.', 'cry', 'Ivysaur. Pokémon Semilla.'])
    // Light and back is the same visit
    await app.click('.dock-mode button:first-child')
    await app.wait(2500)
    await app.click('.dock-mode button:last-child')
    await app.until(WORLD)
    await app.wait(1500)
    same((await app.heard()).length, 4, 'It said it again without leaving')
    // Somebody known sounds again
    await app.click('.dock .is-left')
    await app.says((all) => all.length === 6 && all[5].startsWith('Bulbasaur'))
    // And coming in from the list again too
    await app.click('.lid a')
    await app.until(`!!document.querySelector('.dex-game')`)
    await app.wait(800)
    await app.press('a[href="/pokemon/bulbasaur"]')
    await app.says((all) => all.length === 8 && all[7].startsWith('Bulbasaur'))
  },

  /** By a link the browser is silent: it sounds with the first press */
  async link(app) {
    await app.open('/pokemon/pikachu?forma=pikachu-hoenn-cap')
    await app.until(WORLD)
    await app.wait(1500)
    same(await app.heard(), [], 'Before any press')
    await app.press('.poke-genus')
    await app.says((all) => all[0] === 'cry' && /^Pikachu.*Hoenn\. Pokémon Ratón\.$/.test(all[1]))
  },

  /** Going fast, only the last one speaks */
  async quick(app) {
    await app.open('/pokemon/bulbasaur')
    await app.press('.poke-genus')
    for (let i = 0; i < 5; i++) {
      await app.click('.dock .is-right')
      await app.wait(250)
    }
    await app.says((all) => all.at(-1)?.startsWith('Charizard'))
    check(
      !(await app.heard()).some((one) => /^(Ivysaur|Venusaur|Charmander)/.test(one)),
      'One that left spoke',
    )
  },

  /** The switch silences it, is remembered, and the button of the cry still works */
  async muted(app) {
    await app.open('/pokemon/bulbasaur')
    await app.press('.poke-sound')
    await app.until(WORLD)
    await app.wait(2000)
    same(await app.heard(), [], 'With the sound off')
    await app.open('/pokemon/ivysaur')
    same(
      await app.evaluate(`document.querySelector('.poke-sound').getAttribute('aria-pressed')`),
      'false',
      'After a reload',
    )
    await app.press('[aria-label="Escuchar su grito"]')
    await app.says(['cry'])
    for (const [width, height] of [
      [412, 890],
      [360, 740],
      [320, 640],
      [768, 1024],
      [890, 412],
      [740, 360],
      [1440, 860],
    ]) {
      await app.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: width < 900,
      })
      await app.wait(500)
      const under = await app.evaluate(`(() => {
        const mine = document.querySelector('.poke-sound').getBoundingClientRect()
        return [...document.querySelectorAll('.poke a, .poke button, .news[data-on]')].filter((one) => {
          const box = one.getBoundingClientRect()
          return !one.matches('.poke-sound') && box.width && Math.min(box.right, mine.right) - Math.max(box.left, mine.left) > 0 &&
            Math.min(box.bottom, mine.bottom) - Math.max(box.top, mine.top) > 0
        }).map((one) => one.className || one.textContent)
      })()`)
      same(under, [], `The switch is over others at ${width} x ${height}`)
    }
    const box = await app.evaluate(
      `(() => { const b = document.querySelector('.poke-sound').getBoundingClientRect(); return [b.width, b.height, innerWidth - b.right] })()`,
    )
    check(box[0] >= 44 && box[1] >= 44 && box[2] >= 0, `The switch is badly placed: ${box}`)
    await app.press('.poke-sound')
  },
}

export default async function (page) {
  const { evaluate, until, wait, send } = page
  const app = {
    ...page,
    async open(path) {
      await evaluate('window.stale = true')
      await send('Page.navigate', { url: SITE + path })
      await until('!window.stale && !!document.querySelector("main")')
    },
    heard: () => evaluate('window.heard'),
    async says(wanted) {
      const right =
        typeof wanted === 'function'
          ? wanted
          : (all) => JSON.stringify(all) === JSON.stringify(wanted)
      for (let i = 0; i < 120; i++) {
        if (right(await app.heard())) return
        await wait(250)
      }
      throw new Error(`It said ${JSON.stringify(await app.heard())}`)
    },
    click: (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`),
    /** A real press, with the permissions that it gives */
    async press(selector) {
      await until(`!!document.querySelector(${JSON.stringify(selector)})`)
      const [x, y] = await evaluate(`(() => {
        const box = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect()
        return [box.left + box.width / 2, box.top + box.height / 2]
      })()`)
      const event = { x, y, button: 'left', clickCount: 1 }
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...event })
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...event })
    },
  }
  await send('Page.addScriptToEvaluateOnNewDocument', { source: LISTEN })
  const asked = process.env.ONLY?.split(',') ?? Object.keys(PARTS)
  for (const name of asked) {
    await app.open('/')
    // The lid of the first visit would take the press
    await evaluate(`localStorage.clear(), localStorage.setItem('pokedex-lid', 'open'), 0`)
    await PARTS[name](app)
    const wrong = await evaluate('window.wrong')
    check(wrong.length === 0, `The page failed: ${wrong.join(' | ')}`)
    console.log('right:', name)
  }
}
