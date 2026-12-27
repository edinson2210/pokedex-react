// Official picture and every side of each one: IDS=10202,10206 node prototypes/stage/shoot.mjs run scripts/paint/sheet.mjs
import sharp from 'sharp'
const FACES = { 10202: '0,0.77,0.25,0.4', 10206: '0,0.35,-0.4,0.45,top', 10205: '0,0.45,0.42,0.4' }
export default async (page) => {
  const S = 560
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: S * 5,
    height: S,
    deviceScaleFactor: 1,
    mobile: false,
  })
  const D = '.playwright-mcp/paint/',
    rows = [],
    ids = (process.env.IDS ?? '10202,10206,10205').split(',')
  for (const id of ids) {
    await page.send('Page.navigate', {
      url: `http://localhost:5195/scripts/paint/show.html?f=/${D}${id}.glb&face=${FACES[id]}`,
    })
    await page.wait(500)
    await page.until('window.done===true')
    const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
    rows.push([
      await sharp(`${D}src/${id}.png`).flatten({ background: '#dde' }).resize(S, S).toBuffer(),
      Buffer.from(data, 'base64'),
    ])
  }
  await sharp({ create: { width: S * 6, height: S * ids.length, channels: 3, background: '#000' } })
    .composite(
      rows.flatMap(([a, b], i) => [
        { input: a, left: 0, top: i * S },
        { input: b, left: S, top: i * S },
      ]),
    )
    .jpeg({ quality: 90 })
    .toFile(`${D}sheet.jpg`)
}
