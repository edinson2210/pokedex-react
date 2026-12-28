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
  window.urls = new WeakMap()
  const { arrayBuffer } = Response.prototype
  Response.prototype.arrayBuffer = async function () {
    const bytes = await arrayBuffer.call(this)
    window.urls.set(bytes, this.url)
    return bytes
  }
  const { decodeAudioData } = BaseAudioContext.prototype
  BaseAudioContext.prototype.decodeAudioData = async function (bytes) {
    const url = window.urls.get(bytes)
    const buffer = await decodeAudioData.call(this, bytes)
    window.urls.set(buffer, url)
    return buffer
  }
  const { start } = AudioBufferSourceNode.prototype
  AudioBufferSourceNode.prototype.start = function (...args) {
// The drums of the music come from no file
    const url = window.urls.get(this.buffer)
    if (url) {
      const who = url.includes('/voices/') ? 'voice ' + parseInt(url.split('/').pop()) : 'cry'
      window.heard.push(this.context.state === 'running' ? who : 'mute ' + who)
    }
    return start.apply(this, args)
  }
  const { setTargetAtTime } = AudioParam.prototype
  window.levels = []
  AudioParam.prototype.setTargetAtTime = function (value, when, slow) {
    if (slow === 0.06 || slow === 0.5) window.levels.push(+value.toFixed(3))
    return setTargetAtTime.call(this, value, when, slow)
  }
  // The tempo tells the songs apart: the melody comes back after three quarters of a beat
  window.songs = []
  const { createDelay } = BaseAudioContext.prototype
  BaseAudioContext.prototype.createDelay = function (...args) {
    const made = createDelay.apply(this, args)
    window.delays = (window.delays ?? 0) + 1
    if (window.delays % 2) queueMicrotask(() => window.songs.push(Math.round(45 / made.delayTime.value)))
    return made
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
    await app.says(['cry', 'voice 1'])
    await app.click('.dock .is-right')
    await app.says(['cry', 'voice 1', 'cry', 'voice 2'])
    // Light and back is the same visit
    await app.click('.dock-mode button:first-child')
    await app.wait(2500)
    await app.click('.dock-mode button:last-child')
    await app.until(WORLD)
    await app.wait(1500)
    same((await app.heard()).length, 4, 'It said it again without leaving')
    // Somebody known sounds again
    await app.click('.dock .is-left')
    await app.says((all) => all.length === 6 && all[5] === 'voice 1')
    // And coming in from the list again too
    await app.click('.lid a')
    await app.until(`!!document.querySelector('.dex-game')`)
    await app.wait(800)
    await app.press('a[href="/pokemon/bulbasaur"]')
    await app.says((all) => all.length === 8 && all[7] === 'voice 1')
  },

  /** By a link the browser is silent: it sounds with the first press */
  async link(app) {
    await app.open('/pokemon/pikachu?forma=pikachu-hoenn-cap')
    await app.until(WORLD)
    await app.wait(1500)
    same(await app.heard(), [], 'Before any press')
    await app.press('.poke-genus')
    await app.says(['cry', 'voice 10095'])
  },

  /** Going fast, only the last one speaks */
  async quick(app) {
    await app.open('/pokemon/bulbasaur')
    await app.press('.poke-genus')
    for (let i = 0; i < 5; i++) {
      await app.click('.dock .is-right')
      await app.wait(250)
    }
    await app.says((all) => all.at(-1) === 'voice 6')
    check(!(await app.heard()).some((one) => /^voice [2-4]$/.test(one)), 'One that left spoke')
  },

  /** The button says it again and silences it, also with the switch off. Without its recording,
   * the phone speaks: the species with what it is, the forms only with their name. */
  async tell(app) {
    const button = (name) =>
      app.until(`document.querySelector('.poke-tell').ariaLabel === '${name}'`)
    await app.open('/pokemon/bulbasaur')
    await app.press('.poke-sound')
    await app.until(WORLD)
    await app.press('.poke-tell')
    await app.says(['voice 1'])
    await button('Callar')
    await app.press('.poke-tell')
    await button('Escuchar quién es')
    // To its end
    await app.press('.poke-tell')
    await app.says(['voice 1', 'voice 1'])
    await button('Callar')
    await app.until(`document.querySelector('.poke-tell').ariaLabel === 'Escuchar quién es'`, 25)
    // The cry takes its place
    await app.press('.poke-tell')
    await button('Callar')
    await app.press('[aria-label="Escuchar su grito"]')
    await app.says(['voice 1', 'voice 1', 'voice 1', 'cry'])
    await app.wait(2500)
    same((await app.heard()).length, 4, 'It went on after the cry')

    await app.send('Network.enable')
    await app.send('Network.setBlockedURLs', { urls: ['*/voices/*'] })
    await app.open('/pokemon/ivysaur')
    await app.press('.poke-tell')
    await app.says(['Áivisor. Pokémon Semilla.'])
    await app.open('/pokemon/charizard?forma=charizard-mega-x')
    await app.until(WORLD)
    await app.press('.poke-tell')
    await app.says(['Mega-Chárizard X.'])
    await app.send('Network.setBlockedURLs', { urls: [] })
    await app.press('.poke-sound')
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

  /** Each region has its own, a cry makes it give way, and it can be turned off */
  async music(app) {
    const songs = () => app.evaluate('window.songs')
    const plays = async (wanted, what) => {
      for (let i = 0; i < 60 && (await songs()).join() !== wanted.join(); i++) await app.wait(200)
      same(await songs(), wanted, what)
    }
    await app.open('/pokemon/bulbasaur')
    await app.wait(1500)
    same(await songs(), [], 'Before any press')
    await app.press('.poke-genus')
    await plays([112], 'Kanto')
    await app.says((all) => all.length === 2)
    const levels = await app.evaluate('window.levels')
    check(levels.includes(0.03) && levels.includes(0.15), `It does not give way: ${levels}`)
    await app.click('.lid a')
    await app.until(`!!document.querySelector('.dex-game')`)
    await app.wait(1000)
    // Walking the list to another region, somebody of it, and back: the same music all the way
    await app.evaluate(
      `[...document.querySelectorAll('.device-strip button, .device-strip a')].find((one) => one.textContent === 'Johto').click()`,
    )
    await plays([112, 94], 'Johto, by the list')
    await app.wait(1000)
    await app.evaluate(
      `[...document.querySelectorAll('a[href^="/pokemon/"]')].find((one) => one.getBoundingClientRect().top > 300).click()`,
    )
    await app.until(WORLD)
    await app.click('.lid a')
    await app.until(`!!document.querySelector('.dex-game')`)
    await app.wait(3000)
    same(await songs(), [112, 94], 'Johto, and back to the list')
    await app.click('.dex-game')
    await plays([112, 94, 138], 'The game')
    await app.press('.music-button')
    await app.click('.lid a')
    await app.until(`!!document.querySelector('.dex-game')`)
    await app.wait(2500)
    same(await songs(), [112, 94, 138], 'Turned off')
    await app.press('.music-button')
    await plays([112, 94, 138, 94], 'On again')
    const bad = []
    for (const path of [
      '/',
      '/quien-es',
      '/comparar',
      '/equipos',
      '/equipos/nuevo',
      '/pokemon/charizard',
    ]) {
      await app.open(path)
      for (const [width, height] of [
        [412, 890],
        [360, 740],
        [320, 640],
        [768, 1024],
        [890, 412],
        [740, 360],
        [1024, 768],
        [1440, 860],
      ]) {
        await app.send('Emulation.setDeviceMetricsOverride', {
          width,
          height,
          deviceScaleFactor: 1,
          mobile: width < 900,
        })
        await app.wait(700)
        const under = await app.evaluate(`(() => {
          const button = document.querySelector('.music-button')
          const mine = button.getBoundingClientRect()
          const all = [...document.querySelectorAll('a, button, input, h1, h2, .poke-number, .news[data-on]')].filter((one) => {
            if (one === button || one.closest('.skip, .credits, .dex-main, .sr-only')) return false
            // The words, line by line: a title is as wide as its place
            const words = document.createRange()
            words.selectNodeContents(one)
            return [...(one.matches('h1, h2') ? words : one).getClientRects()].some((box) => box.width &&
              Math.min(box.right, mine.right) - Math.max(box.left, mine.left) > 1 &&
              Math.min(box.bottom, mine.bottom) - Math.max(box.top, mine.top) > 1)
          }).map((one) => one.className || one.textContent)
          if (mine.left < 0 || mine.right > innerWidth || mine.width < 44) all.push('the edge')
          if (document.documentElement.scrollWidth > innerWidth) all.push('the page is wider')
          return all
        })()`)
        if (under.length) bad.push(`${path} ${width} x ${height}: ${under}`)
      }
    }
    same(bad, [], 'The music is over others')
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
