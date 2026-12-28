// Listens to the songs without a speaker: node prototypes/stage/shoot.mjs run prototypes/checks/songs.mjs
// STAGE_URL says where the app is. OUT is a folder where to leave them as WAV, one turn of each.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const SITE = process.env.STAGE_URL ?? 'http://localhost:5199'
const THEMES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'game', 'home']

export default async function ({ evaluate, send, until }) {
  await send('Page.navigate', { url: `${SITE}/equipos` })
  await until(`!!document.querySelector('main')`)
  const levels = []
  for (const theme of THEMES) {
    const { seconds, ...heard } = await evaluate(`(async () => {
      const [{ playOn }, { songOf }] = await Promise.all([
        import('/src/features/music/console.ts'), import('/src/features/music/songs.ts')])
      const song = songOf(${JSON.stringify(theme)})
      const long = (song.bars.trim().split('\\n').length * song.beats * 60) / song.tempo
      const context = new OfflineAudioContext(2, Math.ceil(long * 44100), 44100)
      const playing = playOn(context, song, context.destination)
      for (let i = 0; i < playing.bars; i++) playing.schedule(i, i * playing.bar)
      const sound = await context.startRendering()
      const [left, right] = [sound.getChannelData(0), sound.getChannelData(1)]
      let peak = 0, sum = 0, step = 0, silent = 0, part = 0
      for (let i = 0; i < left.length; i++) {
        peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
        sum += left[i] ** 2
        part += left[i] ** 2
        if (i % 22050 === 22049) { if (part / 22050 < 1e-5) silent++; part = 0 }
      }
      window.pcm = new Int16Array(left.length * 2)
      for (let i = 0; i < left.length; i++) {
        window.pcm[2 * i] = left[i] * 20000
        window.pcm[2 * i + 1] = right[i] * 20000
      }
      return { seconds: long, peak, level: 10 * Math.log10(sum / left.length), silent }
    })()`)
    console.log(theme, `${seconds.toFixed(0)} s`, JSON.stringify(heard))
    if (heard.peak > 1.6 || heard.silent) throw new Error(`${theme} is too loud, or stops`)
    levels.push(heard.level)
    if (!process.env.OUT) continue
    mkdirSync(process.env.OUT, { recursive: true })
    const text = await evaluate(`(() => {
      const bytes = new Uint8Array(window.pcm.buffer)
      let text = ''
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
      return btoa(text)
    })()`)
    const data = Buffer.from(text, 'base64')
    const head = Buffer.alloc(44)
    head.write('RIFF', 0)
    head.writeUInt32LE(36 + data.length, 4)
    head.write('WAVEfmt ', 8)
    head.writeUInt32LE(16, 16)
    head.writeUInt16LE(1, 20)
    head.writeUInt16LE(2, 22)
    head.writeUInt32LE(44100, 24)
    head.writeUInt32LE(44100 * 4, 28)
    head.writeUInt16LE(4, 32)
    head.writeUInt16LE(16, 34)
    head.write('data', 36)
    head.writeUInt32LE(data.length, 40)
    writeFileSync(join(process.env.OUT, `${theme}.wav`), Buffer.concat([head, data]))
  }
  const spread = Math.max(...levels) - Math.min(...levels)
  if (spread > 4) throw new Error(`Some are louder than others: ${spread.toFixed(1)} dB`)
  console.log('right:', THEMES.length, 'songs')
}
