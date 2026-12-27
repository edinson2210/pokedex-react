// Close-ups of a face on the real page: node prototypes/stage/shoot.mjs run prototypes/checks/face.mjs
import { writeFileSync } from 'node:fs'
import sharp from 'sharp'
const slug = process.env.SLUG ?? 'charmeleon'
const box = (process.env.BOX ?? '700,150,560,330').split(',').map(Number)
export default async (page) => {
  await page.send('Page.navigate', { url: `http://localhost:5199/pokemon/${slug}` })
  await page.until(`document.querySelector('.poke')?.dataset.phase === 'hologram'`)
  await page.wait(700)
  const shots = []
  const take = async () => {
    const { data } = await page.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: box[0], y: box[1], width: box[2], height: box[3], scale: 1 },
    })
    shots.push(await sharp(Buffer.from(data, 'base64')).resize(800).png().toBuffer())
  }
  await take()
  await page.until(`document.querySelector('.poke')?.dataset.phase === 'world'`)
  for (const wait of [300, 900]) {
    await page.wait(wait)
    await take()
  }
  // Turn it with the mouse
  const mouse = (type, x) =>
    page.send('Input.dispatchMouseEvent', {
      type,
      x,
      y: 450,
      button: 'left',
      buttons: 1,
      clickCount: 1,
    })
  for (const to of [780, 1160, 1180]) {
    await mouse('mousePressed', 980)
    for (let i = 1; i <= 10; i++) {
      await mouse('mouseMoved', 980 + ((to - 980) * i) / 10)
      await page.wait(16)
    }
    await mouse('mouseReleased', to)
    await page.wait(700)
    await take()
  }
  await page.sheet(
    `face-${slug}`,
    shots.map((s) => 'data:,' + s.toString('base64')),
    3,
  )
}
