# Pokédex

Los 1025 Pokémon en una Pokédex holográfica. Elegís uno, el proyector lo escanea hasta darle color y se abre su mundo alrededor: un volcán, un mar, un cementerio, uno por cada tipo.

Sitio: https://pokedexedi.netlify.app

## Qué tiene

- **Lista**: los 1025 a la vez, con búsqueda por nombre o número, filtros que se combinan, orden por cualquier estadística y saltos por región. El estado queda en la dirección.
- **Registro**: los que todavía no escaneaste son siluetas. Al ver su mundo quedan registrados, a color.
- **Ficha 3D**: holograma, escaneo y mundo propio del tipo. Estadísticas, defensas, habilidades, evoluciones con sus condiciones, formas, movimientos, crianza, lugares y textos, en español.
- **Sin modelo 3D**: unas 70 especies se proyectan con su imagen.
- **Sin conexión**: lo que ya viste queda guardado.

## Desarrollo

```bash
pnpm install
pnpm dev      # servidor local
pnpm test
pnpm lint
pnpm build
```

Los datos y los modelos ya están en `public/`. Solo hace falta generarlos de nuevo para actualizarlos:

```bash
pnpm data     # public/data, desde los CSV de PokeAPI
pnpm models   # public/data/models.json y public/models (ver scripts/models/README.md)
```

## Dónde está cada cosa

| Carpeta | Qué hay |
| --- | --- |
| `src/features/dex` | La lista |
| `src/features/pokemon` | La ficha |
| `src/three` | El escenario 3D: proyector, holograma, apertura y calidad |
| `src/three/worlds` | Un archivo por mundo. `kit.ts` explica cómo hacer uno |
| `src/data` | Tipos y carga de los datos generados |
| `scripts` | Generadores de datos y modelos |

`/prototypes/stage/` en el servidor local muestra la escena sola, para trabajar en los mundos. `prototypes/checks` recorre la app cuadro por cuadro en Chrome.

## Créditos

Pokémon y sus personajes pertenecen a Nintendo, Creatures y GAME FREAK. Es un sitio de fans, sin fines de lucro.
Datos e imágenes de [PokéAPI](https://pokeapi.co/). Modelos 3D del proyecto [Pokémon 3D API](https://github.com/Pokemon-3D-api/assets).
