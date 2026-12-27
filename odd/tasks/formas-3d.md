# Forms in 3D

Megas, gigamax, regional and other forms in 3D, and the species that have no model. Personal use: the owner's children learn about all the Pokemon. Branch `feat/formas-3d` (worktree `../pokedex-fix`); ask before merging to main, which publishes.

## Specs

- **S1** "por ejemplo los gigamax faltan como modelos 3D. Cierto? Podríamos generar nosotros los que falten? Para que los niños puedan verlos todos?"
- **S2** Accepted plan: "Conectar los que ya existen: serían unas 110 formas en 3D, girables y con su mundo."
- **S3** Accepted plan: "Hacer una prueba con tres Gigamax que faltan: Gengar, Snorlax y Eevee. Los comparás con su imagen y decidís si valen la pena." The owner decides on the rest after seeing them.
- **S4** The owner looks closely at faces and eyes (see `pokedex-3d.md` L11, L12, S11).

## Contract

`public/data/form-models.json`: `ModelBook` of `src/data/types.ts`, keyed by the PokeAPI id of the form (`DexForm.id`). A form without a key keeps its picture. Our copies in `public/models/forms/<form id>.glb`.

## Tasks

- [x] T1 (S2, S4) Look at every existing form model, fix, pose and compress: `scripts/models/`, `public/models/forms/`, `public/data/form-models.json`. Worker.
- [x] T2 (S3, S4) Pilot: paint the colourless models of Gengar, Snorlax and Eevee gigamax. `scripts/paint/`. By the parent.
- [x] T3 (S2) The app shows them. After the game (`quien-es.md`), which touches the same files.
- [x] T4 (S3) The rest of the missing ones, if the owner likes the pilot.

## Log

- **L1** (owner) "Ok. Una consulta, por ejemplo los gigamax faltan como modelos 3D. Cierto? Podríamos generar nosotros los que falten? Para que los niños puedan verlos todos?" and "Vale. Me parece bien. Y si, se lo de los derechos. Esto es solo para uso personal y para que mis hijos aprendan sobre todos los Pokémon"
- **L2** Coverage by file: mega about 63 of 97, gigamax 9 of 33, alola 12 of 19, galar 11 of 20, hisui 16 of 16. Colourless models with skeleton for nearly everything in Lilothestitch16/Pokemon-HOME-GLB-Models (`pmNNNN_8x_00.glb` are gigamax).
- **L3** T2: the subagent declined to reproduce the characters over their rights; the parent did it, since the owner had decided knowing it (L1). `scripts/paint/` colours each texel by a recipe of shapes measured on the model (`grid.html`), without stretching a picture. Gengar 139 KB, Snorlax 234 KB, Eevee 148 KB; sheet in `.playwright-mcp/paint/sheet.jpg`. Colourless files at 27703273836f38f0e185976d955b1fbfb15448af; the repository shows no licence. Waiting for the owner's opinion before T4.
- **L4** (owner) "Si. Sigue.. Y si, que no aparezca en Google". noindex published (e2c1e41). The 24 missing gigamax are painted (`scripts/paint/recipes`), checked on sheets next to their pictures. Next: Alola and Galar, megas, and the 69 species. Red gigamax clouds are left for the app (T3), over all of them.
- **L5** Every one of the 69 species has a colourless file: 854, 964, 1012, 1013 and 1024 as form 11; 931 as 11; 863, 864, 866 and 867 as 00_31. Alola is form 61, Galar variant 31.
- **L6** The 16 missing Alola and Galar forms are painted and checked next to their pictures. Next: the megas, then the 69 species.
- **L7** The 32 missing megas (new ones of Leyendas: Z-A) have no colourless file in the collection either: they keep their picture unless another source appears. T4 goes on with the 69 species.
- **L8** T1 checked on comparison sheets: 158 forms with a model (`public/data/form-models.json`), 143 copies. Floating ones and notes for the app: Rotom, Latias, Latios, Salamence, Rayquaza, Kyogre, Giratina, Butterfree gigamax, Eelektross, Darkrai, Floette, Malamar, Mega Zygarde, Dawn Wings, Diancie, Glalie, Metagross, Braviary, Basculin, Sharpedo, Wishiwashi, Qwilfish. `sceneSize` tops at 6.5 m, so every gigamax gets the same size. The painted ones still have to enter both books.
- **L9** Painted models have their own book, `public/data/painted-models.json` (`ModelBook` keyed by species or form id, which never collide), written by `node scripts/paint/run.mjs all --keep`; `pnpm models` does not touch it. The app merges the three books into one keyed by PokeAPI id.
- **L10** T4: the first 24 of the 69 species painted (446 to 882) and checked on sheets. `whole` in a pose moves what hangs from a bone; `mirror` copies a part to the other side. Less faithful: Runerigus (its shadow is left out, loose stones), Grapploct (standing).
- **L11** (owner) "Está genial el juego. Esperemos las formas y sale todo junto. Ok?" The game is approved; it is published together with the forms in 3D.
- **L12** T4: 24 more species painted (883 to 963), checked on sheets. 21 left (964 to 1025). A recipe may give `turn` for the app (Inteleon gigamax shows its back: value to come from T3).
- **L13** T4: the last 21 species painted (964 to 1025) and checked on sheets: all 1025 species have a model now. Several files come taken apart for their attacks (Iron Bundle, Scovillain, Wugtrio, Rabsca, Pecharunt...): the recipes put them together.
- **L14** T3 finished by a second worker after the session of the first one was closed. Checked by the parent on sheets (giants on both sizes, 24 painted species): tsc, lint, 381 tests; by the worker: build, `prototypes/checks/forms.mjs` 12/12, memory flat after 24 changes (46 MB). Inteleon gigamax turns with `TURNS` in `bodies.ts`. Known: one unexplained hang of `forms.mjs` in `shiny`, not seen again; Palafin has the water at its eyes; Mega Diancie, Alolan Marowak and Hisuian Typhlosion glow too much. Not tried on a real phone nor Safari.
