const PATHS = {
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm4.8 11.3L20 20',
  filters: 'M4 7h9m5 0h2M4 17h2m5 0h9M15.5 4.5v5m-7 5v5',
  close: 'm6 6 12 12M18 6 6 18',
  up: 'M12 19V5m-6 6 6-6 6 6',
  down: 'M12 5v14m-6-6 6 6 6-6',
  left: 'M19 12H5m6-6-6 6 6 6',
  right: 'M5 12h14m-6-6 6 6-6 6',
  sound: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Zm11.5-1a5 5 0 0 1 0 7m2.7-9.7a9 9 0 0 1 0 12.4',
  muted: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Zm12 .3 4.5 4.5m0-4.5L16 14.3',
  music:
    'M9 17.5V5.5l10-2v12M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm10-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  quiet: 'M9 17.5V9m0-3.5 10-2v9M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM4 4l16 16',
  play: 'M8 5.5v13l10.5-6.5L8 5.5Z',
  stop: 'M7 7h10v10H7V7Z',
  /** Somebody who speaks, and who does not */
  talk: 'M4 5h16v11h-8.5L7 20v-4H4V5Zm4.5 5.5v.01m3.5-.01v.01m3.5-.01v.01',
  hush: 'M4 5h16v11h-8.5L7 20v-4H4V5Zm5.5 3 5 5m0-5-5 5',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  shiny:
    'M10 4c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Zm8.5 10v5m-2.5-2.5h5',
  /** Somebody small and somebody big on the same ground */
  compare:
    'M6 13a1.8 1.8 0 1 0 0 3.6A1.8 1.8 0 0 0 6 13Zm-3 8a3 3 0 0 1 6 0M16 3.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM11.5 21v-3.5a4.5 4.5 0 0 1 9 0V21',
  swap: 'M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4',
  dice: 'M6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11A2.5 2.5 0 0 1 6.5 4Zm2 4.5v.01m7 0v.01M12 12v.01m-3.5 3.49v.01m7-.01v.01',
  child:
    'M12 2.8a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2ZM12 11v4.5m0 0L9.3 21m2.7-5.5 2.7 5.5M6 14.5l3-3.5h6l4-4',
  /** Three together, the middle one in front */
  team: 'M12 8.5a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2ZM7 21a5 5 0 0 1 10 0M5.5 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm13 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM2 15.5a3.7 3.7 0 0 1 4.5-3.6m11 0a3.7 3.7 0 0 1 4.5 3.6',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5',
  /** A house with somebody inside */
  home: 'M3.5 11.5 12 4l8.5 7.5M5.5 10v10h13V10M12 12.5a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z',
  share: 'M12 15V4M8 7.5l4-4 4 4M6 11H5v9h14v-9h-1',
}

export type IconName = keyof typeof PATHS

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
