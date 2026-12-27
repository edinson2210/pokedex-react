// Study sheets: ONE="pm0099_81_00:10203,..." OUT=name node prototypes/stage/shoot.mjs run scripts/paint/study.mjs
// Of each one: official picture, front, side, back and top with rulers, three quarters with names.
import sharp from 'sharp'

const D = '.playwright-mcp/paint/'
const S = 620
export default async (page) => {
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: S * 5,
    height: S,
    deviceScaleFactor: 1,
    mobile: false,
  })
  const rows = []
  for (const one of process.env.ONE.split(',')) {
    const [file, id] = one.split(':')
    await page.send('Page.navigate', {
      url: `http://localhost:5195/scripts/paint/study.html?f=/${D}src/${file}.glb`,
    })
    await page.wait(500)
    await page.until('window.done===true')
    const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
    rows.push([
      await sharp(`${D}src/${id}.png`).flatten({ background: '#dde' }).resize(S, S).toBuffer(),
      Buffer.from(data, 'base64'),
    ])
  }
  const cells = []
  for (const [n, [picture, views]] of rows.entries()) {
    cells.push({ input: picture, left: 0, top: n * 2 * S })
    for (let k = 0; k < 5; k++) {
      const input = await sharp(views)
        .extract({ left: k * S, top: 0, width: S, height: S })
        .toBuffer()
      cells.push({ input, left: ((k + 1) % 3) * S, top: (n * 2 + Math.floor((k + 1) / 3)) * S })
    }
  }
  const size = { width: S * 3, height: S * 2 * rows.length, channels: 3 }
  await sharp({ create: { ...size, background: '#000' } })
    .composite(cells)
    .jpeg({ quality: 90 })
    .toFile(`${D}${process.env.OUT}.jpg`)
}
