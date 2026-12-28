// Nothing jumps while a Pokemon opens: node prototypes/stage/shoot.mjs run prototypes/checks/still.mjs
// STAGE_URL says where the app is.
import { writeFileSync } from 'node:fs'

const SITE = process.env.STAGE_URL ?? 'http://localhost:5199'
const SIZES = [
  [395, 800],
  [412, 890],
  [360, 640],
  [890, 412],
  [1440, 860],
]

/** The box and the letters of each thing of the first screen, in each frame where it can be seen */
const WATCH = `
  window.seen = []
  const parts = '.poke h1, .poke-number, .poke-genus, .poke-kind, .rail, .poke-text, .poke-size, ' +
    '.poke-down, .poke-compare, .dock button, .dock a, .poke-sound, .lid-music'
  const look = () => {
    const info = document.querySelector('.poke-info')
    if (info && getComputedStyle(info).opacity === '1' && scrollY === 0) {
      const now = [...document.querySelectorAll(parts)].map((one) => {
        const box = one.getBoundingClientRect()
        const { fontFamily, borderRadius } = getComputedStyle(one)
        return [one.className || one.ariaLabel || one.textContent, Math.round(box.left), Math.round(box.top),
          Math.round(box.width), Math.round(box.height), fontFamily.slice(0, 12), borderRadius].join(' ')
      })
      if (window.seen.at(-1)?.join() !== now.join()) window.seen.push(now)
    }
    requestAnimationFrame(look)
  }
  requestAnimationFrame(look)`

export default async function ({ evaluate, send, until, wait }) {
  await send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH })
  await send('Network.enable')
  await send('Page.navigate', { url: SITE })
  await until(`!!document.querySelector('main')`)
  await evaluate(`localStorage.setItem('pokedex-lid', 'open'), 0`)
  const wrong = []
  for (const [width, height] of SIZES) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 900,
    })
    for (const slug of ['charizard', 'bulbasaur']) {
      // The data takes its time, as with a phone in the street
      await send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 120,
        downloadThroughput: 1e6,
        uploadThroughput: 1e6,
      })
      await evaluate(`window.stale = true`)
      await send('Page.navigate', { url: `${SITE}/pokemon/${slug}` })
      await until(`!window.stale && document.querySelector('.poke')?.dataset.phase === 'world'`, 40)
      await wait(600)
      const seen = await evaluate('window.seen')
      const moved = seen.slice(1).flatMap((now, i) => now.filter((one) => !seen[i].includes(one)))
      if (moved.length) wrong.push(`${slug} ${width} x ${height}: ${moved.slice(0, 4).join(' | ')}`)
      // What it says can be read: in the first screen, or as the first thing under it
      const read = await evaluate(`(() => {
        const [here] = [document.querySelector('.poke-text')].filter((one) => one.offsetHeight)
        const lead = document.querySelector('.poke-lead')
        return [!!here?.textContent, !!lead.offsetHeight]
      })()`)
      if (read[0] === read[1]) wrong.push(`${slug} ${width} x ${height}: its text shows ${read}`)
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      writeFileSync(`/tmp/still-${slug}-${width}.png`, Buffer.from(data, 'base64'))
      if (read[1]) {
        await evaluate(`document.querySelector('.poke-down').click()`)
        await wait(1500)
        const top = await evaluate(
          `document.querySelector('.poke-lead h2').getBoundingClientRect().top`,
        )
        if (top < 0 || top > height * 0.6) wrong.push(`${slug} ${width}: the text is at ${top}`)
        const { data } = await send('Page.captureScreenshot', { format: 'png' })
        writeFileSync(`/tmp/still-${slug}-${width}-lead.png`, Buffer.from(data, 'base64'))
      }
    }
  }
  if (wrong.length) throw new Error(wrong.join('\n'))
  console.log('right: still')
}
