// Contact sheet of one world with real Pokemon of its type. Run it through the harness:
//
//   node prototypes/stage/shoot.mjs run prototypes/worlds/shapes-a/look.mjs ice 471 873 [mode]
//   ... --phone                                        the same on a phone
//
// Modes: `quick` (first id only: front and both ends), `full` (default), `opening`, `clip` (ten
// frames in five seconds, to look at the movement), `stats` (numbers only). Sheets go to
// .playwright-mcp/worlds/.
import { readFileSync } from 'node:fs'

const json = (name) => JSON.parse(readFileSync(`public/data/${name}.json`, 'utf8'))
const words = process.argv.slice(process.argv.indexOf('run') + 2).filter((w) => !w.startsWith('--'))
const type = words.find((w) => /^[a-z]+$/.test(w))
const ids = words.filter((w) => /^\d+$/.test(w)).map(Number)
const mode = words.find((w, i) => i > 0 && /^[a-z]+$/.test(w)) ?? 'full'
const phone = process.argv.includes('--phone')

export default async (page) => {
  const models = json('models')
  const dex = new Map(json('index').map((p) => [p.id, p]))
  await page.go('id=0')
  const show = async (id, wait = true) => {
    const { height } = dex.get(id)
    const subject = { id, types: [type], height, model: models[id] ?? null }
    subject.picture = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${id}.png`
    await page.evaluate(
      `bench.phases.length=0;void bench.stage().show(${JSON.stringify(subject)},{stopAt:'world'})`,
    )
    if (wait) {
      await page.phase('world')
      await page.wait(700)
    }
  }
  const width = phone ? 412 : mode === 'quick' ? 1100 : 900
  const frame = async () => (await page.evaluate(`bench.record(1,1,${width})`))[0]
  // The camera turns at most 1.1 radians to each side
  const drag = async (dx, dy = 0) => {
    const x = phone ? 206 : 720
    const y = 300
    const mouse = (type, at, up, buttons) =>
      page.send('Input.dispatchMouseEvent', {
        type,
        x: at,
        y: up,
        button: 'left',
        buttons,
        clickCount: 1,
      })
    await mouse('mousePressed', x, y, 1)
    for (let i = 1; i <= 4; i++) await mouse('mouseMoved', x + (dx * i) / 4, y + (dy * i) / 4, 1)
    await mouse('mouseReleased', x + dx, y + dy, 0)
    await page.wait(900)
  }
  const side = phone ? 200 : 420
  const name = `../worlds/${type}-${phone ? 'phone-' : ''}${mode}`

  if (mode === 'opening' || mode === 'clip') {
    await show(ids[0], mode === 'clip')
    if (mode === 'opening') await page.phase('scan')
    const shots = await page.evaluate(
      mode === 'clip' ? `bench.record(500,10,640)` : `bench.record(250,20,480)`,
    )
    await page.sheet(name, shots)
    return
  }

  await show(ids[0])
  console.log(type, JSON.stringify(await page.evaluate('bench.measure(3)')))
  console.log(type, JSON.stringify(await page.evaluate(`(${stats})('${type}')`)))
  if (mode === 'stats') return

  const shots = [await frame()]
  const ends = async () => {
    await drag(side)
    if (phone) await drag(side)
    shots.push(await frame())
    for (let i = 0; i < (phone ? 4 : 2); i++) await drag(-side)
    shots.push(await frame())
  }
  if (mode === 'full') {
    for (const id of ids.slice(1)) {
      await show(id)
      shots.push(await frame())
    }
    await ends()
    // From above, half way back
    if (!phone) {
      await drag(side * 0.9, 200)
      shots.push(await frame())
    }
  } else await ends()
  await page.sheet(name, shots, phone ? shots.length : 2)
}

/** Runs in the page: creation time, own draw calls and triangles, and what is left after dispose */
async function stats(type) {
  const create = (await import(`/src/three/worlds/${type}.ts`)).default
  const three = performance
    .getEntriesByType('resource')
    .map((r) => r.name)
    .find((n) => /\/three\.js/.test(n))
  const { WebGLRenderer, PerspectiveCamera } = await import(three)
  const out = {}
  for (const quality of ['high', 'low']) {
    const times = []
    let world
    for (let i = 0; i < 4; i++) {
      world?.dispose()
      const begin = performance.now()
      world = create(quality)
      times.push(+(performance.now() - begin).toFixed(0))
    }
    const renderer = new WebGLRenderer()
    renderer.shadowMap.enabled = true
    renderer.info.autoReset = false
    renderer.setSize(300, 200)
    const camera = new PerspectiveCamera(32, 1.78, 0.1, 200)
    camera.position.set(0.5, 1.3, 6.4)
    camera.lookAt(0, 1, 0)
    // Twice: the first one also draws what is only drawn once
    renderer.render(world.scene, camera)
    renderer.info.reset()
    renderer.render(world.scene, camera)
    const { calls, triangles } = renderer.info.render
    world.dispose()
    // The shadow map material and its like belong to the renderer
    out[quality] = {
      creation: times.join('/'),
      calls,
      triangles,
      left: { ...renderer.info.memory },
    }
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return out
}
