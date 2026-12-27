/** Milliseconds without a sign after which something is not going to come */
export const QUIET = 20_000

export class Stalled extends Error {
  override readonly name = 'Stalled'
}

/**
 * A connection that stops halfway never fails by itself, so whoever waits for it would wait for
 * ever. This one fails after `quiet` without a sign. `work` calls `alive` every time that something
 * arrives: a slow connection that goes on has all the time it needs.
 */
export function patiently<T>(
  work: (alive: () => void) => Promise<T>,
  /** To stop what is not going to be used */
  stop?: () => void,
  quiet = QUIET,
): Promise<T> {
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>
    let over = false
    const alive = () => {
      clearTimeout(timer)
      if (over) return
      timer = setTimeout(() => {
        over = true
        reject(new Stalled(`Nothing arrived in ${quiet / 1000} s`))
        stop?.()
      }, quiet)
    }
    alive()
    work(alive)
      .then(resolve, reject)
      .finally(() => {
        over = true
        clearTimeout(timer)
      })
  })
}
