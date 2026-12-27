# Pokedex 3D

Revive the published Pokedex as a fluid 3D experience using much more PokeAPI data. Branch `feat/pokedex-3d`; pushing `main` publishes to Netlify, so nothing merges without the owner's OK.

## Specs

- **S1** "No me decido entre mundos vivos y pokedex holografica. Puedes mostrarme como quedaría cads una oara decidir?" Both styles must be visible in real 3D with the same Pokemon.
- **S2** "quiero ahcerlo genial, si podemos en 3D, fluido y demás", first delivery chosen: "Lista y ficha 3D (recomendado)": "La base completa: lista rápida, transición, ficha 3D y datos nuevos; los extras vienen después".
- **S3** "con toda la información que nos da pokeapi".
- **S4** Extras after the base: "Comparador en 3D", "Armador de equipos", "¿Quién es ese Pokémon?", "Realidad aumentada".
- **S5** Style: "Combinemoslos por favor", over the proposal: "La Pokédex holográfica sería la entrada: elegís un Pokémon, aparece como holograma y se escanea hasta tomar color. Después se abre su mundo alrededor." and "Los 57 sin modelo 3D se proyectarían como imagen holográfica, así no parecen incompletos."
- **S6** Proposed and accepted list: "los 1025 cargados al instante, con búsqueda por nombre o número, filtros combinables y una transición continua hacia la ficha. La lista usaría imágenes y el 3D quedaría para el Pokémon elegido, así no se traba en celulares."
- **S7** Proposed and accepted data: "movimientos, evoluciones con sus condiciones, hábitat, captura, crianza, formas y descripciones en español."
- **S8** Defects to fix: Deoxys and Wormadam fail from the evolution chain, search stops at 60 without saying so, going back loses the place, a failed type request leaves skeletons for ever, primary type order lost.
- **S9** Models belong to Nintendo, Creatures and GAME FREAK: "Pondría los créditos visibles y nada de publicidad ni cobros."

- **S10** The list becomes a Pokedex, chosen by the owner ("Vamos con la 1 y 2") over this proposal: "Registro de descubiertos. Los Pokémon que todavía no abriste aparecen como siluetas, con su número. Al entrar a la ficha y escanearlo, queda registrado a color. Arriba dirías "Registrados: 23 de 1025". [...] Tendría un botón para mostrar todos a color." and "El aparato. La lista se ve dentro de la pantalla de una Pokédex roja, con su marco y su bisagra. La primera vez que entrás se abre la tapa. En el celular el marco sería muy fino, para no quitarle lugar a los Pokémon." At the start all are silhouettes. "Tampoco quiero cargarla mucho".
- **S11** Eyes and poses that look wrong in the models are corrected in our copies: "Los ojos de Charmander siguen igual"; Wartortle's tail hangs under its feet and it floats.

## Contract

`src/data/types.ts` (generated data) and `src/three/types.ts` (stage and worlds). Data comes from the PokeAPI CSV files at build time, never from the API at runtime. UI text in Spanish (rioplatense, voseo); code and docs in English; commits in Spanish without co-author, as in the existing history.

## Tasks

- [x] T1 (S1) Interactive prototype of both styles in `prototypes/look/`. Commit c1083f9.
- [x] T2 (S7, S8) Data generator: `scripts/data/`, `public/data/`. Worker.
- [x] T3 (S2, S5) Stage engine: projector, hologram, scan, world opening, picture fallback, quality levels, and the four prototype worlds ported. `src/three/`. Worker, parallel with T2.
- [x] T4 (S2) Model book: look at every model, exclude broken ones, facing, clips, compress heavy ones. `scripts/models/`, `public/data/models.json`, `public/models/`. After T2.
- [x] T5 (S5) The other fourteen worlds, one per type. After T3.
- [x] T6 (S2, S6, S8) List in the holographic style: instant, virtualised, search, combinable filters kept in the address, return to the same place. After T2.
- [x] T7 (S2, S5, S7, S9) Detail page over the stage with scroll and all the data, transition from the list, credits. After T3 and T6.
- [x] T10 (S10) The list as a Pokedex: register and device. Worker.
- [x] T11 (S11) Pass over the eyes and poses of all the models. Worker, parallel with T10.
- [x] T8 Offline caching, reduced motion, accessibility, phones, remove the prototype and dead code, ask to publish.
- [ ] T9 (S4) Extras, each planned on its own: `odd/tasks/quien-es.md` first, then comparator, team builder and AR.

## Log

- **L1** (owner) "Quiero retomar este proyecto, que está en este repo https://github.com/edinson2210/pokedex-react Y, si no estoy mal está en esta dirección https://pokedexedi.netlify.app/ Creo que podemos manipular y publicar netlify, mi cuenta está logueada en Chrome, no se si puedes por rest o que, ahora, en esta carpeta quiero clonar de nuevo este repo y ver que mejoras podemos hacerle, con toda la información que nos da pokeapi, quiero ahcerlo genial, si podemos en 3D, fluido y demás usando todo lo que hemos aprendido estos días.. Podemos hacerlo?"
- **L2** (owner) Style: "No me decido entre mundos vivos y pokedex holografica. Puedes mostrarme como quedaría cads una oara decidir? Siento que no rengo suficiente información". Start: "Lista y ficha 3D (recomendado)". Extras: all four.
- **L3** Models: Pokemon-3D-api/assets at a363e1b8e30102bdb8ec295f27644b867366aa8e through jsDelivr, 968/1025 species, 134 animated, CORS open.
- **L4** (owner) "Me encantó. Se que es un trabajo arduo, pero gracias por darme la opción de no tener que elegir entre ambos. Combinemoslos por favor"
- **L5** T2 checked by the parent: 1025 entries, no English fallbacks, place names partly hand-written (may differ from the official ones). 228 forms without their own PokeAPI id (Arceus types, Vivillon, Unown) are left out. Moves prefer a main game over Legends.
- **L6** T3 opening sequence 3.9 s, checked on contact sheets. One stage for the whole life of the app (each dispose leaves 11 small programs); canvas sized with CSS, 100lvh on phones. `frame`: x to the right, y down. `show()` never rejects.
- **L7** T4: 956 of 1025 species with a usable model, 111 with an idle clip, 141 posed, 130 shiny, 344 own copies (33 MB). About 90 still stand in T pose (no usable skeleton). Reasons in `scripts/models/decisions.json`.
- **L8** T6 checked on contact sheets. Left for T7: receive `dex-subject`, delete `OldDetail.tsx`. Left for T8: README, theme_color and Draco precache in vite.config.ts.
- **L9** T7 checked on contact sheets (first screen, sections, morph, phone). Previous and next replace the history entry, so back goes to the list. Not tried: Safari, a real phone. GPU programs grew from 35 to 76 over 40 different Pokemon: look at it in T8.
- **L10** T8, first part: old API client, hooks, components and framer-motion deleted; offline caches split (data, models, pictures, fonts) and pictures asked with CORS, because the hologram reads the same address as a texture; README rewritten. Left: worlds review, prototype removal, whole pass on the production build with the service worker, owner's phone.
- **L11** (owner) "El modelado 3D de Charmeleon no se ve bien, dus ojos específicamente" and "Hay un salto en el detalle, que entra con la forma de afuera, el holograma, luego salta y aparece el modelado 3D. Todo lo demás está bien la verdad. Alguna idea de como podemos mejorarlo más parecido a una PokeDex? Sobre todo en la lista no se. Tampoco quiero cargarla mucho pero el detalle, fuera de lo que te dije, está espectacular". Fixed: bigger iris in our copy (`iris` decision), and the picture of the list now arrives in colour and goes into the projector as light before the model comes out. The look of the list waits for the owner's choice.
- **L12** (owner) "Los ojos de Charmander siguen igual pero es cosa del modelado que usamos.. Modelar los 1025 pokemons sería imposible.. Algo mal que vi es cuando selecciono una evolución dentro del detalle de un pokemon porque lo pone arriba mientras el holograma desaparece. La 3 parecía interesante pero es verdad que para la idea de una Pokedex no queda tan bien.. Vamos con la 1 y 2". The evolution is fixed: the picture only flies in from the list (`prototypes/checks/evolve.mjs`).
- **L13** T5: the fourteen worlds checked on contact sheets. For T8: several shaders use `smoothstep` with its limits reversed, undefined in the GLSL spec.
- **L14** Native review of 13451c0..004b5c5 (reliability): approved, three non-blocking findings for T8: reversed `smoothstep` limits in the world shaders; `prototypes/checks/evolve.mjs` asserts nothing, so the arriving rule needs a real test; `quiet.sh` measures without warning when its wait expires (goes away with the prototypes).
- **L15** T11: 956 faces looked at, 78 species changed (eyes, tails, poses), 397 copies, 37 MB; still wrong: 329, 442, 343, 893, 758. T10: register and device checked on contact sheets. Our models are asked with `?v=<bytes>`, so corrected ones reach whoever had the old ones.
- **L16** T8: `smoothstep` limits fixed with a test, prototypes removed, `prototypes/checks/evolve.mjs` fails by itself, and `offline.mjs` opens the list and a seen Pokemon with the server off. Built site tried in Safari on the iPhone 17e simulator: list, hologram, world, register. Left: the owner's OK to publish (merge to main publishes on Netlify).
- **L17** (owner) "No lo pude ver en el teléfono pero si en la Mac. Publicalo y vamos con lo siguiente". Merged to main as 86d657b and pushed.
- **L18** (owner) "En el celular cuando hago scroll el movimiento del pokemon, aue se ve entre secciones, se detiene. Además en el celular no puedo mover sl pokemon, osea rotarlo, de arriba a abajo, solo hacia los lados." The windows were observed before the data brought them, so the pause never ended (`prototypes/checks/windows.mjs` reproduces it on the published site). A drag that starts sideways now also tilts; one that starts up or down still scrolls.
