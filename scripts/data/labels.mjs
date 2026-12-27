// Spanish for what the CSV files leave without it, or say in a way that reads badly.

export const HABITATS = {
  cave: 'Cueva',
  forest: 'Bosque',
  grassland: 'Pradera',
  mountain: 'Montaña',
  rare: 'Paradero especial',
  'rough-terrain': 'Terreno agreste',
  sea: 'Mar',
  urban: 'Ciudad',
  'waters-edge': 'Orilla del agua',
}

export const GROWTH = {
  slow: 'Lento',
  medium: 'Medio',
  fast: 'Rápido',
  'medium-slow': 'Parabólico',
  'slow-then-very-fast': 'Errático',
  'fast-then-very-slow': 'Fluctuante',
}

export const REGIONS = {
  kanto: 'Kanto',
  johto: 'Johto',
  hoenn: 'Hoenn',
  sinnoh: 'Sinnoh',
  unova: 'Teselia',
  kalos: 'Kalos',
  alola: 'Alola',
  galar: 'Galar',
  hisui: 'Hisui',
  paldea: 'Paldea',
}

/** Games that are told together, by version group */
export const GAMES = {
  'red-blue': 'Rojo y Azul',
  yellow: 'Amarillo',
  'gold-silver': 'Oro y Plata',
  crystal: 'Cristal',
  'ruby-sapphire': 'Rubí y Zafiro',
  emerald: 'Esmeralda',
  'firered-leafgreen': 'Rojo Fuego y Verde Hoja',
  'diamond-pearl': 'Diamante y Perla',
  platinum: 'Platino',
  'heartgold-soulsilver': 'Oro HeartGold y Plata SoulSilver',
  'black-white': 'Negro y Blanco',
  colosseum: 'Colosseum',
  xd: 'XD',
  'black-2-white-2': 'Negro 2 y Blanco 2',
  'x-y': 'X e Y',
  'omega-ruby-alpha-sapphire': 'Rubí Omega y Zafiro Alfa',
  'sun-moon': 'Sol y Luna',
  'ultra-sun-ultra-moon': 'Ultrasol y Ultraluna',
  'lets-go-pikachu-lets-go-eevee': 'Let’s Go, Pikachu! y Let’s Go, Eevee!',
  'sword-shield': 'Espada y Escudo',
  'the-isle-of-armor': 'La isla de la armadura',
  'the-crown-tundra': 'Las nieves de la corona',
  'brilliant-diamond-shining-pearl': 'Diamante Brillante y Perla Reluciente',
  'legends-arceus': 'Leyendas: Arceus',
  'scarlet-violet': 'Escarlata y Púrpura',
  'the-teal-mask': 'La máscara turquesa',
  'the-indigo-disk': 'El disco índigo',
  'legends-za': 'Leyendas: Z-A',
  'mega-dimension': 'Megadimensión',
}

/** Names the CSV shortens to fit the bag of the games */
export const ITEMS = { 'metal-coat': 'Revestimiento metálico' }

/** By form identifier, for the forms without a Spanish name */
export const FORMS = {
  hisui: 'Forma de Hisui',
  paldea: 'Forma de Paldea',
  'paldea-combat-breed': 'Forma de Paldea (variedad combatiente)',
  'paldea-blaze-breed': 'Forma de Paldea (variedad ardiente)',
  'paldea-aqua-breed': 'Forma de Paldea (variedad acuática)',
  origin: 'Forma Origen',
  therian: 'Forma Tótem',
  female: 'Hembra',
  'white-striped': 'Forma Raya Blanca',
  'two-segment': 'Forma Binodular',
  'three-segment': 'Forma Trinodular',
  hero: 'Forma Heroica',
  'family-of-four': 'Familia de Cuatro',
  'family-of-three': 'Familia de Tres',
  droopy: 'Forma Lánguida',
  stretchy: 'Forma Estirada',
  'blue-plumage': 'Plumaje Azul',
  'yellow-plumage': 'Plumaje Amarillo',
  'white-plumage': 'Plumaje Blanco',
  roaming: 'Forma Andante',
  cosplay: 'Pikachu Coqueta',
  'rock-star': 'Pikachu Roquera',
  belle: 'Pikachu Aristócrata',
  'pop-star': 'Pikachu Superstar',
  phd: 'Pikachu Erudita',
  libre: 'Pikachu Enmascarada',
}

/** Forms whose name needs more than the rules of formName() */
export const SPECIAL_FORMS = {
  'urshifu-single-strike-gmax': 'Urshifu Gigamax (Estilo Brusco)',
  'urshifu-rapid-strike-gmax': 'Urshifu Gigamax (Estilo Fluido)',
  'toxtricity-amped-gmax': 'Toxtricity Gigamax',
  'magearna-original-mega': 'Mega-Magearna (Color Vetusto)',
  'meowstic-male-mega': 'Mega-Meowstic (macho)',
  'meowstic-female-mega': 'Mega-Meowstic (hembra)',
  'tatsugiri-curly-mega': 'Mega-Tatsugiri (Forma Curvada)',
  'tatsugiri-droopy-mega': 'Mega-Tatsugiri (Forma Lánguida)',
  'tatsugiri-stretchy-mega': 'Mega-Tatsugiri (Forma Estirada)',
  'darmanitan-galar-zen': 'Modo Daruma de Galar',
}

/** Too new for the CSV: translated by hand from its English text */
export const ABILITIES = {
  308: {
    text: 'Sus movimientos de contacto alcanzan incluso a quien se está protegiendo, con un cuarto del daño.',
  },
  309: {
    text: 'Sus movimientos de tipo Normal pasan a ser de tipo Dragón y su potencia aumenta un 20 %.',
  },
  310: { text: 'Usa sus movimientos como si hiciera un sol abrasador, sea cual sea el tiempo.' },
  311: { text: 'Quema a quien le haga daño con un movimiento.' },
  312: {
    text: 'Flota sobre el suelo, así que es inmune a los movimientos de tipo Tierra. Si debilita a un rival, sube un nivel su característica más alta.',
  },
  313: { text: 'Aumenta un 50 % la potencia de sus movimientos de tipo Fuego.' },
  314: { text: 'Recibe la mitad del daño de los movimientos de contacto.' },
  315: { name: 'Orden Especial', text: 'Al entrar en combate, su Ataque Especial sube un nivel.' },
}

/**
 * Forms that change nothing worth showing: copies for one battle or one game, with the same types,
 * stats and look as another form.
 */
const TECHNICAL_FORMS = [
  /-totem\b/,
  /-battle-bond$/,
  /-power-construct$/,
  /-own-tempo$/,
  /-starter$/,
  /-meteor$/,
  /-low-key-gmax$/,
  /^koraidon-/,
  /^miraidon-/,
]

export const isTechnicalForm = (slug) => TECHNICAL_FORMS.some((pattern) => pattern.test(slug))
