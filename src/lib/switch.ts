type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

/** Something on until it is turned off. The storage comes from a function: naming it can throw. */
export function createSwitch(key: string, storage: () => Storage) {
  const listeners = new Set<() => void>()
  let on = true
  try {
    on = storage().getItem(key) !== 'off'
  } catch {
    // Blocked: it lasts the visit
  }
  return {
    read: () => on,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    set(next: boolean) {
      on = next
      try {
        storage().setItem(key, next ? 'on' : 'off')
      } catch {
        // Blocked or full
      }
      for (const listener of listeners) listener()
    },
  }
}
