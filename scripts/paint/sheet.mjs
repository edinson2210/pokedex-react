// Official picture and every side of each one: IDS=10202,10206 node prototypes/stage/shoot.mjs run scripts/paint/sheet.mjs
import sharp from 'sharp'
const FACES = {
  10202: '0,0.77,0.25,0.4',
  10206: '0,0.35,-0.4,0.45,top',
  10205: '0,0.45,0.42,0.4',
  10203: '0,0.8,0.2,0.7',
  10207: '0,0.7,0.4,0.6',
  10208: '0,0.82,0.1,0.4',
  10209: '0.13,0.62,0.2,0.28',
  10210: '0,0.7,0.05,0.24',
  10211: '0,0.4,0,0.2',
  10212: '0,0.82,0.6,0.6',
  10213: '0,0.53,0.75,0.5',
  10214: '0,0.82,0.2,0.45',
  10215: '0,0.5,0.2,0.35',
  10216: '0,0.85,0.1,0.5',
  10218: '0,0.92,0.1,0.4',
  10219: '0,0.83,0.15,0.3',
  10220: '-0.4,4,0.5,1.6',
  10221: '0,0.33,0.1,0.26',
  10222: '0,0.78,0.05,0.24',
  10223: '-0.02,0.86,0.12,0.26',
  10224: '0,0.8,-0.35,0.55',
  10225: '0,0.83,0.15,0.2',
  10226: '0,0.65,0.1,0.26',
  10227: '0,0.9,0.1,0.36',
  10092: '0,0.72,0.9,0.75',
  10101: '0,0.65,0.25,0.5',
  10102: '0,0.5,0.3,0.4',
  10113: '0,0.42,0.3,0.8',
  10109: '0,0.45,0.3,1.1',
  10110: '0,0.5,0.3,0.9',
  10111: '0,0.45,0.35,0.5',
  10162: '0,0.66,0.5,0.45',
  10163: '0,0.7,0.5,0.45',
  10166: '0,0.3,0.2,0.32',
  10167: '0,0.18,0.05,0.45',
  10168: '0,0.8,0.1,0.35',
  10173: '0,0.32,0.4,0.5',
  10176: '0,0.72,0.3,0.8',
  10179: '0,0.72,0.1,0.5',
  10180: '0,0.4,0.9,2.4,top',
}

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
      url: `http://localhost:5195/scripts/paint/show.html?f=/${D}${id}.glb&face=${FACES[id] ?? (await import(`./recipes/${id}.mjs`)).default.look}`,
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
