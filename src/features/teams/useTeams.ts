import { useSyncExternalStore } from 'react'
import { createTeams } from './teams'

/** The one keeper of the teams */
export const teams = createTeams(() => window.localStorage)

window.addEventListener('storage', ({ key }) => {
  // No key means that everything was cleared
  if (key === null || key.startsWith('pokedex-teams')) teams.sync()
})

export const useTeams = () => useSyncExternalStore(teams.subscribe, teams.read)
