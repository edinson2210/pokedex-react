/** Letters and digits only, without accents or case, to compare what people type. Keeps ♀ and ♂. */
export const fold = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9♀♂]/g, '')

export const dexNumber = (id: number) => String(id).padStart(4, '0')
