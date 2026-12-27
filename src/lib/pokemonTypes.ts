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
  gradient: string
}

export const TYPE_THEME: Record<PokemonTypeName, TypeTheme> = {
  normal: {
    label: 'Normal',
    color: '#A8A77A',
    light: '#c9c6b0',
    gradient: 'from-[#A8A77A] to-[#c6c6a7]',
  },
  fire: {
    label: 'Fuego',
    color: '#EE8130',
    light: '#ff8a3c',
    gradient: 'from-[#EE8130] to-[#f5ac78]',
  },
  water: {
    label: 'Agua',
    color: '#6390F0',
    light: '#6cb4ff',
    gradient: 'from-[#6390F0] to-[#98d8d8]',
  },
  electric: {
    label: 'Eléctrico',
    color: '#F7D02C',
    light: '#ffd83d',
    gradient: 'from-[#F7D02C] to-[#fae078]',
  },
  grass: {
    label: 'Planta',
    color: '#7AC74C',
    light: '#8fdc5c',
    gradient: 'from-[#7AC74C] to-[#a7db8d]',
  },
  ice: {
    label: 'Hielo',
    color: '#96D9D6',
    light: '#8fe6e0',
    gradient: 'from-[#96D9D6] to-[#bce6e6]',
  },
  fighting: {
    label: 'Lucha',
    color: '#C22E28',
    light: '#ff7a62',
    gradient: 'from-[#C22E28] to-[#d67873]',
  },
  poison: {
    label: 'Veneno',
    color: '#A33EA1',
    light: '#d07ae0',
    gradient: 'from-[#A33EA1] to-[#c183c1]',
  },
  ground: {
    label: 'Tierra',
    color: '#E2BF65',
    light: '#e8bd6a',
    gradient: 'from-[#E2BF65] to-[#ebd69d]',
  },
  flying: {
    label: 'Volador',
    color: '#A98FF3',
    light: '#b9a6ff',
    gradient: 'from-[#A98FF3] to-[#c6b7f5]',
  },
  psychic: {
    label: 'Psíquico',
    color: '#F95587',
    light: '#ff7fa6',
    gradient: 'from-[#F95587] to-[#fa92b2]',
  },
  bug: {
    label: 'Bicho',
    color: '#A6B91A',
    light: '#c3d63f',
    gradient: 'from-[#A6B91A] to-[#c6d16e]',
  },
  rock: {
    label: 'Roca',
    color: '#B6A136',
    light: '#d3bd6b',
    gradient: 'from-[#B6A136] to-[#d1c17d]',
  },
  ghost: {
    label: 'Fantasma',
    color: '#735797',
    light: '#a98ae8',
    gradient: 'from-[#735797] to-[#a292bc]',
  },
  dragon: {
    label: 'Dragón',
    color: '#6F35FC',
    light: '#9184ff',
    gradient: 'from-[#6F35FC] to-[#a27dfa]',
  },
  dark: {
    label: 'Siniestro',
    color: '#705746',
    light: '#c29a80',
    gradient: 'from-[#705746] to-[#a29288]',
  },
  steel: {
    label: 'Acero',
    color: '#B7B7CE',
    light: '#bcc6dc',
    gradient: 'from-[#B7B7CE] to-[#d1d1e0]',
  },
  fairy: {
    label: 'Hada',
    color: '#D685AD',
    light: '#ffa3d1',
    gradient: 'from-[#D685AD] to-[#f4bdc9]',
  },
}

export const TYPE_ORDER = Object.keys(TYPE_THEME) as PokemonTypeName[]

export function getTypeTheme(type: string): TypeTheme {
  return TYPE_THEME[type as PokemonTypeName] ?? TYPE_THEME.normal
}
