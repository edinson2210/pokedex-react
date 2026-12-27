import type { Quality } from './types'

export interface Device {
  /** CSS pixels of the shortest side of the screen */
  side: number
  cores: number
  /** Gigabytes, only some browsers tell */
  memory?: number
  gpu?: string
}

export function pickQuality({ side, cores, memory, gpu = '' }: Device): Quality {
  const weak = cores <= 4 || (memory !== undefined && memory <= 4)
  const software = /swiftshader|llvmpipe|software|basic render/i.test(gpu)
  return side < 600 || weak || software ? 'low' : 'high'
}

export const TOP_RATIO: Record<Quality, number> = { low: 1.75, high: 2 }

const STEPS = [1, 0.82, 0.68, 0.55]
/** Milliseconds per frame. The gap between both is what stops it from going up and down for ever. */
const SLOW = 23
const FAST = 18.5
const WINDOW = 1
const PATIENCE = 6

/**
 * Lowers the pixel ratio when frames are slow and tries to raise it again after a good while.
 * Each time raising it proves wrong, the next try takes twice as long. When fewer pixels do not
 * help, the limit is somewhere else (processor, battery saving at 30 fps), so it gives them back.
 */
export class PixelBudget {
  private step = 0
  private spent = 0
  private frames = 0
  private good = 0
  private patience = PATIENCE
  private raised = false
  private frozen = false
  /** Where the current run of drops began */
  private drop: { step: number; mean: number } | null = null

  get scale(): number {
    return STEPS[this.step]
  }

  /** Feed it every steady frame. Returns true when `scale` has changed. */
  sample(seconds: number): boolean {
    // A hidden tab or a debugger, not a slow frame
    if (this.frozen || seconds > 0.4) return false
    this.spent += seconds
    this.frames++
    if (this.spent < WINDOW) return false
    const mean = (this.spent / this.frames) * 1000
    const before = this.step
    this.judge(mean)
    this.spent = this.frames = 0
    return this.step !== before
  }

  private judge(mean: number): void {
    if (mean > SLOW) {
      this.good = 0
      if (this.raised) this.patience *= 2
      this.raised = false
      if (this.drop && this.step - this.drop.step >= 2 && mean > this.drop.mean * 0.9) {
        this.step = this.drop.step
        this.frozen = true
        return
      }
      this.drop ??= { step: this.step, mean }
      this.step = Math.min(STEPS.length - 1, this.step + 1)
      return
    }
    this.drop = null
    this.good = mean < FAST ? this.good + WINDOW : 0
    if (this.good >= this.patience && this.step > 0) {
      this.step--
      this.good = 0
      this.raised = true
    } else if (this.good >= PATIENCE) this.raised = false
  }
}
