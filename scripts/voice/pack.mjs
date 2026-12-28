// From the recordings to what the app plays: public/voices/<id>.mp3, one channel, without silences
// at the ends and all of them as loud. The service leaves them very low.
//   node scripts/voice/pack.mjs [id ...]
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { readLines } from './lines.mjs'

const run = promisify(execFile)
const at = (path) => fileURLToPath(new URL(path, import.meta.url))
const OUT = at('../../public/voices/')
/** LUFS. The cries of the app are around -20. */
const LOUD = -16
const EDGES =
  'silenceremove=start_periods=1:start_threshold=-55dB,areverse,' +
  'silenceremove=start_periods=1:start_threshold=-55dB,areverse'

async function loudness(path, before = 'anull') {
  const measure = `${before},loudnorm=print_format=json`
  const { stderr } = await run('ffmpeg', [
    '-nostats',
    '-i',
    path,
    '-af',
    measure,
    '-f',
    'null',
    '-',
  ])
  return Number(/"input_i" : "(.*?)"/.exec(stderr)[1])
}

mkdirSync(OUT, { recursive: true })
const asked = new Set(process.argv.slice(2).map(Number))
const todo = readLines().filter(({ id }) => !asked.size || asked.has(id))
const missing = []
const odd = []
let bytes = 0
let count = 0

async function work() {
  for (let line = todo.shift(); line; line = todo.shift()) {
    const raw = at(`raw/${line.id}.mp3`)
    if (!existsSync(raw)) {
      missing.push(line.id)
      continue
    }
    const out = `${OUT}${line.id}.mp3`
    const gain = LOUD - (await loudness(raw, EDGES))
    // The limiter rounds the few peaks that would not fit
    const filter = `${EDGES},volume=${gain}dB,alimiter=limit=0.8:level=0,apad=pad_dur=0.05`
    const code = ['-ac', '1', '-ar', '44100', '-b:a', '48k', '-map_metadata', '-1']
    await run('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af', filter, ...code, out])
    const heard = await loudness(out)
    if (!(Math.abs(heard - LOUD) < 2)) odd.push(`${line.id} (${heard})`)
    bytes += statSync(out).size
    count++
  }
}
await Promise.all(Array.from({ length: 8 }, work))
console.log(`${count} voices, ${(bytes / 1e6).toFixed(1)} MB`)
console.log(`Missing: ${missing.join(' ') || 'none'}. Not as loud: ${odd.join(' ') || 'none'}`)
