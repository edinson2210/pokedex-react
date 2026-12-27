# Sound

The Pokedex speaks, and has music. Branch `feat/sonido` (worktree `../pokedex-fix`).

## Specs

- **S1** "que cuando se forme el modelado 3D en el detalle lance su grito el pokemon", "que sea cada vez que entre al Pokemon, no solo la primera vez".
- **S2** Accepted: "Que la Pokédex hable: la voz del teléfono dice "Pikachu, Pokémon Ratón"".
- **S3** Music: "si, solo si se asemejan a los originales." Original pieces in the manner of the games, never their melodies: those belong to others and the site is public. The owner decides after hearing.
- **S4** Refused: recording the voices of the children, and interactions in augmented reality ("si se ve plano sin animación de caminar y demás no").

## Tasks

- [x] T1 (S1, S2) `src/features/pokemon/announcer.ts`, with a switch at the top right of the page.
- [x] T2 (S3) A theme to hear, in two dresses: console and orchestra. `scripts/music`.
- [ ] T3 (S3) The music in the app, if the owner likes it.

## Log

- **L1** (owner) "Ok. La 1 si pero que sea cada vez que entre al Pokemon, no solo la primera vez. La 2 no. La 4 tampoco, si se ve plano sin animación de caminar y demás no. La 3 si, solo si se asemejan a los originales."
- **L2** T1: a visit says it once; turning it into light and back does not repeat it, and coming back does. By a link it sounds with the first press, because browsers are silent before it. Check: `prototypes/checks/sound.mjs`. Not heard on a phone yet.
- **L3** T2: `scripts/music/theme.py`, 32 bars in G at 112, a loop of 69 s. Checked with numbers (no clipping, the parts at the same level, the seam of the loop), never heard: the owner has to listen.
