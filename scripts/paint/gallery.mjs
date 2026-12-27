// All of them at a glance: IDS=... node prototypes/stage/shoot.mjs run scripts/paint/gallery.mjs
import sharp from 'sharp'

const [S, COLUMNS] = [420, 6]
export default async (page) => {
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 2800,
    height: 560,
    deviceScaleFactor: 1,
    mobile: false,
  })
  const cells = []
  for (const [n, id] of process.env.IDS.split(',').entries()) {
    await page.send('Page.navigate', {
      url: `http://localhost:5195/scripts/paint/show.html?f=/.playwright-mcp/paint/${id}.glb&face=0,0.5,0,1`,
    })
    await page.wait(400)
    await page.until('window.done===true')
    const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
    const input = await sharp(Buffer.from(data, 'base64'))
      .extract({ left: 0, top: 0, width: 560, height: 560 })
      .resize(S, S)
      .toBuffer()
    cells.push({ input, left: (n % COLUMNS) * S, top: Math.floor(n / COLUMNS) * S })
  }
  await sharp({
    create: {
      width: S * COLUMNS,
      height: S * Math.ceil(cells.length / COLUMNS),
      channels: 3,
      background: '#4a5568',
    },
  })
    .composite(cells)
    .jpeg({ quality: 90 })
    .toFile(`.playwright-mcp/paint/${process.env.OUT ?? 'gallery'}.jpg`)
}
