// The way from the list to the world, frame by frame:
//   SLUG=charmeleon node prototypes/stage/shoot.mjs run prototypes/checks/arrive.mjs
import sharp from 'sharp'

const slug = process.env.SLUG ?? 'charmeleon'
const link = `a[href="/pokemon/${slug}"]`

export default async (page) => {
  await page.send('Page.navigate', { url: 'http://localhost:5199/' })
  await page.until(`!!document.querySelector('${link} img[data-shown]')`)
  await page.wait(Number(process.env.IDLE ?? 1500))
  await page.evaluate(`window.t0 = performance.now(); document.querySelector('${link}').click()`)
  const shots = []
  for (;;) {
    const [at, phase] = await page.evaluate(
      `[Math.round(performance.now() - t0), document.querySelector('.poke')?.dataset.phase ?? 'list']`,
    )
    const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })
    const label = Buffer.from(
      `<svg width="480" height="34"><rect width="480" height="34"/><text x="10" y="24" fill="#fff" font-size="20" font-family="Arial">${at} ${phase}</text></svg>`,
    )
    const small = await sharp(Buffer.from(data, 'base64')).resize(480).toBuffer()
    shots.push(
      await sharp(small)
        .composite([{ input: label, gravity: 'south' }])
        .toBuffer(),
    )
    if (phase === 'world' || at > 9000) break
  }
  console.log(shots.length, 'frames')
  await page.sheet(
    `arrive-${slug}`,
    shots.map((s) => `data:,${s.toString('base64')}`),
    5,
  )
}
