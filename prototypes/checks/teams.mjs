// Goes through the team builder by itself, and fails when something is wrong:
//   node prototypes/stage/shoot.mjs run prototypes/checks/teams.mjs
// Add ONLY=photo,edit,... for some of its parts. STAGE_URL says where the app is. Pictures and
// contact sheets go to .playwright-mcp/teams/. SHEETS=1 makes only the sheets to look at.
import { mkdirSync } from 'node:fs'
import { ALL_SEEN, driver, NO_WEBGL } from './compare.mjs'

const OUT = '.playwright-mcp/teams'
const KEY = 'pokedex-teams'
const SIZES = [
  [1440, 860],
  [412, 890, true],
  [890, 412, true],
]
const TEAMS = {
  usual: ['pikachu', 'charizard', 'blastoise', 'venusaur', 'snorlax', 'gengar'],
  giants: ['charizard-gmax', 'pikachu', 'gengar-gmax', 'eevee', 'snorlax-gmax', 'mew'],
  sea: ['wailord', 'pikachu', 'kyogre', 'gyarados', 'palafin', 'squirtle'],
  wide: ['articuno', 'onix', 'rayquaza-mega', 'joltik', 'butterfree-gmax', 'diglett'],
}

function check(right, what) {
  if (!right) throw new Error(what)
}
const same = (a, b, what) =>
  check(
    JSON.stringify(a) === JSON.stringify(b),
    `${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`,
  )

const link = (slugs, name = 'Los de prueba') =>
  `/equipo?son=${slugs.join('.')}&nombre=${encodeURIComponent(name)}`
const PICKER = `!!document.querySelector('.cmp-picker[open]')`
const MATE = `!!document.querySelector('.team-mate[open]')`
const SPOTS = `[...document.querySelectorAll('.team-mark')].map((one) => one.dataset.where ?? null)`
const SLOTS = `[...document.querySelectorAll('.team-slot')].map((one) => one.getAttribute('aria-label').replace(/^Lugar \\d: /, ''))`
const SAVED = `JSON.parse(localStorage.getItem('${KEY}') ?? '{"teams":[]}').teams`
const THERE = (count) => `${SPOTS}.filter((one) => one?.startsWith('there')).length === ${count}`
const none = null

/** Somebody writes a name in the picker and takes the first answer */
async function choose(page, name) {
  await page.until(PICKER, 15)
  await page.type(name)
  await page.wait(250)
  await page.press('Enter', '\r')
}

async function photo(page, slugs, count = slugs.length) {
  await page.open(link(slugs))
  await page.until(THERE(count), 40)
  await page.wait(500)
}

/** Everything that can be pressed is big enough, inside the screen and not under another */
async function fits(page, where, scope = '.cmp-hero, .team .lid', scrolls = false) {
  const wrong = await page.evaluate(`(() => {
    const all = [...document.querySelectorAll('${scope}')].flatMap((one) => [...one.querySelectorAll('a, button, input')])
      .filter((one) => one.offsetWidth && !one.closest('dialog:not([open])'))
      .map((one) => [one.getAttribute('aria-label') ?? one.textContent, one.getBoundingClientRect(), one])
    const bad = all.flatMap(([name, box, one]) => [
      ...(box.width >= 44 && box.height >= 44 ? [] : [name + ' is small: ' + Math.round(box.width) + ' x ' + Math.round(box.height)]),
      ...(box.left >= -1 && box.right <= innerWidth + 1 && (${scrolls} || box.top >= -1 && box.bottom <= innerHeight + 1) ? [] : [name + ' is out']),
      ...(one.scrollWidth > one.clientWidth + 2 && one.tagName !== 'INPUT' ? [name + ' is cut'] : []),
    ])
    // The one that deletes a team is on its card, on purpose
    const apart = all.filter(([, , one]) => !one.matches('.teams-out'))
    apart.forEach(([a, p], i) => apart.slice(i + 1).forEach(([b, q]) => {
      if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) bad.push(a + ' over ' + b)
    }))
    if (document.documentElement.scrollWidth > innerWidth) bad.push('it scrolls sideways')
    return bad
  })()`)
  check(!wrong.length, `${where}: ${wrong.join(' | ')}`)
}

const PARTS = {
  /** Whatever a link says, what can be understood of it is shown, and always as text */
  async link(page) {
    await page.calm(true)
    const bomb = '<img src=x onerror=window.hacked=1>'
    await page.open(
      `/equipo?son=PIKACHU.agumon.<b>.charizard-gmax.143&nombre=${encodeURIComponent(bomb)}`,
    )
    await page.until(`document.querySelectorAll('.team-slot img').length === 3`, 15)
    same(
      (await page.evaluate(SLOTS)).slice(0, 4),
      ['Pikachu', 'Charizard Gigamax', 'Snorlax', 'Lugar vacío'],
      'It brings',
    )
    same(
      await page.evaluate(`document.querySelector('.team-name').textContent`),
      bomb.slice(0, 24),
      'Its name',
    )
    check(!(await page.evaluate('window.hacked')), 'The name of a link runs')
    check(
      (await page.evaluate(`document.querySelector('.team-trouble').textContent`)).includes('2'),
      'It does not say who is missing',
    )
    same(await page.evaluate(SAVED), [], 'Looking saves')

    // Keeping it makes another one, and never writes over a saved one
    for (const count of [1, 2]) {
      await page.open(link(TEAMS.usual, 'Los rayos'))
      await page.until(`!!document.querySelector('.is-main')`, 15)
      await page.click('.is-main')
      await page.until(`location.pathname.startsWith('/equipos/')`)
      same(await page.evaluate(`${SAVED}.length`), count, 'Kept')
    }
    same(
      await page.evaluate(`${SAVED}.map(({ name }) => name)`),
      ['Los rayos', 'Los rayos 2'],
      'Their names',
    )
    for (const broken of ['', '?son=', '?son=...&nombre=%E0%A4%A', `?son=${'x'.repeat(5000)}`]) {
      await page.open(`/equipo${broken}`)
      await page.until(`!!document.querySelector('.notice')`, 10)
    }
    await page.healthy()
  },

  /** A team from nothing, only with the keyboard and the keys, and it is there the next time */
  async edit(page) {
    await page.calm(true)
    await page.forget()
    await page.open('/equipos')
    await page.until(`!!document.querySelector('.teams-one.is-new')`)
    await page.click('.teams-one.is-new')
    await page.until(
      `location.pathname === '/equipos/nuevo' && !!document.querySelector('.team-slot')`,
    )
    same(await page.evaluate(SAVED), [], 'An empty one is saved')
    await page.click('.cmp-acts .cmp-key')
    await choose(page, 'ditto')
    await page.until(`${SAVED}.length === 1`, 10)
    await page.click('li:nth-child(3) .team-slot')
    await choose(page, 'charizard')
    await page.until(`!!document.querySelector('.cmp-picker ul[data-forms]')`)
    await page.click('.cmp-picker li:last-child button')
    await page.until(`!${PICKER}`)
    await page.until(THERE(2), 40)
    await page.evaluate(`document.querySelector('.team-name input').focus()`)
    await page.type('Los de Juan')
    await page.press('Enter', '\r')
    const [team] = await page.evaluate(SAVED)
    same(team.name, 'Los de Juan', 'Its name')
    check(/^charizard-/.test(team.members[2]), `The third is ${team.members[2]}`)
    same(await page.evaluate('location.pathname'), `/equipos/${team.id}`, 'It is at')

    // Moving and taking out, with its way back
    await page.click('li:nth-child(1) .team-slot')
    await page.until(MATE)
    await page.click('.team-move button:last-child')
    await page.click('.team-move button:last-child')
    same((await page.evaluate(`${SAVED}[0].members`)).indexOf('ditto'), 2, 'Ditto moved to')
    check(
      (await page.evaluate(`document.querySelector('.team-move p').textContent`)).startsWith(
        'Lugar 3',
      ),
      'It does not say where it is',
    )
    await page.press('Escape')
    await page.until(`!${MATE}`)
    await page.click('li:nth-child(3) .team-slot')
    await page.until(MATE)
    await page.click('.team-does button:nth-child(2)')
    await page.until(`${SAVED}[0].members[2] === null`)
    await page.until(THERE(1), 20)
    await page.click('.team-undo button')
    same(await page.evaluate(`${SAVED}[0].members[2]`), 'ditto', 'It came back')

    // Completing keeps who is there. With all of them it is another team, that can be undone.
    await page.click('.is-main')
    await page.until(`!${SAVED}[0].members.includes(null)`)
    const full = await page.evaluate(`${SAVED}[0].members`)
    same([full[2], full[1]], ['ditto', team.members[2]], 'They stay')
    await page.until(THERE(6), 60)
    await page.click('.is-main')
    await page.until(`${SAVED}[0].members[2] !== 'ditto'`)
    await page.click('.team-undo button')
    same(await page.evaluate(`${SAVED}[0].members`), full, 'The team before')

    await page.open(`/equipos/${team.id}`)
    await page.until(`document.querySelector('.team-name input')?.value === 'Los de Juan'`)
    await page.click('.lid a')
    await page.until(`document.querySelectorAll('.teams li').length === 2`)
    await page.click('.teams-out')
    await page.until(`${SAVED}.length === 0`)
    await page.click('.team-undo button')
    same(await page.evaluate(`${SAVED}[0].members`), full, 'The team that was deleted')
    await page.healthy()
  },

  /** Pressing somebody of the photo opens it */
  async press(page) {
    await page.calm(true)
    await page.evaluate(
      `localStorage.setItem('${KEY}', JSON.stringify({ v: 1, teams: [{ id: 'a', name: 'A', members: ${JSON.stringify(TEAMS.usual)} }] }))`,
    )
    await page.open('/equipos/a')
    await page.until(THERE(6), 40)
    await page.wait(400)
    const at = (await page.evaluate(SPOTS))[1].split(' ').slice(1).map(Number)
    const place = {
      x: (at[0] + at[2]) / 2,
      y: at[1] + (at[3] - at[1]) * 0.2,
      button: 'left',
      clickCount: 1,
    }
    await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...place })
    await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...place })
    await page.until(MATE, 3)
    same(
      await page.evaluate(`document.querySelector('.team-mate h2').textContent`),
      'Charizard',
      'It opens',
    )
  },

  /** From the list and from a page. A full team asks who leaves. */
  async doors(page) {
    await page.calm(true)
    await page.forget()
    await page.open('/')
    await page.until(`!!document.querySelector('.is-team')`)
    await page.click('.is-team')
    await page.until(`location.pathname === '/equipos'`, 15)
    await page.open('/pokemon/charizard?forma=charizard-mega-x')
    await page.until(`document.querySelector('.poke')?.dataset.phase === 'world'`, 30)
    await page.click('.poke-compare.is-team')
    await page.until(
      `document.querySelector('.teams-main h1')?.textContent.includes('sumamos a Charizard')`,
      15,
    )
    await page.click('.is-new')
    await page.until(`${SAVED}[0]?.members[0] === 'charizard-mega-x'`)
    await page.evaluate(
      `localStorage.setItem('${KEY}', JSON.stringify({ v: 1, teams: [{ id: 'a', name: 'A', members: ${JSON.stringify(TEAMS.usual)} }] }))`,
    )
    await page.open('/equipos?sumar=mewtwo-mega-y')
    await page.until(`!!document.querySelector('.teams-one')`)
    await page.click('.teams-one')
    await page.until(`!!document.querySelector('[data-joining]')`, 15)
    same(await page.evaluate(`${SAVED}[0].members`), TEAMS.usual, 'Nobody has left yet')
    await page.click('li:nth-child(4) .team-slot')
    await page.until(`${SAVED}[0].members[3] === 'mewtwo-mega-y'`)
    same(await page.evaluate('location.search'), '', 'The address')
    await page.healthy()
  },

  /** What is damaged stays, what another tab does is seen, and without storage it still works */
  async storage(page) {
    await page.calm(true)
    await page.forget()
    const good = {
      id: 'a',
      name: 'A',
      members: ['pikachu', 'agumon', 'charizard-ultra', none, none, none],
    }
    const put = (value) =>
      page.evaluate(
        `localStorage.setItem('${KEY}', ${JSON.stringify(typeof value === 'string' ? value : JSON.stringify(value))})`,
      )
    await put({ v: 1, teams: [{ id: 3 }, good] })
    await page.open('/equipos/a')
    await page.until(`document.querySelectorAll('.team-slot img').length === 2`, 15)
    same(
      (await page.evaluate(SLOTS)).slice(0, 3),
      ['Pikachu', 'Alguien que no conocemos', 'Charizard'],
      'It has',
    )
    check(
      await page.evaluate(`!!document.querySelector('.team-trouble')`),
      'It does not say it is damaged',
    )
    // Another tab, that writes as this one would
    await page.evaluate(`(() => {
      const all = JSON.parse(localStorage.getItem('${KEY}'))
      all.teams.push({ id: 'b', name: 'B', members: [] })
      localStorage.setItem('${KEY}', JSON.stringify(all))
    })()`)
    await page.click('.is-main')
    await page.until(`!${SAVED}.find(({ id }) => id === 'a').members.includes(null)`)
    same(
      (await page.evaluate(`${SAVED}.map(({ id }) => id)`)).toSorted(),
      [3, 'a', 'b'].toSorted(),
      'All are there',
    )
    same(
      await page.evaluate(`${SAVED}.find(({ id }) => id === 'a').members[1]`),
      'agumon',
      'The unknown one',
    )
    for (const broken of ['{"v":1,', '{"v":9,"teams":{"x":1}}']) {
      await put(broken)
      await page.open('/equipos')
      await page.until(`!!document.querySelector('.team-trouble')`, 10)
    }
    same(
      await page.evaluate(`localStorage.getItem('${KEY}')`),
      '{"v":9,"teams":{"x":1}}',
      'The newer one',
    )
    await page.inject(
      `Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }`,
    )
    await page.open('/')
    await page.evaluate('localStorage.clear()')
    await page.open('/equipos/nuevo')
    await page.until(`!!document.querySelector('.is-main')`)
    await page.click('.is-main')
    await page.until(`!!document.querySelector('.team-trouble')`, 10)
    await page.until(`document.querySelectorAll('.team-slot img').length === 6`, 15)
    await page.inject()
    await page.healthy()
  },

  /** On every screen: all inside the free part, no face under another, and every key in its place */
  async photo(page) {
    await page.calm(true)
    for (const [width, height, phone] of SIZES) {
      await page.size(width, height, phone)
      for (const [name, slugs] of Object.entries(TEAMS)) {
        const where = `${name} at ${width} x ${height}`
        await photo(page, slugs)
        const free = await page.evaluate(
          `(() => { const { left, right, top, bottom } = document.querySelector('.cmp-view').getBoundingClientRect(); return { left, right, top, bottom } })()`,
        )
        const boxes = (await page.evaluate(SPOTS)).map((one) => one.split(' ').slice(1).map(Number))
        boxes.forEach(([left, top, right, bottom, row], i) => {
          check(
            left > free.left - 24 &&
              right < free.right + 24 &&
              top > free.top - 16 &&
              bottom < free.bottom + 24,
            `${slugs[i]} is out, ${where}: ${[left, top, right, bottom]} of ${JSON.stringify(free)}`,
          )
          check(
            bottom - top > (phone ? 40 : 90) || right - left > (phone ? 60 : 120),
            `${slugs[i]} is tiny, ${where}`,
          )
          const face = { x: (left + right) / 2, y: top + (bottom - top) * 0.18 }
          boxes.forEach(([l, t, r, , other], j) => {
            const middle = (l + r) / 2
            const half = ((r - l) / 2) * 0.6
            const hidden = other > row && Math.abs(face.x - middle) < half && face.y > t
            check(!hidden, `${slugs[j]} hides the face of ${slugs[i]}, ${where}`)
          })
        })
      }
      await fits(page, `${width} x ${height}, shared`)
      await page.evaluate(
        `localStorage.setItem('${KEY}', JSON.stringify({ v: 1, teams: [{ id: 'a', name: 'Los dragones de Juan Ma', members: ${JSON.stringify(TEAMS.usual)} }] }))`,
      )
      await page.open('/equipos/a')
      await page.until(`!!document.querySelector('.team-slot img')`)
      await fits(page, `${width} x ${height}, own`)
      await page.click('.team-slot')
      await page.until(MATE)
      await page.wait(150)
      await fits(page, `${width} x ${height}, one of them`, '.team-mate')
      await page.press('Escape')
      await page.open('/equipos/a?sumar=mew')
      await page.until(`!!document.querySelector('.team-ask')`)
      await fits(page, `${width} x ${height}, joining`)
      await page.open('/equipos/nuevo')
      await page.until(`!!document.querySelector('.team-none')`)
      await fits(page, `${width} x ${height}, empty`)
      const apart = await page.evaluate(
        `document.querySelector('.team-none p').getBoundingClientRect().bottom <= document.querySelector('.cmp-pad').getBoundingClientRect().top`,
      )
      check(apart, `The words run into the pad at ${width} x ${height}`)
      for (const [path, ready, scope] of [
        ['/equipos', '.teams-one h2', '.teams, .device'],
        ['/', '.is-team', '.device-controls'],
        ['/pokemon/pikachu', '.poke-compare.is-team', '.poke-line'],
      ]) {
        await page.open(path)
        await page.until(`!!document.querySelector('${ready}')`)
        await page.wait(200)
        await fits(page, `${width} x ${height}, ${path}`, scope, path === '/equipos')
      }
    }
    await page.size(1440, 860)
  },

  /** Strong and weak, and who would help, without telling who is not registered */
  async balance(page) {
    await page.calm(true)
    await page.forget()
    await page.evaluate(
      `localStorage.setItem('${KEY}', JSON.stringify({ v: 1, teams: [{ id: 'a', name: 'A', members: ['squirtle', 'psyduck', 'magikarp'] }] }))`,
    )
    await page.open('/equipos/a')
    await page.until(`document.querySelectorAll('.team-helpers li').length === 3`, 15)
    const gap = await page.evaluate(`document.querySelector('.team-gap').textContent`)
    same(
      gap,
      'Los ataques de Eléctrico les duelen a Squirtle, Psyduck y Magikarp, y nadie los aguanta.',
      'It says',
    )
    const helpers = await page.evaluate(
      `[...document.querySelectorAll('.team-helpers li')].map((one) => ({ veiled: 'veiled' in one.dataset, name: one.querySelector('h3').textContent }))`,
    )
    check(
      helpers.every(({ veiled, name }) => veiled && /^N\.º \d{4}/.test(name)),
      `It tells: ${JSON.stringify(helpers)}`,
    )
    await page.click('.team-helpers button')
    await page.until(`!!${SAVED}[0].members[3]`)
    await page.until(`!document.querySelector('.team-gap')?.textContent.includes('Eléctrico')`)
    // Seen in the world they are registered
    await page.until(THERE(4), 30)
    await page.until(`JSON.parse(localStorage.getItem('pokedex-register'))?.seen.length === 4`, 5)
  },

  /** Without 3D, and when a model or a picture does not come */
  async lost(page) {
    await page.calm(true)
    await page.inject(NO_WEBGL)
    await page.open(link(TEAMS.giants))
    await page.until(`document.querySelectorAll('.team-flat img').length === 6`, 15)
    await page.wait(500)
    await page.shot('check-flat')
    await page.inject()
    await page.send('Network.enable')
    await page.send('Network.setCacheDisabled', { cacheDisabled: true })
    const block = (...urls) => page.send('Network.setBlockedURLs', { urls })
    await block('*/143.glb*', '*/home/143.png*')
    await photo(page, TEAMS.usual)
    await block('*/143.glb*', '*/143.png*')
    await photo(page, TEAMS.usual, 5)
    await page.until(
      `document.querySelector('.team-mark[data-state="lost"]')?.textContent.includes('Snorlax')`,
      20,
    )
    await page.shot('check-lost')
    await block()
    await page.send('Network.setCacheDisabled', { cacheDisabled: false })
  },

  /** After ten other teams, the same one takes the same memory as before them */
  async memory(page) {
    await page.calm(true)
    await page.forget()
    const others = [
      ['mew', 'lucario', 'dragonite', 'onix', 'ditto', 'gengar'],
      ['charizard-gmax', 'eevee', 'gyarados', 'machamp', 'togepi', 'arcanine'],
      ['magikarp', 'lapras-gmax', 'squirtle', 'psyduck', 'vaporeon', 'dewgong'],
      ['steelix', 'metagross', 'aron', 'lairon', 'aggron', 'skarmory'],
      ['bulbasaur', 'ivysaur', 'venusaur-gmax', 'oddish', 'treecko', 'chikorita'],
    ]
    const start = TEAMS.usual
    // The same two before both measures: their worlds are still kept
    const row = [others[1], others[0], start, ...others, ...others.toReversed(), start]
    /** As another tab would: the page and its stage go on */
    const change = (members) =>
      page.evaluate(`(() => {
        localStorage.setItem('${KEY}', JSON.stringify({ v: 1, teams: [{ id: 'a', name: 'A', members: ${JSON.stringify(members)} }] }))
        window.dispatchEvent(new StorageEvent('storage', { key: '${KEY}' }))
      })()`)
    await change(start)
    await page.open('/equipos/a')
    const alive = []
    for (const members of row) {
      await change(members)
      await page.wait(300)
      await page.until(THERE(6), 60)
      // What only an opening needs is given back a moment after it
      await page.wait(2600)
      alive.push(await page.evaluate('({ ...window.alive })'))
    }
    console.log(`alive: ${alive.map(({ Texture, Buffer }) => `${Texture}/${Buffer}`).join(' ')}`)
    const [before, after] = [alive[2], alive.at(-1)]
    for (const kind of ['Texture', 'Buffer']) {
      check(
        after[kind] <= before[kind] * 1.05 + 3,
        `${kind}s grow from ${before[kind]} to ${after[kind]}`,
      )
    }
    await page.healthy()
  },

  /** With movement: the opening, and one that joins an open world without closing it */
  async join(page) {
    await page.calm(false)
    await page.evaluate(
      `localStorage.setItem('${KEY}', JSON.stringify({ v: 1, teams: [{ id: 'a', name: 'A', members: ['pikachu', 'eevee'] }] }))`,
    )
    await page.open('/equipos/a')
    await page.until(THERE(2), 40)
    await page.until(`!!document.querySelector('.team-mark[data-state="none"]')`, 20)
    await page.wait(800)
    await page.click('li:nth-child(4) .team-slot')
    await choose(page, 'lucario')
    await page.until(`!!document.querySelector('.cmp-picker ul[data-forms]')`)
    await page.click('.cmp-picker li button')
    // Its place is marked while it comes: the world did not close
    await page.until(
      `!!document.querySelector('.team-mark[data-state="coming"]') || ${THERE(3)}`,
      10,
    )
    await page.until(THERE(3), 30)
    await page.healthy()
  },
}

/** Milliseconds of a frame with one and with six. With --uncapped it is the real cost. */
async function speed(page) {
  await page.calm(false)
  for (const [width, height, phone] of SIZES.slice(0, 2)) {
    await page.size(width, height, phone)
    for (const rate of [1, 4]) {
      for (const [name, slugs] of [
        ['one', TEAMS.usual.slice(0, 1)],
        ['six', TEAMS.usual],
        ['one giant', TEAMS.giants.slice(0, 1)],
        ['three giants', TEAMS.giants],
      ]) {
        await page.send('Emulation.setCPUThrottlingRate', { rate: 1 })
        await photo(page, slugs)
        await page.wait(2500)
        await page.send('Emulation.setCPUThrottlingRate', { rate })
        const [middle, slow] = await page.evaluate(`new Promise((done) => {
          const times = []
          let last = performance.now()
          const step = (now) => { times.push(now - last); last = now; times.length < 180 ? requestAnimationFrame(step) : done(times.slice(5).sort((a, b) => a - b)) }
          requestAnimationFrame(step)
        }).then((all) => [all[all.length >> 1], all[Math.floor(all.length * 0.95)]].map((one) => +one.toFixed(1)))`)
        console.log(
          `${width} x ${height}, processor / ${rate}, ${name}: ${middle} ms, 95 %: ${slow} ms`,
        )
      }
    }
  }
  await page.send('Emulation.setCPUThrottlingRate', { rate: 1 })
}

/** Pictures to look at, not to pass */
async function sheets(page) {
  await page.calm(true)
  await page.inject(ALL_SEEN)
  for (const [name, [width, height, phone], small, columns] of [
    ['escritorio', SIZES[0], 720, 3],
    ['celular', SIZES[1], 330, 6],
    ['acostado', SIZES[2], 620, 3],
  ]) {
    await page.size(width, height, phone)
    const shots = []
    for (const slugs of Object.values(TEAMS)) {
      await photo(page, slugs)
      shots.push(await page.picture(small))
    }
    await photo(page, TEAMS.usual.slice(0, 5))
    shots.push(await page.picture(small))
    await photo(page, ['snorlax'])
    shots.push(await page.picture(small))
    await page.sheetOf(`fotos-${name}`, shots, columns)

    const pages = []
    const put = (...teams) =>
      page.evaluate(
        `localStorage.setItem('${KEY}', JSON.stringify({ v: 1, teams: ${JSON.stringify(teams)} }))`,
      )
    await put()
    await page.open('/equipos')
    await page.wait(700)
    pages.push(await page.picture(small))
    await page.open('/equipos/nuevo')
    await page.wait(2500)
    pages.push(await page.picture(small))
    await put(
      { id: 'a', name: 'Los dragones de Juan', members: ['squirtle', 'psyduck', 'charizard'] },
      { id: 'b', name: 'B', members: TEAMS.usual },
      { id: 'c', name: 'Gigantes', members: TEAMS.giants },
    )
    await page.open('/equipos')
    await page.until(`document.querySelectorAll('.teams img').length === 15`)
    await page.wait(700)
    pages.push(await page.picture(small))
    await page.open('/equipos/a')
    await page.until(THERE(3), 40)
    await page.wait(500)
    pages.push(await page.picture(small))
    await page.click('.team-slot')
    await page.wait(400)
    pages.push(await page.picture(small))
    await page.press('Escape')
    await page.evaluate(
      `document.querySelector('#datos').scrollIntoView({ behavior: 'instant' }), 0`,
    )
    await page.wait(600)
    pages.push(await page.picture(small))
    await page.evaluate(
      `document.querySelector('.team-helpers').scrollIntoView({ behavior: 'instant' }), 0`,
    )
    await page.wait(400)
    pages.push(await page.picture(small))
    await page.open('/equipos/b?sumar=mew')
    await page.until(THERE(6), 40)
    await page.wait(300)
    pages.push(await page.picture(small))
    await page.inject(ALL_SEEN, NO_WEBGL)
    await page.open(link(TEAMS.giants))
    await page.wait(1500)
    pages.push(await page.picture(small))
    await page.inject(ALL_SEEN)
    await page.open('/')
    await page.wait(900)
    pages.push(await page.picture(small))
    await page.open('/pokemon/charizard')
    await page.until(`document.querySelector('.poke')?.dataset.phase === 'world'`, 30)
    await page.wait(700)
    pages.push(await page.picture(small))
    await page.sheetOf(`paginas-${name}`, pages, columns)
  }
  // The opening, with movement
  await page.calm(false)
  await page.size(...SIZES[1])
  await page.open(link(TEAMS.giants))
  const frames = []
  const from = Date.now()
  while (frames.length < 18) {
    while (Date.now() - from < frames.length * 450) await page.wait(10)
    frames.push(await page.picture(230))
  }
  await page.sheetOf('apertura-celular', frames, 9)
}

export default async (chrome) => {
  mkdirSync(OUT, { recursive: true })
  const page = driver(chrome, OUT)
  await page.inject()
  await page.size(1440, 860)
  await page.open('/')
  if (process.env.SHEETS) return sheets(page)
  if (process.env.SPEED) return speed(page)
  const parts = process.env.ONLY?.split(',') ?? Object.keys(PARTS)
  for (const part of parts) {
    const from = Date.now()
    try {
      await PARTS[part](page)
    } catch (error) {
      await page.shot(`check-failed-${part}`).catch(() => {})
      throw new Error(`${part}: ${error.message}`, { cause: error })
    }
    console.log(`${part}: well, ${Math.round((Date.now() - from) / 1000)} s`)
  }
}
