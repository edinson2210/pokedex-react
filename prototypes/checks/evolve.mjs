// From one Pokemon to its evolution, frame by frame, on a phone:
//   node prototypes/stage/shoot.mjs run prototypes/checks/evolve.mjs --phone
import sharp from 'sharp'

const [from, to] = (process.env.PAIR ?? 'squirtle,wartortle').split(',')

export default async (page) => {
  await page.send('Page.navigate', { url: `http://localhost:5199/pokemon/${from}` })
  await page.until(`document.querySelector('.poke')?.dataset.phase === 'world'`)
  const link = `main a[href^="/pokemon/${to}"]`
  const find = `document.querySelector('${link}')`
  await page.evaluate(`${find}.scrollIntoView({ block: 'center', behavior: 'instant' }), 0`)
  await page.wait(900)
  await page.evaluate(`window.t0 = performance.now(); ${find}.click()`)
  const shots = []
  for (;;) {
    const [at, phase] = await page.evaluate(
      `[Math.round(performance.now() - t0), document.querySelector('.poke').dataset.phase]`,
    )
    const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })
    const label = Buffer.from(
      `<svg width="230" height="30"><rect width="230" height="30"/><text x="8" y="21" fill="#fff" font-size="18" font-family="Arial">${at} ${phase}</text></svg>`,
    )
    const small = await sharp(Buffer.from(data, 'base64')).resize(230).toBuffer()
    shots.push(await sharp(small).composite([{ input: label, gravity: 'south' }]).toBuffer())
    if ((phase === 'world' && at > 1500) || at > 9000) break
  }
  const frames = shots.map((s) => `data:,${s.toString('base64')}`)
  await page.sheet(`evolve-${to}`, frames, 9)
}
