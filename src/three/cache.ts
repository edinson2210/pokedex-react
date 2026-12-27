interface Entry<T> {
  coming: Promise<T>
  /** Set once it has arrived */
  loaded?: { value: T }
}

/** Keeps the last few heavy things and disposes what leaves, unless it is in use. */
export class Cache<T> {
  private readonly entries = new Map<string, Entry<T>>()
  private readonly limit: number
  private readonly dispose: (value: T) => void

  constructor(limit: number, dispose: (value: T) => void) {
    this.limit = limit
    this.dispose = dispose
  }

  get(key: string, load: () => Promise<T>): Promise<T> {
    const known = this.entries.get(key)
    if (known) {
      this.entries.delete(key)
      this.entries.set(key, known)
      return known.coming
    }
    const entry: Entry<T> = { coming: load() }
    this.entries.set(key, entry)
    entry.coming.then(
      (value) => {
        // It may have been dropped while it was loading
        if (this.entries.get(key) === entry) entry.loaded = { value }
        else this.dispose(value)
      },
      () => {
        // A failure is not remembered: the next try starts again
        if (this.entries.get(key) === entry) this.entries.delete(key)
      },
    )
    return entry.coming
  }

  /** Drops the oldest ones over the limit. `busy` keys stay whatever their age. */
  trim(busy: ReadonlySet<string>): void {
    for (const [key, entry] of [...this.entries]) {
      if (this.entries.size <= this.limit) return
      if (!busy.has(key)) this.drop(key, entry)
    }
  }

  /** At once, not in a promise: the renderer that owns the memory is usually the next to go */
  clear(): void {
    for (const [key, entry] of [...this.entries]) this.drop(key, entry)
  }

  private drop(key: string, { loaded }: Entry<T>): void {
    this.entries.delete(key)
    if (loaded) this.dispose(loaded.value)
  }
}
