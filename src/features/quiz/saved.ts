// The game in progress, kept by this tab: it survives a visit to the page of a Pokemon.
import { parseGame } from './game'
import type { Game } from './game'

const KEY = 'pokedex-quiz-game'

/** Without storage, only a reload loses the game */
let kept: Game | null = null

export function savedGame(known: ReadonlySet<number>): Game | null {
  try {
    return parseGame(sessionStorage.getItem(KEY), known) ?? kept
  } catch {
    return kept
  }
}

export function saveGame(game: Game) {
  kept = game
  try {
    sessionStorage.setItem(KEY, JSON.stringify(game))
  } catch {
    // Blocked or full
  }
}
