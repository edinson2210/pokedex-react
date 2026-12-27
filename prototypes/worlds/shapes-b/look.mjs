// Looks at one world with real entries of public/data/models.json, through the camera of the stage:
//
//   WORLD=bug node prototypes/stage/shoot.mjs run prototypes/worlds/shapes-b/look.mjs
//   WORLD=bug IDS=10,127 PART=quick ...    only wide pictures (one file, full size when it is one id)
//   WORLD=bug PART=cost ... --uncapped     creation, draw calls, triangles, leaks and frame time
//   PART=race ...                          GPU time of every world, next to the approved four
//
// Pictures go to .playwright-mcp/worlds/<type>-*.jpg
import { mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'

const IDS = {
  psychic: [65, 150, 196, 97],
  poison: [89, 24, 110, 34],
  bug: [10, 127, 214, 212],
  fairy: [35, 175, 700, 716],
  fighting: [68, 107, 448, 674],
  dark: [197, 359, 491, 571],
  normal: [143, 133, 113, 128],
}
const type = process.env.WORLD
const part = process.env.PART ?? 'full'
const ids = process.env.IDS ? process.env.IDS.split(',').map(Number) : IDS[type]
const book = JSON.parse(readFileSync('public/data/models.json', 'utf8'))
const dex = JSON.parse(readFileSync('public/data/index.json', 'utf8'))
const OUT = '.playwright-mcp/worlds'
mkdirSync(OUT, { recursive: true })

const subject = (id) => ({
  id,
  types: [type],
  height: dex.find((d) => d.id === id).height,
  model: book[id] ?? null,
  picture: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${id}.png`,
})

async function screen(page, phone) {
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: phone ? 412 : 1440,
    height: phone ? 890 : 810,
    deviceScaleFactor: phone ? 2.625 : 2,
    mobile: phone,
    ...(phone && { screenWidth: 412, screenHeight: 890 }),
  })
  await page.go('id=0')
}

const show = (page, id) => page.evaluate(`void bench.stage().show(${JSON.stringify(subject(id))})`)

async function settle(page, id) {
  await page.evaluate('bench.phases.length = 0')
  await show(page, id)
  await page.phase('world')
  await page.wait(1500)
}

async function grab(page, width) {
  const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
  return sharp(Buffer.from(data, 'base64')).resize({ width }).png().toBuffer()
}

async function drag(page, dx) {
  const at = (kind, x) =>
    page.send('Input.dispatchMouseEvent', {
      type: kind,
      x,
      y: 400,
      button: 'left',
      buttons: 1,
      clickCount: 1,
    })
  const from = 720 - dx / 2
  await at('mousePressed', from)
  for (let i = 1; i <= 8; i++) await at('mouseMoved', from + (dx * i) / 8)
  await at('mouseReleased', from + dx)
  await page.wait(1200)
}

/** Rows of images, all the images of a row with the same height */
async function compose(name, rows) {
  const placed = []
  let top = 0
  let wide = 0
  for (const row of rows) {
    let left = 0
    let tall = 0
    for (const input of row) {
      const { width, height } = await sharp(input).metadata()
      placed.push({ input, left, top })
      left += width + 4
      tall = Math.max(tall, height)
    }
    wide = Math.max(wide, left)
    top += tall + 4
  }
  const file = `${OUT}/${type}-${name}.jpg`
  await sharp({ create: { width: wide, height: top, channels: 3, background: '#222' } })
    .composite(placed)
    .jpeg({ quality: 88 })
    .toFile(file)
  console.log(file)
}

export default async function look(page) {
  if (part === 'race') {
    await screen(page, false)
    const types = JSON.stringify(['fire', 'water', 'grass', 'ghost', ...Object.keys(IDS)])
    const run = `import('/prototypes/worlds/shapes-b/probe.ts').then((m) => m.race(${types}))`
    console.log((await page.evaluate(run)).join('\n'))
    return
  }
  if (part === 'cost') {
    await screen(page, false)
    for (const quality of ['high', 'low']) {
      const run = `import('/prototypes/worlds/shapes-b/probe.ts').then((m) => m.probe('${type}', '${quality}'))`
      console.log(type, JSON.stringify(await page.evaluate(run)))
    }
    await page.go('id=0')
    await settle(page, ids[0])
    for (const dx of [0, 430, -860]) {
      if (dx) await drag(page, dx)
      console.log(type, dx, JSON.stringify(await page.evaluate('bench.measure(2.5)')))
    }
    return
  }
  await screen(page, false)
  if (part === 'quick') {
    const shots = []
    for (const id of ids) {
      await settle(page, id)
      shots.push(await grab(page, ids.length > 1 ? 960 : 1440))
    }
    const rows = []
    while (shots.length) rows.push(shots.splice(0, 2))
    return compose('quick', rows)
  }
  const wide = []
  for (const id of ids) {
    await settle(page, id)
    wide.push(await grab(page, 720))
  }
  const ends = []
  await drag(page, 430)
  ends.push(await grab(page, 720))
  await drag(page, -860)
  ends.push(await grab(page, 720))
  await screen(page, false)
  await show(page, ids[0])
  await page.phase('hologram')
  await page.wait(1400)
  const opening = (await page.evaluate('bench.record(300, 12, 356)')).map((f) =>
    Buffer.from(f.slice(f.indexOf(',') + 1), 'base64'),
  )
  await screen(page, true)
  const phones = []
  for (const id of ids) {
    await settle(page, id)
    phones.push(await grab(page, 357))
  }
  await compose('sheet', [wide.slice(0, 2), wide.slice(2, 4), ends, phones])
  await compose('opening', [opening.slice(0, 4), opening.slice(4, 8), opening.slice(8, 12)])
}
