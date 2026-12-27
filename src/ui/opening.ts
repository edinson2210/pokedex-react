const KEY = 'pokedex-lid'

/** Whether this is the first visit ever and it can show the lid. Remembers that it happened. */
export function opensLid(
  storage: () => Pick<Storage, 'getItem' | 'setItem'>,
  able: boolean,
): boolean {
  try {
    if (storage().getItem(KEY) !== null) return false
    storage().setItem(KEY, 'open')
    return able
  } catch {
    return false
  }
}
