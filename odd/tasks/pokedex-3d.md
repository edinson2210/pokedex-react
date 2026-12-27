# Pokedex 3D

Revive the published Pokedex as a fluid 3D experience using much more PokeAPI data. Branch `feat/pokedex-3d`; pushing `main` publishes to Netlify, so nothing merges without the owner's OK.

## Specs

- **S1** "No me decido entre mundos vivos y pokedex holografica. Puedes mostrarme como quedaría cads una oara decidir?" Both styles must be visible in real 3D with the same Pokemon.
- **S2** "quiero ahcerlo genial, si podemos en 3D, fluido y demás", first delivery chosen: "Lista y ficha 3D (recomendado)": "La base completa: lista rápida, transición, ficha 3D y datos nuevos; los extras vienen después".
- **S3** "con toda la información que nos da pokeapi".
- **S4** Extras after the base: "Comparador en 3D", "Armador de equipos", "¿Quién es ese Pokémon?", "Realidad aumentada".

## Tasks

- [ ] T1 (S1) Interactive prototype of both styles in `prototypes/look/`; owner picks one. Inline.
- [ ] T2 (S2, S3) Plan and build list and 3D detail in the chosen style. Split after T1.
- [ ] T3 (S4) Extras. Planned after T2.

## Log

- **L1** (owner) "Quiero retomar este proyecto, que está en este repo https://github.com/edinson2210/pokedex-react Y, si no estoy mal está en esta dirección https://pokedexedi.netlify.app/ Creo que podemos manipular y publicar netlify, mi cuenta está logueada en Chrome, no se si puedes por rest o que, ahora, en esta carpeta quiero clonar de nuevo este repo y ver que mejoras podemos hacerle, con toda la información que nos da pokeapi, quiero ahcerlo genial, si podemos en 3D, fluido y demás usando todo lo que hemos aprendido estos días.. Podemos hacerlo?"
- **L2** (owner) Style: "No me decido entre mundos vivos y pokedex holografica. Puedes mostrarme como quedaría cads una oara decidir? Siento que no rengo suficiente información". Start: "Lista y ficha 3D (recomendado)". Extras: all four.
- **L3** Models: Pokemon-3D-api/assets at a363e1b8e30102bdb8ec295f27644b867366aa8e through jsDelivr, 968/1025 species, 134 animated, CORS open.
