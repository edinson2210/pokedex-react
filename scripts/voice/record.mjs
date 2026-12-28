// Records the voice of the Pokedex, once, with Fish Audio: scripts/voice/raw/<id>.mp3, out of git.
//   FISH_API_KEY=... node scripts/voice/record.mjs [--workers 20] [--redo 6 25]
// It can be stopped and started again. Then pack.mjs leaves them ready in public/voices.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { readLines } from './lines.mjs'

const VOICE = '1e35c6f4f46443e69968494c892d6136'
const RAW = fileURLToPath(new URL('raw/', import.meta.url))
const TAKES = 3
const key = process.env.FISH_API_KEY
if (!key) throw new Error('FISH_API_KEY is missing')

const { values, positionals } = parseArgs({
  options: { workers: { type: 'string', default: '20' }, redo: { type: 'boolean' } },
  allowPositionals: true,
})
const redo = new Set(values.redo ? positionals.map(Number) : [])
const pathOf = (id) => `${RAW}${id}.mp3`
const rest = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Seconds of the voice, or 0 when it is not an audio */
function secondsOf(path) {
  try {
    const args = ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]
    return Number(execFileSync('ffprobe', args)) || 0
  } catch {
    return 0
  }
}
/** Too short or too long for its letters: it cut the words, or invented some */
function isOdd(seconds, text) {
  const letters = text.match(/[\p{L}\d]/gu).length
  return seconds < 0.045 * letters + 0.15 || seconds > 0.11 * letters + 2.2
}

async function ask(text) {
  for (let pause = 5; ; pause = Math.min(120, pause * 2)) {
    let status = 0
    try {
      const response = await fetch('https://api.fish.audio/v1/tts', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          model: 's3-pro-free',
        },
        body: JSON.stringify({ text, reference_id: VOICE, format: 'mp3', mp3_bitrate: 128 }),
        signal: AbortSignal.timeout(240_000),
      })
      if (response.ok) return Buffer.from(await response.arrayBuffer())
      status = response.status
    } catch {
      // The network: another try
    }
    if (status >= 400 && status < 500 && ![408, 425, 429].includes(status)) {
      throw new Error(`The service refuses: ${status}`)
    }
    await rest(pause * 1000 * (1 + Math.random() / 3))
  }
}

mkdirSync(RAW, { recursive: true })
const lines = readLines()
const todo = lines.filter(({ id }) => redo.has(id) || !existsSync(pathOf(id)))
let done = lines.length - todo.length
const odd = []
console.log(`${lines.length} lines, ${todo.length} to go`)

async function work() {
  for (let line = todo.shift(); line; line = todo.shift()) {
    const part = `${pathOf(line.id)}.part`
    let seconds = 0
    for (let take = 1; take <= TAKES; take++) {
      writeFileSync(part, await ask(line.text))
      seconds = secondsOf(part)
      if (seconds && !isOdd(seconds, line.text)) break
      if (take === TAKES) odd.push(line.id)
    }
    if (seconds) renameSync(part, pathOf(line.id))
    if (++done % 25 === 0) console.log(`${done}/${lines.length}`)
  }
}
await Promise.all(Array.from({ length: Number(values.workers) }, work))
console.log(`Recorded. To be heard, for their length: ${odd.join(' ') || 'none'}`)
