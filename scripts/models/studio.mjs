// Photographs models in a headless Chrome, to look at hundreds of them quickly.
import { spawn } from 'node:child_process'
import { createReadStream, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = (path) => fileURLToPath(new URL(path, import.meta.url))
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }

/** `folders` maps the first part of an address to the folder with its files */
export async function openStudio(folders) {
  const roots = {
    three: here('../../node_modules/three'),
    draco: here('../../public/draco'),
    ...folders,
  }
  const server = createServer((request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname))
    const [, first, ...rest] = path.split('/')
    const file = rest.length ? join(roots[first] ?? '', ...rest) : here(first)
    if ((rest.length && !roots[first]) || !existsSync(file)) return response.writeHead(404).end()
    response.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream')
    createReadStream(file).pipe(response)
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))

  const profile = mkdtempSync(join(tmpdir(), 'pokedex-studio-'))
  const flags = ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--mute-audio']
  const chrome = spawn(CHROME, [...flags, `--user-data-dir=${profile}`, 'about:blank'], {
    stdio: ['ignore', 'ignore', 'pipe'],
  })
  const exited = new Promise((done) => chrome.once('exit', done))
  const close = async () => {
    chrome.kill()
    await exited
    server.close()
    server.closeAllConnections()
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
  try {
    const port = await debuggingPort(chrome)
    const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
    const page = await connect(tabs.find((tab) => tab.type === 'page').webSocketDebuggerUrl)
    const run = async (expression) => {
      const { result, exceptionDetails } = await page('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      })
      if (exceptionDetails)
        throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
      return result.value
    }
    await page('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/studio.html` })
    while (!(await run('window.ready === true'))) await new Promise((done) => setTimeout(done, 100))
    return {
      close,
      /** Gives a JPEG and the list of what could not be drawn */
      async draw(cells, { columns = 8, size = 200 } = {}) {
        const sheet = JSON.stringify({ cells, columns, size })
        const { image, problems } = await run(`drawSheet(${sheet})`)
        return { image: Buffer.from(image.split(',')[1], 'base64'), problems }
      },
    }
  } catch (error) {
    await close()
    throw error
  }
}

const debuggingPort = (chrome) =>
  new Promise((found, failed) => {
    let said = ''
    chrome.once('error', failed)
    chrome.once('exit', () => failed(new Error(`Chrome closed: ${said}`)))
    chrome.stderr.on('data', (text) => {
      said += text
      const port = /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(said)?.[1]
      if (port) found(port)
    })
  })

async function connect(url) {
  const socket = new WebSocket(url)
  await new Promise((done, failed) => {
    socket.onopen = done
    socket.onerror = failed
  })
  const waiting = new Map()
  let last = 0
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data)
    const [done, failed] = waiting.get(id) ?? []
    waiting.delete(id)
    if (error) failed?.(new Error(error.message))
    else done?.(result)
  }
  return (method, params) =>
    new Promise((done, failed) => {
      waiting.set(++last, [done, failed])
      socket.send(JSON.stringify({ id: last, method, params }))
    })
}
