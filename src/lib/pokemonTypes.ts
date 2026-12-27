export type PokemonTypeName =
  | 'normal'
  | 'fire'
  | 'water'
  | 'electric'
  | 'grass'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy'

interface TypeTheme {
  label: string
  color: string
  /** The colour as light in the dark room: readable as text there, and under dark ink */
  light: string
}

export const TYPE_THEME: Record<PokemonTypeName, TypeTheme> = {
  normal: {
    label: 'Normal',
    color: '#A8A77A',
    light: '#c9c6b0',
  },
  fire: {
    label: 'Fuego',
    color: '#EE8130',
    light: '#ff8a3c',
  },
  water: {
    label: 'Agua',
    color: '#6390F0',
    light: '#6cb4ff',
  },
  electric: {
    label: 'Eléctrico',
    color: '#F7D02C',
    light: '#ffd83d',
  },
  grass: {
    label: 'Planta',
    color: '#7AC74C',
    light: '#8fdc5c',
  },
  ice: {
    label: 'Hielo',
    color: '#96D9D6',
    light: '#8fe6e0',
  },
  fighting: {
    label: 'Lucha',
    color: '#C22E28',
    light: '#ff7a62',
  },
  poison: {
    label: 'Veneno',
    color: '#A33EA1',
    light: '#d07ae0',
  },
  ground: {
    label: 'Tierra',
    color: '#E2BF65',
    light: '#e8bd6a',
  },
  flying: {
    label: 'Volador',
    color: '#A98FF3',
    light: '#b9a6ff',
  },
  psychic: {
    label: 'Psíquico',
    color: '#F95587',
    light: '#ff7fa6',
  },
  bug: {
    label: 'Bicho',
    color: '#A6B91A',
    light: '#c3d63f',
  },
  rock: {
    label: 'Roca',
    color: '#B6A136',
    light: '#d3bd6b',
  },
  ghost: {
    label: 'Fantasma',
    color: '#735797',
    light: '#a98ae8',
  },
  dragon: {
    label: 'Dragón',
    color: '#6F35FC',
    light: '#9184ff',
  },
  dark: {
    label: 'Siniestro',
    color: '#705746',
    light: '#c29a80',
  },
  steel: {
    label: 'Acero',
    color: '#B7B7CE',
    light: '#bcc6dc',
  },
  fairy: {
    label: 'Hada',
    color: '#D685AD',
    light: '#ffa3d1',
  },
}

export const TYPE_ORDER = Object.keys(TYPE_THEME) as PokemonTypeName[]

export function getTypeTheme(type: string): TypeTheme {
  return TYPE_THEME[type as PokemonTypeName] ?? TYPE_THEME.normal
}
