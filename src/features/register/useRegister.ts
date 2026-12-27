import { useSyncExternalStore } from 'react'
import { createRegister } from './register'

/** The one register of the app */
export const register = createRegister(() => window.localStorage)

window.addEventListener('storage', ({ key }) => {
  // No key means that everything was cleared
  if (key === null || key.startsWith('pokedex-')) register.sync()
})

export const useRegister = () => useSyncExternalStore(register.subscribe, register.read)
