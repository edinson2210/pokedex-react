# Sound

The Pokedex speaks, and has music. Branch `feat/sonido` (worktree `../pokedex-fix`).

## Specs

- **S1** "que cuando se forme el modelado 3D en el detalle lance su grito el pokemon", "que sea cada vez que entre al Pokemon, no solo la primera vez".
- **S2** Accepted: "Que la Pokédex hable: la voz del teléfono dice "Pikachu, Pokémon Ratón"".
- **S3** Music: "si, solo si se asemejan a los originales." Original pieces in the manner of the games, never their melodies: those belong to others and the site is public. The owner decides after hearing.
- **S4** Refused: recording the voices of the children, and interactions in augmented reality ("si se ve plano sin animación de caminar y demás no").

- **S5** (S2) "casos como "Ivisaur" se pronuncian en inglés y la voz lo lee en español literal. Hay forma de mejorar eso?"
- **S6** (S3) "me quedo con la de estilo consola. Hazlas todas así, por region quizá o como quieres dividirlas?"

## Tasks

- [x] T1 (S1, S2) `src/features/pokemon/announcer.ts`, with a switch at the top right of the page.
- [x] T2 (S3) A theme to hear, in two dresses: console and orchestra. The owner chose the console.
- [x] T3 (S3, S6) `src/features/music`: a song for each region, one for the game, one for the comparator and the teams.
- [x] T4 (S5) `scripts/data/said.txt`, how to read each of the 1025 names, and `public/data/said.json`.
- [x] T5 Published.

## Log

- **L1** (owner) "Ok. La 1 si pero que sea cada vez que entre al Pokemon, no solo la primera vez. La 2 no. La 4 tampoco, si se ve plano sin animación de caminar y demás no. La 3 si, solo si se asemejan a los originales."
- **L2** T1: a visit says it once; turning it into light and back does not repeat it, and coming back does. By a link it sounds with the first press, because browsers are silent before it. Check: `prototypes/checks/sound.mjs`. Not heard on a phone yet.
- **L3** T2: `scripts/music/theme.py`, 32 bars in G at 112, a loop of 69 s. Checked with numbers (no clipping, the parts at the same level, the seam of the loop), never heard: the owner has to listen.
- **L4** (owner) "Me gusta. El problema es que casos como "Ivisaur" se pronuncian en inglés y la voz lo lee en español literal. Hay forma de mejorar eso? La música, aunque ambas están bien me quedo con la de estilo consola. Hazlas todas así, por region quizá o como quieres dividirlas?"
- **L5** T3: the app plays the notes itself, so there are no files to download; the script in Python is gone. Quiet, and quieter under a cry or the voice; it stops when the page is hidden. Checks: `prototypes/checks/songs.mjs` (levels, silences) and the part `music` of `sound.mjs` (which song where, the button over nothing in 8 sizes).
- **L6** T4: written by ear, name by name, for a voice that reads Spanish. The names of forms are only corrected where they contain the one of the species.
- **L7** The check of the game found that the first cry was lost when its own press was the one that woke the sound up; `audio.context()` mends it. `quiz`, `compare`, `teams`, `sound` and `songs` pass.
- **L8** (owner) "Me encanta. Publica todo y con esto cerramos pues ya no hay nada pendiente."
