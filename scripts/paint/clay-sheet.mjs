import sharp from 'sharp'
export default async (page) => {
  const D = '.playwright-mcp/paint/'
  const rows = []
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 480,
    deviceScaleFactor: 1,
    mobile: false,
  })
  for (const [f, id] of [
    ['pm0094_81_00', 10202],
    ['pm0143_81_00', 10206],
    ['pm0133_81_00', 10205],
  ]) {
    await page.send('Page.navigate', {
      url: 'http://localhost:5195/scripts/paint/clay.html?f=' + f,
    })
    await page.wait(500)
    await page.until('window.done===true')
    console.log(f, await page.evaluate('window.info'))
    const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
    rows.push([
      Buffer.from(data, 'base64'),
      await sharp(D + 'src/' + id + '.png')
        .flatten({ background: '#dde' })
        .resize(480, 480, { fit: 'contain', background: '#dde' })
        .toBuffer(),
    ])
  }
  await sharp({ create: { width: 2400, height: 1440, channels: 3, background: '#000' } })
    .composite(
      rows.flatMap(([a, b], i) => [
        { input: b, left: 0, top: i * 480 },
        { input: a, left: 480, top: i * 480 },
      ]),
    )
    .jpeg({ quality: 88 })
    .toFile(D + 'clay.jpg')
}
