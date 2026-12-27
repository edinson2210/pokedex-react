// Looks at the stage with a headless Chrome and the graphics card of this machine.
//
//   node prototypes/stage/shoot.mjs world 6 130        one screenshot of each, in its world
//   node prototypes/stage/shoot.mjs world 6 --type ice force a world
//   node prototypes/stage/shoot.mjs opening 6          contact sheet, one frame every 250 ms
//   node prototypes/stage/shoot.mjs scroll 1           contact sheet from scroll 0 to 1
//   node prototypes/stage/shoot.mjs hologram 6
//   node prototypes/stage/shoot.mjs run file.mjs       your own steps: export default async (page) => {}
//
// Options: --phone (412 x 890), --calm (reduced motion), --uncapped (measure without vsync),
// --type <type>, --name <prefix>. Needs the Vite server at http://localhost:5199 (or STAGE_URL).
// Everything goes to .playwright-mcp/stage/, which git ignores.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const URL_BASE = process.env.STAGE_URL ?? 'http://localhost:5199'
const OUT = resolve('.playwright-mcp/stage')
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

const args = process.argv.slice(2)
const flag = (name) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args.splice(i, 1).length > 0
}
const option = (name) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args.splice(i, 2)[1] : undefined
}
const phone = flag('phone')
const calm = flag('calm')
const uncapped = flag('uncapped')
const type = option('type')
const prefix = option('name') ?? (phone ? 'phone-' : '')
const [mode = 'world', ...rest] = args

mkdirSync(OUT, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'stage-chrome-'))
const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--use-angle=metal',
    '--enable-gpu',
    ...(uncapped ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []),
    'about:blank',
  ],
  { stdio: 'ignore' },
)

async function connect() {
  for (let i = 0; i < 100; i++) {
    await wait(100)
    try {
      const [port] = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')
      const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
      const page = targets.find((t) => t.type === 'page')
      if (page) return new WebSocket(page.webSocketDebuggerUrl)
    } catch {
      // Not ready yet
    }
  }
  throw new Error('Chrome did not start')
}

async function open() {
  const socket = await connect()
  await new Promise((done) => socket.addEventListener('open', done, { once: true }))
  let id = 0
  const waiting = new Map()
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const { done, fail } = waiting.get(message.id)
      waiting.delete(message.id)
      if (message.error) fail(new Error(message.error.message))
      else done(message.result)
    } else if (message.method === 'Runtime.consoleAPICalled') {
      const { type: kind, args: values } = message.params
      if (kind === 'error' || kind === 'warning') {
        console.log(`[${kind}]`, ...values.map((v) => v.value ?? v.description))
      }
    } else if (message.method === 'Runtime.exceptionThrown') {
      const { exceptionDetails: e } = message.params
      console.log('[exception]', e.exception?.description ?? e.text)
    }
  })
  const send = (method, params = {}) =>
    new Promise((done, fail) => {
      waiting.set(++id, { done, fail })
      socket.send(JSON.stringify({ id, method, params }))
    })
  await send('Runtime.enable')
  await send('Page.enable')
  // Vite reloads the page when anybody saves a file, in the middle of a recording
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.WebSocket = class extends EventTarget { send() {} close() {} }',
  })
  await send('Emulation.setDeviceMetricsOverride', {
    width: phone ? 412 : 1440,
    height: phone ? 890 : 810,
    deviceScaleFactor: phone ? 2.625 : 2,
    mobile: phone,
    ...(phone && { screenWidth: 412, screenHeight: 890 }),
  })
  if (phone) await send('Emulation.setTouchEmulationEnabled', { enabled: true })
  if (calm) {
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    })
  }
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    }
    return result.value
  }
  const until = async (expression, seconds = 40) => {
    for (let i = 0; i < seconds * 20; i++) {
      if (await evaluate(expression).catch(() => false)) return
      await wait(50)
    }
    throw new Error(`Gave up waiting for ${expression}`)
  }
  return {
    send,
    evaluate,
    until,
    wait,
    phase: (name) => until(`window.bench?.phases.at(-1)?.phase === '${name}'`),
    async go(query) {
      // Or the page that is leaving would answer for the new one
      await evaluate('delete window.bench')
      await send('Page.navigate', { url: `${URL_BASE}/prototypes/stage/?bare&${query}` })
      await wait(300)
      await until('window.bench')
    },
    async shot(name) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      const file = join(OUT, `${prefix}${name}.jpg`)
      await sharp(Buffer.from(data, 'base64'))
        .resize({ width: phone ? 618 : 1440 })
        .jpeg({ quality: 88 })
        .toFile(file)
      console.log(file)
    },
    sheet,
  }
}

/** Puts data URLs together in one image */
async function sheet(name, frames, columns = phone ? 6 : 4) {
  const images = frames.map((f) => Buffer.from(f.slice(f.indexOf(',') + 1), 'base64'))
  const { width, height } = await sharp(images[0]).metadata()
  const file = join(OUT, `${prefix}${name}.jpg`)
  const size = {
    width: columns * (width + 4),
    height: Math.ceil(images.length / columns) * (height + 4),
  }
  await sharp({ create: { ...size, channels: 3, background: '#333' } })
    .composite(
      images.map((input, i) => ({
        input,
        left: (i % columns) * (width + 4),
        top: Math.floor(i / columns) * (height + 4),
      })),
    )
    .jpeg({ quality: 88 })
    .toFile(file)
  console.log(file)
}

const forced = type ? `&type=${type}` : ''
const suffix = `${type ? `-${type}` : ''}${calm ? '-calm' : ''}`
const small = phone ? 260 : 480
const MODES = {
  async world(page, id) {
    await page.go(`id=${id}${forced}`)
    await page.phase('world')
    await wait(600)
    // Before the screenshot, which makes a few slow frames
    console.log(id, JSON.stringify(await page.evaluate('bench.measure(2)')))
    await page.shot(`world-${id}${suffix}`)
  },
  async hologram(page, id) {
    await page.go(`id=${id}&stop=hologram`)
    await page.phase('hologram')
    await wait(1200)
    console.log(id, JSON.stringify(await page.evaluate('bench.measure(2)')))
    await page.shot(`hologram-${id}${suffix}`)
  },
  async opening(page, id) {
    await page.go(`id=${id}${forced}`)
    await page.phase('hologram')
    await sheet(`opening-${id}${suffix}`, await page.evaluate(`bench.record(250, 18, ${small})`))
    console.log(JSON.stringify(await page.evaluate('bench.phases')))
  },
  async scroll(page, id) {
    await page.go(`id=${id}${forced}`)
    await page.phase('world')
    const frames = []
    for (const at of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
      await page.evaluate(`bench.stage().scroll(${at})`)
      await wait(900)
      frames.push(...(await page.evaluate(`bench.record(1, 1, ${small})`)))
    }
    await sheet(`scroll-${id}${suffix}`, frames, 3)
  },
}

let code = 0
try {
  const page = await open()
  if (mode === 'run') await (await import(pathToFileURL(resolve(rest[0])))).default(page)
  else for (const id of rest.length ? rest : ['6']) await MODES[mode](page, id)
} catch (error) {
  console.error(error)
  code = 1
}
chrome.kill()
await new Promise((done) => (chrome.exitCode === null ? chrome.once('exit', done) : done()))
rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
process.exit(code)
