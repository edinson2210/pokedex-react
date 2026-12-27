// The built site without its server: pnpm build && node prototypes/stage/shoot.mjs run prototypes/checks/offline.mjs
import { spawn } from 'node:child_process'

const PORT = 5197
const site = `http://localhost:${PORT}`

export default async (page) => {
  const server = spawn('pnpm', ['exec', 'vite', 'preview', '--port', PORT, '--strictPort'], {
    stdio: 'ignore',
    detached: true,
  })
  const open = async (path, ready) => {
    await page.send('Page.navigate', { url: site + path })
    await page.wait(500)
    await page.until(ready, 25)
  }
  const world = `document.querySelector('.poke')?.dataset.phase === 'world'`
  const list = `document.querySelectorAll('.dex-link').length > 5`
  try {
    await page.wait(2500)
    await open('/', list)
    await page.until(
      '!!navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => true)',
    )
    // From here on everything goes through the service worker
    await open('/', list)
    await page.wait(1500)
    await open('/pokemon/bulbasaur', world)
    await page.wait(1500)
    console.log(
      'kept',
      await page.evaluate(
        `caches.keys().then((names) => Promise.all(names.map(async (n) => n + ' ' + (await (await caches.open(n)).keys()).length))).then(String)`,
      ),
    )
  } finally {
    process.kill(-server.pid)
  }
  await page.wait(800)
  await open('/', list)
  await page.shot('offline-list')
  await open('/pokemon/bulbasaur', world)
  await page.wait(400)
  await page.shot('offline-seen')
  console.log('seen before: its world opens without the server')
  await page.send('Page.navigate', { url: `${site}/pokemon/ivysaur` })
  await page.wait(7000)
  await page.shot('offline-new')
  console.log('new one:', await page.evaluate(`document.body.innerText.slice(0, 900)`))
}
