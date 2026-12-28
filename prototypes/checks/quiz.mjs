// Plays "¿Quién es ese Pokémon?" by itself, and fails when something is wrong:
//   node prototypes/stage/shoot.mjs run prototypes/checks/quiz.mjs
// Add ONLY=game,flat,... for some of its parts. Screenshots go to .playwright-mcp/quiz/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const SITE = process.env.STAGE_URL ?? 'http://localhost:5199'
const OUT = '.playwright-mcp/quiz'
const dex = new Map(
  JSON.parse(readFileSync('public/data/index.json', 'utf8')).map((entry) => [entry.id, entry]),
)

function check(right, what) {
  if (!right) throw new Error(what)
}
const same = (a, b, what) =>
  check(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)}`)

const READY = `!!document.querySelector('.quiz-keys [data-ready]')`
const TOLD = `!!document.querySelector('.quiz-round[data-told]')`
const OPEN = `!!document.querySelector('.quiz-round[data-open]')`
const OVER = `!!document.querySelector('.quiz-summary')`

/** Counts the cries that sound */
const LISTEN = `window.cries = 0
  const { start } = AudioBufferSourceNode.prototype
  AudioBufferSourceNode.prototype.start = function (...args) { if (this.buffer?.duration > 0.2) window.cries++; return start.apply(this, args) }`

function driver(page) {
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
      }),
    /** Before anything of the page runs, from now on */
    async inject(...sources) {
      for (const identifier of scripts) {
        await send('Page.removeScriptToEvaluateOnNewDocument', { identifier })
      }
      scripts = []
      for (const source of [LISTEN, ...sources]) {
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
    game: () => evaluate(`JSON.parse(sessionStorage.getItem('pokedex-quiz-game'))`),
    async round() {
      const { rounds, at } = await self.game()
      return { ...rounds[at], at }
    },
    click: (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`),
    async press(key, code = key) {
      const text = key === 'Enter' ? '\r' : key
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code })
    },
    /** Presses one of the four names */
    async choose(id) {
      await until(READY)
      const { options } = await self.round()
      await evaluate(`document.querySelectorAll('.quiz-key')[${options.indexOf(id)}].click()`)
      await until(TOLD)
    },
    async next() {
      const { at } = await self.game()
      await wait(380)
      await self.click('.quiz-next')
      await until(at === 9 ? OVER : `document.querySelectorAll('.quiz-key:enabled').length === 4`)
    },
    shot: async (name) => {
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 })
      writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(data, 'base64'))
    },
    /** Pixels of the light over the projector that are not blue: colours of somebody */
    async colours() {
      const box = await evaluate(`(() => {
        const box = document.querySelector('.quiz-view').getBoundingClientRect()
        return { x: box.x + box.width * .15, y: Math.max(box.y, 76), width: box.width * .7, height: box.height * .55 }
      })()`)
      const { data } = await send('Page.captureScreenshot', {
        format: 'png',
        clip: { ...box, scale: 0.5 },
      })
      const { data: pixels, info } = await sharp(Buffer.from(data, 'base64'))
        .raw()
        .toBuffer({ resolveWithObject: true })
      let warm = 0
      for (let i = 0; i < pixels.length; i += info.channels) {
        if (pixels[i] > pixels[i + 2] + 12) warm++
      }
      return warm / (info.width * info.height)
    },
    /** What the page says must not give the answer away */
    async keepsSecret(answer) {
      const { name, id, types } = dex.get(answer)
      const seen = await evaluate(`({
        title: document.title,
        style: document.querySelector('.quiz-round').getAttribute('style'),
        alts: [...document.images].map((image) => image.alt).join(),
        said: [...document.querySelectorAll('[role=status]')].map((one) => one.textContent).join(),
        words: document.querySelector('.quiz-words').textContent,
        attributes: [...document.querySelectorAll('.quiz-round *')].flatMap((one) =>
          [...one.attributes].filter((a) => a.name !== 'src' && a.name !== 'style').map((a) => a.value)),
      })`)
      check(!/--light|--rim/.test(seen.style), `The page has the light of ${types}`)
      for (const [where, text] of Object.entries(seen)) {
        check(!String(text).includes(name), `${where} gives ${name} (${id}) away: ${text}`)
      }
    },
    /** Every control is big enough, inside the screen, and shows all of its words */
    async fits(where) {
      const wrong =
        await evaluate(`[...document.querySelectorAll('.quiz a, .quiz button')].flatMap((one) => {
        const box = one.getBoundingClientRect()
        if (!box.width || one.closest('[data-gone]') || getComputedStyle(one).visibility === 'hidden') return []
        const inside = box.left >= -1 && box.right <= innerWidth + 1 &&
          (document.querySelector('.quiz-summary') || (box.top >= -1 && box.bottom <= innerHeight + 1))
        const big = box.width >= 44 && box.height >= 44 && (!one.matches('.quiz-key, .quiz-next, .quiz-clue') || box.height >= 55)
        const name = one.matches('.quiz-key') && one.querySelector('span').getBoundingClientRect()
        const whole = name ? name.left >= box.left + 6 && name.right <= box.right - 6 :
          one.querySelector('.sr-only') || one.scrollWidth <= one.clientWidth + 1
        return inside && big && whole ? [] : [one.textContent + ' ' + [box.left, box.top, box.width, box.height].map(Math.round)]
      })`)
      check(!wrong.length, `Badly placed at ${where}: ${wrong.join(' | ')}`)
      const wide = await evaluate('document.documentElement.scrollWidth - innerWidth')
      check(wide <= 0, `${where} scrolls sideways ${wide} px`)
    },
  }
  return self
}

const wrongOf = ({ answer, options }) => options.find((id) => id !== answer)
const registered = (page) =>
  page.evaluate(`JSON.parse(localStorage.getItem('pokedex-register') ?? '{"seen":[]}').seen`)

const PARTS = {
  /** A whole game from the list, with everything a visitor may do on the way */
  async game(page) {
    await page.forget()
    await page.open('/')
    await page.until(`!!document.querySelector('.dex-game')`)
    await page.click('.dex-game')
    await page.until(READY)
    same(await page.evaluate('location.pathname'), '/quien-es', 'The door leads to')
    const first = await page.game()
    same(first.region, 0, 'The first game is about')
    check(new Set(first.rounds.map((r) => dex.get(r.answer).gen)).size === 9, 'Not all the regions')

    const right = []
    for (let i = 0; i < 10; i++) {
      await page.until(READY)
      const round = await page.round()
      same(round.at, i, 'It is in round')
      await page.until(`document.querySelector('.stage-canvas[data-on]') !== null`)
      await page.wait(900)
      await page.keepsSecret(round.answer)
      const early = await page.colours()
      check(early < 0.001, `${dex.get(round.answer).name} shows its colours: ${early}`)
      const heard = await page.evaluate('window.cries')
      if (i === 0) {
        const touched = await page.evaluate(`(() => {
          const box = document.querySelector('.quiz-view').getBoundingClientRect()
          return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2).className
        })()`)
        same(touched, 'stage-canvas', 'What can be dragged to look around is')
      }

      if (i === 1) {
        await page.click('.quiz-clue:last-child')
        await page.until(`!!document.querySelector('.quiz-type')`)
        await page.click('.quiz-clue')
        await page.until(`window.cries === ${heard + 1}`, 8)
      }
      if (i === 3) {
        // With the keyboard, held down as small children do
        await page.press(String(round.options.indexOf(round.answer) + 1))
        await page.until(TOLD)
        right.push(round.answer)
        await page.wait(400)
        await page.press('Enter')
        await page.until(`document.querySelectorAll('.quiz-key:enabled').length === 4`)
        continue
      }
      const miss = i === 2 || i === 5 || i === 9
      const before = await registered(page)
      await page.choose(miss ? wrongOf(round) : round.answer)
      if (!miss) right.push(round.answer)
      else same(await registered(page), before, 'A wrong answer registers')
      const words = await page.evaluate(`document.querySelector('.quiz-words').textContent`)
      check(words.includes(dex.get(round.answer).name), `It does not say who it was: ${words}`)
      check(words.includes('No era') === miss, `Wrong words: ${words}`)
      if (miss) check(words.includes(dex.get(wrongOf(round)).name), `It hides the choice: ${words}`)

      if (i === 0 || i === 2) {
        await page.until(OPEN, 12)
        check((await page.evaluate('window.cries')) > heard, 'Its cry was not heard')
        check((await page.colours()) > 0.002, 'It has no colours in its world')
        await page.shot(`check-told-${miss ? 'missed' : 'right'}`)
        same(
          await page.evaluate(`document.activeElement.className`),
          'quiz-next',
          'The focus is in',
        )
      }
      if (i === 4) {
        // To its page and back, by the lid and by the browser
        await page.click('.quiz-facts a')
        await page.until(`document.querySelector('.poke')?.dataset.phase === 'world'`)
        await page.click('.lid a')
        await page.until(OPEN, 15)
        same((await page.game()).at, 4, 'After the visit it is in round')
        await page.evaluate('history.back()')
        await page.until(`document.querySelector('.poke')?.dataset.phase === 'world'`)
        await page.evaluate('history.back()')
        await page.until(OPEN, 15)
      }
      if (i === 6) {
        await page.open('/quien-es')
        await page.until(OPEN, 15)
        same((await page.round()).chosen, round.answer, 'A reload forgets the answer')
      }
      // Later in each round: every moment of the show can be skipped
      await page.wait([0, 0, 0, 0, 0, 300, 0, 700, 1300, 2200][i])
      await page.next()
    }

    same(
      await registered(page),
      [...right].sort((a, b) => a - b),
      'Registered',
    )
    const summary = await page.evaluate(`document.querySelector('.quiz-summary').innerText`)
    check(/7\s+de 10/.test(summary), `Wrong count: ${summary}`)
    check(/racha: 3 seguidos/.test(summary), `Wrong streak: ${summary}`)
    check(/Sin pistas: 6/.test(summary), `Wrong clues: ${summary}`)
    const links = `[...document.querySelectorAll('.quiz-ten li')]`
    same(await page.evaluate(`${links}.length`), 10, 'In the summary')
    const missed = await page.evaluate(
      `${links}.flatMap((one, i) => one.dataset.missed ? [i] : [])`,
    )
    same(missed, [2, 5, 9], 'Marked as missed')
    await page.wait(1200)
    await page.shot('check-summary')

    // One of them, and back to the same summary
    await page.click('.quiz-ten li[data-missed] a')
    await page.until(`document.querySelector('.poke')?.dataset.phase === 'world'`)
    await page.click('.lid a')
    await page.until(OVER)
    await page.click('.quiz-next')
    await page.until(READY)
    const again = await page.game()
    same(again.at, 0, 'Another game starts in')
    check(JSON.stringify(again.rounds) !== JSON.stringify(first.rounds), 'It is the same game')

    // Another region, remembered
    await page.click('.quiz-tools .control')
    await page.evaluate(
      `[...document.querySelectorAll('.quiz-regions button')].find((one) => one.textContent === 'Kanto').click()`,
    )
    const kanto = async () =>
      (await page.game()).rounds.every((r) => r.options.every((id) => id <= 151))
    await page.wait(200)
    check(await kanto(), 'Kanto has strangers')
    await page.evaluate('sessionStorage.clear()')
    await page.open('/quien-es')
    await page.until(READY)
    check(await kanto(), 'The region was forgotten')

    // The door goes on with a game half way
    const half = await page.game()
    await page.click('.lid a')
    await page.until(`!!document.querySelector('.dex-game')`)
    await page.wait(700)
    await page.click('.dex-game')
    await page.until(READY)
    same(await page.game(), half, 'The door lost the game')
  },

  /** Siguiente at every moment, several rounds in a row, and always the right one on the stage */
  async hurry(page) {
    await page.forget()
    await page.open('/quien-es')
    await page.until(READY)
    for (let i = 0; i < 9; i++) {
      const { answer } = await page.round()
      await page.choose(answer)
      await page.wait([0, 150, 400, 650, 900, 1200, 1600, 2000, 2600][i])
      await page.next()
    }
    const { answer } = await page.round()
    await page.until(READY)
    await page.wait(2500)
    check((await page.colours()) < 0.001, 'Colours of somebody are left')
    await page.choose(answer)
    await page.until(OPEN, 12)
    // A double tap answers, and does not go on
    await page.evaluate(`sessionStorage.clear()`)
    await page.open('/quien-es')
    await page.until(READY)
    const { options } = await page.round()
    await page.evaluate(
      `document.querySelectorAll('.quiz-key')[${options.length - 1}].click(), setTimeout(() => document.querySelector('.quiz-next').click(), 120), 0`,
    )
    await page.wait(700)
    same((await page.game()).at, 0, 'A double tap went to round')
  },

  /** The words and the keys fit everywhere, with the longest names */
  async sizes(page) {
    const long = [...dex.values()].sort((a, b) => b.name.length - a.name.length).slice(0, 40)
    const rounds = Array.from({ length: 10 }, (_, i) => {
      const options = long.slice(i * 4, i * 4 + 4).map(({ id }) => id)
      return { answer: options[0], options, chosen: null, cry: false, type: false }
    })
    for (const [width, height, phone] of [
      [1440, 860],
      [1024, 768],
      [900, 640],
      [768, 1024, true],
      [412, 890, true],
      [360, 640, true],
      [320, 640, true],
      [320, 568, true],
      [844, 390, true],
      [667, 375, true],
    ]) {
      const where = `${width} x ${height}`
      await page.size(width, height, phone)
      await page.open('/')
      const save = (game) =>
        page.evaluate(
          `sessionStorage.setItem('pokedex-quiz-game', ${JSON.stringify(JSON.stringify(game))})`,
        )
      await save({ v: 1, region: 0, rounds, at: 0 })
      await page.open('/quien-es')
      await page.until(READY)
      await page.fits(`${where}, asking`)
      await page.choose(rounds[0].options[3])
      await page.wait(1200)
      await page.fits(`${where}, telling`)
      await page.until(OPEN, 12)
      await page.wait(700)
      await page.fits(`${where}, told`)
      await page.shot(`check-${width}x${height}`)
      const over = await page.evaluate(`(() => {
        const name = document.querySelector('.quiz-words h1')
        const range = document.createRange()
        range.selectNodeContents(name)
        const words = range.getBoundingClientRect()
        const pad = document.querySelector('.quiz-pad').getBoundingClientRect()
        return words.right > innerWidth || words.bottom > pad.top + 8 || document.querySelector('.quiz-verdict').getBoundingClientRect().top < 56
      })()`)
      check(!over, `The name does not fit at ${where}`)
      await save({
        v: 1,
        region: 0,
        rounds: rounds.map((r) => ({ ...r, chosen: r.options[1] })),
        at: 10,
      })
      await page.open('/quien-es')
      await page.until(OVER)
      await page.wait(900)
      await page.fits(`${where}, summary`)
    }
    await page.size(1440, 860)
  },

  /** Without 3D everything else is the same */
  async flat(page) {
    await page.inject(`const { getContext } = HTMLCanvasElement.prototype
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return /webgl/.test(kind) ? null : getContext.call(this, kind, ...rest)
      }`)
    await page.forget()
    await page.open('/quien-es')
    for (let i = 0; i < 3; i++) {
      await page.until(`!!document.querySelector('.quiz-round[data-flat] .quiz-shape')`)
      const round = await page.round()
      await page.wait(900)
      await page.keepsSecret(round.answer)
      check((await page.colours()) < 0.001, 'The picture is seen before its time')
      if (!i) await page.shot('check-flat-asking')
      await page.choose(i === 1 ? wrongOf(round) : round.answer)
      await page.until(OPEN)
      await page.wait(1000)
      if (!i) await page.shot('check-flat-told')
      await page.next()
    }
    await page.inject()
  },

  /** Nothing can be saved: it works for the visit */
  async blocked(page) {
    await page.inject(`for (const name of ['localStorage', 'sessionStorage']) {
      Object.defineProperty(window, name, { get() { throw new DOMException('Denied', 'SecurityError') } })
    }`)
    await page.open('/quien-es')
    for (let i = 0; i < 10; i++) {
      await page.until(READY)
      await page.evaluate(`document.querySelectorAll('.quiz-key')[${i % 4}].click()`)
      await page.until(TOLD)
      await page.wait(380)
      await page.click('.quiz-next')
      if (i < 9) await page.until(`document.querySelectorAll('.quiz-key:enabled').length === 4`)
    }
    await page.until(OVER)
    await page.inject()
  },

  /** In silence, by choice or because these files cannot be played */
  async sound(page) {
    await page.forget()
    await page.open('/quien-es')
    await page.until(READY)
    await page.click('.quiz-tools [aria-label="Sonido"]')
    same(await page.evaluate(`document.querySelectorAll('.quiz-clue').length`), 1, 'Clues')
    await page.open('/quien-es')
    await page.until(READY)
    await page.choose((await page.round()).answer)
    await page.until(OPEN, 12)
    same(await page.evaluate('window.cries'), 0, 'With the sound off, cries heard')
    await page.inject(`HTMLMediaElement.prototype.canPlayType = () => ''`)
    await page.forget()
    await page.open('/quien-es')
    await page.until(READY)
    const switches = await page.evaluate(
      `document.querySelectorAll('[aria-label="Sonido"]').length`,
    )
    same(switches, 0, 'Without ogg, sound switches')
    same(await page.evaluate(`document.querySelectorAll('.quiz-clue').length`), 1, 'Clues')
    await page.inject()
  },

  /** Without movement it is told at once */
  async calm(page) {
    const reduce = (value) =>
      page.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value }],
      })
    await reduce('reduce')
    await page.forget()
    await page.open('/quien-es')
    for (let i = 0; i < 2; i++) {
      await page.until(READY)
      await page.wait(2500)
      check((await page.colours()) < 0.001, 'It is not in disguise')
      await page.choose((await page.round()).answer)
      await page.until(OPEN, 3)
      await page.next()
    }
    await reduce('no-preference')
  },
}

export default async (chrome) => {
  mkdirSync(OUT, { recursive: true })
  const page = driver(chrome)
  await page.inject()
  await page.size(1440, 860)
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
