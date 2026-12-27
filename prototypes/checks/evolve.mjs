// From one Pokemon to its evolution, frame by frame, on a phone:
//   node prototypes/stage/shoot.mjs run prototypes/checks/evolve.mjs --phone
// Fails if it does not get there, or if a flat picture shows over the one that is leaving.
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
  const phases = new Set()
  let picture = 0
  for (;;) {
    const [at, phase, seen] = await page.evaluate(
      `[Math.round(performance.now() - t0), document.querySelector('.poke').dataset.phase,
        Number(getComputedStyle(document.querySelector('.projection')).opacity)]`,
    )
    phases.add(phase)
    // After a while loading it may show, so that a slow connection is not left with nothing
    if (at < 1700 || phase !== 'loading') picture = Math.max(picture, seen)
    const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })
    const label = Buffer.from(
      `<svg width="230" height="30"><rect width="230" height="30"/><text x="8" y="21" fill="#fff" font-size="18" font-family="Arial">${at} ${phase}</text></svg>`,
    )
    const small = await sharp(Buffer.from(data, 'base64')).resize(230).toBuffer()
    shots.push(
      await sharp(small)
        .composite([{ input: label, gravity: 'south' }])
        .toBuffer(),
    )
    if ((phase === 'world' && at > 1500) || at > 9000) break
  }
  const place = await page.evaluate('location.pathname')
  if (place !== `/pokemon/${to}`) throw new Error(`It stayed in ${place}`)
  if (!phases.has('loading') || !phases.has('world')) throw new Error([...phases].join())
  if (picture > 0) throw new Error(`The picture was seen, opacity ${picture}`)
  const frames = shots.map((s) => `data:,${s.toString('base64')}`)
  await page.sheet(`evolve-${to}`, frames, 9)
}
