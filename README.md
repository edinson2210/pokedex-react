# Pokédex

Los 1025 Pokémon en una Pokédex holográfica. Elegís uno, el proyector lo escanea hasta darle color y se abre su mundo alrededor: un volcán, un mar, un cementerio, uno por cada tipo.

Sitio: https://pokedexedi.netlify.app

## Qué tiene

- **Lista**: los 1025 a la vez, con búsqueda por nombre o número, filtros que se combinan, orden por cualquier estadística y saltos por región. El estado queda en la dirección.
- **Registro**: los que todavía no escaneaste son siluetas. Al ver su mundo quedan registrados, a color.
- **Ficha 3D**: holograma, escaneo y mundo propio del tipo. Estadísticas, defensas, habilidades, evoluciones con sus condiciones, formas, movimientos, crianza, lugares y textos, en español.
- **Comparador**: dos Pokémon lado a lado en 3D, a escala real, en el mundo del primero. La cámara va del más chico al gigante, y abajo están los números y quién tiene ventaja por tipo.
- **Equipos**: hasta seis, parados juntos en 3D para la foto. Dice contra qué tipos es fuerte o débil y quién lo ayudaría. Cada uno se guarda con su nombre en el aparato y se comparte con un enlace.
- **Formas**: megas, Gigamax, regionales y demás, a mano en la primera pantalla. La mayoría en 3D. Los Gigamax crecen al abrirse su mundo, con sus nubes rojas girando encima.
- **Sonido**: al formarse el cuerpo suena su grito, y una voz grabada dice quién es y lee su descripción (las formas, solo su nombre). Si no hay grabación, habla la voz del teléfono, con los nombres en inglés escritos como suenan (`scripts/data/said.txt`).
- **Música**: un tema original por región, uno para el juego y otro para comparar y armar equipos, con sonido de consola clásica. La página los toca en el momento: no hay archivos de audio.
- **Ver en tu casa**: en celulares y tablets, el Pokémon aparece en el piso con la cámara, a tamaño real (los enormes, primero en miniatura). Android usa WebXR en Chrome; iPhone, su propio visor.
- **Sin modelo 3D**: las especies y formas que no tienen se proyectan con su imagen, y la ficha lo dice.
- **Sin conexión**: lo que ya viste queda guardado.

## Desarrollo

```bash
pnpm install
pnpm dev      # servidor local
pnpm test
pnpm lint
pnpm build
```

Los modelos que pintamos nosotros (`painted-models.json` y `public/models/painted`) los escribe `scripts/paint`. Las formas que modelamos nosotros con Blender (`forged-models.json` y `public/models/forged`) las hace `scripts/forge`. La app junta los cuatro libros en uno solo, por número de PokéAPI (`src/data/load.ts`).

Los datos y los modelos ya están en `public/`. Solo hace falta generarlos de nuevo para actualizarlos:

```bash
pnpm data     # public/data, desde los CSV de PokeAPI
pnpm models   # models.json, form-models.json y public/models (ver scripts/models/README.md)
```

La voz también está hecha, en `public/voices`. Para rehacerla, o grabar a alguien nuevo, con una clave de Fish Audio:

```bash
FISH_API_KEY=... node scripts/voice/record.mjs   # solo lo que falta; --redo 6 25 los repite
node scripts/voice/pack.mjs                      # las deja parejas de volumen
```

## Dónde está cada cosa

| Carpeta | Qué hay |
| --- | --- |
| `src/features/dex` | La lista |
| `src/features/pokemon` | La ficha |
| `src/features/compare` | El comparador |
| `src/features/teams` | Los equipos |
| `src/three` | El escenario 3D: proyector, holograma, apertura y calidad |
| `src/three/worlds` | Un archivo por mundo. `kit.ts` explica cómo hacer uno |
| `src/data` | Tipos y carga de los datos generados |
| `scripts` | Generadores de datos y modelos |

`/prototypes/stage/` en el servidor local muestra la escena sola, para trabajar en los mundos. `prototypes/checks` recorre la app cuadro por cuadro en Chrome; `forms.mjs`, `quiz.mjs`, `compare.mjs`, `teams.mjs`, `sound.mjs`, `still.mjs` y `ar.mjs` fallan solos si algo anda mal. Quién flota, quién es gigante y a quién se lo mide de largo está en `src/features/pokemon/bodies.ts`.

## Créditos

Pokémon y sus personajes pertenecen a Nintendo, Creatures y GAME FREAK. Es un sitio de fans, sin fines de lucro.
Datos e imágenes de [PokéAPI](https://pokeapi.co/). Modelos 3D del proyecto [Pokémon 3D API](https://github.com/Pokemon-3D-api/assets). Voz generada con [Fish Audio](https://fish.audio/).
