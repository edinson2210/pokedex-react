// On a phone, the Pokemon has to be alive in the windows between the sections, and to tilt with a
// drag that starts sideways: node prototypes/stage/shoot.mjs run prototypes/checks/windows.mjs --phone
const site = process.env.SITE ?? 'http://localhost:5199'

const COUNT = `(() => {
  window.draws = 0
  const gl = WebGL2RenderingContext.prototype
  const { drawElements } = gl
  gl.drawElements = function (...all) { window.draws++; return drawElements.apply(this, all) }
})()`

export default async (page) => {
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: COUNT })
  // The data arrives after the page, as on a real connection
  await page.send('Network.enable')
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `{ const real = fetch; window.fetch = async (...all) => { const answer = await real(...all); if (String(all[0]).includes('/data/p/')) await new Promise((done) => setTimeout(done, 900)); return answer } }`,
  })
  await page.send('Page.navigate', { url: `${site}/pokemon/charizard` })
  await page.until(`document.querySelector('.poke')?.dataset.phase === 'world'`)
  await page.wait(600)
  const drawn = async () => {
    await page.evaluate('window.draws = 0')
    await page.wait(700)
    return page.evaluate('window.draws')
  }
  const windows = await page.evaluate(`document.querySelectorAll('.poke-window').length`)
  if (windows < 2) throw new Error('There are no windows')
  for (let n = 0; n < windows; n++) {
    await page.evaluate(
      `document.querySelectorAll('.poke-window')[${n}].scrollIntoView({ block: 'center', behavior: 'instant' }), 0`,
    )
    await page.wait(300)
    const draws = await drawn()
    console.log('window', n + 1, 'draws', draws)
    if (draws === 0) throw new Error(`Window ${n + 1} is frozen`)
  }
  await page.evaluate(
    `document.querySelectorAll('.data h2')[1].scrollIntoView({ block: 'start', behavior: 'instant' }), 0`,
  )
  await page.wait(500)
  const hidden = await drawn()
  if (hidden > 0) throw new Error(`It goes on drawing under the data: ${hidden}`)
  console.log('covered by the data: paused')

  await page.evaluate(`scrollTo({ top: 0, behavior: 'instant' }), 0`)
  await page.wait(900)
  const touch = (type, x, y) =>
    page.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    })
  await page.shot('tilt-before')
  await touch('touchStart', 150, 250)
  for (let i = 1; i <= 8; i++) await touch('touchMove', 150 + i * 6, 250)
  for (let i = 1; i <= 25; i++) await touch('touchMove', 198, 250 + i * 6)
  await touch('touchEnd')
  await page.wait(900)
  await page.shot('tilt-after')
  const top = await page.evaluate('scrollY')
  if (top > 4) throw new Error('A sideways drag moved the page')
  await touch('touchStart', 150, 350)
  for (let i = 1; i <= 20; i++) await touch('touchMove', 150, 350 - i * 12)
  await touch('touchEnd')
  await page.wait(500)
  if ((await page.evaluate('scrollY')) < 60)
    throw new Error('The page does not scroll from the Pokemon')
  console.log('a vertical drag still scrolls the page')
}
