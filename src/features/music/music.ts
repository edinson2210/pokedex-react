// The music of the place where one is. Quiet, and quieter while a cry or the voice sounds.
import { useEffect, useSyncExternalStore } from 'react'
import { audio } from '../../lib/audio'
import { createSwitch } from '../../lib/switch'
import type { Playing } from './console'
import type { Theme } from './songs'

const VOLUME = 0.15
/** Share of it that is left while somebody talks */
const UNDER = 0.2
/** Seconds written in advance: drawing somebody in 3D can keep the page busy for a while */
const AHEAD = 2.5
const TICK = 400

export const musicOn = createSwitch('pokedex-music', () => window.localStorage)
export const useMusicOn = () => useSyncExternalStore(musicOn.subscribe, musicOn.read)

let wanted: Theme | null = null
let current: { theme: Theme; playing: Playing; next: number; when: number; timer: number } | null =
  null
let volume: GainNode | null = null
/** Bar where each one was left: coming back goes on from there */
const left = new Map<Theme, number>()
/** The players come when there is something to play */
let loading: Promise<[typeof import('./console'), typeof import('./songs')]> | null = null

function stop() {
  if (!current) return
  const { theme, playing, next, when, timer } = current
  current = null
  window.clearInterval(timer)
  const now = audio.running()?.currentTime ?? when
  const heard = next - Math.ceil(Math.max(0, when - now) / playing.bar)
  left.set(theme, ((heard % playing.bars) + playing.bars) % playing.bars)
  playing.stop()
}

function write(context: AudioContext) {
  if (!current) return
  const { playing } = current
  // The page was busy for longer than what was written
  if (current.when < context.currentTime) current.when = context.currentTime + 0.1
  while (current.when < context.currentTime + AHEAD) {
    playing.schedule(current.next, current.when)
    current.next = (current.next + 1) % playing.bars
    current.when += playing.bar
  }
}

async function refresh() {
  const context = audio.running()
  const theme = musicOn.read() && !document.hidden && context ? wanted : null
  volume?.gain.setTargetAtTime(
    audio.talking() ? VOLUME * UNDER : VOLUME,
    volume.context.currentTime,
    audio.talking() ? 0.06 : 0.5,
  )
  if (theme === (current?.theme ?? null)) return
  stop()
  if (theme === null || !context) return
  loading ??= Promise.all([import('./console'), import('./songs')])
  try {
    const [{ playOn }, { songOf }] = await loading
    // Somebody else came meanwhile, or it was turned off
    if (current || wanted !== theme || !musicOn.read() || document.hidden) return
    if (!volume) {
      volume = context.createGain()
      volume.gain.value = audio.talking() ? VOLUME * UNDER : VOLUME
      volume.connect(context.destination)
    }
    const playing = playOn(context, songOf(theme), volume)
    const timer = window.setInterval(() => write(context), TICK)
    // After the last breath of the one before
    current = { theme, playing, next: left.get(theme) ?? 0, when: context.currentTime + 0.4, timer }
    write(context)
  } catch {
    // Without connection the first time: another try with the next change
    loading = null
  }
}

let listening = false
function listen() {
  if (listening) return
  listening = true
  const again = () => void refresh()
  audio.subscribe(again)
  musicOn.subscribe(again)
  document.addEventListener('visibilitychange', again)
}

/** What the page sounds like. Null leaves what was sounding. */
export function useMusic(theme: Theme | null) {
  useEffect(() => {
    if (theme === null) return
    listen()
    wanted = theme
    void refresh()
  }, [theme])
}
