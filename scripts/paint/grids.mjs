// VIEWS="file|view|u,v|size;..." OUT=name node prototypes/stage/shoot.mjs run scripts/paint/grids.mjs
import sharp from 'sharp'
export default async (page) => {
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 900,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  })
  const cells = []
  for (const one of process.env.VIEWS.split(';')) {
    const [f, view, at, size] = one.trim().split('|')
    await page.send('Page.navigate', {
      url: `http://localhost:5195/scripts/paint/grid.html?f=${f}&view=${view}&at=${at}&size=${size}`,
    })
    await page.wait(400)
    await page.until('window.done===true')
    cells.push(
      Buffer.from((await page.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
    )
  }
  const n = Math.min(3, cells.length)
  await sharp({
    create: {
      width: 900 * n,
      height: 900 * Math.ceil(cells.length / n),
      channels: 3,
      background: '#000',
    },
  })
    .composite(
      cells.map((input, i) => ({ input, left: (i % n) * 900, top: Math.floor(i / n) * 900 })),
    )
    .jpeg({ quality: 88 })
    .toFile(`.playwright-mcp/paint/${process.env.OUT}.jpg`)
}
